import type { PlatformDictionary } from "./en.platform";

// Turkish, polite address (siz). Placeholders never take a case suffix: the word after them does.
export const platformTr: PlatformDictionary = {
  common: {
    loading: "Yükleniyor…",
    retry: "Tekrar dene",
    cancel: "İptal",
    close: "Kapat",
    optional: "isteğe bağlı",
  },

  account: {
    portal: "Rezervasyonlarım",
    admin: "Admin",
    logout: "Çıkış yap",
  },

  meeting: {
    metaTitle: "Toplantı planlayın — mainframe",
    metaDescription:
      "Tüketici araştırmanız ve omnibus hakkında konuşmak için mainframe ekibiyle bir toplantı planlayın.",
    eyebrow: "Toplantı planlayın",
    title: "Araştırmanızı",
    accent: "konuşalım.",
    intro:
      "Size uygun bir zamanı seçin ve neyi konuşmak istediğinizi bize yazın. Onayı hemen alırsınız.",
    nextTitle: "Sonraki adımlar",
    next: [
      { title: "Bir zaman seçersiniz", body: "Takvimimizden boş bir gün ve saat seçin." },
      { title: "E-postayla onaylarız", body: "Ayrıntılar hemen size ulaşır." },
      { title: "Görüşürüz", body: "Araştırmanız hakkında ekibimizle görüntülü ya da telefonla bir görüşme." },
    ],
    formTitle: "Toplantınız",
    fields: {
      slot: "Gün ve saat seçin",
      phone: "Telefon numarası",
      format: "Nasıl görüşmek istersiniz?",
      video: "Görüntülü görüşme",
      call: "Telefon görüşmesi",
      times: "Size ne zaman uygun?",
      topic: "Neyi konuşmak istersiniz?",
    },
    zoneNote: "Saatler Orta Avrupa saatine göredir.",
    previousMonth: "Önceki ay",
    nextMonth: "Sonraki ay",
    chooseDay: "Boş saatleri görmek için bir gün seçin.",
    timesOn: "Boş saatler: {date}",
    noSlots:
      "Şu anda çevrimiçi toplantı ayırtılamıyor. Size ne zaman uygun olduğunu yazın, e-postayla dönüş yapalım.",
    chosen: "Toplantınız: {when}",
    phonePlaceholder: "+90 212 123 45 67",
    phoneHint: "Telefon görüşmesi için gereklidir.",
    timesHint: "Örneğin: salı veya perşembe öğleden sonra.",
    topicHint: "Pazarlar, konular, zamanlama: hazırlanmamıza yardımcı olacak her şey.",
    errors: {
      phoneRequired: "Görüşme için bir telefon numarası girin.",
      phoneInvalid: "Yalnızca rakam, boşluk ve + ( ) - kullanın.",
      slotRequired: "Toplantı için bir gün ve saat seçin.",
      slotTaken: "Bu saat az önce ayırtıldı. Lütfen başka bir saat seçin.",
    },
    submit: "Toplantıyı ayırt",
    submitRequest: "Talebi gönder",
    howVideo: "Görüşmeye katılma bağlantısını toplantıdan önce size e-postayla göndereceğiz.",
    howPhone: "Sizi şu numaradan arayacağız: {phone}.",
    calendarTitle: "mainframe ile toplantı",
    openExternal: "Takvimi yeni sekmede aç",
    booked: {
      title: "Toplantınız ayırtıldı",
      body: "Teşekkürler, {name}. Toplantınız: {when}. Ayrıntıları şu adrese gönderdik: {email}",
      addToCalendar: "Takvime ekle",
    },
    success: {
      title: "Talebiniz gönderildi",
      body: "Teşekkürler, {name}. Bir zaman belirlemek için size e-posta göndereceğiz: {email}",
      home: "Ana sayfaya dön",
      again: "Başka bir toplantı ayırt",
    },
  },

  calendar: {
    view: "Görünüm",
    list: "Liste",
    calendar: "Takvim",
    previous: "Önceki ay",
    next: "Sonraki ay",
    legend: {
      due: "Soru teslimi",
      start: "Saha başlangıcı",
      end: "Saha bitişi",
      delivery: "Sonuçlar",
    },
    status: {
      booked: "Ekibiniz rezerve etti",
      open: "Rezervasyona açık",
      results: "Sonuçlar hazır",
      past: "Kapandı, rezerve edilmedi",
    },
    free: "ücretsiz",
    closed: "Rezervasyon kapandı",
    noDates: "Bu ay dalga tarihi yok.",
    addToCalendar: "Takvime ekle",
  },

  price: {
    from: "Başlangıç fiyatı: {price} · {count} soru dahil",
    free: "Ücretsiz",
    freeFor: "Ücretsiz · ilk {count} soru",
    exVat: "KDV hariç",
  },

  timings: {
    title: "Tarihler",
    questionsDue: "Soruların son gönderim tarihi",
    fieldworkStart: "Saha çalışmasının başlangıcı",
    fieldworkEnd: "Saha çalışmasının bitişi",
    delivery: "Veri ve tabloların teslimi",
  },

  phases: {
    open: "Rezervasyona açık",
    closed: "Soru gönderimi kapandı",
    field: "Sahada",
    processing: "Veri işleme",
    delivered: "Teslim edildi",
  },

  bookPrompt: {
    title: "Rezervasyon için lütfen giriş yapın",
    body: "Rezervasyon, kayıtlı müşterilere açıktır. Şu dalgayı ayırtmak için giriş yapın: {country}, {month}. Henüz hesabınız yoksa erişim talep edin.",
    login: "Giriş yap",
    request: "Erişim talep edin",
  },

  wavesLive: {
    deadline: "Sorular için son tarih: {date}",
    empty: "Yeni dalgalar planlanıyor. Lütfen kısa süre sonra tekrar bakın.",
  },

  schedule: {
    metaTitle: "Omnibus takvimi — mainframe",
    metaDescription:
      "Yaklaşan tüm mainframe omnibus dalgaları; pazar pazar, son tarihleri, saha çalışması tarihleri ve fiyatlarıyla.",
    eyebrow: "Omnibus takvimi",
    title: "Yaklaşan tüm dalgalar,",
    accent: "pazar pazar.",
    intro:
      "Her dalga tek bir pazarda, ulusal temsili 1.000 görüşmeyle yürütülür. Sorular, saha çalışmasının yapıldığı dilde ve belirtilen tarihe kadar gönderilir.",
    market: "Pazar",
    allMarkets: "Tüm pazarlar",
    type: "Dalga türü",
    allTypes: "Tüm türler",
    shown: "Gösterilen dalgalar: {count}",
    empty: "Bu filtrelere uyan dalga yok.",
    clear: "Filtreleri temizle",
    closed: "Rezervasyon kapandı",
    language: "Soru dili: {language}",
  },

  password: {
    metaTitle: "Şifre — mainframe",
    metaDescription: "mainframe omnibus hesabınızın şifresini belirleyin veya sıfırlayın.",
    eyebrow: "Şifre",
    forgot: {
      title: "Şifrenizi mi",
      accent: "unuttunuz?",
      intro:
        "Hesabınızın e-posta adresini girin; yeni bir şifre belirlemeniz için size bir bağlantı gönderelim.",
      formTitle: "Şifrenizi sıfırlayın",
      submit: "Sıfırlama bağlantısı gönder",
      sentTitle: "Gelen kutunuzu kontrol edin",
      sentBody:
        "{email} adresi bir hesaba aitse, yeni şifre belirleme bağlantısı yola çıktı. Bağlantı 2 saat geçerlidir.",
      back: "Girişe dön",
    },
    set: {
      title: "Şifrenizi",
      accent: "belirleyin.",
      introInvite: "Hoş geldiniz {name}. Hesabınızı etkinleştirmek için bir şifre belirleyin.",
      introReset: "{email} için yeni bir şifre belirleyin.",
      intro: "Giriş yaparken kullanacağınız şifreyi belirleyin.",
      formTitle: "Şifrenizi belirleyin",
      password: "Yeni şifre",
      repeat: "Şifreyi tekrarlayın",
      hint: "En az 10 karakter.",
      submit: "Şifreyi kaydet ve giriş yap",
      checking: "Bağlantınız kontrol ediliyor…",
      invalidTitle: "Bu bağlantı artık geçerli değil",
      invalidBody: "Bir bağlantı yalnızca bir kez kullanılabilir ve bir süre sonra geçerliliğini yitirir. Aşağıdan yenisini isteyin.",
      newLink: "Bana yeni bir bağlantı gönder",
    },
    asideTitle: "Bilmenizde fayda var",
    aside: [
      "Hesaplar, erişim talebiniz onaylandıktan sonra ekibimiz tarafından oluşturulur.",
      "E-postalarımızdaki bir bağlantı yalnızca bir kez kullanılabilir.",
      "Şifreniz şifrelenmiş olarak saklanır: mainframe’de hiç kimse onu okuyamaz.",
    ],
  },

  portal: {
    metaTitle: "Müşteri portalı — mainframe",
    metaDescription:
      "Omnibus dalgalarını ayırtın, sorularınızı gönderin ve ekibinizin rezervasyonlarını takip edin.",
    nav: {
      overview: "Genel bakış",
      waves: "Dalga ayırtın",
      account: "Hesap",
    },
    menu: "Hesap menüsü",
    adminNotice:
      "mainframe admin hesabıyla giriş yaptınız. Dalgalar müşteri hesaplarından ayırtılır.",
    adminLink: "Admin panelini aç",
    overview: {
      hello: "Merhaba {name}",
      intro: "{company} adına yapılan rezervasyonlar ve rezervasyona açık dalgalar aşağıda.",
      bookings: "Ekibinizin rezervasyonları",
      noBookings: "Ekibiniz henüz bir dalga ayırtmadı.",
      noBookingsHint: "İlk sorularınızı göndermek için aşağıdan bir dalga seçin.",
      open: "Rezervasyona açık",
      noOpen: "Şu anda rezervasyona açık dalga yok. Yeni dalgalar düzenli olarak eklenir.",
      all: "Tüm dalgaları görün",
      team: "Ekibiniz",
      teamHint: "Ekibinizdeki herkes aynı rezervasyonları görür ve bunlara soru ekleyebilir.",
      you: "siz",
      invited: "davet edildi",
    },
    card: {
      questions: "Sorular: {count}",
      yours: "Sizin eklediğiniz: {count}",
      total: "Ekip toplamı: {price}",
      bookedBy: "Rezervasyonu yapan: {name}",
      daysLeft: "Soru göndermek için kalan gün: {count}",
      lastDay: "Soru göndermek için son gün",
      open: "Aç",
      book: "Ayırtın",
      booked: "Ekibiniz ayırttı",
    },
    waves: {
      title: "Dalga ayırtın",
      intro:
        "Bir pazar seçin. Ekibinizin daha önce ayırttığı dalgalar işaretlidir; bunlara kendi sorularınızı ekleyebilirsiniz.",
    },
    wave: {
      back: "Tüm dalgalar",
      sample: "{count} görüşme, ulusal temsili örneklem",
      pricing: "Fiyatlandırma",
      base: "İlk {count} soru",
      extra: "Her ek soru",
      freeNote: "Bu dalga ücretsizdir.",
      limit: "Ekip başına en fazla soru: {count}",
      perTeam:
        "Fiyatlar ekip başınadır: bir ekip arkadaşınız soru eklediğinde temel fiyat yeniden tahsil edilmez.",
      language: "Soruların dili",
      languageBody:
        "Pazar: {country}. Saha çalışmasının dili: {language}. Lütfen sorularınızı bu dilde gönderin.",
      notes: "mainframe’den notlar",
      notBookable: "Bu dalga için rezervasyon kapandı.",
    },
    book: {
      title: "Bu dalgayı ayırtın",
      intro:
        "Ekibinizin yerini ayırtmak için sorularınızı yazın. Siz ve ekip arkadaşlarınız {date} tarihine kadar soru ekleyebilir veya soruları değiştirebilirsiniz.",
      addAnother: "Bir soru daha ekle",
      removeDraft: "{n}. soruyu kaldır",
      reference: "Referansınız veya sipariş numaranız",
      summary: "Ekibinizin fiyatı",
      sumBase: "Temel fiyat · ilk {count} soru",
      sumExtra: "Ek sorular · {count} × {price}",
      sumTotal: "Toplam",
      agree:
        "Rezervasyon yaparak, şirketinizin yukarıda gösterilen toplam tutar üzerinden faturalandırılmasını kabul etmiş olursunuz. Sonradan eklenen sorular faturaya eklenir.",
      confirm: "Rezervasyonu onayla",
    },
    question: {
      n: "Soru {n}",
      text: "Soru metni ({language})",
      answers: "Yanıt seçenekleri",
      answersHint: "Her satıra bir seçenek yazın. Açık uçlu soru için boş bırakın.",
      english: "İngilizce versiyon",
      englishHint:
        "Ekibimizin soruyu kontrol etmesine yardımcı olur. Saha çalışmasında kullanılmaz.",
      languageConfirm: "Soruların şu dilde yazıldığını onaylıyorum: {language}.",
      by: "Ekleyen: {name} · {date}",
      edited: "düzenlendi: {date}",
      included: "Temel fiyata dahil",
      plus: "+ {price}",
      free: "Ücretsiz",
      openEnded: "Açık uçlu soru",
      edit: "Düzenle",
      remove: "Kaldır",
      save: "Değişiklikleri kaydet",
      removeTitle: "Bu soru kaldırılsın mı?",
      removeBody: "Ekibinizin toplam tutarı yeniden hesaplanır. Bu işlem geri alınamaz.",
    },
    booked: {
      title: "Bu dalgadaki sorular",
      status: "Rezervasyonu yapan: {name} · {date}",
      reference: "Referans: {reference}",
      add: "Soru ekle",
      addCost: "Bu soruyu eklemek, ekibinizin toplam tutarını {price} artırır.",
      addIncluded: "Bu soru, ekibinizin temel fiyatına dahildir.",
      addFree: "Bu soru ücretsizdir.",
      addSubmit: "Soruyu ekle",
      full: "Ekibiniz bu dalganın sınırına ulaştı. Ekip başına en fazla soru: {count}",
      closed: "Soru gönderimi {date} tarihinde kapandı. Bir değişiklik gerekiyorsa lütfen bizimle iletişime geçin.",
      cancel: "Rezervasyonu iptal et",
      cancelTitle: "Bu rezervasyon iptal edilsin mi?",
      cancelBody:
        "Ekip arkadaşlarınızınkiler dahil, ekibinizin bu dalgadaki tüm soruları kaldırılır.",
      cancelConfirm: "Evet, rezervasyonu iptal et",
      keep: "Rezervasyonu koru",
      cancelBy: "Rezervasyonu yalnızca onu yapan kişi iptal edebilir: {name}.",
    },
    activity: {
      title: "Etkinlik",
      booked: "{name} bu dalgayı ayırttı",
      cancelled: "{name} rezervasyonu iptal etti",
      added: "{name}, {n}. soruyu ekledi",
      updated: "{name}, {n}. soruyu düzenledi",
      removed: "{name}, {n}. soruyu kaldırdı",
    },
    account: {
      title: "Hesap",
      details: "Bilgileriniz",
      firstName: "Ad",
      lastName: "Soyad",
      email: "E-posta adresi",
      emailHint: "E-posta adresinizi değiştirmek için lütfen bizimle iletişime geçin.",
      language: "Size gönderdiğimiz e-postaların dili",
      save: "Kaydet",
      saved: "Bilgileriniz kaydedildi.",
      company: "Şirket",
      companyName: "Şirket adı",
      vat: "Vergi / KDV numarası",
      password: "Şifre değiştirme",
      current: "Mevcut şifre",
      next: "Yeni şifre",
      hint: "En az 10 karakter.",
      change: "Şifreyi değiştir",
      changed: "Şifreniz değiştirildi.",
    },
    done: {
      booked: "Rezervasyon onaylandı.",
      added: "Soru eklendi.",
      updated: "Soru güncellendi.",
      removed: "Soru kaldırıldı.",
      cancelled: "Rezervasyon iptal edildi.",
    },
  },

  errors: {
    network: "Sunucuya ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
    unknown: "Bir sorun oluştu. Lütfen tekrar deneyin.",
    invalid: "Lütfen işaretli alanları kontrol edin.",
    credentials: "E-posta adresi veya şifre hatalı.",
    rateLimited: "Çok fazla deneme yapıldı. Lütfen birkaç dakika bekleyip tekrar deneyin.",
    session: "Oturumunuz sona erdi. Lütfen tekrar giriş yapın.",
    forbidden: "Bu işlem için yetkiniz yok.",
    notFound: "Bu öğe artık mevcut değil.",
    tokenInvalid: "Bu bağlantı artık geçerli değil.",
    alreadyBooked:
      "Bir ekip arkadaşınız bu dalgayı az önce ayırttı. Sorularınızı onun rezervasyonuna ekleyebilirsiniz.",
    notBooked: "Bu rezervasyon artık mevcut değil.",
    closed: "Bu dalga için soru gönderimi kapandı.",
    maxQuestions: "Ekibiniz bu dalganın soru sınırına ulaştı.",
    lastQuestion: "Bir rezervasyonda en az bir soru bulunmalıdır. Son soruyu kaldırmak yerine rezervasyonu iptal edin.",
    notYours: "Bir soruyu yalnızca onu ekleyen kişi değiştirebilir.",
    passwordWrong: "Mevcut şifre hatalı.",
    field: {
      required: "Bu alan zorunludur.",
      tooShort: "Bu değer çok kısa.",
      tooLong: "Bu değer çok uzun.",
      email: "Geçerli bir e-posta adresi girin; örneğin ad@sirket.com.",
      passwordShort: "En az 10 karakter kullanın.",
      passwordMismatch: "Şifreler eşleşmiyor.",
      confirm: "Devam etmek için lütfen bunu onaylayın.",
    },
  },

  emails: {
    greeting: "Merhaba {name},",
    signature: "mainframe ekibi",
    buttons: {
      existingAccount: "Giriş yapın",
      invite: "Hesabınızı etkinleştirin",
      reset: "Yeni şifre belirleyin",
      booked: "Rezervasyonunuzu açın",
      meetingCancelled: "Başka bir zaman seçin",
      teamBooked: "Dalgayı açın",
      cancelledByTeam: "Dalgayı açın",
      teamCancelled: "Dalgayı açın",
      waveCancelled: "Dalgayı açın",
      waveChanged: "Dalgayı açın",
    },
    copyLink: "Düğme çalışmazsa bu bağlantıyı tarayıcınıza kopyalayın:",
    requestReceived: {
      subject: "Erişim talebinizi aldık",
      body: [
        "{company} için mainframe omnibus platformuna erişim talep ettiğiniz için teşekkür ederiz.",
        "Ekibimiz bilgilerinizi inceleyecek ve hesabınız hazır olduğunda size e-posta gönderecek.",
      ],
    },
    existingAccount: {
      subject: "Zaten bir mainframe hesabınız var",
      body: [
        "Bu e-posta adresiyle mainframe omnibus platformuna erişim talep edildi; ancak bu adresin zaten bir hesabı var.",
        "Buradan giriş yapabilirsiniz: {link}",
        "Şifrenizi unuttuysanız giriş sayfasından yeni bir şifre belirleyebilirsiniz.",
      ],
    },
    invite: {
      subject: "mainframe hesabınız hazır",
      body: [
        "mainframe omnibus platformuna erişiminiz tanımlandı.",
        "Hesabınızı etkinleştirmek için şifrenizi belirleyin: {link}",
        "Bu bağlantı {days} gün geçerlidir ve yalnızca bir kez kullanılabilir.",
      ],
    },
    reset: {
      subject: "Yeni mainframe şifrenizi belirleyin",
      body: [
        "Hesabınızın şifresini sıfırlamak için bir talep aldık.",
        "Yeni bir şifre belirleyin: {link}",
        "Bu bağlantı 2 saat geçerlidir ve yalnızca bir kez kullanılabilir. Bu talebi siz yapmadıysanız bu e-postayı dikkate almayabilirsiniz.",
      ],
    },
    declined: {
      subject: "mainframe erişim talebiniz",
      body: [
        "mainframe omnibus platformuna gösterdiğiniz ilgi için teşekkür ederiz.",
        "Şu anda {company} için bir hesap oluşturamıyoruz.",
      ],
    },
    booked: {
      subject: "Rezervasyon onaylandı: {country}, {month}",
      body: [
        "Omnibus dalgası rezervasyonunuz onaylandı. Pazar: {country}.",
        "Sorular: {count}\nEkip toplamı: {price} (KDV hariç)",
        "Ekibiniz {date} tarihine kadar soru ekleyebilir veya soruları değiştirebilir: {link}",
      ],
    },
    meetingReceived: {
      subject: "Toplantı talebinizi aldık",
      body: [
        "mainframe ekibiyle görüşme talebiniz için teşekkür ederiz.",
        "Size uygun bir zamanı belirlemek için e-postayla dönüş yapacağız.",
      ],
    },
    meetingBooked: {
      subject: "mainframe ile toplantınız: {when}",
      body: [
        "mainframe ekibiyle toplantınız ayırtıldı: {when}.",
        "{how}",
        "Başka bir zaman isterseniz bu e-postayı yanıtlamanız yeterli.",
      ],
    },
    meetingCancelled: {
      subject: "mainframe ile toplantınız iptal edildi",
      body: [
        "Maalesef toplantınızı iptal etmek zorunda kaldık: {when}.",
        "Yeni bir zaman seçin: {link}",
      ],
    },
    teamBooked: {
      subject: "{actor} bir dalga ayırttı: {country}, {month}",
      body: [
        "Ekip arkadaşınız {actor}, ekibiniz için bir omnibus dalgası ayırttı. Pazar: {country}.",
        "Soruları görebilir ve {date} tarihine kadar kendi sorularınızı ekleyebilirsiniz: {link}",
      ],
    },
    cancelledByTeam: {
      subject: "Rezervasyon iptal edildi: {country}, {month}",
      body: [
        "mainframe ekibi, ekibinizin omnibus dalgası rezervasyonunu iptal etti. Pazar: {country}. Bu rezervasyondaki sorular geri çekildi.",
        "{note}",
        "Dalgayı portalınızda görün: {link}",
        "Sorularınız için bu e-postayı yanıtlamanız yeterli.",
      ],
    },
    teamCancelled: {
      subject: "Rezervasyon iptal edildi: {country}, {month}",
      body: [
        "Ekibinizin omnibus dalgası rezervasyonu iptal edildi. İptal eden: {actor}. Pazar: {country}. Bu rezervasyondaki sorular geri çekildi.",
        "Dalga açık olduğu sürece ekibiniz yeniden rezervasyon yapabilir: {link}",
      ],
    },
    waveCancelled: {
      subject: "Dalga iptal edildi: {country}, {month}",
      body: [
        "Omnibus dalgası iptal edildi. Pazar: {country}. Bu nedenle ekibinizin rezervasyonu gerçekleşmeyecek.",
        "Dalgayı portalınızda görün: {link}",
        "Sorularınız için bu e-postayı yanıtlamanız yeterli.",
      ],
    },
    waveChanged: {
      subject: "Yeni tarihler: {country}, {month}",
      body: [
        "Ekibinizin rezerve ettiği omnibus dalgasının tarihleri değişti. Pazar: {country}.",
        "Soru son tarihi: {due}\nSaha çalışması: {fieldwork}\nSonuçlar: {delivery}",
        "Dalgayı portalınızda görün: {link}",
      ],
    },
  },
};
