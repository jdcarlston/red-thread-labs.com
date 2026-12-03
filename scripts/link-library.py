"""Link mentions of people who have their own Library page, on every other Library page.

First mention per page per person gets the link; names already inside a link are left alone.
Names come from each page's `people` field, plus the surname map `extra` below
(add a surname there when you add a page whose person is usually named by surname alone).

  python3 scripts/link-library.py           # dry run: lists the links it would add
  python3 scripts/link-library.py --write   # adds them

Needs PyYAML (pip3 install pyyaml). Run `npm run check:library` afterwards.
"""
import glob, os, re, sys, yaml

WRITE = '--write' in sys.argv
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'research-roots') + os.sep
ents = {}
for f in sorted(glob.glob(ROOT + '*.md')):
    d = yaml.safe_load(open(f).read().split('---')[1]); ents[d['slug']] = (f, d)

# name variants -> slug (full names from `people`, plus distinctive surnames)
names = {}
skip_people = {'JD Carlston'}
for s, (f, d) in ents.items():
    p = re.sub(r'\([^)]*\)', '', str(d.get('people', '')))
    for part in re.split(r'·|&|;| with | and |,', p):
        part = part.strip(' .*')
        if part.lower().startswith(('adapted', 'original', 'building on', 'from ', 'the ', 'perceptual', 'interoception', 'telos')): continue
        if len(part.split()) >= 2 and part not in skip_people:
            names.setdefault(part, s)
extra = {
 'Adler':'alfred-adler','Korzybski':'alfred-korzybski','Schore':'allan-schore','Damasio':'antonio-damasio','Bowlby':'attachment-theory',
 'Ainsworth':'attachment-theory','Spinoza':'baruch-spinoza','Jung':'carl-jung','Winnicott':'dw-winnicott','Kandel':'eric-kandel','Fromm':'erich-fromm',
 'Perel':'esther-perel','Perls':'fritz-perls','Maté':'gabor-mate','Gurdjieff':'gi-gurdjieff','Bateson':'gregory-bateson','Lerner':'harriet-lerner',
 'Panksepp':'jaak-panksepp','Gottman':'john-gottman','Gottmans':'john-gottman','LeDoux':'joseph-ledoux','Tangney':'june-tangney','Pillemer':'karl-pillemer',
 'Urbaniak':'kasia-urbaniak','Wilber':'ken-wilber','Neff':'kristin-neff','Lowndes':'leil-lowndes','Feldman Barrett':'lisa-feldman-barrett','Linehan':'marsha-linehan',
 'Rosenberg':'marshall-rosenberg','Buber':'martin-buber','Minsky':'marvin-minsky','Lieberman':'matthew-lieberman','Maturana':'maturana-varela','Varela':'maturana-varela',
 'Murdock':'maureen-murdock','Eckhart':'meister-eckhart','Gazzaniga':'michael-gazzaniga','Bowen':'murray-bowen','Aldort':'naomi-aldort','Doidge':'norman-doidge',
 'Feynman':'richard-feynman','Dilts':'robert-dilts','Heinlein':'robert-heinlein','Sapolsky':'robert-sapolsky','Tronick':'rupture-and-repair','Ackoff':'russell-ackoff',
 'Wardley':'simon-wardley','Tatkin':'stan-tatkin','Satir':'virginia-satir','Emily and Amelia Nagoski':'emily-nagoski','Nagoski':'emily-nagoski','Nagoskis':'emily-nagoski','Schnarch':'david-schnarch',
 'Siegel':'daniel-siegel','Bohm':'david-bohm','Meadows':'donella-meadows','Kant':'immanuel-kant','Bailenson':'jeremy-bailenson','Estés':'clarissa-pinkola-estes',
 'Aquinas':'thomas-aquinas','Korzybski':'alfred-korzybski','Erickson':'milton-erickson','Gurdjieff':'gi-gurdjieff','Friston':'predictive-processing',
 'Panksepp':'jaak-panksepp','Brené Brown':'brene-brown','bell hooks':'bell-hooks','Thich Nhat Hanh':'thich-nhat-hanh','Ramana Maharshi':'ramana-maharshi',
 'Ibn Arabi':'ibn-arabi','Anaïs Nin':'anais-nin','Nin':'anais-nin','Pryor':'karen-pryor','Wile':'daniel-wile','Holt-Lunstad':'social-connection','Dunbar':'voice-song-laughter',
 'Hazan and Shaver':'hazan-shaver','Hazan':'hazan-shaver','Insel':'young-insel','Levine':'peter-levine','Sorensen':'michael-sorensen','Priya Parker':'priya-parker',
 'Martha Beck':'martha-beck','Alison Armstrong':'alison-armstrong','Betty Martin':'betty-martin','Deb Dana':'deb-dana','Sue Johnson':'sue-johnson','Terry Real':'terry-real',
 'McDonald':'robert-dee-mcdonald','Robert Dee McDonald':'robert-dee-mcdonald','Dr. McDonald':'robert-dee-mcdonald','Garriott':'richard-garriott','Kross':'perceptual-positions',
 'Selman':'perceptual-positions','Hofstadter':'functionalism','Putnam':'functionalism','Ashby':'cybernetics','Wiener':'cybernetics','Ecker':'memory-reconsolidation',
 'Nader':'memory-reconsolidation','Aron':'arthur-aron','Arons':'arthur-aron','Lewis':None,
 'Porges':'stephen-porges','Minuchin':'salvador-minuchin','Freud':'sigmund-freud','Haley':'jay-haley','Mary Main':'mary-main','Hebb':'donald-hebb',
 'Skinner':'bf-skinner','B. F. Skinner':'bf-skinner','Surowiecki':'james-surowiecki','Rosch':'thompson-rosch','Eleanor Rosch':'thompson-rosch','Evan Thompson':'thompson-rosch','Germer':'christopher-germer',
 # ideas named after a page's person or method
 'Internal Family Systems':'richard-schwartz','Emotionally Focused Therapy':'sue-johnson','Destination Method':'robert-dee-mcdonald',
 'Gestalt therapy':'fritz-perls','Gestalt Therapy':'fritz-perls','Wheel of Consent':'betty-martin','sentiment override':'sentiment-override','Sentiment override':'sentiment-override',
}
for k, v in extra.items():
    if v: names.setdefault(k, v)
# longest first so "Emily Nagoski" wins over "Nagoski"
order = sorted(names, key=len, reverse=True)

PROSE_SKIP = {'slug','status','ring','cluster','order','title','people','field','related','sources','quadrant','evidence','image','ogImage'}
link_re = re.compile(r'\[[^\]]*\]\([^)]*\)')

def link_line(line, slug_self, done, already_linked):
    # protect existing links
    spans = [(m.start(), m.end()) for m in link_re.finditer(line)]
    def inside(i): return any(a <= i < b for a, b in spans)
    for nm in order:
        tgt = names[nm]
        if tgt == slug_self or tgt in done or tgt in already_linked: continue
        for m in re.finditer(r'(?<![\w\[/-])' + re.escape(nm) + r'(?![\w’\'-]*\]|\w)', line):
            if inside(m.start()): continue
            # don't start a YAML value with "[" (would break the YAML)
            pre = line[:m.start()]
            if re.fullmatch(r'\s*(-\s*)?(\w+:\s*)?', pre): continue
            if re.fullmatch(r'\s*(-\s*)?(\w+:\s*)?["\']', pre) is None and pre.rstrip().endswith(':'): continue
            new = f'[{m.group(0)}](/library/{tgt}/)'
            line = line[:m.start()] + new + line[m.end():]
            done.add(tgt)
            spans = [(mm.start(), mm.end()) for mm in link_re.finditer(line)]
            break
    return line

changes = {}
for s, (f, d) in ents.items():
    text = open(f).read()
    parts = text.split('---', 2)
    fm = parts[1]
    # names already linked (as link text) on this page
    already = set()
    for m in re.finditer(r'\[([^\]]*)\]\(/library/([\w-]+)/?\)', fm):
        for nm in order:
            if nm in m.group(1) and names[nm] == m.group(2): already.add(m.group(2))
    done = set(); key = None; out = []
    for line in fm.split('\n'):
        mk = re.match(r'^(\w+):', line)
        if mk: key = mk.group(1)
        if key in PROSE_SKIP or not line.strip():
            out.append(line); continue
        if re.match(r'^\s*(term|name|label|title):', line):  # headings of items stay plain
            out.append(line); continue
        out.append(link_line(line, s, done, already))
    newfm = '\n'.join(out)
    if newfm != fm:
        try:
            nd = yaml.safe_load(newfm)
            assert set(nd) == set(d)
        except Exception as e:
            print('YAML problem, skipped', s, e); continue
        changes[s] = sorted(done)
        if WRITE: open(f, 'w').write(parts[0] + '---' + newfm + '---' + parts[2])
tot = sum(len(v) for v in changes.values())
print(len(changes), 'pages,', tot, 'new links')
for s, v in changes.items(): print(s, '->', ', '.join(v))
