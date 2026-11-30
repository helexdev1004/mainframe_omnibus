import type { Dictionary } from "./en";

// French. \u00a0 is a no-break space: before ? ; : inside « », and as the
// thousands separator (the font has no glyph for the narrow one).
export const fr: Dictionary = {
  meta: {
    title: "mainframe — Vous rédigez les questions, nous réalisons le terrain",
    description:
      "Obtenez de précieux insights consommateurs sur plusieurs marchés grâce à la plateforme omnibus mainframe. 1 000 interviews représentatives au niveau national par marché.",
  },
  header: {
    nav: {
      waves: "Vagues omnibus",
      how: "Fonctionnement",
      markets: "Marchés",
      about: "À propos",
    },
    login: "Connexion",
    cta: "Prendre rendez-vous",
    home: "mainframe — accueil",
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
    explore: "Découvrir les vagues",
    meeting: "Prendre rendez-vous",
    stats: [
      ["1 000 interviews", "par marché"],
      ["Représentativité", "nationale"],
    ],
    drag: "Faites pivoter le globe",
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
    title: "De la question à l’insight, en quelques étapes simples.",
    step: "Étape",
    steps: [
      {
        title: "Rédigez vos questions",
        body: "Dites-nous ce que vous souhaitez apprendre des consommateurs.",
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
    chipInterviews: "1 000 interviews",
    chipInsight: "Insight clé",
  },
  markets: {
    eyebrow: "Marchés",
    title: "Des insights consommateurs",
    accent: "sur les marchés clés.",
    body: "Nos vagues omnibus sont menées dans plus de 20 marchés en Europe. Posez les mêmes questions dans plusieurs pays pour comparer, suivre et révéler des différences significatives entre consommateurs.",
    list: "Où se déroule l’omnibus",
    sample: "n = 1 000",
  },
  why: {
    eyebrow: "Pourquoi les équipes choisissent mainframe",
    title: "Un partenaire de confiance pour les études consommateurs en Europe.",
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
    quote:
      "« Mainframe facilite la réalisation d’études comparables et de grande qualité sur plusieurs marchés. C’est rapide, fiable et parfaitement adapté à notre équipe. »",
    person: "Clara Dubois",
    role: "Responsable Consumer Insights",
    company: "Marque européenne de grande consommation",
  },
  cta: {
    title: "Envie de lancer votre étude ?",
    body: "Prenez rendez-vous avec notre équipe ou demandez un accès pour commencer à utiliser mainframe.",
    meeting: "Prendre rendez-vous",
    access: "Demander un accès",
  },
  footer: {
    tagline: "La plateforme omnibus pour des insights consommateurs sur tous les marchés.",
    rights: "Tous droits réservés.",
    privacy: "Confidentialité",
    terms: "Conditions",
    top: "mainframe — retour en haut",
  },
};
