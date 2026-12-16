import type { PlatformDictionary } from "./en.platform";

// Italian, informal address (tu). "Wave" is rendered as "rilevazione", as in it.ts.
export const platformIt: PlatformDictionary = {
  common: {
    loading: "Caricamento…",
    retry: "Riprova",
    cancel: "Annulla",
    close: "Chiudi",
    optional: "facoltativo",
  },

  account: {
    portal: "Le mie prenotazioni",
    admin: "Admin",
    logout: "Esci",
  },

  meeting: {
    metaTitle: "Prenota un incontro — mainframe",
    metaDescription:
      "Prenota un incontro con il team mainframe per parlare della tua ricerca sui consumatori e dell’omnibus.",
    eyebrow: "Prenota un incontro",
    title: "Parliamo della",
    accent: "tua ricerca.",
    intro:
      "Scegli l’orario che preferisci e raccontaci di cosa vuoi parlare. Riceverai subito una conferma.",
    nextTitle: "Cosa succede dopo",
    next: [
      { title: "Scegli un orario", body: "Seleziona un giorno e un orario liberi nel nostro calendario." },
      { title: "Confermiamo via e-mail", body: "Ricevi subito tutti i dettagli." },
      { title: "Ci incontriamo", body: "Una videochiamata o una telefonata con il nostro team sulla tua ricerca." },
    ],
    formTitle: "Il tuo incontro",
    fields: {
      slot: "Scegli giorno e orario",
      phone: "Numero di telefono",
      format: "Come preferisci incontrarci?",
      video: "Videochiamata",
      call: "Telefonata",
      times: "Quando sei disponibile?",
      topic: "Di cosa vorresti parlare?",
    },
    zoneNote: "Gli orari sono nell’ora dell’Europa centrale.",
    previousMonth: "Mese precedente",
    nextMonth: "Mese successivo",
    chooseDay: "Scegli un giorno per vedere gli orari liberi.",
    timesOn: "Orari liberi: {date}",
    noSlots:
      "Al momento non è possibile prenotare online. Dicci quando sei disponibile e ti risponderemo via e-mail.",
    chosen: "Il tuo incontro: {when}",
    phonePlaceholder: "+39 02 1234 5678",
    phoneHint: "Necessario per una telefonata.",
    timesHint: "Ad esempio: martedì o giovedì pomeriggio.",
    topicHint: "Mercati, temi, tempistiche: tutto ciò che ci aiuta a prepararci.",
    errors: {
      phoneRequired: "Inserisci un numero di telefono per la chiamata.",
      phoneInvalid: "Usa solo cifre, spazi e + ( ) -.",
      slotRequired: "Scegli un giorno e un orario per l’incontro.",
      slotTaken: "Questo orario è appena stato prenotato. Scegline un altro.",
    },
    submit: "Prenota l’incontro",
    submitRequest: "Invia la richiesta",
    howVideo: "Prima dell’incontro ti invieremo via e-mail il link per partecipare alla chiamata.",
    howPhone: "Ti chiameremo a questo numero: {phone}.",
    calendarTitle: "Incontro con mainframe",
    openExternal: "Apri il calendario in una nuova scheda",
    booked: {
      title: "Incontro prenotato",
      body: "Grazie, {name}. Il tuo incontro: {when}. Abbiamo inviato i dettagli a {email}.",
      addToCalendar: "Aggiungi al calendario",
    },
    success: {
      title: "Richiesta inviata",
      body: "Grazie, {name}. Scriveremo a {email} per fissare un orario.",
      home: "Torna alla home",
      again: "Prenota un altro incontro",
    },
  },

  calendar: {
    view: "Visualizza",
    list: "Elenco",
    calendar: "Calendario",
    previous: "Mese precedente",
    next: "Mese successivo",
    legend: {
      due: "Scadenza domande",
      start: "Inizio fieldwork",
      end: "Fine fieldwork",
      delivery: "Risultati",
    },
    status: {
      booked: "Prenotata dal tuo team",
      open: "Aperta alle prenotazioni",
      results: "Risultati pronti",
      past: "Chiusa, non prenotata",
    },
    free: "gratuita",
    closed: "Prenotazioni chiuse",
    noDates: "Nessuna data di rilevazione questo mese.",
    addToCalendar: "Aggiungi al calendario",
  },

  price: {
    from: "Da {price} per {count} domande",
    free: "Gratuita",
    freeFor: "Gratuita · le prime {count} domande",
    exVat: "IVA esclusa",
  },

  timings: {
    title: "Tempistiche",
    questionsDue: "Termine per l’invio delle domande",
    fieldworkStart: "Inizio del fieldwork",
    fieldworkEnd: "Fine del fieldwork",
    delivery: "Consegna di dati e tabulazioni",
  },

  phases: {
    open: "Prenotazioni aperte",
    closed: "Domande chiuse",
    field: "Fieldwork in corso",
    processing: "Elaborazione dei dati",
    delivered: "Risultati consegnati",
  },

  bookPrompt: {
    title: "Accedi per prenotare",
    body: "La prenotazione è riservata ai clienti registrati. Accedi per prenotare questa rilevazione ({country}, {month}) oppure richiedi l’accesso se non hai ancora un account.",
    login: "Accedi",
    request: "Richiedi l’accesso",
  },

  wavesLive: {
    deadline: "Scadenza domande: {date}",
    empty: "Stiamo programmando nuove rilevazioni. Torna a trovarci presto.",
  },

  schedule: {
    metaTitle: "Calendario omnibus — mainframe",
    metaDescription:
      "Tutte le prossime rilevazioni omnibus di mainframe per mercato, con scadenze, date del fieldwork e prezzo.",
    eyebrow: "Calendario omnibus",
    title: "Tutte le prossime rilevazioni,",
    accent: "mercato per mercato.",
    intro:
      "Ogni rilevazione si svolge in un solo mercato, con 1.000 interviste rappresentative a livello nazionale. Le domande vanno inviate nella lingua del fieldwork, entro la data indicata.",
    market: "Mercato",
    allMarkets: "Tutti i mercati",
    type: "Tipo di rilevazione",
    allTypes: "Tutti i tipi",
    shown: "Rilevazioni mostrate: {count}",
    empty: "Nessuna rilevazione corrisponde a questi filtri.",
    clear: "Azzera i filtri",
    closed: "Prenotazioni chiuse",
    language: "Domande in {language}",
  },

  password: {
    metaTitle: "Password — mainframe",
    metaDescription: "Scegli o reimposta la password del tuo account omnibus di mainframe.",
    eyebrow: "Password",
    forgot: {
      title: "Password",
      accent: "dimenticata?",
      intro:
        "Inserisci l’indirizzo e-mail del tuo account e ti invieremo un link per scegliere una nuova password.",
      formTitle: "Reimposta la password",
      submit: "Invia il link di reimpostazione",
      sentTitle: "Controlla la tua casella di posta",
      sentBody:
        "Se {email} corrisponde a un account, riceverai a breve un link per scegliere una nuova password. Il link è valido per 2 ore.",
      back: "Torna all’accesso",
    },
    set: {
      title: "Scegli la tua",
      accent: "password.",
      introInvite: "Ti diamo il benvenuto, {name}. Scegli una password per attivare il tuo account.",
      introReset: "Scegli una nuova password per {email}.",
      intro: "Scegli la password con cui accederai.",
      formTitle: "Imposta la tua password",
      password: "Nuova password",
      repeat: "Ripeti la password",
      hint: "Almeno 10 caratteri.",
      submit: "Salva la password e accedi",
      checking: "Verifica del link in corso…",
      invalidTitle: "Questo link non è più valido",
      invalidBody:
        "Un link può essere usato una sola volta e scade dopo un certo tempo. Richiedine uno nuovo qui sotto.",
      newLink: "Inviami un nuovo link",
    },
    asideTitle: "Buono a sapersi",
    aside: [
      "Gli account vengono creati dal nostro team una volta approvata la tua richiesta di accesso.",
      "Ogni link ricevuto nelle nostre e-mail può essere usato una sola volta.",
      "La tua password è conservata in forma cifrata: nessuno in mainframe può leggerla.",
    ],
  },

  portal: {
    metaTitle: "Area clienti — mainframe",
    metaDescription:
      "Prenota le rilevazioni omnibus, invia le tue domande e segui le prenotazioni del tuo team.",
    nav: {
      overview: "Panoramica",
      waves: "Prenota una rilevazione",
      account: "Account",
    },
    menu: "Menu dell’account",
    adminNotice:
      "Hai effettuato l’accesso come admin di mainframe. Le rilevazioni si prenotano dagli account dei clienti.",
    adminLink: "Apri la dashboard admin",
    overview: {
      hello: "Ciao, {name}",
      intro: "Ecco le rilevazioni prenotate da {company} e quelle aperte alle prenotazioni.",
      bookings: "Le prenotazioni del tuo team",
      noBookings: "Il tuo team non ha ancora prenotato nessuna rilevazione.",
      noBookingsHint: "Scegli una rilevazione qui sotto per inviare le tue prime domande.",
      open: "Prenotazioni aperte",
      noOpen:
        "Al momento nessuna rilevazione è aperta alle prenotazioni. Ne aggiungiamo di nuove regolarmente.",
      all: "Vedi tutte le rilevazioni",
      team: "Il tuo team",
      teamHint:
        "Tutti i membri del tuo team vedono le stesse prenotazioni e possono aggiungervi domande.",
      you: "tu",
      invited: "invito inviato",
      facts: { booked: "Rilevazioni prenotate", questions: "Domande" },
    },
    card: {
      questions: "Domande: {count}",
      yours: "Aggiunte da te: {count}",
      total: "Totale del team: {price}",
      totalLabel: "Totale del team",
      bookedBy: "Prenotata da {name}",
      daysLeft: "Giorni rimasti per inviare le domande: {count}",
      lastDay: "Ultimo giorno per inviare le domande",
      open: "Apri",
      book: "Prenota",
      booked: "Prenotata dal tuo team",
    },
    waves: {
      title: "Prenota una rilevazione",
      intro:
        "Scegli un mercato. Le rilevazioni già prenotate dal tuo team sono contrassegnate: puoi aggiungervi le tue domande.",
    },
    wave: {
      back: "Tutte le rilevazioni",
      sample: "{count} interviste rappresentative a livello nazionale",
      pricing: "Prezzi",
      base: "Prime {count} domande",
      extra: "Ogni domanda aggiuntiva",
      freeNote: "Questa rilevazione è gratuita.",
      limit: "Numero massimo di domande per team: {count}",
      perTeam:
        "I prezzi sono per team: quando un membro del tuo team aggiunge domande, il prezzo base non viene addebitato di nuovo.",
      language: "Lingua delle domande",
      languageBody:
        "Per questo mercato ({country}) il fieldwork si svolge in {language}. Invia le tue domande in {language}.",
      notes: "Note di mainframe",
      notBookable: "Le prenotazioni per questa rilevazione sono chiuse.",
    },
    book: {
      title: "Prenota questa rilevazione",
      intro:
        "Scrivi le tue domande per prenotare il posto del tuo team. Tu e i tuoi colleghi potete aggiungere o modificare le domande fino alla scadenza ({date}).",
      addAnother: "Aggiungi un’altra domanda",
      removeDraft: "Rimuovi la domanda {n}",
      reference: "Il tuo riferimento o numero d’ordine",
      summary: "Prezzo per il tuo team",
      sumBase: "Prezzo base · prime {count} domande",
      sumExtra: "Domande aggiuntive · {count} × {price}",
      sumTotal: "Totale",
      agree:
        "Prenotando, la tua azienda accetta che le venga fatturato il totale indicato sopra. Le domande aggiunte in seguito vengono aggiunte alla fattura.",
      confirm: "Conferma la prenotazione",
    },
    question: {
      n: "Domanda {n}",
      text: "Testo della domanda, in {language}",
      answers: "Opzioni di risposta",
      answersHint: "Una per riga. Lascia vuoto per una domanda aperta.",
      english: "Versione inglese",
      englishHint: "Aiuta il nostro team a verificare la domanda. Non viene usata nel fieldwork.",
      languageConfirm: "Confermo che le domande sono scritte in {language}.",
      by: "Aggiunta da {name} in data {date}",
      edited: "modificata in data {date}",
      included: "Inclusa nel prezzo base",
      plus: "+ {price}",
      free: "Gratuita",
      openEnded: "Domanda aperta",
      edit: "Modifica",
      remove: "Rimuovi",
      save: "Salva le modifiche",
      removeTitle: "Rimuovere questa domanda?",
      removeBody: "Il totale del tuo team verrà ricalcolato. L’operazione non può essere annullata.",
    },
    booked: {
      title: "Domande in questa rilevazione",
      status: "Prenotata da {name} in data {date}",
      reference: "Riferimento: {reference}",
      add: "Aggiungi una domanda",
      addCost: "Aggiungendo questa domanda, il totale del tuo team aumenta di {price}.",
      addIncluded: "Questa domanda è inclusa nel prezzo base del tuo team.",
      addFree: "Questa domanda è gratuita.",
      addSubmit: "Aggiungi la domanda",
      full: "Il tuo team ha raggiunto il limite di questa rilevazione. Numero massimo di domande per team: {count}",
      closed: "Le domande sono state chiuse in data {date}. Se devi modificare qualcosa, contattaci.",
      cancel: "Annulla la prenotazione",
      cancelTitle: "Annullare questa prenotazione?",
      cancelBody:
        "Tutte le domande del tuo team in questa rilevazione verranno rimosse, comprese quelle dei tuoi colleghi.",
      cancelConfirm: "Sì, annulla la prenotazione",
      keep: "Mantieni la prenotazione",
      cancelBy: "Solo {name}, che ha effettuato la prenotazione, può annullarla.",
    },
    activity: {
      title: "Attività",
      booked: "{name} ha prenotato questa rilevazione",
      cancelled: "{name} ha annullato la prenotazione",
      added: "{name} ha aggiunto la domanda {n}",
      updated: "{name} ha modificato la domanda {n}",
      removed: "{name} ha rimosso la domanda {n}",
    },
    account: {
      title: "Account",
      details: "I tuoi dati",
      firstName: "Nome",
      lastName: "Cognome",
      email: "Indirizzo e-mail",
      emailHint: "Per cambiare il tuo indirizzo e-mail, contattaci.",
      language: "Lingua delle e-mail che ti inviamo",
      save: "Salva",
      saved: "I tuoi dati sono stati salvati.",
      company: "Azienda",
      companyName: "Nome dell’azienda",
      vat: "Partita IVA / Codice fiscale",
      password: "Cambia password",
      current: "Password attuale",
      next: "Nuova password",
      hint: "Almeno 10 caratteri.",
      change: "Cambia password",
      changed: "La tua password è stata cambiata.",
    },
    done: {
      booked: "Prenotazione confermata.",
      added: "Domanda aggiunta.",
      updated: "Domanda aggiornata.",
      removed: "Domanda rimossa.",
      cancelled: "Prenotazione annullata.",
    },
  },

  errors: {
    network: "Impossibile raggiungere il server. Controlla la connessione e riprova.",
    unknown: "Si è verificato un errore. Riprova.",
    invalid: "Controlla i campi evidenziati.",
    credentials: "Indirizzo e-mail o password non corretti.",
    rateLimited: "Troppi tentativi. Attendi qualche minuto e riprova.",
    session: "La sessione è scaduta. Accedi di nuovo.",
    forbidden: "Non hai i permessi per eseguire questa operazione.",
    notFound: "Questo elemento non esiste più.",
    tokenInvalid: "Questo link non è più valido.",
    alreadyBooked:
      "Un membro del tuo team ha appena prenotato questa rilevazione. Puoi aggiungere le tue domande alla sua prenotazione.",
    notBooked: "Questa prenotazione non esiste più.",
    closed: "Le domande per questa rilevazione sono chiuse.",
    maxQuestions: "Il tuo team ha raggiunto il numero massimo di domande per questa rilevazione.",
    lastQuestion:
      "Una prenotazione deve avere almeno una domanda. In alternativa, annulla la prenotazione.",
    notYours: "Solo chi ha aggiunto una domanda può modificarla.",
    passwordWrong: "La password attuale non è corretta.",
    field: {
      required: "Questo campo è obbligatorio.",
      tooShort: "Il testo è troppo corto.",
      tooLong: "Il testo è troppo lungo.",
      email: "Inserisci un indirizzo e-mail valido, ad esempio nome@azienda.it.",
      passwordShort: "Usa almeno 10 caratteri.",
      passwordMismatch: "Le due password non coincidono.",
      confirm: "Conferma questo punto per continuare.",
    },
  },

  emails: {
    greeting: "Ciao {name},",
    signature: "Il team di mainframe",
    buttons: {
      existingAccount: "Accedi",
      invite: "Attiva il tuo account",
      reset: "Scegli una nuova password",
      booked: "Apri la tua prenotazione",
      meetingCancelled: "Scegli un altro orario",
      teamBooked: "Apri la rilevazione",
      cancelledByTeam: "Apri la rilevazione",
      teamCancelled: "Apri la rilevazione",
      waveCancelled: "Apri la rilevazione",
      waveChanged: "Apri la rilevazione",
    },
    copyLink: "Se il pulsante non funziona, copia questo link nel browser:",
    requestReceived: {
      subject: "Abbiamo ricevuto la tua richiesta di accesso",
      body: [
        "Grazie per aver richiesto l’accesso alla piattaforma omnibus di mainframe per {company}.",
        "Il nostro team esaminerà i tuoi dati e ti scriverà via e-mail non appena il tuo account sarà pronto.",
      ],
    },
    existingAccount: {
      subject: "Hai già un account mainframe",
      body: [
        "È stato richiesto l’accesso alla piattaforma omnibus di mainframe con questo indirizzo e-mail, a cui è già associato un account.",
        "Puoi accedere qui: {link}",
        "Se hai dimenticato la password, puoi sceglierne una nuova dalla pagina di accesso.",
      ],
    },
    invite: {
      subject: "Il tuo account mainframe è pronto",
      body: [
        "Il tuo accesso alla piattaforma omnibus di mainframe è stato creato.",
        "Scegli la tua password per attivare l’account: {link}",
        "Il link è valido per {days} giorni e può essere usato una sola volta.",
      ],
    },
    reset: {
      subject: "Scegli una nuova password per mainframe",
      body: [
        "Abbiamo ricevuto una richiesta di reimpostazione della password del tuo account.",
        "Scegli una nuova password: {link}",
        "Il link è valido per 2 ore e può essere usato una sola volta. Se non l’hai richiesto tu, puoi ignorare questa e-mail.",
      ],
    },
    declined: {
      subject: "La tua richiesta di accesso a mainframe",
      body: [
        "Grazie per l’interesse dimostrato per la piattaforma omnibus di mainframe.",
        "Al momento non ci è possibile creare un account per {company}.",
      ],
    },
    booked: {
      subject: "Prenotazione confermata: {country}, {month}",
      body: [
        "La tua prenotazione della rilevazione omnibus ({country}) è confermata.",
        "Domande: {count}\nTotale del team: {price} IVA esclusa",
        "Il tuo team può aggiungere o modificare le domande fino alla scadenza ({date}): {link}",
      ],
    },
    meetingReceived: {
      subject: "Abbiamo ricevuto la tua richiesta di incontro",
      body: [
        "Grazie per aver chiesto di incontrare il team mainframe.",
        "Ti risponderemo via e-mail per fissare un orario adatto a te.",
      ],
    },
    meetingBooked: {
      subject: "Il tuo incontro con mainframe: {when}",
      body: [
        "Il tuo incontro con il team mainframe è confermato: {when}.",
        "{how}",
        "Se hai bisogno di un altro orario, rispondi semplicemente a questa e-mail.",
      ],
    },
    meetingCancelled: {
      subject: "Il tuo incontro con mainframe è stato annullato",
      body: [
        "Purtroppo abbiamo dovuto annullare il tuo incontro previsto per {when}.",
        "Scegli un altro orario qui: {link}",
      ],
    },
    teamBooked: {
      subject: "{actor} ha prenotato: {country}, {month}",
      body: [
        "{actor} ha prenotato la rilevazione omnibus ({country}) per il tuo team.",
        "Puoi vedere le domande e aggiungere le tue fino alla scadenza ({date}): {link}",
      ],
    },
    cancelledByTeam: {
      subject: "Prenotazione annullata: {country}, {month}",
      body: [
        "Il team mainframe ha annullato la prenotazione del tuo team per la rilevazione omnibus ({country}). Le sue domande sono state ritirate.",
        "{note}",
        "Vedi la rilevazione nel tuo portale: {link}",
        "Per qualsiasi domanda, rispondi semplicemente a questa email.",
      ],
    },
    teamCancelled: {
      subject: "Prenotazione annullata: {country}, {month}",
      body: [
        "{actor} ha annullato la prenotazione del tuo team per la rilevazione omnibus ({country}). Le sue domande sono state ritirate.",
        "Il tuo team può prenotare di nuovo la rilevazione finché è aperta: {link}",
      ],
    },
    waveCancelled: {
      subject: "Rilevazione annullata: {country}, {month}",
      body: [
        "La rilevazione omnibus ({country}) è stata annullata: la prenotazione del tuo team quindi non avrà luogo.",
        "Vedi la rilevazione nel tuo portale: {link}",
        "Per qualsiasi domanda, rispondi semplicemente a questa email.",
      ],
    },
    waveChanged: {
      subject: "Nuove date: {country}, {month}",
      body: [
        "Le date della rilevazione omnibus ({country}) prenotata dal tuo team sono cambiate.",
        "Domande entro: {due}\nFieldwork: {fieldwork}\nRisultati: {delivery}",
        "Vedi la rilevazione nel tuo portale: {link}",
      ],
    },
  },
};
