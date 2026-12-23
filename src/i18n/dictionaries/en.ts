// English copy, and the shape every other language must follow.
//
// Conventions shared by all dictionaries:
// · hero.headline is given line by line; `accent` lines are set in yellow
//   italics. Keep lines short – the longest one sets the headline's size.
// · {month} in a string is replaced with the month's name.

export const en = {
  meta: {
    title: "Main Frame — You write the questions, we do the fieldwork",
    description:
      "Gain valuable consumer insights across multiple markets through the Main Frame omnibus platform. 1,000 nationally representative interviews per market.",
  },
  header: {
    nav: {
      waves: "Omnibus Waves",
      how: "How It Works",
      markets: "Markets",
      about: "About",
    },
    login: "Log in",
    // the first step for a new client, beside "Log in"
    access: "Request access",
    cta: "Book a meeting",
    home: "Main Frame — home",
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
    access: "Request access",
    meeting: "Book a meeting",
    stats: [
      // {markets} is the number of markets the omnibus runs in
      ["{markets} markets", "across 4 regions"],
      ["1,000 interviews", "per market"],
      ["Nationally", "representative"],
    ],
    drag: "Drag the globe to explore",
    // the deadline to book a wave, in the hero's pill and card; {date} is like "18 Dec"
    bookBy: "Book by {date}",
    openTitle: "Open for booking",
    // Under the card's three waves, when more are open; {n} is how many.
    // Word it so that no word changes with {n}: only the country is one or several.
    openMore: {
      // those in countries the card does not show
      country: "+{n} more in another country",
      countries: "+{n} more in other countries",
      // only later waves in the countries the card shows
      same: "+{n} more",
    },
    // The intro video is in English: other languages say so in `detail`.
    video: {
      watch: "Watch the intro",
      detail: "3-minute video",
      title: "Hello! Omnibus intro video",
      close: "Close the video",
    },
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
    // the link that closes the list of the first six waves
    more: "More markets",
    moreHint: "See every upcoming wave",
  },
  // How it works: the whole way from a first request for access to the
  // results. Step 1 is the visitor's own; the button beside the heading does it.
  how: {
    eyebrow: "How it works",
    title: "From request to insight, in six steps.",
    steps: [
      {
        title: "Request access",
        body: "Tell us about you and your company. It takes less than a minute.",
      },
      {
        title: "We set up your account",
        body: "Our team checks your details and emails you your login.",
      },
      {
        title: "Book your waves",
        body: "Log in and choose the markets and months you need.",
      },
      {
        title: "Send your questions",
        body: "Add them in your portal before the wave’s deadline.",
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
    cta: "Request access",
    haveAccount: "Already a client?",
    login: "Log in",
  },
  markets: {
    eyebrow: "Markets",
    title: "Consumer insights",
    accent: "across key markets.",
    body: "Our omnibus waves run in more than 40 markets across Europe, the Americas and Asia-Pacific. Run the same questions across multiple countries to compare, track and uncover meaningful differences between consumers.",
    list: "Where the omnibus runs",
    sample: "n = 1,000",
    areas: {
      label: "Areas",
      europe: "Europe",
      northAmerica: "North America",
      southAmerica: "South America",
      asiaPacific: "Asia & APAC",
      // the section tours the areas by itself; this button stops and resumes it
      pause: "Pause the tour of the areas",
      play: "Resume the tour of the areas",
    },
  },
  why: {
    eyebrow: "Why teams choose Main Frame",
    title: "A trusted partner for consumer research, in Europe and beyond.",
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
  },
  cta: {
    title: "Ready to run your research?",
    body: "Request access to start booking waves, or book a meeting to talk to our team first.",
    meeting: "Book a meeting",
    access: "Request access",
    // for someone who is logged in: they have an account already
    bodyClient: "Choose your next market and send your questions, or book a meeting to talk to our team.",
    book: "Book a wave",
  },
  // The registration page. Accounts are created by the team, so this is a
  // request for access rather than a sign-up.
  // {name}, {company} and {email} in success.body are what the visitor typed.
  register: {
    metaTitle: "Request access — Main Frame",
    metaDescription:
      "Request access to the Main Frame omnibus platform. Tell us about you and your company and our team will set up your account.",
    eyebrow: "Request access",
    title: "Get access to",
    accent: "the omnibus platform.",
    intro:
      "Accounts are set up by our team. Tell us about you and your company, and we will be in touch to activate your access.",
    nextTitle: "What happens next",
    next: [
      { title: "You send your request", body: "It takes less than a minute." },
      { title: "We review your details", body: "Our team checks the information you provide." },
      { title: "We set up your account", body: "You receive your login details by email." },
    ],
    formTitle: "Your details",
    formHint: "All fields are required.",
    fields: {
      firstName: "First name",
      lastName: "Last name",
      company: "Company name",
      email: "Email address",
      vat: "Company VAT / Tax ID",
    },
    emailPlaceholder: "name@company.com",
    vatPlaceholder: "GB123456789",
    vatHint: "Your VAT number or national tax ID, including the country prefix if it has one.",
    errors: {
      firstName: "Enter your first name.",
      lastName: "Enter your last name.",
      name: "Use letters only.",
      company: "Enter your company name.",
      emailRequired: "Enter your email address.",
      emailInvalid: "Enter a valid email address, like name@company.com.",
      vatRequired: "Enter your company VAT number or tax ID.",
      vatInvalid: "This doesn’t look like a VAT number or tax ID. Use letters and numbers only.",
      summary: "Please check the highlighted fields.",
    },
    submit: "Request access",
    haveAccount: "Already have an account?",
    login: "Log in",
    success: {
      title: "Request received",
      body: "Thank you, {name}. We will review the details for {company} and email {email} once your access is active.",
      home: "Back to homepage",
      again: "Send another request",
    },
  },
  // The login page. There is no sign-in behind it yet: a correctly filled
  // form shows `notice` instead of logging anyone in.
  login: {
    metaTitle: "Log in — Main Frame",
    metaDescription:
      "Log in to the Main Frame omnibus platform to book your place in upcoming omnibus waves.",
    eyebrow: "Log in",
    title: "Welcome back",
    accent: "to Main Frame.",
    intro: "Log in to book your place in upcoming omnibus waves.",
    formTitle: "Log in to your account",
    fields: {
      email: "Email address",
      password: "Password",
    },
    emailPlaceholder: "name@company.com",
    showPassword: "Show password",
    hidePassword: "Hide password",
    forgot: "Forgot password?",
    remember: "Keep me logged in",
    errors: {
      emailRequired: "Enter your email address.",
      emailInvalid: "Enter a valid email address, like name@company.com.",
      passwordRequired: "Enter your password.",
      summary: "Please check the highlighted fields.",
    },
    submit: "Log in",
    notice: {
      title: "Logging in is not available yet",
      body: "Your details are in the right format, but signing in has not been switched on yet.",
    },
    noAccount: "No account yet?",
    noAccountBody:
      "Accounts are set up by our team. Request access and we will be in touch to activate yours.",
    requestAccess: "Request access",
  },
  footer: {
    tagline: "The omnibus platform for consumer insights across markets.",
    rights: "All rights reserved.",
    privacy: "Privacy",
    terms: "Terms",
    top: "Main Frame — back to top",
  },
};

export type Dictionary = typeof en;
