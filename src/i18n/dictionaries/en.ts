// English copy, and the shape every other language must follow.
//
// Conventions shared by all dictionaries:
// · hero.headline is given line by line; `accent` lines are set in yellow
//   italics. Keep lines short – the longest one sets the headline's size.
// · {month} in a string is replaced with the month's name.
// · why.quote includes its own quotation marks, since they differ by language.

export const en = {
  meta: {
    title: "mainframe — You write the questions, we do the fieldwork",
    description:
      "Gain valuable consumer insights across multiple markets through the mainframe omnibus platform. 1,000 nationally representative interviews per market.",
  },
  header: {
    nav: {
      waves: "Omnibus Waves",
      how: "How It Works",
      markets: "Markets",
      about: "About",
    },
    login: "Log in",
    cta: "Book a meeting",
    home: "mainframe — home",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    language: "Language",
  },
  hero: {
    nextWave: "Next wave",
    headline: {
      plain: ["You write the", "questions,"],
      accent: ["we do the fieldwork."],
    },
    intro:
      "Gain valuable consumer insights across multiple markets through our omnibus platform.",
    explore: "Explore waves",
    meeting: "Book a meeting",
    stats: [
      ["1,000 interviews", "per market"],
      ["Nationally", "representative"],
    ],
    drag: "Drag the globe to explore",
  },
  waves: {
    title: "Upcoming omnibus waves",
    intro:
      "Join our next waves to get fast, reliable consumer insights in your target markets. Each month covers a different set of countries; here is a selection.",
    schedule: "View full omnibus schedule",
    nextWave: "Next wave",
    free: "Free",
    standard: "Standard",
    interviews: "1,000 interviews",
    representative: "Nationally representative",
    book: "Book now",
    more: "More markets in {month}",
    moreHint: "See every wave this month",
  },
  how: {
    eyebrow: "How it works",
    title: "From question to insight, in a few simple steps.",
    step: "Step",
    steps: [
      {
        title: "Write your questions",
        body: "Tell us what you want to learn from consumers.",
      },
      {
        title: "We do the fieldwork",
        body: "We run your questions in our omnibus, with 1,000 interviews per market.",
      },
      {
        title: "Get actionable insights",
        body: "Receive reliable, nationally representative results, fast.",
      },
    ],
    chipInterviews: "1,000 interviews",
    chipInsight: "Key insight",
  },
  markets: {
    eyebrow: "Markets",
    title: "Consumer insights",
    accent: "across key markets.",
    body: "Our omnibus waves run in more than 20 markets across Europe. Run the same questions across multiple countries to compare, track and uncover meaningful differences between consumers.",
    list: "Where the omnibus runs",
    sample: "n = 1,000",
  },
  why: {
    eyebrow: "Why teams choose mainframe",
    title: "A trusted partner for consumer research across Europe.",
    reasons: [
      {
        title: "Fast and flexible",
        body: "Get consumer insights on a clearly defined omnibus schedule.",
      },
      {
        title: "Consistent and comparable",
        body: "Use the same questions across markets to track real differences.",
      },
      {
        title: "Reliable and representative",
        body: "1,000 interviews per market, with nationally representative samples.",
      },
    ],
    quote:
      "“Mainframe makes it easy to run high-quality, comparable research across multiple markets. It’s fast, reliable and a great fit for our team.”",
    person: "Clara Dubois",
    role: "Consumer Insights Lead",
    company: "European FMCG Brand",
  },
  cta: {
    title: "Ready to run your research?",
    body: "Book a meeting with our team or request access to start using mainframe.",
    meeting: "Book a meeting",
    access: "Request access",
  },
  footer: {
    tagline: "The omnibus platform for consumer insights across markets.",
    rights: "All rights reserved.",
    privacy: "Privacy",
    terms: "Terms",
    top: "mainframe — back to top",
  },
};

export type Dictionary = typeof en;
