import type { PlatformDictionary } from "./en.platform";

// Polish, direct address (Ty). Filled-in values are nominative, so they follow a colon or a dash.
export const platformPl: PlatformDictionary = {
  common: {
    loading: "Ładowanie…",
    retry: "Spróbuj ponownie",
    cancel: "Anuluj",
    close: "Zamknij",
    optional: "opcjonalnie",
  },

  account: {
    portal: "Moje rezerwacje",
    admin: "Admin",
    logout: "Wyloguj się",
  },

  meeting: {
    metaTitle: "Umów spotkanie — mainframe",
    metaDescription:
      "Umów spotkanie z zespołem mainframe i porozmawiaj o swoich badaniach konsumenckich i omnibusie.",
    eyebrow: "Umów spotkanie",
    title: "Porozmawiajmy o",
    accent: "Twoim badaniu.",
    intro:
      "Wybierz dogodny termin i napisz, o czym chcesz porozmawiać. Potwierdzenie otrzymasz od razu.",
    nextTitle: "Co dalej",
    next: [
      { title: "Wybierasz termin", body: "Wybierz wolny dzień i godzinę w naszym kalendarzu." },
      { title: "Potwierdzamy e-mailem", body: "Szczegóły otrzymujesz od razu." },
      { title: "Spotykamy się", body: "Rozmowa wideo lub telefoniczna z naszym zespołem o Twoim badaniu." },
    ],
    formTitle: "Twoje spotkanie",
    fields: {
      slot: "Wybierz dzień i godzinę",
      phone: "Numer telefonu",
      format: "Jak chcesz się spotkać?",
      video: "Rozmowa wideo",
      call: "Rozmowa telefoniczna",
      times: "Kiedy Ci pasuje?",
      topic: "O czym chcesz porozmawiać?",
    },
    zoneNote: "Godziny podano w czasie środkowoeuropejskim.",
    previousMonth: "Poprzedni miesiąc",
    nextMonth: "Następny miesiąc",
    chooseDay: "Wybierz dzień, aby zobaczyć wolne godziny.",
    timesOn: "Wolne godziny: {date}",
    noSlots:
      "W tej chwili nie można zarezerwować terminu online. Napisz, kiedy Ci pasuje, a odpowiemy e-mailem.",
    chosen: "Twoje spotkanie: {when}",
    phonePlaceholder: "+48 22 123 45 67",
    phoneHint: "Potrzebny do rozmowy telefonicznej.",
    timesHint: "Na przykład: wtorek lub czwartek po południu.",
    topicHint: "Rynki, tematy, terminy – wszystko, co pomoże nam się przygotować.",
    errors: {
      phoneRequired: "Podaj numer telefonu do rozmowy.",
      phoneInvalid: "Używaj tylko cyfr, spacji i znaków + ( ) -.",
      slotRequired: "Wybierz dzień i godzinę spotkania.",
      slotTaken: "Ktoś właśnie zarezerwował ten termin. Wybierz inny.",
    },
    submit: "Zarezerwuj spotkanie",
    submitRequest: "Wyślij prośbę",
    howVideo: "Przed spotkaniem wyślemy Ci e-mailem link do rozmowy.",
    howPhone: "Zadzwonimy pod numer: {phone}.",
    calendarTitle: "Spotkanie z mainframe",
    openExternal: "Otwórz kalendarz w nowej karcie",
    booked: {
      title: "Spotkanie zarezerwowane",
      body: "Dziękujemy, {name}. Termin spotkania: {when}. Szczegóły wysłaliśmy na adres: {email}.",
      addToCalendar: "Dodaj do kalendarza",
    },
    success: {
      title: "Prośba wysłana",
      body: "Dziękujemy, {name}. Napiszemy na adres: {email}, aby ustalić termin.",
      home: "Wróć na stronę główną",
      again: "Zarezerwuj kolejne spotkanie",
    },
  },

  calendar: {
    view: "Widok",
    list: "Lista",
    calendar: "Kalendarz",
    previous: "Poprzedni miesiąc",
    next: "Następny miesiąc",
    legend: {
      due: "Termin na pytania",
      start: "Start realizacji",
      end: "Koniec realizacji",
      delivery: "Wyniki",
    },
    status: {
      booked: "Zarezerwowana przez Twój zespół",
      open: "Otwarta na rezerwacje",
      results: "Wyniki gotowe",
      past: "Zamknięta, bez rezerwacji",
    },
    free: "bezpłatna",
    closed: "Rezerwacja zamknięta",
    noDates: "Brak terminów fal w tym miesiącu.",
    addToCalendar: "Dodaj do kalendarza",
  },

  price: {
    from: "Od {price} · pytania w cenie: {count}",
    free: "Bezpłatnie",
    freeFor: "Bezpłatnie · pytania od 1 do {count}",
    exVat: "netto",
  },

  timings: {
    title: "Terminy",
    questionsDue: "Termin przesłania pytań",
    fieldworkStart: "Początek realizacji terenowej",
    fieldworkEnd: "Koniec realizacji terenowej",
    delivery: "Przekazanie danych i tabel wynikowych",
  },

  phases: {
    open: "Rezerwacja otwarta",
    closed: "Nabór pytań zakończony",
    field: "W terenie",
    processing: "Opracowanie danych",
    delivered: "Wyniki przekazane",
  },

  bookPrompt: {
    title: "Zaloguj się, aby zarezerwować",
    body: "Rezerwować mogą zarejestrowani klienci. Zaloguj się, aby zarezerwować falę: {country}, {month}. Jeśli nie masz jeszcze konta, poproś o dostęp.",
    login: "Zaloguj się",
    request: "Poproś o dostęp",
  },

  wavesLive: {
    deadline: "Termin na pytania: {date}",
    empty: "Planujemy kolejne fale. Zajrzyj tu wkrótce.",
  },

  schedule: {
    metaTitle: "Harmonogram omnibusa — mainframe",
    metaDescription:
      "Wszystkie nadchodzące fale omnibusa mainframe według rynków – z terminami, datami realizacji terenowej i ceną.",
    eyebrow: "Harmonogram omnibusa",
    title: "Wszystkie nadchodzące fale,",
    accent: "rynek po rynku.",
    intro:
      "Każda fala jest realizowana na jednym rynku i obejmuje 1000 wywiadów na próbie reprezentatywnej dla całego kraju. Pytania przesyłasz w języku realizacji terenowej, do podanego terminu.",
    market: "Rynek",
    allMarkets: "Wszystkie rynki",
    type: "Rodzaj fali",
    allTypes: "Wszystkie rodzaje",
    shown: "Wyświetlane fale: {count}",
    empty: "Żadna fala nie pasuje do tych filtrów.",
    clear: "Wyczyść filtry",
    closed: "Rezerwacja zamknięta",
    language: "Język pytań: {language}",
  },

  password: {
    metaTitle: "Hasło — mainframe",
    metaDescription: "Ustaw lub zresetuj hasło do swojego konta na platformie omnibusowej mainframe.",
    eyebrow: "Hasło",
    forgot: {
      title: "Nie pamiętasz",
      accent: "hasła?",
      intro:
        "Podaj adres e-mail swojego konta, a wyślemy Ci link do ustawienia nowego hasła.",
      formTitle: "Zresetuj hasło",
      submit: "Wyślij link do resetu hasła",
      sentTitle: "Sprawdź skrzynkę odbiorczą",
      sentBody:
        "Jeśli adres {email} jest przypisany do konta, link do ustawienia nowego hasła jest już w drodze. Link jest ważny przez 2 godziny.",
      back: "Wróć do logowania",
    },
    set: {
      title: "Ustaw swoje",
      accent: "hasło.",
      introInvite: "Witaj, {name}. Ustaw hasło, aby aktywować konto.",
      introReset: "Ustaw nowe hasło dla konta {email}.",
      intro: "Ustaw hasło, którym będziesz się logować.",
      formTitle: "Ustaw hasło",
      password: "Nowe hasło",
      repeat: "Powtórz hasło",
      hint: "Co najmniej 10 znaków.",
      submit: "Zapisz hasło i zaloguj się",
      checking: "Sprawdzamy Twój link…",
      invalidTitle: "Ten link jest już nieważny",
      invalidBody: "Link działa tylko raz i po pewnym czasie wygasa. Poniżej możesz poprosić o nowy.",
      newLink: "Wyślij mi nowy link",
    },
    asideTitle: "Warto wiedzieć",
    aside: [
      "Konta zakłada nasz zespół po zaakceptowaniu Twojej prośby o dostęp.",
      "Link z naszych e-maili działa tylko raz.",
      "Twoje hasło przechowujemy w postaci zaszyfrowanej: nikt w mainframe nie może go odczytać.",
    ],
  },

  portal: {
    metaTitle: "Portal klienta — mainframe",
    metaDescription:
      "Rezerwuj fale omnibusa, przesyłaj pytania i śledź rezerwacje swojego zespołu.",
    nav: {
      overview: "Przegląd",
      waves: "Zarezerwuj falę",
      account: "Konto",
    },
    menu: "Menu konta",
    adminNotice:
      "Korzystasz z konta admina mainframe. Fale rezerwuje się z kont klientów.",
    adminLink: "Otwórz panel admina",
    overview: {
      hello: "Cześć, {name}",
      intro: "Oto rezerwacje firmy {company} oraz fale, które można teraz zarezerwować.",
      bookings: "Rezerwacje Twojego zespołu",
      noBookings: "Twój zespół nie zarezerwował jeszcze żadnej fali.",
      noBookingsHint: "Wybierz falę poniżej, aby przesłać pierwsze pytania.",
      open: "Dostępne do rezerwacji",
      noOpen: "Obecnie żadna fala nie jest dostępna do rezerwacji. Nowe fale dodajemy regularnie.",
      all: "Zobacz wszystkie fale",
      team: "Twój zespół",
      teamHint: "Wszystkie osoby w Twoim zespole widzą te same rezerwacje i mogą dodawać do nich pytania.",
      you: "Ty",
      invited: "zaproszenie wysłane",
    },
    card: {
      questions: "Pytania: {count}",
      yours: "Dodane przez Ciebie: {count}",
      total: "Łącznie dla zespołu: {price}",
      bookedBy: "Osoba rezerwująca: {name}",
      daysLeft: "Dni pozostałe na przesłanie pytań: {count}",
      lastDay: "Ostatni dzień na przesłanie pytań",
      open: "Otwórz",
      book: "Rezerwuj",
      booked: "Zarezerwowana przez Twój zespół",
    },
    waves: {
      title: "Zarezerwuj falę",
      intro:
        "Wybierz rynek. Fale zarezerwowane już przez Twój zespół są oznaczone – możesz dodać do nich swoje pytania.",
    },
    wave: {
      back: "Wszystkie fale",
      sample: "Wywiady: {count}, próba reprezentatywna",
      pricing: "Cennik",
      base: "Pytania w cenie podstawowej: {count}",
      extra: "Każde dodatkowe pytanie",
      freeNote: "Ta fala jest bezpłatna.",
      limit: "Maksymalna liczba pytań na zespół: {count}",
      perTeam:
        "Ceny dotyczą całego zespołu: gdy ktoś z zespołu dodaje pytania, cena podstawowa nie jest naliczana ponownie.",
      language: "Język pytań",
      languageBody:
        "Rynek: {country}. Język realizacji terenowej to {language} – prześlij pytania w tym języku.",
      notes: "Uwagi od mainframe",
      notBookable: "Rezerwacja tej fali została zamknięta.",
    },
    book: {
      title: "Zarezerwuj tę falę",
      intro:
        "Wpisz pytania, aby zarezerwować miejsce dla swojego zespołu. Ty i inne osoby z zespołu możecie dodawać i zmieniać pytania. Termin: {date}.",
      addAnother: "Dodaj kolejne pytanie",
      removeDraft: "Usuń pytanie {n}",
      reference: "Twój numer referencyjny lub numer zamówienia",
      summary: "Cena dla Twojego zespołu",
      sumBase: "Cena podstawowa · pytania w cenie: {count}",
      sumExtra: "Dodatkowe pytania · {count} × {price}",
      sumTotal: "Razem",
      agree:
        "Dokonując rezerwacji, zgadzasz się w imieniu firmy na wystawienie faktury na łączną kwotę podaną powyżej. Pytania dodane później zostaną doliczone do faktury.",
      confirm: "Potwierdź rezerwację",
    },
    question: {
      n: "Pytanie {n}",
      text: "Treść pytania – język: {language}",
      answers: "Odpowiedzi do wyboru",
      answersHint: "Każda w osobnym wierszu. Dla pytania otwartego zostaw to pole puste.",
      english: "Wersja angielska",
      englishHint:
        "Ułatwia naszemu zespołowi sprawdzenie pytania. Nie jest używana w realizacji terenowej.",
      languageConfirm: "Potwierdzam, że język pytań to {language}.",
      by: "{name} · dodano: {date}",
      edited: "edytowano: {date}",
      included: "W cenie podstawowej",
      plus: "+ {price}",
      free: "Bezpłatnie",
      openEnded: "Pytanie otwarte",
      edit: "Edytuj",
      remove: "Usuń",
      save: "Zapisz zmiany",
      removeTitle: "Usunąć to pytanie?",
      removeBody: "Łączna kwota Twojego zespołu zostanie przeliczona. Tej operacji nie można cofnąć.",
    },
    booked: {
      title: "Pytania w tej fali",
      status: "Zarezerwowano: {date} · osoba rezerwująca: {name}",
      reference: "Numer referencyjny: {reference}",
      add: "Dodaj pytanie",
      addCost: "Dodanie tego pytania zwiększy łączną kwotę Twojego zespołu o {price}.",
      addIncluded: "To pytanie mieści się w cenie podstawowej Twojego zespołu.",
      addFree: "To pytanie jest bezpłatne.",
      addSubmit: "Dodaj pytanie",
      full: "Twój zespół osiągnął limit tej fali. Maksymalna liczba pytań na zespół: {count}",
      closed: "Nabór pytań zakończony: {date}. Jeśli trzeba coś zmienić, skontaktuj się z nami.",
      cancel: "Anuluj rezerwację",
      cancelTitle: "Anulować tę rezerwację?",
      cancelBody:
        "Wszystkie pytania Twojego zespołu w tej fali zostaną usunięte – także te dodane przez inne osoby z zespołu.",
      cancelConfirm: "Tak, anuluj rezerwację",
      keep: "Zachowaj rezerwację",
      cancelBy: "Rezerwację może anulować tylko osoba, która jej dokonała: {name}.",
    },
    activity: {
      title: "Aktywność",
      booked: "{name} – rezerwacja tej fali",
      cancelled: "{name} – anulowanie rezerwacji",
      added: "{name} – dodanie pytania {n}",
      updated: "{name} – edycja pytania {n}",
      removed: "{name} – usunięcie pytania {n}",
    },
    account: {
      title: "Konto",
      details: "Twoje dane",
      firstName: "Imię",
      lastName: "Nazwisko",
      email: "Adres e-mail",
      emailHint: "Aby zmienić adres e-mail, skontaktuj się z nami.",
      language: "Język e-maili, które do Ciebie wysyłamy",
      save: "Zapisz",
      saved: "Twoje dane zostały zapisane.",
      company: "Firma",
      companyName: "Nazwa firmy",
      vat: "NIP / numer VAT",
      password: "Zmiana hasła",
      current: "Obecne hasło",
      next: "Nowe hasło",
      hint: "Co najmniej 10 znaków.",
      change: "Zmień hasło",
      changed: "Twoje hasło zostało zmienione.",
    },
    done: {
      booked: "Rezerwacja potwierdzona.",
      added: "Pytanie dodane.",
      updated: "Pytanie zaktualizowane.",
      removed: "Pytanie usunięte.",
      cancelled: "Rezerwacja anulowana.",
    },
  },

  errors: {
    network: "Nie udało się połączyć z serwerem. Sprawdź połączenie i spróbuj ponownie.",
    unknown: "Coś poszło nie tak. Spróbuj ponownie.",
    invalid: "Sprawdź zaznaczone pola.",
    credentials: "Nieprawidłowy adres e-mail lub hasło.",
    rateLimited: "Zbyt wiele prób. Odczekaj kilka minut i spróbuj ponownie.",
    session: "Twoja sesja wygasła. Zaloguj się ponownie.",
    forbidden: "Nie masz uprawnień do tej operacji.",
    notFound: "Ten element już nie istnieje.",
    tokenInvalid: "Ten link jest już nieważny.",
    alreadyBooked:
      "Ktoś z Twojego zespołu właśnie zarezerwował tę falę. Możesz dodać swoje pytania do tej rezerwacji.",
    notBooked: "Ta rezerwacja już nie istnieje.",
    closed: "Nabór pytań do tej fali został zakończony.",
    maxQuestions: "Twój zespół osiągnął limit pytań w tej fali.",
    lastQuestion: "Rezerwacja musi zawierać co najmniej jedno pytanie. Jeśli chcesz usunąć ostatnie, anuluj rezerwację.",
    notYours: "Pytanie może zmienić tylko osoba, która je dodała.",
    passwordWrong: "Obecne hasło jest nieprawidłowe.",
    field: {
      required: "To pole jest wymagane.",
      tooShort: "Wpisany tekst jest za krótki.",
      tooLong: "Wpisany tekst jest za długi.",
      email: "Podaj prawidłowy adres e-mail, na przykład imie@firma.pl.",
      passwordShort: "Użyj co najmniej 10 znaków.",
      passwordMismatch: "Hasła nie są takie same.",
      confirm: "Potwierdź, aby kontynuować.",
    },
  },

  emails: {
    greeting: "Cześć {name},",
    signature: "Zespół mainframe",
    buttons: {
      existingAccount: "Zaloguj się",
      invite: "Aktywuj konto",
      reset: "Wybierz nowe hasło",
      booked: "Otwórz rezerwację",
      meetingCancelled: "Wybierz inny termin",
      teamBooked: "Otwórz falę",
      cancelledByTeam: "Otwórz falę",
      teamCancelled: "Otwórz falę",
      waveCancelled: "Otwórz falę",
      waveChanged: "Otwórz falę",
    },
    copyLink: "Jeśli przycisk nie działa, skopiuj ten link do przeglądarki:",
    requestReceived: {
      subject: "Otrzymaliśmy Twoją prośbę o dostęp",
      body: [
        "Dziękujemy za prośbę o dostęp do platformy omnibusowej mainframe dla firmy {company}.",
        "Nasz zespół sprawdzi podane dane i napisze do Ciebie, gdy konto będzie gotowe.",
      ],
    },
    existingAccount: {
      subject: "Masz już konto mainframe",
      body: [
        "Otrzymaliśmy prośbę o dostęp do platformy omnibusowej mainframe z tym adresem e-mail, a jest on już przypisany do konta.",
        "Zaloguj się tutaj: {link}",
        "Jeśli nie pamiętasz hasła, możesz ustawić nowe na stronie logowania.",
      ],
    },
    invite: {
      subject: "Twoje konto mainframe jest gotowe",
      body: [
        "Twój dostęp do platformy omnibusowej mainframe jest już gotowy.",
        "Ustaw hasło, aby aktywować konto: {link}",
        "Link jest ważny przez {days} dni i można go użyć tylko raz.",
      ],
    },
    reset: {
      subject: "Ustaw nowe hasło do mainframe",
      body: [
        "Otrzymaliśmy prośbę o zresetowanie hasła do Twojego konta.",
        "Ustaw nowe hasło: {link}",
        "Link jest ważny przez 2 godziny i można go użyć tylko raz. Jeśli to nie Ty o niego prosisz, możesz zignorować tę wiadomość.",
      ],
    },
    declined: {
      subject: "Twoja prośba o dostęp do mainframe",
      body: [
        "Dziękujemy za zainteresowanie platformą omnibusową mainframe.",
        "Obecnie nie możemy założyć konta dla firmy {company}.",
      ],
    },
    booked: {
      subject: "Rezerwacja potwierdzona: {country}, {month}",
      body: [
        "Twoja rezerwacja fali omnibusa została potwierdzona. Rynek: {country}.",
        "Pytania: {count}\nŁącznie dla zespołu: {price} netto",
        "Twój zespół może dodawać i zmieniać pytania. Termin: {date}. Rezerwacja: {link}",
      ],
    },
    meetingReceived: {
      subject: "Otrzymaliśmy Twoją prośbę o spotkanie",
      body: [
        "Dziękujemy za prośbę o spotkanie z zespołem mainframe.",
        "Odpowiemy e-mailem, aby ustalić dogodny dla Ciebie termin.",
      ],
    },
    meetingBooked: {
      subject: "Twoje spotkanie z mainframe: {when}",
      body: [
        "Termin spotkania z zespołem mainframe został zarezerwowany: {when}.",
        "{how}",
        "Jeśli potrzebujesz innego terminu, po prostu odpowiedz na tego e-maila.",
      ],
    },
    meetingCancelled: {
      subject: "Twoje spotkanie z mainframe zostało odwołane",
      body: [
        "Niestety musieliśmy odwołać spotkanie. Termin: {when}.",
        "Wybierz nowy termin tutaj: {link}",
      ],
    },
    teamBooked: {
      subject: "{actor} – nowa rezerwacja: {country}, {month}",
      body: [
        "Twój zespół ma nową rezerwację fali omnibusa. Rynek: {country}. Osoba rezerwująca: {actor}.",
        "Możesz zobaczyć pytania i dodać własne. Termin: {date}. Rezerwacja: {link}",
      ],
    },
    cancelledByTeam: {
      subject: "Rezerwacja anulowana: {country}, {month}",
      body: [
        "Zespół mainframe anulował rezerwację fali omnibusa dla Twojego zespołu. Rynek: {country}. Pytania zostały wycofane.",
        "{note}",
        "Fala w Twoim portalu: {link}",
        "Jeśli masz pytania, po prostu odpowiedz na tę wiadomość.",
      ],
    },
    teamCancelled: {
      subject: "Rezerwacja anulowana: {country}, {month}",
      body: [
        "Rezerwacja fali omnibusa dla Twojego zespołu została anulowana. Anulował(a): {actor}. Rynek: {country}. Pytania zostały wycofane.",
        "Twój zespół może ponownie zarezerwować falę, dopóki jest otwarta: {link}",
      ],
    },
    waveCancelled: {
      subject: "Fala odwołana: {country}, {month}",
      body: [
        "Fala omnibusa została odwołana. Rynek: {country}. Rezerwacja Twojego zespołu nie zostanie zrealizowana.",
        "Fala w Twoim portalu: {link}",
        "Jeśli masz pytania, po prostu odpowiedz na tę wiadomość.",
      ],
    },
    waveChanged: {
      subject: "Nowe terminy: {country}, {month}",
      body: [
        "Terminy fali omnibusa zarezerwowanej przez Twój zespół uległy zmianie. Rynek: {country}.",
        "Pytania do: {due}\nBadanie terenowe: {fieldwork}\nWyniki: {delivery}",
        "Fala w Twoim portalu: {link}",
      ],
    },
  },
};
