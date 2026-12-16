import type { PlatformDictionary } from "./en.platform";

// French, formal address (vous). No-break spaces (U+00A0) are real characters here, as in fr.ts.
export const platformFr: PlatformDictionary = {
  common: {
    loading: "Chargement…",
    retry: "Réessayer",
    cancel: "Annuler",
    close: "Fermer",
    optional: "facultatif",
  },

  account: {
    portal: "Mes réservations",
    admin: "Admin",
    logout: "Déconnexion",
  },

  meeting: {
    metaTitle: "Prendre rendez-vous — mainframe",
    metaDescription:
      "Prenez rendez-vous avec l’équipe mainframe pour parler de vos études consommateurs et de l’omnibus.",
    eyebrow: "Prendre rendez-vous",
    title: "Parlons de",
    accent: "votre étude.",
    intro:
      "Choisissez un créneau qui vous convient et dites-nous de quoi vous souhaitez parler. Vous recevez une confirmation immédiatement.",
    nextTitle: "La suite",
    next: [
      { title: "Vous choisissez un créneau", body: "Sélectionnez un jour et une heure libres dans notre calendrier." },
      { title: "Nous confirmons par e-mail", body: "Vous recevez les détails immédiatement." },
      { title: "Nous échangeons", body: "Un appel vidéo ou téléphonique avec notre équipe au sujet de votre étude." },
    ],
    formTitle: "Votre rendez-vous",
    fields: {
      slot: "Choisissez un jour et une heure",
      phone: "Numéro de téléphone",
      format: "Comment souhaitez-vous échanger ?",
      video: "Appel vidéo",
      call: "Appel téléphonique",
      times: "Quand êtes-vous disponible ?",
      topic: "De quoi souhaitez-vous parler ?",
    },
    zoneNote: "Les horaires sont indiqués en heure d’Europe centrale.",
    previousMonth: "Mois précédent",
    nextMonth: "Mois suivant",
    chooseDay: "Choisissez un jour pour voir ses créneaux libres.",
    timesOn: "Créneaux libres le {date}",
    noSlots:
      "Aucun créneau ne peut être réservé en ligne pour le moment. Indiquez-nous vos disponibilités et nous vous répondrons par e-mail.",
    chosen: "Votre rendez-vous : {when}",
    phonePlaceholder: "+33 1 23 45 67 89",
    phoneHint: "Nécessaire pour un appel téléphonique.",
    timesHint: "Par exemple : mardi ou jeudi après-midi.",
    topicHint: "Marchés, sujets, calendrier : tout ce qui nous aide à préparer l’échange.",
    errors: {
      phoneRequired: "Indiquez un numéro de téléphone pour l’appel.",
      phoneInvalid: "Utilisez uniquement des chiffres, des espaces et + ( ) -.",
      slotRequired: "Choisissez un jour et une heure pour le rendez-vous.",
      slotTaken: "Ce créneau vient d’être réservé. Veuillez en choisir un autre.",
    },
    submit: "Réserver le rendez-vous",
    submitRequest: "Envoyer la demande",
    howVideo: "Nous vous enverrons par e-mail le lien pour rejoindre l’appel avant le rendez-vous.",
    howPhone: "Nous vous appellerons au {phone}.",
    calendarTitle: "Rendez-vous avec mainframe",
    openExternal: "Ouvrir le calendrier dans un nouvel onglet",
    booked: {
      title: "Rendez-vous réservé",
      body: "Merci, {name}. Votre rendez-vous est fixé au {when}. Nous avons envoyé les détails à {email}.",
      addToCalendar: "Ajouter au calendrier",
    },
    success: {
      title: "Demande envoyée",
      body: "Merci, {name}. Nous écrirons à {email} pour convenir d’un créneau.",
      home: "Retour à l’accueil",
      again: "Réserver un autre rendez-vous",
    },
  },

  calendar: {
    view: "Affichage",
    list: "Liste",
    calendar: "Calendrier",
    previous: "Mois précédent",
    next: "Mois suivant",
    legend: {
      due: "Date limite des questions",
      start: "Début du terrain",
      end: "Fin du terrain",
      delivery: "Résultats",
    },
    status: {
      booked: "Réservée par votre équipe",
      open: "Ouverte à la réservation",
      results: "Résultats disponibles",
      past: "Clôturée, non réservée",
    },
    free: "gratuite",
    closed: "Réservations closes",
    noDates: "Aucune date de vague ce mois-ci.",
    addToCalendar: "Ajouter au calendrier",
  },

  price: {
    from: "À partir de {price} pour {count} questions",
    free: "Sans frais",
    freeFor: "Sans frais · les {count} premières questions",
    exVat: "HT",
  },

  timings: {
    title: "Dates clés",
    questionsDue: "Date limite de réception des questions",
    fieldworkStart: "Début du terrain",
    fieldworkEnd: "Fin du terrain",
    delivery: "Livraison des données et des tableaux croisés",
  },

  phases: {
    open: "Réservation ouverte",
    closed: "Questions clôturées",
    field: "Terrain en cours",
    processing: "Traitement des données",
    delivered: "Résultats livrés",
  },

  bookPrompt: {
    title: "Connectez-vous pour réserver",
    body: "La réservation est ouverte aux clients inscrits. Connectez-vous pour réserver cette vague ({country}, {month}) ou demandez un accès si vous n’avez pas encore de compte.",
    login: "Se connecter",
    request: "Demander un accès",
  },

  wavesLive: {
    deadline: "Questions jusqu’au {date}",
    empty: "De nouvelles vagues sont en cours de planification. Revenez bientôt.",
  },

  schedule: {
    metaTitle: "Calendrier omnibus — mainframe",
    metaDescription:
      "Toutes les prochaines vagues omnibus mainframe par marché, avec leurs dates limites, leurs dates de terrain et leur prix.",
    eyebrow: "Calendrier omnibus",
    title: "Toutes les prochaines vagues,",
    accent: "marché par marché.",
    intro:
      "Chaque vague est menée sur un seul marché, avec 1 000 interviews représentatives au niveau national. Les questions sont à envoyer dans la langue du terrain, au plus tard à la date indiquée.",
    market: "Marché",
    allMarkets: "Tous les marchés",
    type: "Type de vague",
    allTypes: "Tous les types",
    shown: "Vagues affichées : {count}",
    empty: "Aucune vague ne correspond à ces filtres.",
    clear: "Effacer les filtres",
    closed: "Réservation clôturée",
    language: "Questions en {language}",
  },

  password: {
    metaTitle: "Mot de passe — mainframe",
    metaDescription: "Choisissez ou réinitialisez le mot de passe de votre compte omnibus mainframe.",
    eyebrow: "Mot de passe",
    forgot: {
      title: "Mot de passe",
      accent: "oublié ?",
      intro:
        "Saisissez l’adresse e-mail de votre compte et nous vous enverrons un lien pour choisir un nouveau mot de passe.",
      formTitle: "Réinitialisez votre mot de passe",
      submit: "Envoyer le lien de réinitialisation",
      sentTitle: "Consultez votre boîte de réception",
      sentBody:
        "Si un compte est associé à {email}, un lien pour choisir un nouveau mot de passe vient de vous être envoyé. Ce lien est valable 2 heures.",
      back: "Retour à la connexion",
    },
    set: {
      title: "Choisissez votre",
      accent: "mot de passe.",
      introInvite: "Bienvenue, {name}. Choisissez un mot de passe pour activer votre compte.",
      introReset: "Choisissez un nouveau mot de passe pour {email}.",
      intro: "Choisissez le mot de passe avec lequel vous vous connecterez.",
      formTitle: "Définissez votre mot de passe",
      password: "Nouveau mot de passe",
      repeat: "Confirmer le mot de passe",
      hint: "Au moins 10 caractères.",
      submit: "Enregistrer et se connecter",
      checking: "Vérification de votre lien…",
      invalidTitle: "Ce lien n’est plus valide",
      invalidBody:
        "Un lien ne peut être utilisé qu’une seule fois et expire au bout d’un certain temps. Demandez-en un nouveau ci-dessous.",
      newLink: "Recevoir un nouveau lien",
    },
    asideTitle: "Bon à savoir",
    aside: [
      "Les comptes sont créés par notre équipe une fois votre demande d’accès approuvée.",
      "Un lien reçu dans nos e-mails ne peut être utilisé qu’une seule fois.",
      "Votre mot de passe est stocké sous forme chiffrée : personne chez mainframe ne peut le lire.",
    ],
  },

  portal: {
    metaTitle: "Espace client — mainframe",
    metaDescription:
      "Réservez des vagues omnibus, envoyez vos questions et suivez les réservations de votre équipe.",
    nav: {
      overview: "Vue d’ensemble",
      waves: "Réserver une vague",
      account: "Compte",
    },
    menu: "Menu du compte",
    adminNotice:
      "Vous utilisez un compte admin mainframe. Les vagues se réservent depuis les comptes clients.",
    adminLink: "Ouvrir le tableau de bord admin",
    overview: {
      hello: "Bonjour {name}",
      intro:
        "Retrouvez ici les vagues réservées par {company} et celles qui sont ouvertes à la réservation.",
      bookings: "Les réservations de votre équipe",
      noBookings: "Votre équipe n’a pas encore réservé de vague.",
      noBookingsHint: "Choisissez une vague ci-dessous pour envoyer vos premières questions.",
      open: "Vagues ouvertes à la réservation",
      noOpen:
        "Aucune vague n’est ouverte à la réservation pour le moment. De nouvelles vagues sont ajoutées régulièrement.",
      all: "Voir toutes les vagues",
      team: "Votre équipe",
      teamHint:
        "Tous les membres de votre équipe voient les mêmes réservations et peuvent y ajouter des questions.",
      you: "vous",
      invited: "invitation envoyée",
      facts: { booked: "Vagues réservées", questions: "Questions" },
    },
    card: {
      questions: "Questions : {count}",
      yours: "Ajoutées par vous : {count}",
      total: "Total de l’équipe : {price}",
      totalLabel: "Total de l’équipe",
      bookedBy: "Réservée par {name}",
      daysLeft: "Jours restants pour envoyer vos questions : {count}",
      lastDay: "Dernier jour pour envoyer vos questions",
      open: "Ouvrir",
      book: "Réserver",
      booked: "Réservée par votre équipe",
    },
    waves: {
      title: "Réserver une vague",
      intro:
        "Choisissez un marché. Les vagues déjà réservées par votre équipe sont signalées : vous pouvez y ajouter vos questions.",
    },
    wave: {
      back: "Toutes les vagues",
      sample: "{count} interviews représentatives au niveau national",
      pricing: "Tarifs",
      base: "Les {count} premières questions",
      extra: "Chaque question supplémentaire",
      freeNote: "Cette vague est gratuite.",
      limit: "Nombre maximal de questions par équipe : {count}",
      perTeam:
        "Les prix s’entendent par équipe : lorsqu’un membre de votre équipe ajoute des questions, le prix de base n’est pas facturé une seconde fois.",
      language: "Langue des questions",
      languageBody:
        "Pour ce marché ({country}), le terrain est réalisé en {language}. Merci d’envoyer vos questions en {language}.",
      notes: "Remarques de mainframe",
      notBookable: "La réservation de cette vague est clôturée.",
    },
    book: {
      title: "Réserver cette vague",
      intro:
        "Rédigez vos questions pour réserver la place de votre équipe. Vous et vos collègues pouvez ajouter ou modifier des questions jusqu’au {date}.",
      addAnother: "Ajouter une autre question",
      removeDraft: "Supprimer la question {n}",
      reference: "Votre référence ou numéro de bon de commande",
      summary: "Prix pour votre équipe",
      sumBase: "Prix de base · {count} premières questions",
      sumExtra: "Questions supplémentaires · {count} × {price}",
      sumTotal: "Total",
      agree:
        "En réservant, votre entreprise accepte que le total indiqué ci-dessus lui soit facturé. Les questions ajoutées ultérieurement s’ajoutent à la facture.",
      confirm: "Confirmer la réservation",
    },
    question: {
      n: "Question {n}",
      text: "Libellé de la question, en {language}",
      answers: "Options de réponse",
      answersHint: "Une par ligne. Laissez vide pour une question ouverte.",
      english: "Version anglaise",
      englishHint:
        "Elle aide notre équipe à vérifier la question. Elle n’est pas utilisée sur le terrain.",
      languageConfirm: "Je confirme que les questions sont rédigées en {language}.",
      by: "Ajoutée par {name} le {date}",
      edited: "modifiée le {date}",
      included: "Incluse dans le prix de base",
      plus: "+ {price}",
      free: "Gratuite",
      openEnded: "Question ouverte",
      edit: "Modifier",
      remove: "Supprimer",
      save: "Enregistrer les modifications",
      removeTitle: "Supprimer cette question ?",
      removeBody: "Le total de votre équipe sera recalculé. Cette action est irréversible.",
    },
    booked: {
      title: "Questions de cette vague",
      status: "Réservée par {name} le {date}",
      reference: "Référence : {reference}",
      add: "Ajouter une question",
      addCost: "L’ajout de cette question augmente le total de votre équipe de {price}.",
      addIncluded: "Cette question est comprise dans le prix de base de votre équipe.",
      addFree: "Cette question est gratuite.",
      addSubmit: "Ajouter la question",
      full: "Votre équipe a atteint la limite de cette vague. Nombre maximal de questions par équipe : {count}",
      closed:
        "Les questions sont clôturées depuis le {date}. Pour toute modification, veuillez nous contacter.",
      cancel: "Annuler la réservation",
      cancelTitle: "Annuler cette réservation ?",
      cancelBody:
        "Toutes les questions de votre équipe pour cette vague seront supprimées, y compris celles de vos collègues.",
      cancelConfirm: "Oui, annuler la réservation",
      keep: "Conserver la réservation",
      cancelBy: "Cette réservation ne peut être annulée que par {name}, qui l’a effectuée.",
    },
    activity: {
      title: "Activité",
      booked: "{name} a réservé cette vague",
      cancelled: "{name} a annulé la réservation",
      added: "{name} a ajouté la question {n}",
      updated: "{name} a modifié la question {n}",
      removed: "{name} a supprimé la question {n}",
    },
    account: {
      title: "Compte",
      details: "Vos coordonnées",
      firstName: "Prénom",
      lastName: "Nom",
      email: "Adresse e-mail",
      emailHint: "Pour modifier votre adresse e-mail, veuillez nous contacter.",
      language: "Langue des e-mails que nous vous envoyons",
      save: "Enregistrer",
      saved: "Vos coordonnées ont été enregistrées.",
      company: "Entreprise",
      companyName: "Nom de l’entreprise",
      vat: "N° de TVA / identifiant fiscal",
      password: "Modifier le mot de passe",
      current: "Mot de passe actuel",
      next: "Nouveau mot de passe",
      hint: "Au moins 10 caractères.",
      change: "Modifier le mot de passe",
      changed: "Votre mot de passe a été modifié.",
    },
    done: {
      booked: "Réservation confirmée.",
      added: "Question ajoutée.",
      updated: "Question modifiée.",
      removed: "Question supprimée.",
      cancelled: "Réservation annulée.",
    },
  },

  errors: {
    network: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.",
    unknown: "Une erreur s’est produite. Veuillez réessayer.",
    invalid: "Veuillez vérifier les champs signalés.",
    credentials: "Adresse e-mail ou mot de passe incorrect.",
    rateLimited: "Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer.",
    session: "Votre session a expiré. Veuillez vous reconnecter.",
    forbidden: "Vous n’avez pas l’autorisation d’effectuer cette action.",
    notFound: "Cet élément n’existe plus.",
    tokenInvalid: "Ce lien n’est plus valide.",
    alreadyBooked:
      "Un membre de votre équipe vient de réserver cette vague. Vous pouvez ajouter vos questions à sa réservation.",
    notBooked: "Cette réservation n’existe plus.",
    closed: "Les questions pour cette vague sont clôturées.",
    maxQuestions: "Votre équipe a atteint le nombre maximal de questions pour cette vague.",
    lastQuestion: "Une réservation doit comporter au moins une question. Annulez plutôt la réservation.",
    notYours: "Seule la personne qui a ajouté une question peut la modifier.",
    passwordWrong: "Le mot de passe actuel est incorrect.",
    field: {
      required: "Ce champ est obligatoire.",
      tooShort: "Cette saisie est trop courte.",
      tooLong: "Cette saisie est trop longue.",
      email: "Saisissez une adresse e-mail valide, par exemple prenom.nom@entreprise.fr.",
      passwordShort: "Utilisez au moins 10 caractères.",
      passwordMismatch: "Les deux mots de passe ne correspondent pas.",
      confirm: "Veuillez confirmer ce point pour continuer.",
    },
  },

  emails: {
    greeting: "Bonjour {name},",
    signature: "L’équipe mainframe",
    buttons: {
      existingAccount: "Se connecter",
      invite: "Activer votre compte",
      reset: "Choisir un nouveau mot de passe",
      booked: "Ouvrir votre réservation",
      meetingCancelled: "Choisir un autre créneau",
      teamBooked: "Ouvrir la vague",
      cancelledByTeam: "Ouvrir la vague",
      teamCancelled: "Ouvrir la vague",
      waveCancelled: "Ouvrir la vague",
      waveChanged: "Ouvrir la vague",
    },
    copyLink: "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
    requestReceived: {
      subject: "Nous avons bien reçu votre demande d’accès",
      body: [
        "Merci d’avoir demandé un accès à la plateforme omnibus mainframe pour {company}.",
        "Notre équipe va examiner vos informations et vous écrira par e-mail dès que votre compte sera prêt.",
      ],
    },
    existingAccount: {
      subject: "Vous avez déjà un compte mainframe",
      body: [
        "Un accès à la plateforme omnibus mainframe a été demandé avec cette adresse e-mail, qui dispose déjà d’un compte.",
        "Vous pouvez vous connecter ici : {link}",
        "Si vous avez oublié votre mot de passe, vous pouvez en choisir un nouveau depuis la page de connexion.",
      ],
    },
    invite: {
      subject: "Votre compte mainframe est prêt",
      body: [
        "Votre accès à la plateforme omnibus mainframe a été créé.",
        "Choisissez votre mot de passe pour activer votre compte : {link}",
        "Ce lien est valable {days} jours et ne peut être utilisé qu’une seule fois.",
      ],
    },
    reset: {
      subject: "Choisissez un nouveau mot de passe mainframe",
      body: [
        "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte.",
        "Choisissez un nouveau mot de passe : {link}",
        "Ce lien est valable 2 heures et ne peut être utilisé qu’une seule fois. Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet e-mail.",
      ],
    },
    declined: {
      subject: "Votre demande d’accès à mainframe",
      body: [
        "Merci de l’intérêt que vous portez à la plateforme omnibus mainframe.",
        "Nous ne pouvons actuellement pas créer de compte pour {company}.",
      ],
    },
    booked: {
      subject: "Réservation confirmée : {country}, {month}",
      body: [
        "Votre réservation de la vague omnibus ({country}) est confirmée.",
        "Questions : {count}\nTotal de l’équipe : {price} HT",
        "Votre équipe peut ajouter ou modifier des questions jusqu’au {date} : {link}",
      ],
    },
    meetingReceived: {
      subject: "Nous avons bien reçu votre demande de rendez-vous",
      body: [
        "Merci d’avoir demandé un rendez-vous avec l’équipe mainframe.",
        "Nous vous répondrons par e-mail pour convenir d’un créneau qui vous convient.",
      ],
    },
    meetingBooked: {
      subject: "Votre rendez-vous avec mainframe : {when}",
      body: [
        "Votre rendez-vous avec l’équipe mainframe est confirmé : {when}.",
        "{how}",
        "Si vous souhaitez un autre créneau, répondez simplement à cet e-mail.",
      ],
    },
    meetingCancelled: {
      subject: "Votre rendez-vous avec mainframe est annulé",
      body: [
        "Nous avons malheureusement dû annuler votre rendez-vous du {when}.",
        "Choisissez un autre créneau ici : {link}",
      ],
    },
    teamBooked: {
      subject: "{actor} a réservé : {country}, {month}",
      body: [
        "Votre collègue {actor} a réservé la vague omnibus ({country}) pour votre équipe.",
        "Vous pouvez consulter les questions et ajouter les vôtres jusqu’au {date} : {link}",
      ],
    },
    cancelledByTeam: {
      subject: "Réservation annulée : {country}, {month}",
      body: [
        "L’équipe mainframe a annulé la réservation de votre équipe pour la vague omnibus ({country}). Ses questions ont été retirées.",
        "{note}",
        "Voir la vague dans votre espace : {link}",
        "Pour toute question, répondez simplement à cet e-mail.",
      ],
    },
    teamCancelled: {
      subject: "Réservation annulée : {country}, {month}",
      body: [
        "{actor} a annulé la réservation de votre équipe pour la vague omnibus ({country}). Ses questions ont été retirées.",
        "Votre équipe peut réserver à nouveau la vague tant qu’elle est ouverte : {link}",
      ],
    },
    waveCancelled: {
      subject: "Vague annulée : {country}, {month}",
      body: [
        "La vague omnibus ({country}) a été annulée : la réservation de votre équipe n’aura donc pas lieu.",
        "Voir la vague dans votre espace : {link}",
        "Pour toute question, répondez simplement à cet e-mail.",
      ],
    },
    waveChanged: {
      subject: "Nouvelles dates : {country}, {month}",
      body: [
        "Les dates de la vague omnibus ({country}) réservée par votre équipe ont changé.",
        "Questions avant le : {due}\nTerrain : {fieldwork}\nRésultats : {delivery}",
        "Voir la vague dans votre espace : {link}",
      ],
    },
  },
};
