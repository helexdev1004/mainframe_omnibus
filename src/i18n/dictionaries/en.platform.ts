// English copy for the platform: prices and timings, the schedule, passwords,
// the client portal, error messages and the emails sent to clients. It is merged into the main dictionary in ./en.ts, and it is the
// shape the other languages' *.platform.ts files must follow.
//
// Conventions:
// · {name}-style placeholders are filled in by the code; keep them as they are.
// · Counts are written as "Questions: 4", never inside a sentence, so that no
//   language needs plural forms.
// · The admin dashboard is English only and is not in the dictionaries.

export const platformEn = {
  common: {
    loading: "Loading…",
    retry: "Try again",
    cancel: "Cancel",
    close: "Close",
    optional: "optional",
  },

  // The header's "Log in" becomes this once someone is logged in.
  account: {
    portal: "My bookings",
    admin: "Admin",
    logout: "Log out",
  },

  // The "Book a meeting" page: the visitor picks a free time in the team's
  // calendar. If no time can be booked online, they write when suits them
  // and the team replies (success is then the "request sent" message).
  // {name}, {email} and {phone} are what the visitor typed; {when} is the
  // meeting's day and time; {date} a day. The name, company and email
  // fields use the registration page's labels.
  meeting: {
    metaTitle: "Book a meeting — Main Frame",
    metaDescription:
      "Book a meeting with the Main Frame team to talk about your consumer research and the omnibus.",
    eyebrow: "Book a meeting",
    title: "Let’s talk about",
    accent: "your research.",
    intro:
      "Choose a time that suits you and tell us what you would like to discuss. You receive a confirmation straight away.",
    nextTitle: "What happens next",
    next: [
      { title: "You choose a time", body: "Pick a free day and time in our calendar." },
      { title: "We confirm by email", body: "You receive the details straight away." },
      { title: "We meet", body: "A video or phone call with our team about your research." },
    ],
    formTitle: "Your meeting",
    fields: {
      slot: "Choose a day and time",
      phone: "Phone number",
      format: "How would you like to meet?",
      video: "Video call",
      call: "Phone call",
      times: "When suits you?",
      topic: "What would you like to discuss?",
    },
    zoneNote: "Times are in Central European Time.",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    chooseDay: "Choose a day to see its free times.",
    timesOn: "Free times on {date}",
    noSlots:
      "No times can be booked online at the moment. Tell us when suits you and we will reply by email.",
    chosen: "Your meeting: {when}",
    phonePlaceholder: "+44 20 1234 5678",
    phoneHint: "Needed for a phone call.",
    timesHint: "For example: Tuesday or Thursday afternoon.",
    topicHint: "Markets, topics, timing: anything that helps us prepare.",
    errors: {
      phoneRequired: "Enter a phone number for the call.",
      phoneInvalid: "Use digits, spaces and + ( ) - only.",
      slotRequired: "Choose a day and time for the meeting.",
      slotTaken: "Someone has just booked this time. Please choose another one.",
    },
    submit: "Book meeting",
    submitRequest: "Send meeting request",
    howVideo: "We will email you the link to join the call before the meeting.",
    howPhone: "We will call you on {phone}.",
    calendarTitle: "Meeting with Main Frame",
    openExternal: "Open the calendar in a new tab",
    booked: {
      title: "Meeting booked",
      body: "Thank you, {name}. Your meeting is on {when}. We have sent the details to {email}.",
      addToCalendar: "Add to calendar",
    },
    success: {
      title: "Request sent",
      body: "Thank you, {name}. We will email {email} to agree a time.",
      home: "Back to homepage",
      again: "Book another meeting",
    },
  },

  // A month calendar of the waves (schedule page, client portal).
  calendar: {
    view: "View",
    list: "List",
    calendar: "Calendar",
    previous: "Previous month",
    next: "Next month",
    legend: {
      due: "Questions due",
      start: "Fieldwork starts",
      end: "Fieldwork ends",
      delivery: "Results",
    },
    // the colours of the waves on a client's calendar
    status: {
      booked: "Booked by your team",
      open: "Open for booking",
      results: "Results ready",
      past: "Closed, not booked",
    },
    // after a free wave's name, in brackets: "Germany (free)"
    free: "free",
    // what the padlock on a wave means
    closed: "Booking closed",
    noDates: "No wave dates this month.",
    addToCalendar: "Add to calendar",
  },

  price: {
    from: "From {price} for {count} questions",
    free: "Free of charge",
    freeFor: "Free · first {count} questions",
    exVat: "excl. VAT",
  },

  // A wave's four dates.
  timings: {
    title: "Timings",
    questionsDue: "Questions to be received by",
    fieldworkStart: "Start of fieldwork",
    fieldworkEnd: "End of fieldwork",
    delivery: "Data and tabulations delivered",
  },

  // Where a wave stands between its dates.
  phases: {
    open: "Open for booking",
    closed: "Questions closed",
    field: "In field",
    processing: "Data processing",
    delivered: "Delivered",
  },

  // "Book now" pressed by a visitor who is not logged in.
  bookPrompt: {
    title: "In order to book, please log in",
    body: "Booking is open to registered clients. Log in to book {country}, {month}, or request access if you do not have an account yet.",
    login: "Log in",
    request: "Request access",
  },

  // Additions to the homepage's waves section.
  wavesLive: {
    deadline: "Questions by {date}",
    empty: "New waves are being scheduled. Please check back soon.",
  },

  // The full schedule page.
  schedule: {
    metaTitle: "Omnibus schedule — Main Frame",
    metaDescription:
      "Every upcoming Main Frame omnibus wave by market, with its deadlines, fieldwork dates and price.",
    eyebrow: "Omnibus schedule",
    title: "Every upcoming wave,",
    accent: "market by market.",
    intro:
      "Each wave runs in one market, with 1,000 nationally representative interviews. Questions are sent in the language of fieldwork, by the date shown.",
    market: "Market",
    allMarkets: "All markets",
    type: "Wave type",
    allTypes: "All types",
    shown: "Waves shown: {count}",
    empty: "No waves match these filters.",
    clear: "Clear filters",
    closed: "Booking closed",
    language: "Questions in {language}",
  },

  // The password page: asking for a reset link, and choosing a password
  // from a link (account activation or reset).
  password: {
    metaTitle: "Password — Main Frame",
    metaDescription: "Choose or reset the password of your Main Frame omnibus account.",
    eyebrow: "Password",
    forgot: {
      title: "Forgot your",
      accent: "password?",
      intro:
        "Enter the email address of your account and we will send you a link to choose a new password.",
      formTitle: "Reset your password",
      submit: "Send reset link",
      sentTitle: "Check your inbox",
      sentBody:
        "If {email} belongs to an account, a link to choose a new password is on its way. The link is valid for 2 hours.",
      back: "Back to log in",
    },
    set: {
      title: "Choose your",
      accent: "password.",
      introInvite: "Welcome, {name}. Choose a password to activate your account.",
      introReset: "Choose a new password for {email}.",
      intro: "Choose the password you will log in with.",
      formTitle: "Set your password",
      password: "New password",
      repeat: "Repeat password",
      hint: "At least 10 characters.",
      submit: "Save password and log in",
      checking: "Checking your link…",
      invalidTitle: "This link is no longer valid",
      invalidBody: "A link can be used once and expires after a while. Ask for a new one below.",
      newLink: "Send me a new link",
    },
    asideTitle: "Good to know",
    aside: [
      "Accounts are set up by our team once your request for access is approved.",
      "A link from our emails can be used once.",
      "Your password is stored encrypted: nobody at Main Frame can read it.",
    ],
  },

  // The client portal.
  portal: {
    metaTitle: "Client portal — Main Frame",
    metaDescription:
      "Book omnibus waves, send your questions and follow your team's bookings.",
    nav: {
      overview: "Overview",
      waves: "Book a wave",
      account: "Account",
    },
    menu: "Account menu",
    adminNotice:
      "You are logged in as a Main Frame admin. Waves are booked from client accounts.",
    adminLink: "Open the admin dashboard",
    overview: {
      hello: "Hello, {name}",
      intro: "Here is what {company} has booked, and what is open for booking.",
      bookings: "Your team's bookings",
      noBookings: "Your team has not booked a wave yet.",
      noBookingsHint: "Choose a wave below to send your first questions.",
      open: "Open for booking",
      noOpen: "No wave is open for booking right now. New waves are added regularly.",
      all: "See all waves",
      team: "Your team",
      teamHint: "Everyone in your team sees the same bookings and can add questions to them.",
      you: "you",
      invited: "invited",
      requests: "Your wave requests",
      requestsHint: "Waves your team has asked for. Our team confirms the dates when it approves a request.",
      /** the figures under the greeting */
      facts: { booked: "Waves booked", questions: "Questions" },
    },
    card: {
      questions: "Questions: {count}",
      yours: "Added by you: {count}",
      total: "Team total: {price}",
      /** over the team total, as a figure */
      totalLabel: "Team total",
      bookedBy: "Booked by {name}",
      daysLeft: "Days left to send questions: {count}",
      lastDay: "Last day to send questions",
      open: "Open",
      book: "Book",
      booked: "Booked by your team",
      // a wave the team has booked, on the homepage and in "Book a wave"
      includedLeft: "Questions still included in your price: {count}",
      freeLeft: "Free questions left: {count}",
      extraEach: "Each additional question: {price}",
      // the same two in one short line, on the homepage's small cards
      includedThen: "{count} more included, then {price} each",
      freeThen: "{count} more free, then {price} each",
      addQuestions: "Add questions",
    },
    waves: {
      title: "Book a wave",
      intro:
        "Choose a market. Waves your team has already booked are marked: you can add your questions to them.",
    },
    // "Request a wave": a market the client needs has no wave scheduled.
    // {market} and {month} are the market's and the month's names; {date} a
    // day ("21 January 2027"); {price} and {extra} amounts.
    request: {
      title: "Request a wave",
      body: "The market you need doesn't have a wave this month? You can request a wave.",
      button: "Request a wave",
      intro:
        "Tell us which market you need and when the wave should start. Our team reviews your request and confirms the dates.",
      market: "Market",
      chooseMarket: "Choose a market",
      other: "Another market",
      month: "Month",
      startDate: "Preferred start date",
      startHint: "{date} at the earliest. Our team sets the fieldwork and delivery dates when it approves the wave.",
      // the price box: the market's standard price, shown as soon as a market is chosen
      price: "Price",
      priceNote: "The standard price, per team. Prices exclude VAT.",
      note: "Anything else we should know?",
      noteHint: "For example, how many questions you plan to send.",
      noteOther: "Which market? Please write its name here.",
      submit: "Send request",
      sent: "Request sent. It now waits for our team's approval.",
      yours: "Your team's requests",
      line: "{market}, {month}",
      lineFrom: "{market}, from {date}",
      by: "Requested by {name} on {date}",
      // where a request stands
      waiting: "Pending approval",
      approved: "Approved",
      declined: "Not scheduled",
      done: "Answered",
      withdrawn: "Withdrawn",
      // on the dashboard
      start: "Requested start: {date}",
      quote: "{price} for the first {count} questions, then {extra} each (excl. VAT)",
      // the Main Frame team's message with its answer
      reply: "Our team's reply",
      // the one who asked can withdraw a request while it waits
      withdraw: "Withdraw",
      withdrawTitle: "Withdraw this request?",
      withdrawBody: "Our team will see that you no longer need this wave. You can send a new request at any time.",
      withdrawConfirm: "Withdraw request",
      keep: "Keep it",
      withdrawnToast: "Request withdrawn.",
    },
    wave: {
      back: "All waves",
      sample: "{count} interviews, nationally representative",
      pricing: "Pricing",
      base: "First {count} questions",
      extra: "Each additional question",
      freeNote: "This wave is free of charge.",
      limit: "Questions per team, at most: {count}",
      perTeam:
        "Prices are per team: when a colleague adds questions, the base price is not charged again.",
      language: "Language of the questions",
      languageBody:
        "Fieldwork in {country} is done in {language}. Please send your questions in {language}.",
      notes: "Notes from Main Frame",
      notBookable: "Booking for this wave has closed.",
    },
    book: {
      title: "Book this wave",
      intro:
        "Write your questions to book your team's place. You and your colleagues can add or change questions until {date}.",
      addAnother: "Add another question",
      removeDraft: "Remove question {n}",
      reference: "Your reference or PO number",
      summary: "Your team's price",
      sumBase: "Base price · first {count} questions",
      sumExtra: "Additional questions · {count} × {price}",
      sumTotal: "Total",
      agree:
        "By booking, your company agrees to be invoiced the total shown above. Questions added later are added to the invoice.",
      confirm: "Confirm booking",
    },
    question: {
      n: "Question {n}",
      text: "Question wording, in {language}",
      answers: "Answer options",
      answersHint: "One per line. Leave empty for an open-ended question.",
      instructions: "Question type / instructions (single choice, multiple choice, etc.)",
      instructionsHint:
        "For example: single choice; multiple choice, up to 3 answers; open-ended; a scale from 1 to 10.",
      languageConfirm: "I confirm that the questions are written in {language}.",
      by: "Added by {name} on {date}",
      edited: "edited on {date}",
      included: "Included in base price",
      plus: "+ {price}",
      free: "Free of charge",
      openEnded: "Open-ended question",
      edit: "Edit",
      remove: "Remove",
      save: "Save changes",
      removeTitle: "Remove this question?",
      removeBody: "Your team's total is recalculated. This cannot be undone.",
    },
    booked: {
      title: "Questions in this wave",
      status: "Booked by {name} on {date}",
      reference: "Reference: {reference}",
      add: "Add a question",
      addCost: "Adding this question raises your team's total by {price}.",
      addIncluded: "This question is covered by your team's base price.",
      addFree: "This question is free of charge.",
      addSubmit: "Add question",
      full: "Your team has reached this wave's limit. Questions per team, at most: {count}",
      closed: "Questions closed on {date}. If something needs to change, please contact us.",
      cancel: "Cancel booking",
      cancelTitle: "Cancel this booking?",
      cancelBody:
        "All of your team's questions in this wave are removed, including those of your colleagues.",
      cancelConfirm: "Yes, cancel booking",
      keep: "Keep booking",
      cancelBy: "Only {name}, who made the booking, can cancel it.",
    },
    activity: {
      title: "Activity",
      booked: "{name} booked this wave",
      cancelled: "{name} cancelled the booking",
      added: "{name} added question {n}",
      updated: "{name} edited question {n}",
      removed: "{name} removed question {n}",
    },
    account: {
      title: "Account",
      details: "Your details",
      firstName: "First name",
      lastName: "Last name",
      email: "Email address",
      emailHint: "To change your email address, please contact us.",
      language: "Language of the emails we send you",
      weekly: "Email me the upcoming waves every Monday",
      weeklyHint: "The waves open for booking this month and next.",
      save: "Save",
      saved: "Your details have been saved.",
      company: "Company",
      companyName: "Company name",
      vat: "VAT / Tax ID",
      password: "Change password",
      current: "Current password",
      next: "New password",
      hint: "At least 10 characters.",
      change: "Change password",
      changed: "Your password has been changed.",
    },
    done: {
      booked: "Booking confirmed.",
      added: "Question added.",
      updated: "Question updated.",
      removed: "Question removed.",
      cancelled: "Booking cancelled.",
    },
  },

  // Messages for the error codes the platform returns, and for wrong fields.
  errors: {
    network: "We could not reach the server. Check your connection and try again.",
    unknown: "Something went wrong. Please try again.",
    invalid: "Please check the highlighted fields.",
    credentials: "The email address or password is not correct.",
    rateLimited: "Too many attempts. Please wait a few minutes and try again.",
    session: "Your session has ended. Please log in again.",
    forbidden: "You do not have permission to do this.",
    notFound: "This no longer exists.",
    tokenInvalid: "This link is no longer valid.",
    alreadyBooked:
      "A colleague has just booked this wave. You can add your questions to their booking.",
    notBooked: "This booking no longer exists.",
    closed: "Questions for this wave are closed.",
    maxQuestions: "Your team has reached this wave's limit of questions.",
    lastQuestion: "A booking needs at least one question. Cancel the booking instead.",
    notYours: "Only the person who added a question can change it.",
    handled: "Our team has already answered this request. Reload the page to see the answer.",
    passwordWrong: "The current password is not correct.",
    field: {
      required: "This field is required.",
      tooShort: "This is too short.",
      tooLong: "This is too long.",
      email: "Enter a valid email address, like name@company.com.",
      passwordShort: "Use at least 10 characters.",
      passwordMismatch: "The two passwords do not match.",
      date: "Enter a valid date.",
      tooEarly: "Choose a later date.",
      tooLate: "Choose an earlier date.",
      confirm: "Please confirm this to continue.",
    },
  },

  // Emails to clients, in their language. Each paragraph is one string.
  emails: {
    greeting: "Hello {name},",
    signature: "The Main Frame team",
    // the designed (HTML) emails: each email's link is a button with this label
    buttons: {
      existingAccount: "Log in",
      invite: "Activate your account",
      reset: "Choose a new password",
      booked: "Open your booking",
      meetingCancelled: "Choose another time",
      teamBooked: "Open the wave",
      cancelledByTeam: "Open the wave",
      teamCancelled: "Open the wave",
      waveCancelled: "Open the wave",
      waveChanged: "Open the wave",
      waveRequestDone: "Book a wave",
    },
    copyLink: "If the button does not work, copy this link into your browser:",
    requestReceived: {
      subject: "We received your access request",
      body: [
        "Thank you for requesting access to the Main Frame omnibus platform for {company}.",
        "Our team will review your details and email you once your account is ready.",
      ],
    },
    existingAccount: {
      subject: "You already have a Main Frame account",
      body: [
        "Access to the Main Frame omnibus platform was requested with this email address, which already has an account.",
        "You can log in here: {link}",
        "If you forgot your password, you can choose a new one from the login page.",
      ],
    },
    invite: {
      subject: "Your Main Frame account is ready",
      body: [
        "Your access to the Main Frame omnibus platform has been set up.",
        "Choose your password to activate your account: {link}",
        "This link is valid for {days} days and can be used once.",
      ],
    },
    reset: {
      subject: "Choose a new Main Frame password",
      body: [
        "We received a request to reset the password of your account.",
        "Choose a new password: {link}",
        "This link is valid for 2 hours and can be used once. If you did not ask for it, you can ignore this email.",
      ],
    },
    declined: {
      subject: "Your Main Frame access request",
      body: [
        "Thank you for your interest in the Main Frame omnibus platform.",
        "We are not able to set up an account for {company} at the moment.",
      ],
    },
    booked: {
      subject: "Booking confirmed: {country}, {month}",
      body: [
        "Your booking of the omnibus wave in {country} is confirmed.",
        "Questions: {count}\nTeam total: {price} excl. VAT",
        "Your team can add or change questions until {date}: {link}",
      ],
    },
    meetingReceived: {
      subject: "We received your meeting request",
      body: [
        "Thank you for asking to meet the Main Frame team.",
        "We will reply by email to agree a time that suits you.",
      ],
    },
    meetingBooked: {
      subject: "Your meeting with Main Frame: {when}",
      body: [
        "Your meeting with the Main Frame team is booked for {when}.",
        "{how}",
        "If you need another time, simply reply to this email.",
      ],
    },
    meetingCancelled: {
      subject: "Your meeting with Main Frame has been cancelled",
      body: [
        "Unfortunately we have had to cancel your meeting on {when}.",
        "Please choose another time here: {link}",
      ],
    },
    teamBooked: {
      subject: "{actor} booked {country}, {month}",
      body: [
        "Your colleague {actor} booked the omnibus wave in {country} for your team.",
        "Questions: {count}\nTeam total: {price} excl. VAT",
        "You can see the questions and add your own until {date}: {link}",
      ],
    },
    // Every Monday at 10:00: the waves open for booking this month and next.
    // {months} is "December 2026 – January 2027"; {waves} is the list (one
    // block per month, filled in by the code). The two lines with a link
    // become buttons labelled with their first words, so keep those short.
    weekly: {
      subject: "Omnibus waves open for booking: {months}",
      body: [
        "These omnibus waves are open for booking this month and next.",
        "{waves}",
        "Book a wave: {link}",
        "Is the market you need not in the list? You can ask us for a wave there.",
        "Request a wave: {requestLink}",
        "You receive this email every Monday. You can turn it off on the Account page of your portal.",
      ],
      // instead of the list, when no wave is open
      none: "No waves are open for booking this month or next yet.",
    },
    // the team has answered the client's "Request a wave". {request} is
    // "Spain, March 2027"; {status} is `open` below when a wave in that market
    // can be booked, and is left out otherwise; {note} is the team's message.
    waveRequestDone: {
      subject: "Your wave request: {request}",
      body: [
        "Our team has answered your request for an omnibus wave: {request}.",
        "{status}",
        "{note}",
        "Book a wave: {link}",
        "If you have any questions, simply reply to this email.",
      ],
      open: "Good news: a wave in {country} is open for booking, with fieldwork in {month}.",
    },
    // the Main Frame team cancelled the team's booking; {note} is the admin's message, if any
    cancelledByTeam: {
      subject: "Booking cancelled: {country}, {month}",
      body: [
        "The Main Frame team has cancelled your team’s booking of the omnibus wave in {country}. Its questions have been withdrawn.",
        "{note}",
        "See the wave in your portal: {link}",
        "If you have any questions about this, simply reply to this email.",
      ],
    },
    // someone in the team cancelled its booking; everyone in the team is told
    teamCancelled: {
      subject: "Booking cancelled: {country}, {month}",
      body: [
        "{actor} cancelled your team’s booking of the omnibus wave in {country}. Its questions have been withdrawn.",
        "Your team can book the wave again while it is open: {link}",
      ],
    },
    // the Main Frame team called a booked wave off
    waveCancelled: {
      subject: "Wave cancelled: {country}, {month}",
      body: [
        "The omnibus wave in {country} has been cancelled, so your team’s booking will not go ahead.",
        "See the wave in your portal: {link}",
        "If you have any questions about this, simply reply to this email.",
      ],
    },
    // the dates of a booked wave moved
    waveChanged: {
      subject: "New dates: {country}, {month}",
      body: [
        "The dates of the omnibus wave in {country} that your team booked have changed.",
        "Questions due: {due}\nFieldwork: {fieldwork}\nResults: {delivery}",
        "See the wave in your portal: {link}",
      ],
    },
  },
};

export type PlatformDictionary = typeof platformEn;
