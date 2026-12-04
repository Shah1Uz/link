import type { Locale } from "@/lib/i18n";

export interface LinktreeHomeCopy {
  hero: {
    titleStart: string;
    titleHighlight: string;
    subtitle: string;
    placeholder: string;
    cta: string;
    subNote: string;
    templatesLink: string;
    auctionLink: string;
    presetLabel: string;
    donateCardLabel: string;
    donateCardSub: string;
    qrCardLabel: string;
    qrCardValue: string;
  };
  customize: {
    eyebrow: string;
    title: string;
    description: string;
    cta: string;
    secondaryCta: string;
    previewHint: string;
    presets: Array<{
      id: string;
      name: string;
      handle: string;
      role: string;
      bg: string;
      cardBg: string;
      text: string;
      pillBg: string;
      pillText: string;
      accent: string;
      links: string[];
    }>;
  };
  monetize: {
    eyebrow: string;
    title: string;
    description: string;
    cta: string;
    secondaryCta: string;
    cardTitle: string;
    cardSubtitle: string;
    cardAction: string;
    storeItemTitle: string;
    storeItemTag: string;
    auctionBadge: string;
  };
  analytics: {
    eyebrow: string;
    title: string;
    description: string;
    cta: string;
    viewsLabel: string;
    ctrLabel: string;
    sourcesTitle: string;
    trustedTitle: string;
    trustedSubtitle: string;
    exploreCreators: string;
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    monthly: string;
    annual: string;
    freeTitle: string;
    freeBadge: string;
    freeDesc: string;
    freeCta: string;
    proTitle: string;
    proDesc: string;
    proCta: string;
    perMonth: string;
    billedYearlyPrefix: string;
    freeItems: string[];
    proItems: string[];
  };
  faq: {
    title: string;
    subtitle: string;
    contactTitle: string;
    contactDesc: string;
    contactCta: string;
    items: Array<{ q: string; a: string }>;
  };
  closing: {
    title: string;
    subtitle: string;
    cta: string;
  };
}

export const LINKTREE_HOME_COPY: Record<Locale, LinktreeHomeCopy> = {
  uz: {
    hero: {
      titleStart: "Sizning barcha ijodingiz.",
      titleHighlight: "Bitta oddiy havolada.",
      subtitle:
        "250,000+ blogerlar, musiqachilar, bizneslar va ijodkorlarga qo‘shiling. Instagram, Telegram, YouTube, Click donat kartangiz va do‘koningizni yagona BioSpace sahifasida jamlang.",
      placeholder: "ismingiz",
      cta: "BioSpace olish",
      subNote: "Umrbod bepul boshlang · Karta talab qilinmaydi",
      templatesLink: "20+ shablonlar",
      auctionLink: "Username Auksion",
      presetLabel: "Jonli tema",
      donateCardLabel: "Donat Karta",
      donateCardSub: "Click · Uzcard / Humo",
      qrCardLabel: "Haftalik ko‘rishlar",
      qrCardValue: "+38.2%",
    },
    customize: {
      eyebrow: "Tez va chiroyli sozlash",
      title: "Bir necha daqiqada o‘z BioSpace sahifangizni yarating",
      description:
        "Instagram, Telegram, TikTok, Spotify musiqasi, 24 soatlik Stories va maxsus shriftlarni bir joyga ulang. Dasturlashsiz 20+ dizayner shablonlaridan birini tanlab, sahifangizni brendingizga moslang.",
      cta: "Bepul boshlash",
      secondaryCta: "Shablonlarni ko‘rish",
      previewHint: "Tema tanlab ko‘ring:",
      presets: [
        {
          id: "lime",
          name: "Chartreuse Pop",
          handle: "@shahuztech",
          role: "Tech Creator & Founder",
          bg: "#254f1a",
          cardBg: "#d2e823",
          text: "#1e2330",
          pillBg: "#254f1a",
          pillText: "#ffffff",
          accent: "#ffffff",
          links: ["YouTube — Yangi video", "Telegram VIP Kanal", "Donat Karta (Click)"],
        },
        {
          id: "plum",
          name: "Plum Velvet",
          handle: "@madina.art",
          role: "Digital Illustrator",
          bg: "#502274",
          cardBg: "#f8ecff",
          text: "#2c1045",
          pillBg: "#502274",
          pillText: "#ffffff",
          accent: "#e9c0e9",
          links: ["Portfolio & Behance", "Procreate cho‘tkalari", "Buyurtma berish"],
        },
        {
          id: "ink",
          name: "Minimal Studio",
          handle: "@akmal.dev",
          role: "Product Designer",
          bg: "#1e2330",
          cardBg: "#ffffff",
          text: "#0f172a",
          pillBg: "#1e2330",
          pillText: "#ffffff",
          accent: "#2665d6",
          links: ["Figma UI Kitlar", "1-on-1 Konsultatsiya", "GitHub loyihalar"],
        },
      ],
    },
    monetize: {
      eyebrow: "Click · Uzcard · Humo",
      title: "Hamma joyda ulashing. Karta va do‘kondan daromad oling.",
      description:
        "Obunachilar kartangiz raqamini ko‘rmasdan Click orqali donat yuborishlari, raqamli mahsulotlaringizni xarid qilishlari, konsultatsiyaga yozilishlari va @username birjasida noyob manzillarni savdo qilishlari mumkin.",
      cta: "Hoziroq boshlash",
      secondaryCta: "Username Birjasi",
      cardTitle: "Donat Karta",
      cardSubtitle: "Karta raqamlari sir saqlanadi",
      cardAction: "Click orqali donat",
      storeItemTitle: "SMM & Reels Qo‘llanmasi",
      storeItemTag: "99 000 so‘m",
      auctionBadge: "@uz · Jonli Auksion +18%",
    },
    analytics: {
      eyebrow: "Chuqur tahlil va o‘sish",
      title: "Auditoriyangizni tahlil qiling va qayerdan kelishini biling",
      description:
        "Har bir havola bosilishi, geografiya, qurilmalar va trafik manbalarini (Instagram, Telegram, TikTok) real vaqtda kuzating. Qaysi kontent ko‘proq daromad keltirishini aniq ko‘ring.",
      cta: "Imkoniyatlarni ko‘rish",
      viewsLabel: "Profil ko‘rishlari",
      ctrLabel: "O‘rtacha CTR",
      sourcesTitle: "Trafik manbalari",
      trustedTitle: "250,000+ ijodkorlar ishonadigan yagona link-in-bio",
      trustedSubtitle: "Blogerlardan tortib yirik brendlargacha — barchasi BioSpace'da",
      exploreCreators: "Ijodkorlarni ko‘rish",
    },
    pricing: {
      eyebrow: "Shaffof tariflar",
      title: "Har bir bosqich uchun qulay tarif",
      subtitle: "Mutlaqo bepul boshlang. Auditoriyangiz o‘sganda PRO imkoniyatlarini oching.",
      monthly: "Oylik",
      annual: "Yillik",
      freeTitle: "Starter Free",
      freeBadge: "Umrbod bepul",
      freeDesc: "Shaxsiy bio sahifa ochish va havolalarni ulashish uchun barcha asosiy funksiyalar.",
      freeCta: "Bepul boshlash",
      proTitle: "Creator PRO",
      proDesc: "Cheksiz dizayn, chuqur statistika, reklamasiz profil va qo‘shimcha @username slotlari.",
      proCta: "PRO'ga o‘tish",
      perMonth: "/ oyiga",
      billedYearlyPrefix: "yillik to‘lov",
      freeItems: [
        "1 ta shaxsiy profil (biospace.site/nom)",
        "10 tagacha faol havola",
        "Telegram uslubidagi Donat Karta",
        "Standart shablonlar va QR kod",
        "7 kunlik asosiy statistika",
      ],
      proItems: [
        "Cheksiz havolalar va kolleksiyalar",
        "Barcha 20+ PRO dizaynlar va video fon",
        "BioSpace brendingini olib tashlash",
        "24s Stories, Musiqa va Qo‘shimcha @username",
        "365 kunlik to‘liq analitika & rejalashtirilgan linklar",
      ],
    },
    faq: {
      title: "Savollaringiz bormi?",
      subtitle: "Eng ko‘p beriladigan savollarga qisqa va aniq javoblar.",
      contactTitle: "Yana savollaringiz qoldimi?",
      contactDesc: "Jamoamiz sizga bir necha soat ichida javob beradi.",
      contactCta: "Aloqaga chiqish",
      items: [
        {
          q: "BioSpace'dan bepul foydalanish mumkinmi?",
          a: "Ha! Starter Free tarifi umrbod bepul: o‘z noyob havolangizni (biospace.site/ismingiz) band qilasiz, 10 tagacha havola qo‘shasiz, tayyor shablonlar va QR koddan foydalanasiz.",
        },
        {
          q: "Donat Karta qanday ishlaydi? Karta raqamim ko‘rinib qolmaydimi?",
          a: "Yo‘q! Bosh sahifangizda chiroyli balans va dizaynli karta ko‘rinadi, shaxsiy Uzcard/Humo karta raqamingiz esa shifrlangan holda faqat dashboardingizda saqlanadi. Tashrif buyuruvchilar Click orqali xavfsiz donat yuborishadi.",
        },
        {
          q: "Premium @username'larni sotib olish va auksionda sotish mumkinmi?",
          a: "Albatta. BioSpace'ning jonli username birjasi orqali qisqa va noyob manzillarni (masalan @uz, @ai, @777) sotib olishingiz yoki o‘zingiznikini P2P auksionga qo‘yishingiz mumkin.",
        },
        {
          q: "Shablonni o‘zgartirsam, havolalarim o‘chib ketmaydimi?",
          a: "Aslo yo‘q. Sizning barcha havolalaringiz, mahsulotlaringiz va bio ma'lumotlaringiz dizayndan mustaqil saqlanadi — xohlagan payt bir bosishda shablonni almashtira olasiz.",
        },
        {
          q: "BioSpace Instagram va TikTok bio'sida yaxshi ishlaydimi?",
          a: "Ha, BioSpace Next.js server tezligida ishlaydi va mobil ilovalar (Instagram, TikTok, Telegram) ichki brauzerida bir soniyadan kam vaqtda ochiladi.",
        },
      ],
    },
    closing: {
      title: "Internetdagi o‘z burchagingizni bugunoq boshlang",
      subtitle: "Atigi 2 daqiqa ichida shaxsiy sahifangizni ishga tushiring.",
      cta: "BioSpace olish",
    },
  },
  ru: {
    hero: {
      titleStart: "Всё, что вы создаёте.",
      titleHighlight: "В одной простой ссылке.",
      subtitle:
        "Присоединяйтесь к 250,000+ авторов, музыкантов и брендов. Объедините соцсети, Telegram, YouTube, донат-карту Click и магазин на одной стильной странице BioSpace.",
      placeholder: "вашеимя",
      cta: "Занять BioSpace",
      subNote: "Бесплатно навсегда · Без привязки карты",
      templatesLink: "20+ шаблонов",
      auctionLink: "Аукцион @username",
      presetLabel: "Живая тема",
      donateCardLabel: "Донат Карта",
      donateCardSub: "Click · Uzcard / Humo",
      qrCardLabel: "Просмотры за неделю",
      qrCardValue: "+38.2%",
    },
    customize: {
      eyebrow: "Быстрая кастомизация",
      title: "Создайте и настройте свой BioSpace за пару минут",
      description:
        "Подключайте Instagram, Telegram, TikTok, плеер Spotify и 24ч Истории. Выбирайте из 20+ дизайнерских шаблонов, меняйте шрифты и цвета без единой строчки кода.",
      cta: "Начать бесплатно",
      secondaryCta: "Смотреть шаблоны",
      previewHint: "Попробуйте тему:",
      presets: [
        {
          id: "lime",
          name: "Chartreuse Pop",
          handle: "@shahuztech",
          role: "Tech Creator & Founder",
          bg: "#254f1a",
          cardBg: "#d2e823",
          text: "#1e2330",
          pillBg: "#254f1a",
          pillText: "#ffffff",
          accent: "#ffffff",
          links: ["YouTube — Новое видео", "Telegram VIP Канал", "Донат-карта (Click)"],
        },
        {
          id: "plum",
          name: "Plum Velvet",
          handle: "@madina.art",
          role: "Digital Illustrator",
          bg: "#502274",
          cardBg: "#f8ecff",
          text: "#2c1045",
          pillBg: "#502274",
          pillText: "#ffffff",
          accent: "#e9c0e9",
          links: ["Портфолио и кейсы", "Кисти для Procreate", "Заказать дизайн"],
        },
        {
          id: "ink",
          name: "Minimal Studio",
          handle: "@akmal.dev",
          role: "Product Designer",
          bg: "#1e2330",
          cardBg: "#ffffff",
          text: "#0f172a",
          pillBg: "#1e2330",
          pillText: "#ffffff",
          accent: "#2665d6",
          links: ["Figma UI Киты", "Консультация 1-на-1", "Проекты на GitHub"],
        },
      ],
    },
    monetize: {
      eyebrow: "Click · Uzcard · Humo",
      title: "Делитесь везде. Зарабатывайте с донат-карты и магазина.",
      description:
        "Принимайте мгновенные донаты через Click, не раскрывая номер карты, продавайте цифровые товары, ведите запись на консультации и торгуйте редкими @username на бирже.",
      cta: "Начать сейчас",
      secondaryCta: "Биржа @username",
      cardTitle: "Донат Карта",
      cardSubtitle: "Номер карты скрыт от всех",
      cardAction: "Донат через Click",
      storeItemTitle: "Гайд по Reels & SMM",
      storeItemTag: "99 000 сум",
      auctionBadge: "@uz · Живой аукцион +18%",
    },
    analytics: {
      eyebrow: "Глубокая аналитика",
      title: "Изучайте аудиторию и удерживайте внимание подписчиков",
      description:
        "Отслеживайте клики по каждой ссылке, источники трафика (Instagram, Telegram, YouTube) и географию в реальном времени, чтобы понимать, что работает лучше всего.",
      cta: "Все возможности",
      viewsLabel: "Просмотры профиля",
      ctrLabel: "Средний CTR",
      sourcesTitle: "Источники трафика",
      trustedTitle: "Единственная мультиссылка, которой доверяют 250k+ авторов",
      trustedSubtitle: "От блогеров и артистов до современных студий и брендов",
      exploreCreators: "Смотреть авторов",
    },
    pricing: {
      eyebrow: "Честные тарифы",
      title: "Тарифы для любого этапа роста",
      subtitle: "Начните абсолютно бесплатно и переходите на PRO, когда будете готовы масштабироваться.",
      monthly: "Месяц",
      annual: "Год",
      freeTitle: "Starter Free",
      freeBadge: "Бесплатно навсегда",
      freeDesc: "Всё необходимое для запуска публичного профиля и публикации ссылок.",
      freeCta: "Начать бесплатно",
      proTitle: "Creator PRO",
      proDesc: "Максимум кастомизации, глубокая аналитика и профиль без логотипа BioSpace.",
      proCta: "Перейти на PRO",
      perMonth: "/ мес",
      billedYearlyPrefix: "при оплате за год",
      freeItems: [
        "1 публичный профиль (biospace.site/имя)",
        "До 10 активных ссылок",
        "Донат-карта с оплатой через Click",
        "Стандартные шаблоны и QR-код",
        "Базовая аналитика за 7 дней",
      ],
      proItems: [
        "Безлимитные ссылки и коллекции",
        "Все 20+ PRO тем и видео-обои",
        "Отключение логотипа BioSpace",
        "Истории 24ч, Музыка и доп. @username слоты",
        "Полная аналитика 365 дней и таймер ссылок",
      ],
    },
    faq: {
      title: "Есть вопросы?",
      subtitle: "Простые и честные ответы о возможностях BioSpace.",
      contactTitle: "Остались вопросы?",
      contactDesc: "Наша команда поддержки обычно отвечает в течение нескольких часов.",
      contactCta: "Связаться с нами",
      items: [
        {
          q: "Можно ли пользоваться BioSpace бесплатно?",
          a: "Да! Тариф Starter Free бесплатен навсегда: вы получаете персональную ссылку biospace.site/имя, до 10 ссылок, стандартные темы и QR-код.",
        },
        {
          q: "Как работает Донат-карта? Не увидят ли люди номер моей карты?",
          a: "Нет. На странице отображается только дизайнерская карта с балансом (или без него — по желанию), а ваш реальный номер Uzcard/Humo надёжно скрыт в личном кабинете.",
        },
        {
          q: "Что такое аукцион и биржа @username?",
          a: "Вы можете покупать редкие короткие адреса (например @uz, @ai, @777) или выставлять свои дополнительные юзернеймы на P2P-аукцион.",
        },
        {
          q: "Пропадут ли мои ссылки, если я сменю шаблон?",
          a: "Нет, все ваши ссылки, товары и настройки сохраняются независимо от выбранной темы оформления.",
        },
        {
          q: "Насколько быстро открывается BioSpace в Instagram и TikTok?",
          a: "Страницы работают на базе Next.js и открываются меньше чем за секунду даже во встроенных мобильных браузерах.",
        },
      ],
    },
    closing: {
      title: "Запустите свой уголок интернета уже сегодня",
      subtitle: "Готовый профиль за 2 минуты без программирования.",
      cta: "Занять BioSpace",
    },
  },
  en: {
    hero: {
      titleStart: "Everything you are.",
      titleHighlight: "In one, simple link in bio.",
      subtitle:
        "Join 250,000+ creators, artists, and brands sharing everything they make from one BioSpace link — links, 24h stories, Click Donate Card, music, and storefront.",
      placeholder: "yourname",
      cta: "Claim your BioSpace",
      subNote: "Free forever · No credit card required",
      templatesLink: "20+ templates",
      auctionLink: "Username Auction",
      presetLabel: "Live theme",
      donateCardLabel: "Donate Card",
      donateCardSub: "Click · Uzcard / Humo",
      qrCardLabel: "Weekly views",
      qrCardValue: "+38.2%",
    },
    customize: {
      eyebrow: "Instant customization",
      title: "Create and customize your BioSpace in minutes",
      description:
        "Connect your Instagram, TikTok, YouTube, Telegram, Spotify player, and 24h Stories. Switch between 20+ bold designer templates, custom fonts, and motion themes without touching code.",
      cta: "Get started for free",
      secondaryCta: "Explore templates",
      previewHint: "Try a vibe:",
      presets: [
        {
          id: "lime",
          name: "Chartreuse Pop",
          handle: "@shahuztech",
          role: "Tech Creator & Founder",
          bg: "#254f1a",
          cardBg: "#d2e823",
          text: "#1e2330",
          pillBg: "#254f1a",
          pillText: "#ffffff",
          accent: "#ffffff",
          links: ["YouTube — Latest Build", "Telegram VIP Community", "Donate Card (Click)"],
        },
        {
          id: "plum",
          name: "Plum Velvet",
          handle: "@madina.art",
          role: "Digital Illustrator",
          bg: "#502274",
          cardBg: "#f8ecff",
          text: "#2c1045",
          pillBg: "#502274",
          pillText: "#ffffff",
          accent: "#e9c0e9",
          links: ["Portfolio & Case Studies", "Procreate Brush Pack", "Commission Inquiry"],
        },
        {
          id: "ink",
          name: "Minimal Studio",
          handle: "@akmal.dev",
          role: "Product Designer",
          bg: "#1e2330",
          cardBg: "#ffffff",
          text: "#0f172a",
          pillBg: "#1e2330",
          pillText: "#ffffff",
          accent: "#2665d6",
          links: ["Figma UI System", "Book a 1-on-1 Call", "GitHub Open Source"],
        },
      ],
    },
    monetize: {
      eyebrow: "Click · Store · Usernames",
      title: "Share everywhere. Earn from your Donate Card & Store.",
      description:
        "Accept instant donations via Click without exposing personal card numbers, sell digital products, book paid consultations, and trade rare @username handles on the live exchange.",
      cta: "Get started for free",
      secondaryCta: "Username Auction",
      cardTitle: "Donate Card",
      cardSubtitle: "Card number stays private",
      cardAction: "Support via Click",
      storeItemTitle: "Creator Toolkit & Guide",
      storeItemTag: "99 000 so'm",
      auctionBadge: "@uz · Live Auction +18%",
    },
    analytics: {
      eyebrow: "Real-time insights",
      title: "Analyze your audience and keep your followers engaged",
      description:
        "Track profile views, click-through rates, top social referrers, and device breakdowns in real time so you know exactly what resonates.",
      cta: "Explore all features",
      viewsLabel: "Profile views",
      ctrLabel: "Average CTR",
      sourcesTitle: "Top referrers",
      trustedTitle: "The only link in bio trusted by 250k+ creators",
      trustedSubtitle: "From independent creators to digital studios and growing brands",
      exploreCreators: "Explore creators",
    },
    pricing: {
      eyebrow: "Simple pricing",
      title: "Plans for creators of every stage",
      subtitle: "Start completely free forever, and unlock PRO tools when your audience grows.",
      monthly: "Monthly",
      annual: "Annual",
      freeTitle: "Starter Free",
      freeBadge: "Forever Free",
      freeDesc: "Everything you need to launch a clean public page and share your links.",
      freeCta: "Get started free",
      proTitle: "Creator PRO",
      proDesc: "Unlimited customization, deep analytics, zero branding, and extra @username slots.",
      proCta: "Upgrade to PRO",
      perMonth: "/ month",
      billedYearlyPrefix: "billed",
      freeItems: [
        "1 Public Profile (biospace.site/name)",
        "Up to 10 Active Links",
        "Telegram-style Click Donate Card",
        "Standard templates & QR code studio",
        "7-day essential analytics",
      ],
      proItems: [
        "Unlimited links & collapsible collections",
        "All 20+ PRO themes & video wallpapers",
        "Remove BioSpace footer branding",
        "24h Stories, Music widget & extra @usernames",
        "365-day full analytics & scheduled drops",
      ],
    },
    faq: {
      title: "Got questions?",
      subtitle: "Clear answers to the things creators ask most.",
      contactTitle: "Still curious? Let us help.",
      contactDesc: "Our support team typically replies within a few hours.",
      contactCta: "Contact support",
      items: [
        {
          q: "Can I use BioSpace completely free?",
          a: "Yes! Our Starter Free plan is free forever — claim your biospace.site/name URL, add up to 10 active links, pick from standard templates, and share your custom QR code.",
        },
        {
          q: "How does the Donate Card work safely?",
          a: "Visitors see your stylized public balance/support card with collectible badges and your Bio display name. Your real Uzcard/Humo card number remains private and encrypted in your dashboard while supporters pay seamlessly through Click.",
        },
        {
          q: "Can I trade rare @usernames on BioSpace?",
          a: "Yes. You can acquire rare short handles (like @uz, @ai, @777) or list your own handles in our live P2P auction marketplace.",
        },
        {
          q: "Will I lose my links if I switch templates?",
          a: "Never. Your links, store products, stories, and bio data stay untouched regardless of how often you change your visual theme.",
        },
        {
          q: "Does BioSpace open quickly inside Instagram, TikTok, and Telegram?",
          a: "Yes, pages are built on Next.js Server Components for sub-second loading inside every social app's in-app browser.",
        },
      ],
    },
    closing: {
      title: "Jumpstart your corner of the internet today",
      subtitle: "Set up your BioSpace in under 2 minutes — free forever.",
      cta: "Claim your BioSpace",
    },
  },
};
