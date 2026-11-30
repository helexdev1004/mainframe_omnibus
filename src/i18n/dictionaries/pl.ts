import type { Dictionary } from "./en";

// Polish, direct address (Ty). Four-digit numbers take no separator.
// waves.more uses "Więcej rynków: {month}" because the month's name is
// supplied in the nominative; "w {month}" would need the locative case.
export const pl: Dictionary = {
  meta: {
    title: "mainframe — Ty piszesz pytania, my realizujemy badanie",
    description:
      "Zdobądź cenne insighty konsumenckie na wielu rynkach dzięki platformie omnibusowej mainframe. 1000 reprezentatywnych wywiadów na każdym rynku.",
  },
  header: {
    nav: {
      waves: "Fale omnibusa",
      how: "Jak to działa",
      markets: "Rynki",
      about: "O nas",
    },
    login: "Zaloguj się",
    cta: "Umów spotkanie",
    home: "mainframe — strona główna",
    openMenu: "Otwórz menu",
    closeMenu: "Zamknij menu",
    language: "Język",
  },
  hero: {
    nextWave: "Najbliższa fala",
    headline: {
      plain: ["Ty piszesz", "pytania,"],
      accent: ["my realizujemy badanie."],
    },
    intro:
      "Zdobądź cenne insighty konsumenckie na wielu rynkach dzięki naszej platformie omnibusowej.",
    explore: "Zobacz fale",
    meeting: "Umów spotkanie",
    stats: [
      ["1000 wywiadów", "na rynek"],
      ["Próba", "reprezentatywna"],
    ],
    drag: "Przeciągnij globus, aby odkrywać",
  },
  waves: {
    title: "Nadchodzące fale omnibusa",
    intro:
      "Dołącz do naszych najbliższych fal, aby szybko uzyskać wiarygodne insighty konsumenckie na swoich rynkach docelowych. Każdy miesiąc obejmuje inny zestaw krajów – oto wybrane z nich.",
    schedule: "Zobacz pełny harmonogram omnibusa",
    nextWave: "Najbliższa fala",
    free: "Bezpłatna",
    standard: "Standardowa",
    interviews: "1000 wywiadów",
    representative: "Próba reprezentatywna",
    book: "Rezerwuj",
    more: "Więcej rynków: {month}",
    moreHint: "Zobacz wszystkie fale w tym miesiącu",
  },
  how: {
    eyebrow: "Jak to działa",
    title: "Od pytania do insightu w kilku prostych krokach.",
    step: "Krok",
    steps: [
      {
        title: "Napisz swoje pytania",
        body: "Powiedz nam, czego chcesz się dowiedzieć od konsumentów.",
      },
      {
        title: "My realizujemy badanie",
        body: "Zadajemy Twoje pytania w naszym omnibusie – 1000 wywiadów na każdym rynku.",
      },
      {
        title: "Otrzymaj praktyczne insighty",
        body: "Szybko otrzymujesz wiarygodne, reprezentatywne wyniki.",
      },
    ],
    chipInterviews: "1000 wywiadów",
    chipInsight: "Kluczowy insight",
  },
  markets: {
    eyebrow: "Rynki",
    title: "Insighty konsumenckie",
    accent: "z kluczowych rynków.",
    body: "Nasze fale omnibusa są realizowane na ponad 20 rynkach w całej Europie. Zadaj te same pytania w wielu krajach, aby porównywać, śledzić i odkrywać istotne różnice między konsumentami.",
    list: "Gdzie realizujemy omnibus",
    sample: "n = 1000",
  },
  why: {
    eyebrow: "Dlaczego zespoły wybierają mainframe",
    title: "Zaufany partner w badaniach konsumenckich w całej Europie.",
    reasons: [
      {
        title: "Szybko i elastycznie",
        body: "Zdobywaj insighty konsumenckie według jasno określonego harmonogramu omnibusa.",
      },
      {
        title: "Spójnie i porównywalnie",
        body: "Zadawaj te same pytania na różnych rynkach, aby śledzić rzeczywiste różnice.",
      },
      {
        title: "Rzetelnie i reprezentatywnie",
        body: "1000 wywiadów na rynek, na próbach reprezentatywnych dla całego kraju.",
      },
    ],
    quote:
      "„Mainframe ułatwia prowadzenie wysokiej jakości, porównywalnych badań na wielu rynkach. Jest szybki, rzetelny i świetnie pasuje do naszego zespołu.”",
    person: "Clara Dubois",
    role: "Liderka ds. consumer insights",
    company: "Europejska marka FMCG",
  },
  cta: {
    title: "Chcesz zrealizować swoje badanie?",
    body: "Umów spotkanie z naszym zespołem lub poproś o dostęp, aby zacząć korzystać z mainframe.",
    meeting: "Umów spotkanie",
    access: "Poproś o dostęp",
  },
  footer: {
    tagline: "Platforma omnibusowa do insightów konsumenckich na wielu rynkach.",
    rights: "Wszelkie prawa zastrzeżone.",
    privacy: "Prywatność",
    terms: "Regulamin",
    top: "mainframe — wróć na górę",
  },
};
