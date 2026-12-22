import type { Dictionary } from "./en";

// Italian, informal address (tu). "Wave" is rendered as "rilevazione".
export const it: Dictionary = {
  meta: {
    title: "Main Frame — Tu scrivi le domande, noi pensiamo al fieldwork",
    description:
      "Ottieni preziosi insight sui consumatori in più mercati con la piattaforma omnibus di Main Frame. 1.000 interviste rappresentative a livello nazionale per mercato.",
  },
  header: {
    nav: {
      waves: "Rilevazioni",
      how: "Come funziona",
      markets: "Mercati",
      about: "Chi siamo",
    },
    login: "Accedi",
    access: "Richiedi l’accesso",
    cta: "Prenota un incontro",
    home: "Main Frame — home",
    openMenu: "Apri il menu",
    closeMenu: "Chiudi il menu",
    language: "Lingua",
  },
  hero: {
    nextWave: "Prossima rilevazione",
    headline: {
      plain: ["Tu scrivi", "le domande,"],
      accent: ["noi pensiamo al fieldwork."],
    },
    intro:
      "Ottieni preziosi insight sui consumatori in più mercati con la nostra piattaforma omnibus.",
    access: "Richiedi l’accesso",
    meeting: "Prenota un incontro",
    stats: [
      ["{markets} mercati", "in 4 aree"],
      ["1.000 interviste", "per mercato"],
      ["Rappresentatività", "nazionale"],
    ],
    drag: "Trascina il globo per esplorare",
    bookBy: "Prenotabile fino al {date}",
    openTitle: "Prenotazioni aperte",
    openMore: {
      country: "+{n} in un altro paese",
      countries: "+{n} in altri paesi",
      same: "+{n} in più",
    },
    video: {
      watch: "Guarda la presentazione",
      detail: "3 minuti · in inglese",
      title: "Video di presentazione di Hello! Omnibus",
      close: "Chiudi il video",
    },
  },
  waves: {
    title: "Prossime rilevazioni omnibus",
    intro:
      "Partecipa alle nostre prossime rilevazioni per ottenere insight sui consumatori rapidi e affidabili nei tuoi mercati di riferimento. Ogni mese copre un gruppo diverso di paesi: eccone una selezione.",
    schedule: "Vedi il calendario omnibus completo",
    nextWave: "Prossima rilevazione",
    free: "Gratuita",
    standard: "Standard",
    interviews: "1.000 interviste",
    representative: "Rappresentatività nazionale",
    book: "Prenota",
    more: "Altri mercati in {month}",
    moreHint: "Vedi tutte le rilevazioni del mese",
  },
  how: {
    eyebrow: "Come funziona",
    title: "Dalla richiesta all’insight, in sei passi.",
    steps: [
      {
        title: "Richiedi l’accesso",
        body: "Raccontaci di te e della tua azienda. Ci vuole meno di un minuto.",
      },
      {
        title: "Creiamo il tuo account",
        body: "Il nostro team verifica i tuoi dati e ti invia le credenziali via email.",
      },
      {
        title: "Prenota le tue rilevazioni",
        body: "Accedi e scegli i mercati e i mesi che ti servono.",
      },
      {
        title: "Invia le tue domande",
        body: "Inseriscile nel tuo portale prima della scadenza della rilevazione.",
      },
      {
        title: "Al fieldwork pensiamo noi",
        body: "Inseriamo le tue domande nel nostro omnibus, con 1.000 interviste per mercato.",
      },
      {
        title: "Ottieni insight concreti",
        body: "Ricevi in tempi rapidi risultati affidabili e rappresentativi a livello nazionale.",
      },
    ],
    cta: "Richiedi l’accesso",
    haveAccount: "Sei già cliente?",
    login: "Accedi",
  },
  markets: {
    eyebrow: "Mercati",
    title: "Insight sui consumatori",
    accent: "nei mercati chiave.",
    body: "Le nostre rilevazioni omnibus si svolgono in oltre 40 mercati in Europa, nelle Americhe e in Asia-Pacifico. Poni le stesse domande in più paesi per confrontare, monitorare e far emergere differenze significative tra i consumatori.",
    list: "Dove si svolge l’omnibus",
    sample: "n = 1.000",
    areas: {
      label: "Aree",
      europe: "Europa",
      northAmerica: "Nord America",
      southAmerica: "Sud America",
      asiaPacific: "Asia-Pacifico",
      pause: "Metti in pausa il giro delle aree",
      play: "Riprendi il giro delle aree",
    },
  },
  why: {
    eyebrow: "Perché i team scelgono Main Frame",
    title: "Un partner affidabile per la ricerca sui consumatori, in Europa e oltre.",
    reasons: [
      {
        title: "Rapido e flessibile",
        body: "Ottieni insight sui consumatori secondo un calendario omnibus ben definito.",
      },
      {
        title: "Coerente e confrontabile",
        body: "Usa le stesse domande in tutti i mercati per monitorare le differenze reali.",
      },
      {
        title: "Affidabile e rappresentativo",
        body: "1.000 interviste per mercato, con campioni rappresentativi a livello nazionale.",
      },
    ],
  },
  cta: {
    title: "Vuoi lanciare la tua ricerca?",
    body: "Richiedi l’accesso per iniziare a prenotare le rilevazioni, oppure prenota prima un incontro con il nostro team.",
    meeting: "Prenota un incontro",
    access: "Richiedi l’accesso",
    bodyClient:
      "Scegli il tuo prossimo mercato e invia le tue domande, oppure prenota un incontro per parlarne con il nostro team.",
    book: "Prenota una rilevazione",
  },
  register: {
    metaTitle: "Richiedi l’accesso — Main Frame",
    metaDescription:
      "Richiedi l’accesso alla piattaforma omnibus di Main Frame. Parlaci di te e della tua azienda: il nostro team creerà il tuo account.",
    eyebrow: "Richiesta di accesso",
    title: "Accedi alla",
    accent: "piattaforma omnibus.",
    intro:
      "Gli account vengono creati dal nostro team. Parlaci di te e della tua azienda e ti contatteremo per attivare il tuo accesso.",
    nextTitle: "Cosa succede dopo",
    next: [
      { title: "Invii la richiesta", body: "Ci vuole meno di un minuto." },
      { title: "Esaminiamo i tuoi dati", body: "Il nostro team controlla le informazioni fornite." },
      { title: "Creiamo il tuo account", body: "Ricevi le credenziali di accesso via e-mail." },
    ],
    formTitle: "I tuoi dati",
    formHint: "Tutti i campi sono obbligatori.",
    fields: {
      firstName: "Nome",
      lastName: "Cognome",
      company: "Nome dell’azienda",
      email: "Indirizzo e-mail",
      vat: "Partita IVA / Codice fiscale",
    },
    emailPlaceholder: "nome@azienda.it",
    vatPlaceholder: "IT12345678901",
    vatHint:
      "La partita IVA o il codice fiscale dell’azienda, con il prefisso del paese se previsto.",
    errors: {
      firstName: "Inserisci il tuo nome.",
      lastName: "Inserisci il tuo cognome.",
      name: "Usa solo lettere.",
      company: "Inserisci il nome della tua azienda.",
      emailRequired: "Inserisci il tuo indirizzo e-mail.",
      emailInvalid: "Inserisci un indirizzo e-mail valido, ad esempio nome@azienda.it.",
      vatRequired: "Inserisci la partita IVA o il codice fiscale della tua azienda.",
      vatInvalid: "Non sembra una partita IVA o un codice fiscale. Usa solo lettere e numeri.",
      summary: "Controlla i campi evidenziati.",
    },
    submit: "Richiedi l’accesso",
    haveAccount: "Hai già un account?",
    login: "Accedi",
    success: {
      title: "Richiesta ricevuta",
      body: "Grazie, {name}. Esamineremo i dati di {company} e ti scriveremo a {email} non appena il tuo accesso sarà attivo.",
      home: "Torna alla home",
      again: "Invia un’altra richiesta",
    },
  },
  login: {
    metaTitle: "Accedi — Main Frame",
    metaDescription:
      "Accedi alla piattaforma omnibus di Main Frame per prenotare il tuo posto nelle prossime rilevazioni omnibus.",
    eyebrow: "Accesso",
    title: "Bentornati",
    accent: "su Main Frame.",
    intro: "Accedi per prenotare il tuo posto nelle prossime rilevazioni omnibus.",
    formTitle: "Accedi al tuo account",
    fields: {
      email: "Indirizzo e-mail",
      password: "Password",
    },
    emailPlaceholder: "nome@azienda.it",
    showPassword: "Mostra la password",
    hidePassword: "Nascondi la password",
    forgot: "Password dimenticata?",
    remember: "Ricordami",
    errors: {
      emailRequired: "Inserisci il tuo indirizzo e-mail.",
      emailInvalid: "Inserisci un indirizzo e-mail valido, ad esempio nome@azienda.it.",
      passwordRequired: "Inserisci la tua password.",
      summary: "Controlla i campi evidenziati.",
    },
    submit: "Accedi",
    notice: {
      title: "L’accesso non è ancora disponibile",
      body: "I tuoi dati sono nel formato corretto, ma l’accesso non è ancora stato attivato.",
    },
    noAccount: "Non hai ancora un account?",
    noAccountBody:
      "Gli account vengono creati dal nostro team. Richiedi l’accesso e ti contatteremo per attivare il tuo.",
    requestAccess: "Richiedi l’accesso",
  },
  footer: {
    tagline: "La piattaforma omnibus per insight sui consumatori in tutti i mercati.",
    rights: "Tutti i diritti riservati.",
    privacy: "Privacy",
    terms: "Termini",
    top: "Main Frame — torna su",
  },
};
