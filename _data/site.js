// Site-wide settings: name, contact details and the main menu.
// Add a menu item here and it appears on every page (desktop bar, phone menu and home menu panel).

module.exports = {
  name: "Red Thread Labs",
  url: "https://www.red-thread-labs.com",
  // Visitor counting with Cloudflare Web Analytics (free, no cookies, so no cookie banner).
  // In Cloudflare: Analytics & Logs → Web Analytics → Add a site, enter this site's domain, copy the
  // token from the snippet it shows, and paste it here between the quotes.
  analytics: { cloudflareToken: "" },

  // Search engines and AI tools (robots.txt, sitemap.xml, llms.txt and the structured data in each page).
  // allowAITraining: true lets AI companies use the site's writing to train their models, as well as
  // to read and cite it in answers. Set it to false to stay in AI answers but out of training.
  allowAITraining: false,
  // The picture shown when a page is shared (messages, social posts, search results), unless the page
  // has its own ogImage: or header photo. A media path, like the header photos.
  shareImage: "img/share-red-thread-labs.jpg", // the 1200x630 card: logo, name, tagline
  tagline: "Practice Labs to shift the habit loops shaping your life. Choose what you weave next.",
  email: "contact@red-thread-labs.com",
  mailingAddress: "P.O. Box 266, Draper, UT 84020",

  // Photos and other large files live in the media/ folder of this project. Once the Cloudflare R2
  // bucket "red-thread-labs-media" is live at media.red-thread-labs.com and the files are uploaded
  // (npm run media:upload), set useBucket to true and every page loads them from there instead.
  media: {
    base: "https://media.red-thread-labs.com",
    useBucket: true,
  },

  // The photo behind an inner page's header, unless the page sets its own with `header:` in its front matter.
  // position = which part of the photo stays in view; zoom = how far it's enlarged (1 = not at all).
  defaultHeader: { image: "img/love-lab-table.jpg", position: "50% 55%", zoom: 1 },
  // The library photo (stacks of books) is only for the Research Library (lineage) pages, unless an entry or cluster sets its own.
  lineageHeader: { image: "img/library-books.jpg", position: "50% 45%", zoom: 1 },

  // Ways to reach Red Thread Labs. These fill the icon rail on the right of the home page and the footer.
  // Leave a value empty ("") and its icon is simply left out.
  phone: "801-477-0497",
  bookingUrl: "https://calendly.com/jdcarlston/preliminary-consult",
  contactUrl: "/contact/", // the contact form, which emails the address above
  linkedin: "", // TODO: Red Thread Labs company page on LinkedIn, e.g. "https://www.linkedin.com/company/red-thread-labs"
  linkedinPersonal: "https://www.linkedin.com/in/jdcarlston", // JD's own profile, used until the company page is set
  instagram: "https://www.instagram.com/red.thread.labs/",
  instagramPersonal: "https://www.instagram.com/jaidy.93/",
  facebook: "", // TODO: Facebook page URL

  // JD's other sites, linked from the About pages.
  maddercraft: "https://maddercraft.com",
  jdcarlston: "https://jdcarlston.com",

  // A child with `nested: true` is shown indented under the item before it (like Reinvention Labs
  // and Crucibles under Labs & workshops).
  // `draft: true` hides an item on the live site (it still shows while previewing), and `liveHref`
  // sends the live site somewhere else until a page is ready.
  nav: [
    {
      label: "Practice Labs",
      href: "/practice-labs/",
      children: [
        { label: "How it works", href: "/practice-labs/#how-it-works" },
        { label: "Labs & workshops", href: "/practice-labs/#labs" },
        { label: "Reinvention Labs", href: "/practice-labs/#reinvention-labs", nested: true },
        { label: "Crucibles", href: "/practice-labs/#crucibles", nested: true },
        { label: "Level-Up Sessions", href: "/level-up/" },
        { label: "Retreats & gatherings", href: "/practice-labs/#retreats" },
        { label: "For Teams & Organizations", href: "/practice-labs/#teams" },
        { label: "Families & Friends", href: "/practice-labs/#families" },
      ],
    },
    {
      label: "Events",
      href: "/love/",
      children: [
        { label: "The Love Lab", href: "/love/" },
        { label: "Holiday Huddle", href: "/holiday-huddle/" },
        { label: "Schedule a Level-Up", href: "/level-up/#book" }, // jumps to "Choose where to start" on the Level-Up page
      ],
    },
    {
      label: "Library", // the menu says "Library"; the page itself is titled "Research Library"
      href: "/library/about/",
      section: "/library/", // highlights "Library" in the menu on every page under /library/
      // Its submenu (Browse the Library, Source Map, Research Radar) is in _includes/partials/nav.njk.
      fromLineage: true,
    },
    { label: "Blog", href: "/blog/" },
    {
      label: "About",
      href: "/about/",
      children: [
        { label: "Red Thread Labs", href: "/about/" },
        { label: "Mission & values", href: "/about/#mission" },
        { label: "JD Carlston", href: "/about/jd/" },
        { label: "Contact", href: "/contact/" },
      ],
    },
  ],
};
