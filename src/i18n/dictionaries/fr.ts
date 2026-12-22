import type { Dictionary } from "./en";

// French. \u00a0 is a no-break space: before ? ; : inside « », and as the
// thousands separator (the font has no glyph for the narrow one).
export const fr: Dictionary = {
  meta: {
    title: "Main Frame — Vous rédigez les questions, nous réalisons le terrain",
    description:
      "Obtenez de précieux insights consommateurs sur plusieurs marchés grâce à la plateforme omnibus Main Frame. 1 000 interviews représentatives au niveau national par marché.",
  },
  header: {
    nav: {
      waves: "Vagues omnibus",
      how: "Fonctionnement",
      markets: "Marchés",
      about: "À propos",
    },
    login: "Connexion",
    access: "Demander un accès",
    cta: "Prendre rendez-vous",
    home: "Main Frame — accueil",
    openMenu: "Ouvrir le menu",
    closeMenu: "Fermer le menu",
    language: "Langue",
  },
  hero: {
    nextWave: "Prochaine vague",
    headline: {
      plain: ["Vous rédigez", "les questions,"],
      accent: ["nous réalisons le terrain."],
    },
    intro:
      "Obtenez de précieux insights consommateurs sur plusieurs marchés grâce à notre plateforme omnibus.",
    access: "Demander un accès",
    meeting: "Prendre rendez-vous",
    stats: [
      ["{markets} marchés", "dans 4 régions"],
      ["1 000 interviews", "par marché"],
      ["Représentativité", "nationale"],
    ],
    drag: "Faites pivoter le globe",
    bookBy: "Réservable jusqu’au {date}",
    openTitle: "Ouvertes à la réservation",
    openMore: {
      country: "+{n} dans un autre pays",
      countries: "+{n} dans d’autres pays",
      same: "+{n} de plus",
    },
    video: {
      watch: "Voir la présentation",
      detail: "3 minutes · en anglais",
      title: "Vidéo de présentation de Hello! Omnibus",
      close: "Fermer la vidéo",
    },
  },
  waves: {
    title: "Prochaines vagues omnibus",
    intro:
      "Participez à nos prochaines vagues pour obtenir des insights consommateurs rapides et fiables sur vos marchés cibles. Chaque mois couvre un ensemble de pays différent ; en voici une sélection.",
    schedule: "Voir le calendrier omnibus complet",
    nextWave: "Prochaine vague",
    free: "Gratuite",
    standard: "Standard",
    interviews: "1 000 interviews",
    representative: "Représentativité nationale",
    book: "Réserver",
    more: "Plus de marchés en {month}",
    moreHint: "Voir toutes les vagues du mois",
  },
  how: {
    eyebrow: "Comment ça marche",
    title: "De la demande à l’insight, en six étapes.",
    steps: [
      {
        title: "Demandez un accès",
        body: "Présentez-vous, vous et votre entreprise. Cela prend moins d’une minute.",
      },
      {
        title: "Nous créons votre compte",
        body: "Notre équipe vérifie vos informations et vous envoie vos identifiants par e-mail.",
      },
      {
        title: "Réservez vos vagues",
        body: "Connectez-vous et choisissez les marchés et les mois qu’il vous faut.",
      },
      {
        title: "Envoyez vos questions",
        body: "Saisissez-les dans votre espace avant la date limite de la vague.",
      },
      {
        title: "Nous réalisons le terrain",
        body: "Nous intégrons vos questions à notre omnibus, avec 1 000 interviews par marché.",
      },
      {
        title: "Obtenez des insights actionnables",
        body: "Recevez rapidement des résultats fiables et représentatifs au niveau national.",
      },
    ],
    cta: "Demander un accès",
    haveAccount: "Déjà client ?",
    login: "Connexion",
  },
  markets: {
    eyebrow: "Marchés",
    title: "Des insights consommateurs",
    accent: "sur les marchés clés.",
    body: "Nos vagues omnibus sont menées dans plus de 40 marchés en Europe, sur le continent américain et en Asie-Pacifique. Posez les mêmes questions dans plusieurs pays pour comparer, suivre et révéler des différences significatives entre consommateurs.",
    list: "Où se déroule l’omnibus",
    sample: "n = 1 000",
    areas: {
      label: "Zones",
      europe: "Europe",
      northAmerica: "Amérique du Nord",
      southAmerica: "Amérique du Sud",
      asiaPacific: "Asie-Pacifique",
      pause: "Mettre en pause le tour des régions",
      play: "Reprendre le tour des régions",
    },
  },
  why: {
    eyebrow: "Pourquoi les équipes choisissent Main Frame",
    title: "Un partenaire de confiance pour les études consommateurs, en Europe et au-delà.",
    reasons: [
      {
        title: "Rapide et flexible",
        body: "Obtenez des insights consommateurs selon un calendrier omnibus clairement défini.",
      },
      {
        title: "Cohérent et comparable",
        body: "Posez les mêmes questions sur tous les marchés pour suivre les différences réelles.",
      },
      {
        title: "Fiable et représentatif",
        body: "1 000 interviews par marché, sur des échantillons représentatifs au niveau national.",
      },
    ],
  },
  cta: {
    title: "Envie de lancer votre étude ?",
    body: "Demandez un accès pour réserver vos vagues, ou prenez d’abord rendez-vous avec notre équipe.",
    meeting: "Prendre rendez-vous",
    access: "Demander un accès",
    bodyClient:
      "Choisissez votre prochain marché et envoyez vos questions, ou prenez rendez-vous pour en parler avec notre équipe.",
    book: "Réserver une vague",
  },
  register: {
    metaTitle: "Demander un accès — Main Frame",
    metaDescription:
      "Demandez un accès à la plateforme omnibus Main Frame. Présentez-vous, ainsi que votre entreprise, et notre équipe créera votre compte.",
    eyebrow: "Demande d’accès",
    title: "Accédez à",
    accent: "la plateforme omnibus.",
    intro:
      "Les comptes sont créés par notre équipe. Présentez-vous, ainsi que votre entreprise, et nous reviendrons vers vous pour activer votre accès.",
    nextTitle: "Et ensuite",
    next: [
      { title: "Vous envoyez votre demande", body: "Cela prend moins d’une minute." },
      { title: "Nous examinons vos informations", body: "Notre équipe vérifie les informations fournies." },
      { title: "Nous créons votre compte", body: "Vous recevez vos identifiants par e-mail." },
    ],
    formTitle: "Vos coordonnées",
    formHint: "Tous les champs sont obligatoires.",
    fields: {
      firstName: "Prénom",
      lastName: "Nom",
      company: "Nom de l’entreprise",
      email: "Adresse e-mail",
      vat: "N° de TVA / identifiant fiscal",
    },
    emailPlaceholder: "prenom.nom@entreprise.fr",
    vatPlaceholder: "FR12345678901",
    vatHint:
      "Votre numéro de TVA ou identifiant fiscal national, avec le préfixe du pays s’il y en a un.",
    errors: {
      firstName: "Indiquez votre prénom.",
      lastName: "Indiquez votre nom.",
      name: "Utilisez uniquement des lettres.",
      company: "Indiquez le nom de votre entreprise.",
      emailRequired: "Indiquez votre adresse e-mail.",
      emailInvalid: "Saisissez une adresse e-mail valide, par exemple prenom.nom@entreprise.fr.",
      vatRequired: "Indiquez le numéro de TVA ou l’identifiant fiscal de votre entreprise.",
      vatInvalid:
        "Cela ne ressemble pas à un numéro de TVA ou à un identifiant fiscal. Utilisez uniquement des lettres et des chiffres.",
      summary: "Veuillez vérifier les champs signalés.",
    },
    submit: "Demander un accès",
    haveAccount: "Vous avez déjà un compte ?",
    login: "Connexion",
    success: {
      title: "Demande reçue",
      body: "Merci, {name}. Nous allons examiner les informations concernant {company} et nous vous écrirons à {email} dès que votre accès sera activé.",
      home: "Retour à l’accueil",
      again: "Envoyer une autre demande",
    },
  },
  login: {
    metaTitle: "Connexion — Main Frame",
    metaDescription:
      "Connectez-vous à la plateforme omnibus Main Frame pour réserver votre place dans les prochaines vagues omnibus.",
    eyebrow: "Connexion",
    title: "Bon retour",
    accent: "sur Main Frame.",
    intro: "Connectez-vous pour réserver votre place dans les prochaines vagues omnibus.",
    formTitle: "Connectez-vous à votre compte",
    fields: {
      email: "Adresse e-mail",
      password: "Mot de passe",
    },
    emailPlaceholder: "prenom.nom@entreprise.fr",
    showPassword: "Afficher le mot de passe",
    hidePassword: "Masquer le mot de passe",
    forgot: "Mot de passe oublié ?",
    remember: "Rester connecté",
    errors: {
      emailRequired: "Indiquez votre adresse e-mail.",
      emailInvalid: "Saisissez une adresse e-mail valide, par exemple prenom.nom@entreprise.fr.",
      passwordRequired: "Saisissez votre mot de passe.",
      summary: "Veuillez vérifier les champs signalés.",
    },
    submit: "Se connecter",
    notice: {
      title: "La connexion n’est pas encore disponible",
      body: "Vos informations sont au bon format, mais la connexion n’a pas encore été activée.",
    },
    noAccount: "Pas encore de compte ?",
    noAccountBody:
      "Les comptes sont créés par notre équipe. Demandez un accès et nous reviendrons vers vous pour activer le vôtre.",
    requestAccess: "Demander un accès",
  },
  footer: {
    tagline: "La plateforme omnibus pour des insights consommateurs sur tous les marchés.",
    rights: "Tous droits réservés.",
    privacy: "Confidentialité",
    terms: "Conditions",
    top: "Main Frame — retour en haut",
  },
};
