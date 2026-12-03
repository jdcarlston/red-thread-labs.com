#!/usr/bin/env node
// Checks that every live Research Library page shows up everywhere pages are listed.
//
// Run after a build:   npm run check:library
// With pink sheets:    npm run check:library -- --pink "<path to the Pink Sheets folder>"
// Different build dir: npm run check:library -- --site <dir>     (default: _site)
//
// For each page with status "published" or "review", it checks:
//   page      the page itself was built (/library/<slug>/)
//   seo       it has a canonical URL, a meta description and Article structured data (JSON-LD)
//   index     listed on the A–Z Library Index, with search text
//   browse    listed on Browse, with search text
//   radar     on the Research Radar (only when the page has a ring)
//   map       on the Source Map
//   sitemap   in sitemap.xml
//   llms      in llms.txt
//   related   every slug in `related:` is a real page
//   backlinks at least one other page links to it (warning only)
//   mentions  other pages name the person without linking (warning only)
//   sources   every source has a link (DOI, publisher, WorldCat or site) (warning only)
//   pink      a lineage sheet exists in the Pink Sheets lineage index and search (only with --pink)
//
// Suggest new pages:   npm run check:library -- --suggest
//   lists people named in the prose of 2+ pages who have no Library page and no link there,
//   so you can decide: write a Library page, or link them offsite.
// Exits with code 1 if any required check fails, so it can gate a deploy later if you want.

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const root = path.join(__dirname, "..");
const site = path.resolve(root, opt("site", "_site"));
const pink = opt("pink", null);
const LIVE = ["published", "review"];

const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "");
const page = (rel) => read(path.join(site, rel));

// --- the pages ---------------------------------------------------------------
const dir = path.join(root, "research-roots");
const entries = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => ({ file: f, ...matter(read(path.join(dir, f))).data, body: read(path.join(dir, f)) }));
const live = entries.filter((e) => LIVE.includes(e.status));
const liveSlugs = new Set(live.map((e) => e.slug));

// The people a page is about, as full names ("Mary Main"), from `people`.
// Full names only, so common words ("Real", "James") don't count as mentions.
const SELF = /^JD Carlston$/;
const namesFor = (e) =>
  [...new Set(
    String(e.people || "")
      .split(/·|&| and |,/)
      .map((p) => p.replace(/\(.*?\)|building on.*$|^Dr\.\s*/g, "").trim())
      .filter((p) => /^[A-Z]/.test(p) && p.split(" ").length > 1 && !SELF.test(p))
  )];
const surname = (n) => n.split(" ").pop().toLowerCase();

// --- the listing pages, built ------------------------------------------------
const views = {
  index: page("library/a-z/index.html"),
  browse: page("library/browse/index.html"),
  radar: page("library/radar/index.html"),
  map: page("library/map/index.html"),
  sitemap: page("sitemap.xml"),
  llms: page("llms.txt"),
};
if (!views.index) {
  console.error(`No build found in ${site}. Run "npm run build" first, or pass --site <dir>.`);
  process.exit(2);
}
const inData = (html, slug) => html.includes(`"slug":"${slug}"`) || html.includes(`/library/${slug}/`);

// --- pink sheets (optional) --------------------------------------------------
let lineageIndex = "", pinkSearch = "";
if (pink) {
  lineageIndex = read(path.join(pink, "lineage-index.html"));
  pinkSearch = read(path.join(pink, "search-index.js"));
  if (!lineageIndex) console.warn(`! No lineage-index.html in ${pink}; skipping pink sheet checks.`);
}
// Each lineage sheet's name and search words, lowercased, from the lineage index nav.
const pinkItems = [...lineageIndex.matchAll(/data-search="([^"]*)"[^>]*>\s*<span class="ni-name">([^<]*)/g)]
  .map((m) => `${m[2]} ${m[1]}`.replace(/&amp;/g, "&").replace(/&rsquo;|&#8217;/g, "’").toLowerCase());

// --- run ---------------------------------------------------------------------
let failures = 0, warnings = 0;
const report = [];
for (const e of live) {
  const fails = [], warns = [];
  const s = e.slug;
  const own = page(`library/${s}/index.html`);
  if (!own) fails.push("page");
  else {
    if (!own.includes(`rel="canonical" href="https://www.red-thread-labs.com/library/${s}/"`)) fails.push("seo: canonical");
    if (!/<meta name="description" content="[^"]{20,}"/.test(own)) fails.push("seo: description");
    if (!own.includes('"@type":"Article"')) fails.push("seo: Article JSON-LD");
  }
  if (!inData(views.index, s)) fails.push("index");
  if (!inData(views.browse, s)) fails.push("browse");
  if (e.ring && !inData(views.radar, s)) fails.push("radar");
  if (!inData(views.map, s)) fails.push("map");
  if (!views.sitemap.includes(`/library/${s}/`)) fails.push("sitemap");
  if (views.llms && !views.llms.includes(`/library/${s}/`)) fails.push("llms");
  const badRelated = (e.related || []).filter((r) => !liveSlugs.has(r) && !entries.some((x) => x.slug === r));
  if (badRelated.length) fails.push(`related → ${badRelated.join(", ")}`);
  if (!e.ring) warns.push("no ring, so it's off the radar");
  const unlinkedSources = (e.sources || []).filter((src) => !src.url).length;
  if (unlinkedSources) warns.push(`${unlinkedSources} source${unlinkedSources > 1 ? "s" : ""} without a link`);

  const others = entries.filter((x) => x.slug !== s);
  if (!others.some((x) => x.body.includes(`/library/${s}/`) || (x.related || []).includes(s)))
    warns.push("no other page links to it");
  // Names that are another page's own subject (e.g. John Gottman on a concept page) belong to that page.
  const names = namesFor(e).filter((n) => !others.some((x) => namesFor(x)[0] === n));
  const unlinked = others
    .filter((x) => !x.body.includes(`/library/${s}/`))
    .filter((x) => {
      // prose only: drop citation lines and the frontmatter keys that hold names, not prose
      const prose = x.body.split("\n").filter((l) => !/^\s*(- )?(cite|url|label|people|title|slug|name|term):/.test(l)).join("\n").replace(/\[[^\]]*\]\([^)]*\)/g, " "); // already-linked text doesn't count
      return names.some((n) => new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(prose));
    })
    .map((x) => x.slug);
  if (unlinked.length) warns.push(`named without a link on: ${unlinked.join(", ")}`);

  if (lineageIndex) {
    // Only pages about people need a lineage sheet; concept pages (no full names) are skipped.
    const sn = names.map(surname);
    const title = String(e.title || "").toLowerCase();
    if (sn.length) {
      if (!pinkItems.some((t) => sn.some((x) => t.includes(x)) || t.startsWith(title) || t.startsWith(e.slug.replace(/-/g, " ")))) fails.push("pink: no lineage sheet in the lineage index");
      else if (![...sn, e.slug.replace(/-/g, " ")].some((x) => pinkSearch.toLowerCase().includes(x))) fails.push("pink: not in search-index.js");
    }
  }

  if (fails.length || warns.length) report.push({ s, fails, warns });
  failures += fails.length;
  warnings += warns.length;
}

// --- suggestions: people named on 2+ pages with no page and no link -----------
if (args.includes("--suggest")) {
  const known = new Set(entries.flatMap(namesFor));
  const seen = {};
  for (const x of entries) {
    const prose = x.body
      .split("\n")
      .filter((l) => !/^\s*(- )?(cite|url|label|people|title|slug|name|term|field):/.test(l))
      .join("\n")
      .replace(/\[[^\]]*\]\([^)]*\)/g, " "); // names already linked don't count
    const found = prose.match(/\b[A-Z][a-z]+(?: [A-Z]\.)?(?: [A-Z][a-zé’'-]+)\b/g) || [];
    for (const n of new Set(found)) if (!known.has(n)) (seen[n] = seen[n] || new Set()).add(x.slug);
  }
  const common = /^(The|This|That|When|What|Love|Labs?|Red|Thread|Practice|Research|Library|New|Brave|Being|Free|Peace|Within|Witnessing|Joyfully|Inner|Outer|Field|Wheel|Sphere|Cherish|Become|Seven|Four|Five|Three|Two|One|Some|Most|Each|Many|Your|Our|Their|His|Her)\b/;
  const list = Object.entries(seen)
    .filter(([n, pages]) => pages.size >= 2 && !common.test(n))
    .sort((a, b) => b[1].size - a[1].size);
  console.log("\nSuggestions: people named on 2+ pages with no Library page and no link");
  list.forEach(([n, pages]) => console.log(`  ${n} (${pages.size}): ${[...pages].join(", ")}`));
  if (!list.length) console.log("  none");
}

for (const { s, fails, warns } of report) {
  console.log(`\n${s}`);
  fails.forEach((f) => console.log(`  ✗ ${f}`));
  warns.forEach((w) => console.log(`  · ${w}`));
}
console.log(
  `\n${live.length} live pages checked${pink ? " (with pink sheets)" : ""}: ` +
    `${failures} missing listing${failures === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}.`
);
process.exit(failures ? 1 : 0);
