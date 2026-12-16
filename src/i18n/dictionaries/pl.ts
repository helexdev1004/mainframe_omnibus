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
    access: "Poproś o dostęp",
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
    access: "Poproś o dostęp",
    meeting: "Umów spotkanie",
    stats: [
      ["1000 wywiadów", "na rynek"],
      ["Próba", "reprezentatywna"],
    ],
    drag: "Przeciągnij globus, aby odkrywać",
    video: {
      watch: "Obejrzyj prezentację",
      detail: "3 minuty · po angielsku",
      title: "Film o Hello! Omnibus",
      close: "Zamknij film",
    },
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
  start: {
    eyebrow: "Jak zacząć",
    title: "Pierwsza fala w trzech krokach.",
    steps: [
      {
        title: "Poproś o dostęp",
        body: "Opowiedz nam o sobie i swojej firmie. To zajmie mniej niż minutę.",
      },
      {
        title: "Zakładamy Ci konto",
        body: "Nasz zespół sprawdza Twoje dane i wysyła Ci dane logowania e-mailem.",
      },
      {
        title: "Rezerwuj fale",
        body: "Zaloguj się, wybierz rynki i wyślij nam swoje pytania.",
      },
    ],
    cta: "Poproś o dostęp",
    haveAccount: "Masz już konto?",
    login: "Zaloguj się",
  },
  markets: {
    eyebrow: "Rynki",
    title: "Insighty konsumenckie",
    accent: "z kluczowych rynków.",
    body: "Nasze fale omnibusa są realizowane na ponad 40 rynkach w Europie, obu Amerykach oraz w regionie Azji i Pacyfiku. Zadaj te same pytania w wielu krajach, aby porównywać, śledzić i odkrywać istotne różnice między konsumentami.",
    list: "Gdzie realizujemy omnibus",
    sample: "n = 1000",
    areas: {
      label: "Regiony",
      europe: "Europa",
      northAmerica: "Ameryka Północna",
      southAmerica: "Ameryka Południowa",
      asiaPacific: "Azja i Pacyfik",
      pause: "Wstrzymaj przegląd regionów",
      play: "Wznów przegląd regionów",
    },
  },
  why: {
    eyebrow: "Dlaczego zespoły wybierają mainframe",
    title: "Zaufany partner w badaniach konsumenckich – w Europie i poza nią.",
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
  },
  cta: {
    title: "Chcesz zrealizować swoje badanie?",
    body: "Poproś o dostęp, aby rezerwować fale, albo najpierw umów spotkanie z naszym zespołem.",
    meeting: "Umów spotkanie",
    access: "Poproś o dostęp",
  },
  register: {
    metaTitle: "Poproś o dostęp — mainframe",
    metaDescription:
      "Poproś o dostęp do platformy omnibusowej mainframe. Podaj dane swoje i swojej firmy, a nasz zespół założy Ci konto.",
    eyebrow: "Prośba o dostęp",
    title: "Uzyskaj dostęp do",
    accent: "platformy omnibusowej.",
    intro:
      "Konta zakłada nasz zespół. Podaj dane swoje i swojej firmy, a skontaktujemy się z Tobą, aby aktywować dostęp.",
    nextTitle: "Co dalej",
    next: [
      { title: "Wysyłasz prośbę", body: "Zajmie to mniej niż minutę." },
      { title: "Sprawdzamy dane", body: "Nasz zespół weryfikuje podane informacje." },
      { title: "Zakładamy konto", body: "Dane do logowania otrzymasz e-mailem." },
    ],
    formTitle: "Twoje dane",
    formHint: "Wszystkie pola są wymagane.",
    fields: {
      firstName: "Imię",
      lastName: "Nazwisko",
      company: "Nazwa firmy",
      email: "Adres e-mail",
      vat: "NIP / numer VAT firmy",
    },
    emailPlaceholder: "imie@firma.pl",
    vatPlaceholder: "PL1234567890",
    vatHint:
      "Numer VAT lub krajowy numer identyfikacji podatkowej, z prefiksem kraju, jeśli go zawiera.",
    errors: {
      firstName: "Podaj swoje imię.",
      lastName: "Podaj swoje nazwisko.",
      name: "Użyj wyłącznie liter.",
      company: "Podaj nazwę firmy.",
      emailRequired: "Podaj swój adres e-mail.",
      emailInvalid: "Podaj prawidłowy adres e-mail, na przykład imie@firma.pl.",
      vatRequired: "Podaj NIP lub numer VAT firmy.",
      vatInvalid: "To nie wygląda na NIP ani numer VAT. Użyj wyłącznie liter i cyfr.",
      summary: "Sprawdź zaznaczone pola.",
    },
    submit: "Poproś o dostęp",
    haveAccount: "Masz już konto?",
    login: "Zaloguj się",
    success: {
      title: "Prośba została przyjęta",
      body: "Dziękujemy, {name}. Sprawdzimy dane firmy {company} i napiszemy na adres {email}, gdy tylko dostęp będzie aktywny.",
      home: "Wróć na stronę główną",
      again: "Wyślij kolejną prośbę",
    },
  },
  login: {
    metaTitle: "Zaloguj się — mainframe",
    metaDescription:
      "Zaloguj się na platformie omnibusowej mainframe, aby zarezerwować miejsce w nadchodzących falach omnibusa.",
    eyebrow: "Logowanie",
    title: "Witaj ponownie",
    accent: "w mainframe.",
    intro: "Zaloguj się, aby zarezerwować miejsce w nadchodzących falach omnibusa.",
    formTitle: "Zaloguj się na swoje konto",
    fields: {
      email: "Adres e-mail",
      password: "Hasło",
    },
    emailPlaceholder: "imie@firma.pl",
    showPassword: "Pokaż hasło",
    hidePassword: "Ukryj hasło",
    forgot: "Nie pamiętasz hasła?",
    remember: "Nie wylogowuj mnie",
    errors: {
      emailRequired: "Podaj swój adres e-mail.",
      emailInvalid: "Podaj prawidłowy adres e-mail, na przykład imie@firma.pl.",
      passwordRequired: "Podaj hasło.",
      summary: "Sprawdź zaznaczone pola.",
    },
    submit: "Zaloguj się",
    notice: {
      title: "Logowanie nie jest jeszcze dostępne",
      body: "Dane mają prawidłowy format, ale logowanie nie zostało jeszcze uruchomione.",
    },
    noAccount: "Nie masz jeszcze konta?",
    noAccountBody:
      "Konta zakłada nasz zespół. Poproś o dostęp, a skontaktujemy się z Tobą, aby aktywować Twoje konto.",
    requestAccess: "Poproś o dostęp",
  },
  footer: {
    tagline: "Platforma omnibusowa do insightów konsumenckich na wielu rynkach.",
    rights: "Wszelkie prawa zastrzeżone.",
    privacy: "Prywatność",
    terms: "Regulamin",
    top: "mainframe — wróć na górę",
  },
};
