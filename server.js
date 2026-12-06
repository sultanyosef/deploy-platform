let catalogCache = {};
let activeLocale = 'ar';
const memoryStorage = {};

const fallbackCatalogs = {
  ar: {
    app: {
      pageTitle: 'مكعب | 20 لعبة HTML5 مجانية',
      brandAria: 'مكعب — الصفحة الرئيسية',
      brand: 'مكعب',
      brandSub: 'PLAY HUB',
      navLabel: 'التنقل الرئيسي',
      navGames: 'الألعاب',
      navCategories: 'التصنيفات',
      languageToggleAria: 'تبديل اللغة إلى الإنجليزية',
      languageEnglish: 'English',
      languageArabic: 'العربية',
      playerAria: 'حالة اللاعب وأفضل نتيجة',
      ready: 'جاهز للعب',
      eyebrow: 'بوابة الألعاب السريعة',
      titleLine1: 'العب أكثر.',
      titleAccent: 'اترك الملل.',
      playNow: 'العب الآن',
      randomGame: 'لعبة عشوائية',
      statsGames: 'ألعاب جاهزة',
      statsRounds: 'جولات بلا نهاية',
      statsDownload: 'تحميل مطلوب',
      toolbarLabel: 'بحث وتصنيف الألعاب',
      collectionKicker: 'المجموعة المختارة',
      collectionTitle: 'اختر لعبتك',
      searchPlaceholder: 'ابحث عن لعبة...',
      categoriesLabel: 'التصنيفات',
      instant: 'تشغيل فوري',
      gamesLabel: 'قائمة الألعاب',
      emptyTitle: 'لم نجد هذه اللعبة',
      emptyText: 'جرّب كلمة أخرى أو اختر تصنيفاً مختلفاً.',
      clearFilters: 'عرض كل الألعاب',
      howTitle: 'كيف تلعب؟',
      howText: 'اضغط على أي بطاقة، اقرأ التعليمات السريعة، ثم استخدم الأزرار أو لوحة المفاتيح. أفضل نتائجك تحفظ تلقائياً.',
      footer: 'صُنع للمتعة. العب جولة أخرى.',
      footerHint: 'لا يتطلب تحميلاً',
      close: 'إغلاق',
      score: 'النتيجة',
      left: 'يسار',
      right: 'يمين',
      results: 'عرض {count} لعبة',
      best: 'الأفضل',
      easy: 'سهل',
      medium: 'متوسط',
      hard: 'صعب',
      storageReadError: 'تعذر قراءة النتائج المحفوظة محلياً.',
      storageWriteError: 'تعذر حفظ النتائج محلياً.'
    },
    legal: {
      legalLabel: 'معلومات قانونية والتواصل',
      privacyKicker: 'خصوصيتك تهمنا',
      privacyTitle: 'سياسة الخصوصية',
      privacyIntro: 'توضح سياسة الخصوصية هذه كيفية تعامل منصة مكعب مع المعلومات عند استخدام هذا الموقع.',
      dataTitle: 'المعلومات التي نستخدمها',
      dataText: 'لا يطلب مكعب إنشاء حساب. قد تُحفظ نتائج الألعاب في التخزين المحلي للمتصفح لعودة تقدمك لاحقاً، ولا نبيع المعلومات الشخصية.',
      thirdPartyTitle: 'الألعاب ومحتوى الأطراف الثالثة',
      thirdPartyText: 'بعض الألعاب مضمّنة من GameMonetize وقد تستخدم ملفات تعريف الارتباط أو التحليلات أو الإعلانات وممارسات الخصوصية الخاصة بها. يرجى مراجعة سياساتها عند فتح أي لعبة مضمّنة.',
      contactTitle: 'الأسئلة والاستفسارات',
      contactText: 'لأي استفسارات تتعلق بالخصوصية، يمكنك التواصل معنا عبر النموذج أدناه.',
      contactKicker: 'تواصل معنا',
      contactHeading: 'اتصل بنا',
      contactIntro: 'أرسل رسالتك وسيقوم تطبيق البريد الإلكتروني بتجهيزها لفريق مكعب.',
      nameLabel: 'الاسم',
      namePlaceholder: 'اسمك',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'you@example.com',
      subjectLabel: 'الموضوع',
      subjectPlaceholder: 'كيف يمكننا مساعدتك؟',
      messageLabel: 'الرسالة',
      messagePlaceholder: 'اكتب رسالتك هنا',
      sendButton: 'إرسال البريد',
      privacyLink: 'سياسة الخصوصية',
      contactLink: 'اتصل بنا'
    },
    categories: {
      all: 'الكل',
      action: 'أكشن',
      racing: 'سباق',
      arcade: 'أركيد',
      '3d': '3D',
      simulation: 'محاكاة',
      hypercasual: 'خفيفة',
      adventure: 'مغامرة',
      puzzle: 'ألغاز',
      multiplayer: 'جماعية',
      clicker: 'نقر',
      shooting: 'تصويب'
    },
    game: {
      category: 'لعبة 3D',
      memoryPrompt: 'احفظ التسلسل ثم اضغط الألوان',
      color1: 'اللون الأول',
      color2: 'اللون الثاني',
      color3: 'اللون الثالث',
      color4: 'اللون الرابع',
      clickHint: 'اضغط الهدف بسرعة!',
      clickTarget: 'هدف',
      time: 'الوقت',
      colorHint: 'اضغط لون الكلمة، وليس معنى الكلمة',
      red: 'أحمر',
      blue: 'أزرق',
      yellow: 'أصفر',
      green: 'أخضر',
      targetHint: 'أمسك الأهداف قبل اختفائها',
      target: 'هدف',
      policeCanvasLabel: 'لعبة مطاردة HTML5',
      policeHint: 'طارد السيارة الهاربة',
      chases: 'مطاردات',
      arenaCanvasLabel: 'لعبة قتال HTML5',
      arenaHint: 'اهزم الخصم قبل نفاد طاقتك',
      arenaRound: 'الجولة',
      ready: 'جاهز للبدء',
      startHint: 'اضغط ابدأ لتشغيل اللعبة.',
      start: 'ابدأ',
      playing: 'جاري اللعب...',
      replayPattern: 'إعادة النمط',
      policeAction: 'مطاردة',
      arenaAttack: 'هجوم',
      reloadEmbedded: 'إعادة تحميل',
      boost: 'اندفاع',
      overTitle: 'انتهت الجولة',
      finalScore: 'نتيجتك: {score}',
      playAgain: 'العب مجدداً',
      newBest: 'رقم قياسي جديد!',
      roundOver: 'انتهت الجولة',
      runnerLives: 'المحاولات المتبقية: {lives}',
      round: 'الجولة {round}',
      watch: 'احفظ التسلسل...',
      repeat: 'كرر التسلسل الآن',
      footballStatus: 'الوقت المتبقي: {seconds} ثانية',
      cookingStatus: 'الوقت المتبقي: {seconds} ثانية',
      battleStatus: 'أصب الأهداف قبل نفاد المحاولات!'
    },
    games: {
      brainrot: { title: 'Brainrot Fighting', description: 'معارك قتال سريعة وحماسية.', eyebrow: 'أكشن', instructions: 'تحكم بالماوس أو لوحة المفاتيح داخل إطار اللعبة.', badge: 'جديد' },
      mirage: { title: 'Mirage Stop', description: 'إدارة محطة طريق وتطوير خدماتها.', eyebrow: 'محاكاة', instructions: 'انقر وطور محطتك لكسب الأرباح.', badge: 'شائع' },
      superCount: { title: 'Super Count', description: 'لعبة حساب وسرعة بديهة خفيفة.', eyebrow: 'خفيفة', instructions: 'اختر الإجابات الصحيحة بسرعة.', badge: 'خفيف' },
      buddyKick: { title: 'Buddy Kick', description: 'أكشن وتفريغ طاقة بأسلوب أركيد.', eyebrow: 'أركيد', instructions: 'نفّذ الحركات واجمع النقاط.', badge: 'أركيد' },
      royalHelix: { title: 'Royal Helix', description: 'تجاوز الطبقات الحلزونية بحذر.', eyebrow: 'أركيد', instructions: 'وجّه الكرة وتجنب العوائق.', badge: 'أركيد' },
      epicPrankster: { title: 'Epic Prankster', description: 'مغامرة مقالب ثلاثية الأبعاد.', eyebrow: '3D', instructions: 'تحرك ونفّذ المهام دون أن تُكتشف.', badge: '3D' },
      dreamSalon: { title: 'My Dream Salon', description: 'إدارة صالون تجميل وتطويره.', eyebrow: 'خفيفة', instructions: 'اخدم الزبائن وطور الصالون.', badge: 'محاكاة' },
      busSimulator: { title: 'Dear Passengers Bus Simulator', description: 'قيادة حافلات المدينة وتوصيل الركاب.', eyebrow: 'مغامرة', instructions: 'قد الحافلة والتزم بالمسار والركاب.', badge: '3D' },
      shihabRun: { title: 'Shihab: World Run', description: 'ركض سريع وتجاوز عقبات عبر مدن متنوعة.', eyebrow: 'أركيد', instructions: 'اقفز وتفادَ العوائق لقطع أبعد مسافة.', badge: 'سريع' },
      mimicMart: { title: 'Mimic Mart', description: 'مغامرة ليلية ومراقبة داخل متجر.', eyebrow: 'مغامرة', instructions: 'افحص الزبائن وابقَ متيقظاً.', badge: 'تشويق' },
      barrowMarch: { title: 'The Barrow March', description: 'مغامرة واستراتيجية في طريق مظلم.', eyebrow: 'مغامرة', instructions: 'اختر خطواتك بعناية للتقدم.', badge: 'تكتيك' },
      projectBomb: { title: 'Project Bomb 2', description: 'ألغاز فيزيائية وتفجير مدروس.', eyebrow: 'ألغاز', instructions: 'وجّه القنابل لحل كل مرحلة.', badge: 'ألغاز' },
      obbyTsunami: { title: '+1 Obby Tsunami Runner', description: 'سباق عقبات ومنافسة جماعية.', eyebrow: 'جماعية', instructions: 'تقدم بسرعة وتفادَ الموجات.', badge: 'أونلاين' },
      lunarScrub: { title: 'Lunar Scrub', description: 'تنظيف سطح القمر وتطوير المعدات.', eyebrow: 'نقر', instructions: 'نظّف السطح واجمع الموارد للترقية.', badge: 'ممتع' },
      ironTank: { title: 'Iron Tank', description: 'معارك دبابات وتصويب مباشر.', eyebrow: 'تصويب', instructions: 'صوّب وأصب الأهداف المعادية.', badge: 'قتال' },
      skyParkour: { title: 'Sky Parkour', description: 'قفز ومغامرات في المرتفعات.', eyebrow: 'مغامرة', instructions: 'حافظ على توازنك واقفز بدقة.', badge: 'باركور' },
      crashCourier: { title: 'Crash Courier', description: 'توصيل سريع وسط زحام ومطاردات.', eyebrow: 'أكشن', instructions: 'أوصل الطلبات وتجنب الاصطدامات.', badge: 'أكشن' },
      armyRoadAssault: { title: 'Army Road Assault', description: 'سباق وهجوم على الطرق السريعة.', eyebrow: 'سباق', instructions: 'قد بسرعة وتفادَ العوائق.', badge: 'سباق' },
      apexSportsParking: { title: 'Apex Sports Parking', description: 'ركن سيارات رياضية بدقة ثلاثية الأبعاد.', eyebrow: '3D', instructions: 'وجّه السيارة بعناية نحو موقفها.', badge: '3D' },
      trafficRider: { title: 'Traffic Rider', description: 'قيادة وسرعة بين المركبات.', eyebrow: 'سباق', instructions: 'تجاوز السيارات بسرعات عالية.', badge: 'سباق' }
    }
  },
  en: {
    app: {
      pageTitle: 'Cube | 20 HTML5 Games',
      brandAria: 'Cube — Home',
      brand: 'Cube',
      brandSub: 'PLAY HUB',
      navLabel: 'Main navigation',
      navGames: 'Games',
      navCategories: 'Categories',
      languageToggleAria: 'Switch language to Arabic',
      languageEnglish: 'English',
      languageArabic: 'العربية',
      playerAria: 'Player status and best score',
      ready: 'Ready to play',
      eyebrow: 'Instant arcade hub',
      titleLine1: 'Play more.',
      titleAccent: 'Skip the boredom.',
      playNow: 'Play now',
      randomGame: 'Random game',
      statsGames: 'Ready games',
      statsRounds: 'Endless rounds',
      statsDownload: 'Download needed',
      toolbarLabel: 'Search and filter games',
      collectionKicker: 'Curated lineup',
      collectionTitle: 'Pick your game',
      searchPlaceholder: 'Search a game...',
      categoriesLabel: 'Categories',
      instant: 'Instant play',
      gamesLabel: 'Games list',
      emptyTitle: 'No matching game found',
      emptyText: 'Try another search term or pick a different category.',
      clearFilters: 'Show all games',
      howTitle: 'How to play?',
      howText: 'Click any card, read the quick instructions, then play with buttons or keyboard. Your best score is saved automatically.',
      footer: 'Made for fun. Play another round.',
      footerHint: 'No download required',
      close: 'Close',
      score: 'Score',
      left: 'Left',
      right: 'Right',
      results: 'Showing {count} games',
      best: 'Best',
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
      storageReadError: 'Could not read saved scores locally.',
      storageWriteError: 'Could not save scores locally.'
    },
    legal: {
      legalLabel: 'Legal and contact information',
      privacyKicker: 'Your privacy',
      privacyTitle: 'Privacy Policy',
      privacyIntro: 'This privacy policy explains how Cube handles information when you use this website.',
      dataTitle: 'Information we use',
      dataText: 'Cube does not ask you to create an account. Game scores may be saved in local browser storage so your progress can appear again later. We do not sell personal information.',
      thirdPartyTitle: 'Games and third-party content',
      thirdPartyText: 'Some games are embedded from GameMonetize. Those games may have their own cookies, analytics, advertising and privacy practices. Please review their policies when you open an embedded game.',
      contactTitle: 'Questions',
      contactText: 'For privacy questions, contact us using the form below.',
      contactKicker: 'Get in touch',
      contactHeading: 'Contact Us',
      contactIntro: 'Send a message and your email app will prepare it for the Cube team.',
      nameLabel: 'Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email',
      emailPlaceholder: 'you@example.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'How can we help?',
      messageLabel: 'Message',
      messagePlaceholder: 'Write your message',
      sendButton: 'Send email',
      privacyLink: 'Privacy Policy',
      contactLink: 'Contact Us'
    },
    categories: {
      all: 'All',
      action: 'Action',
      racing: 'Racing',
      arcade: 'Arcade',
      '3d': '3D',
      simulation: 'Simulation',
      hypercasual: 'Hypercasual',
      adventure: 'Adventure',
      puzzle: 'Puzzle',
      multiplayer: 'Multiplayer',
      clicker: 'Clicker',
      shooting: 'Shooting'
    },
    game: {
      category: '3D Game',
      memoryPrompt: 'Memorize the sequence then tap the colors',
      color1: 'Color 1',
      color2: 'Color 2',
      color3: 'Color 3',
      color4: 'Color 4',
      clickHint: 'Tap the target fast!',
      clickTarget: 'Target',
      time: 'Time',
      colorHint: 'Tap the color of the word, not its meaning',
      red: 'Red',
      blue: 'Blue',
      yellow: 'Yellow',
      green: 'Green',
      targetHint: 'Catch targets before they disappear',
      target: 'Target',
      policeCanvasLabel: 'HTML5 chase game',
      policeHint: 'Chase the runaway car',
      chases: 'Chases',
      arenaCanvasLabel: 'HTML5 battle game',
      arenaHint: 'Defeat your opponent before your energy runs out',
      arenaRound: 'Round',
      ready: 'Ready to start',
      startHint: 'Press Start to launch the game.',
      start: 'Start',
      playing: 'Playing...',
      replayPattern: 'Replay pattern',
      policeAction: 'Chase',
      arenaAttack: 'Attack',
      reloadEmbedded: 'Reload game',
      boost: 'Boost',
      overTitle: 'Round over',
      finalScore: 'Your score: {score}',
      playAgain: 'Play again',
      newBest: 'New high score!',
      roundOver: 'Round finished',
      runnerLives: 'Lives left: {lives}',
      round: 'Round {round}',
      watch: 'Watch the sequence...',
      repeat: 'Repeat the sequence',
      footballStatus: 'Time left: {seconds}s',
      cookingStatus: 'Time left: {seconds}s',
      battleStatus: 'Hit targets before lives run out!'
    },
    games: {
      brainrot: { title: 'Brainrot Fighting', description: 'Fast-paced arena fighting action.', eyebrow: 'Action', instructions: 'Use mouse or keyboard controls inside the game frame.', badge: 'New' },
      mirage: { title: 'Mirage Stop', description: 'Build and upgrade a highway stop.', eyebrow: 'Simulation', instructions: 'Tap and upgrade services to earn cash.', badge: 'Popular' },
      superCount: { title: 'Super Count', description: 'Quick counting and reflex fun.', eyebrow: 'Hypercasual', instructions: 'Pick the right answer quickly.', badge: 'Casual' },
      buddyKick: { title: 'Buddy Kick', description: 'Arcade stress-relief action.', eyebrow: 'Arcade', instructions: 'Trigger actions and rack up points.', badge: 'Arcade' },
      royalHelix: { title: 'Royal Helix', description: 'Drop through spiral platforms carefully.', eyebrow: 'Arcade', instructions: 'Guide your drop and avoid hazards.', badge: 'Arcade' },
      epicPrankster: { title: 'Epic Prankster', description: '3D prank and stealth adventure.', eyebrow: '3D', instructions: 'Move carefully and complete objectives.', badge: '3D' },
      dreamSalon: { title: 'My Dream Salon', description: 'Run and grow a beauty salon.', eyebrow: 'Hypercasual', instructions: 'Serve customers and upgrade your shop.', badge: 'Simulation' },
      busSimulator: { title: 'Dear Passengers Bus Simulator', description: 'Drive city buses and transport passengers.', eyebrow: 'Adventure', instructions: 'Drive safely and reach stops on time.', badge: '3D' },
      shihabRun: { title: 'Shihab: World Run', description: 'Fast 3D runner across global cities.', eyebrow: 'Arcade', instructions: 'Jump and dodge obstacles to go further.', badge: 'Fast' },
      mimicMart: { title: 'Mimic Mart', description: 'Night-shift mystery and survival.', eyebrow: 'Adventure', instructions: 'Check visitors and stay alert.', badge: 'Thriller' },
      barrowMarch: { title: 'The Barrow March', description: 'Dark-road tactical adventure.', eyebrow: 'Adventure', instructions: 'Choose your path wisely to advance.', badge: 'Tactics' },
      projectBomb: { title: 'Project Bomb 2', description: 'Physics blast puzzles across stages.', eyebrow: 'Puzzle', instructions: 'Aim blasts to clear each puzzle.', badge: 'Puzzle' },
      obbyTsunami: { title: '+1 Obby Tsunami Runner', description: 'Obstacle dash and multiplayer action.', eyebrow: 'Multiplayer', instructions: 'Keep moving and dodge incoming waves.', badge: 'Online' },
      lunarScrub: { title: 'Lunar Scrub', description: 'Clean moon dust and upgrade gear.', eyebrow: 'Clicker', instructions: 'Scrub surfaces and upgrade tools.', badge: 'Fun' },
      ironTank: { title: 'Iron Tank', description: 'Tank combat and target shooting.', eyebrow: 'Shooting', instructions: 'Aim and hit enemy targets.', badge: 'Combat' },
      skyParkour: { title: 'Sky Parkour', description: 'High-altitude parkour jumps.', eyebrow: 'Adventure', instructions: 'Time your moves and stay on track.', badge: 'Parkour' },
      crashCourier: { title: 'Crash Courier', description: 'High-speed delivery action.', eyebrow: 'Action', instructions: 'Deliver fast while avoiding crashes.', badge: 'Action' },
      armyRoadAssault: { title: 'Army Road Assault', description: 'Highway assault and driving.', eyebrow: 'Racing', instructions: 'Drive fast and dodge road threats.', badge: 'Racing' },
      apexSportsParking: { title: 'Apex Sports Parking', description: '3D precision sports car parking.', eyebrow: '3D', instructions: 'Steer carefully into the parking spot.', badge: '3D' },
      trafficRider: { title: 'Traffic Rider', description: 'High-speed weaving through traffic.', eyebrow: 'Racing', instructions: 'Overtake traffic at high speed.', badge: 'Racing' }
    }
  }
};

function readCatalogValue(catalog, key) {
  return key.split('.').reduce((value, part) => (value && Object.prototype.hasOwnProperty.call(value, part) ? value[part] : undefined), catalog);
}

function interpolate(text, values) {
  if (!values || typeof text !== 'string') return text;
  return text.replace(/\{(\w+)\}/g, (_, name) => (values[name] !== undefined ? values[name] : `{${name}}`));
}

const t = (key, values) => {
  const localValue = readCatalogValue(catalogCache[activeLocale], key);
  if (typeof localValue === 'string') return interpolate(localValue, values);
  const fallbackValue = readCatalogValue(fallbackCatalogs[activeLocale], key) ?? readCatalogValue(fallbackCatalogs.ar, key);
  if (typeof fallbackValue === 'string') return interpolate(fallbackValue, values);
  return key;
};

async function loadCatalogs() {
  const locales = ['ar', 'en'];
  await Promise.all(locales.map(async (locale) => {
    try {
      const response = await fetch(`locales/${locale}.json`, { cache: 'no-store' });
      if (!response.ok) throw new Error(`Catalog ${locale} returned ${response.status}`);
      const json = await response.json();
      catalogCache[locale] = { ...fallbackCatalogs[locale], ...json };
    } catch (error) {
      catalogCache[locale] = fallbackCatalogs[locale];
    }
  }));
}

function applyLocalizedDom() {
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-aria-label]').forEach((node) => {
    node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel));
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder));
  });
  document.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.setAttribute('title', t(node.dataset.i18nTitle));
  });

  document.documentElement.lang = activeLocale === 'ar' ? 'ar' : 'en';
  document.documentElement.dir = activeLocale === 'ar' ? 'rtl' : 'ltr';
  document.title = t('app.pageTitle');

  const toggle = el('languageToggle');
  if (toggle) {
    const labelNode = toggle.querySelector('#languageToggleText') || toggle;
    labelNode.textContent = activeLocale === 'ar' ? t('app.languageEnglish') : t('app.languageArabic');
    toggle.setAttribute('aria-pressed', String(activeLocale === 'en'));
  }

  renderFilters();
  renderCards();

  if (state.current && gameData[state.current]) {
    const game = gameData[state.current];
    if (el('gameTitle')) el('gameTitle').textContent = t(game.title);
    if (el('gameEyebrow')) el('gameEyebrow').textContent = t(game.eyebrow);
    if (el('gameInstructions')) el('gameInstructions').textContent = t(game.instructions);
  }
}

function readLocalStore(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null;
  }
}

function writeLocalStore(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    memoryStorage[key] = value;
  }
}

async function setAppLocale(locale) {
  const nextLocale = locale === 'en' ? 'en' : 'ar';
  activeLocale = nextLocale;
  writeLocalStore('cube_lang', nextLocale);
  applyLocalizedDom();
}

const STORAGE_KEY = 'cube-play-hub-scores-v4';
const LEGACY_STORAGE_KEY = 'cube-play-hub-scores-v3';
const gameData = {
  brainrot: { title: 'games.brainrot.title', description: 'games.brainrot.description', eyebrow: 'games.brainrot.eyebrow', instructions: 'games.brainrot.instructions', category: 'action', difficulty: 'hard', visual: 'visual-brainrot', badge: 'games.brainrot.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/yrudpav3txainq4xue1j1vsumh0x21mj/', thumb: 'https://img.gamemonetize.com/yrudpav3txainq4xue1j1vsumh0x21mj/512x384.jpg' },
  mirage: { title: 'games.mirage.title', description: 'games.mirage.description', eyebrow: 'games.mirage.eyebrow', instructions: 'games.mirage.instructions', category: 'simulation', difficulty: 'medium', visual: 'visual-mirage', badge: 'games.mirage.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/gpid0d6ibs366a3p1ymmjl50vtdltp3x/', thumb: 'https://img.gamemonetize.com/gpid0d6ibs366a3p1ymmjl50vtdltp3x/512x384.jpg' },
  superCount: { title: 'games.superCount.title', description: 'games.superCount.description', eyebrow: 'games.superCount.eyebrow', instructions: 'games.superCount.instructions', category: 'hypercasual', difficulty: 'easy', visual: 'visual-mirage', badge: 'games.superCount.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/qgdfk0wll85trk8segyqxhvvq0l5ccot/', thumb: 'https://img.gamemonetize.com/qgdfk0wll85trk8segyqxhvvq0l5ccot/512x384.jpg' },
  buddyKick: { title: 'games.buddyKick.title', description: 'games.buddyKick.description', eyebrow: 'games.buddyKick.eyebrow', instructions: 'games.buddyKick.instructions', category: 'arcade', difficulty: 'medium', visual: 'visual-brainrot', badge: 'games.buddyKick.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.games/uet2hsk8f0n3z57c090m6446reyr1e93/', thumb: 'https://img.gamemonetize.com/5619zg9qpx36cf48dkcof8v06wl4q00w/512x384.jpg' },
  royalHelix: { title: 'games.royalHelix.title', description: 'games.royalHelix.description', eyebrow: 'games.royalHelix.eyebrow', instructions: 'games.royalHelix.instructions', category: 'arcade', difficulty: 'medium', visual: 'visual-mirage', badge: 'games.royalHelix.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/uet2hsk8f0n3z57c090m6446reyr1e93/', thumb: 'https://img.gamemonetize.com/uet2hsk8f0n3z57c090m6446reyr1e93/512x384.jpg' },
  epicPrankster: { title: 'games.epicPrankster.title', description: 'games.epicPrankster.description', eyebrow: 'games.epicPrankster.eyebrow', instructions: 'games.epicPrankster.instructions', category: '3d', difficulty: 'medium', visual: 'visual-prankster', badge: 'games.epicPrankster.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/s3rlk8eac5r9p0qfaprg02c4l228qaws/', thumb: 'https://img.gamemonetize.com/s3rlk8eac5r9p0qfaprg02c4l228qaws/512x384.jpg' },
  dreamSalon: { title: 'games.dreamSalon.title', description: 'games.dreamSalon.description', eyebrow: 'games.dreamSalon.eyebrow', instructions: 'games.dreamSalon.instructions', category: 'hypercasual', difficulty: 'easy', visual: 'visual-mirage', badge: 'games.dreamSalon.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/mewd9rbeh84gxk638tous7xu8ezzpe8k/', thumb: 'https://img.gamemonetize.com/mewd9rbeh84gxk638tous7xu8ezzpe8k/512x384.jpg' },
  busSimulator: { title: 'games.busSimulator.title', description: 'games.busSimulator.description', eyebrow: 'games.busSimulator.eyebrow', instructions: 'games.busSimulator.instructions', category: 'adventure', difficulty: 'medium', visual: 'visual-police', badge: 'games.busSimulator.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/j0cfdig4xwwajqq0i2c1muchxsu5dvl7/', thumb: 'https://img.gamemonetize.com/j0cfdig4xwwajqq0i2c1muchxsu5dvl7/512x384.jpg' },
  shihabRun: { title: 'games.shihabRun.title', description: 'games.shihabRun.description', eyebrow: 'games.shihabRun.eyebrow', instructions: 'games.shihabRun.instructions', category: 'arcade', difficulty: 'medium', visual: 'visual-runner', badge: 'games.shihabRun.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/amsig1armnkgi7ls6cr5qrr86z4g5kjg/', thumb: 'https://img.gamemonetize.com/amsig1armnkgi7ls6cr5qrr86z4g5kjg/512x384.jpg' },
  mimicMart: { title: 'games.mimicMart.title', description: 'games.mimicMart.description', eyebrow: 'games.mimicMart.eyebrow', instructions: 'games.mimicMart.instructions', category: 'adventure', difficulty: 'hard', visual: 'visual-prankster', badge: 'games.mimicMart.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/d9704ukr3jscxtiwffplzyvo8gz7iasf/', thumb: 'https://img.gamemonetize.com/d9704ukr3jscxtiwffplzyvo8gz7iasf/512x384.jpg' },
  barrowMarch: { title: 'games.barrowMarch.title', description: 'games.barrowMarch.description', eyebrow: 'games.barrowMarch.eyebrow', instructions: 'games.barrowMarch.instructions', category: 'adventure', difficulty: 'hard', visual: 'visual-brainrot', badge: 'games.barrowMarch.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/wlt44xm6wds52li88250geduq589p36j/', thumb: 'https://img.gamemonetize.com/wlt44xm6wds52li88250geduq589p36j/512x384.jpg' },
  projectBomb: { title: 'games.projectBomb.title', description: 'games.projectBomb.description', eyebrow: 'games.projectBomb.eyebrow', instructions: 'games.projectBomb.instructions', category: 'puzzle', difficulty: 'medium', visual: 'visual-puzzle', badge: 'games.projectBomb.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/j9jw4srazphp3pdik2vfb2xw8yfxyzdv/', thumb: 'https://img.gamemonetize.com/j9jw4srazphp3pdik2vfb2xw8yfxyzdv/512x384.jpg' },
  obbyTsunami: { title: 'games.obbyTsunami.title', description: 'games.obbyTsunami.description', eyebrow: 'games.obbyTsunami.eyebrow', instructions: 'games.obbyTsunami.instructions', category: 'multiplayer', difficulty: 'hard', visual: 'visual-brainrot', badge: 'games.obbyTsunami.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/w0ujd9rau85b3gee4zy3c8du6rmrp38b/', thumb: 'https://img.gamemonetize.com/w0ujd9rau85b3gee4zy3c8du6rmrp38b/512x384.jpg' },
  lunarScrub: { title: 'games.lunarScrub.title', description: 'games.lunarScrub.description', eyebrow: 'games.lunarScrub.eyebrow', instructions: 'games.lunarScrub.instructions', category: 'clicker', difficulty: 'easy', visual: 'visual-mirage', badge: 'games.lunarScrub.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/cj7pqr02rz4krrlsx5i1hcx3geuq0r53/', thumb: 'https://img.gamemonetize.com/cj7pqr02rz4krrlsx5i1hcx3geuq0r53/512x384.jpg' },
  ironTank: { title: 'games.ironTank.title', description: 'games.ironTank.description', eyebrow: 'games.ironTank.eyebrow', instructions: 'games.ironTank.instructions', category: 'shooting', difficulty: 'hard', visual: 'visual-tank', badge: 'games.ironTank.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/kv65vdysgxx9n00pdvhjh8vmg888knc9/', thumb: 'https://img.gamemonetize.com/kv65vdysgxx9n00pdvhjh8vmg888knc9/512x384.jpg' },
  skyParkour: { title: 'games.skyParkour.title', description: 'games.skyParkour.description', eyebrow: 'games.skyParkour.eyebrow', instructions: 'games.skyParkour.instructions', category: 'adventure', difficulty: 'medium', visual: 'visual-runner', badge: 'games.skyParkour.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/qjd42w0lcnlfbryjkv23kstutsjnjk8y/', thumb: 'https://img.gamemonetize.com/qjd42w0lcnlfbryjkv23kstutsjnjk8y/512x384.jpg' },
  crashCourier: { title: 'games.crashCourier.title', description: 'games.crashCourier.description', eyebrow: 'games.crashCourier.eyebrow', instructions: 'games.crashCourier.instructions', category: 'action', difficulty: 'hard', visual: 'visual-courier', badge: 'games.crashCourier.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/8jfax4mgg83528mf07v90lf8bz00h1e0/', thumb: 'https://img.gamemonetize.com/8jfax4mgg83528mf07v90lf8bz00h1e0/512x384.jpg' },
  armyRoadAssault: { title: 'games.armyRoadAssault.title', description: 'games.armyRoadAssault.description', eyebrow: 'games.armyRoadAssault.eyebrow', instructions: 'games.armyRoadAssault.instructions', category: 'racing', difficulty: 'medium', visual: 'visual-army', badge: 'games.armyRoadAssault.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/c83osuovccp8pz2g7xjk0hr436euxd0i/', thumb: 'https://img.gamemonetize.com/c83osuovccp8pz2g7xjk0hr436euxd0i/512x384.jpg' },
  apexSportsParking: { title: 'games.apexSportsParking.title', description: 'games.apexSportsParking.description', eyebrow: 'games.apexSportsParking.eyebrow', instructions: 'games.apexSportsParking.instructions', category: '3d', difficulty: 'medium', visual: 'visual-race', badge: 'games.apexSportsParking.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/uultisouiscciw6trcxwexfjksvgp6nn/', thumb: 'https://img.gamemonetize.com/uultisouiscciw6trcxwexfjksvgp6nn/512x384.jpg' },
  trafficRider: { title: 'games.trafficRider.title', description: 'games.trafficRider.description', eyebrow: 'games.trafficRider.eyebrow', instructions: 'games.trafficRider.instructions', category: 'racing', difficulty: 'hard', visual: 'visual-race', badge: 'games.trafficRider.badge', scene: 'embeddedScene', embedUrl: 'https://html5.gamemonetize.co/c9xqrzl9xi3t35362p4ny2vjf88tmfst/', thumb: 'https://img.gamemonetize.com/c9xqrzl9xi3t35362p4ny2vjf88tmfst/512x384.jpg' },
};

const categories = ['all', 'action', 'racing', 'arcade', '3d', 'simulation', 'hypercasual', 'adventure', 'puzzle', 'multiplayer', 'clicker', 'shooting'];
const state = {
  current: null, running: false, score: 0,
  bests: { brainrot: 0, mirage: 0, superCount: 0, buddyKick: 0, royalHelix: 0, epicPrankster: 0, dreamSalon: 0, busSimulator: 0, shihabRun: 0, mimicMart: 0, barrowMarch: 0, projectBomb: 0, obbyTsunami: 0, lunarScrub: 0, ironTank: 0, skyParkour: 0, crashCourier: 0, armyRoadAssault: 0, apexSportsParking: 0, trafficRider: 0 },
  raf: 0, timer: 0, timeouts: [], lastFrame: 0, memoryToken: 0, memoryLocked: true,
  runnerX: 50, runnerPlayerX: 50, runnerY: -12, runnerMisses: 0,
  raceX: 50, racePlayerX: 50, raceY: -15, raceSpeed: .034,
  memorySequence: [], memoryIndex: 0, memoryRound: 0,
  clickTime: 15, colorAnswer: '', colorTime: 20, targetLives: 3,
  policeX: 50, policeTargetX: 50, policeTargetY: -18, policeMisses: 0, policeSpeed: .032, policeOffset: 0, policeBoost: 0,
  policeCanvas: null, policeCtx: null, arenaCanvas: null, arenaCtx: null,
  arenaPlayer: { x: 210, y: 390, vx: 0, vy: 0, health: 100, facing: 1, onGround: true, attack: 0, hurt: 0 },
  arenaEnemy: { x: 690, y: 390, vx: 0, vy: 0, health: 100, facing: -1, onGround: true, attack: 0, hurt: 0, aiCooldown: 0 },
  arenaWins: 0, arenaLastAttack: 0,
  filters: { category: 'all', query: '' },
};

const el = (id) => document.getElementById(id);
const modal = el('gameModal');
const overlay = el('gameOverlay');
const status = el('gameStatus');
const sceneIds = Object.values(gameData).map((game) => game.scene);

function showStatus(message, tone = 'normal') {
  if (!status) return;
  status.textContent = message || '';
  status.style.color = tone === 'error' ? 'var(--accent)' : 'var(--primary)';
}
function addText(parent, tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  parent.appendChild(node);
  return node;
}
function renderFilters() {
  const holder = el('categoryFilters');
  if (!holder) return;
  holder.replaceChildren();
  categories.forEach((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `category-filter${state.filters.category === category ? ' is-active' : ''}`;
    button.textContent = t(`categories.${category}`);
    button.addEventListener('click', () => {
      state.filters.category = category;
      renderFilters();
      renderCards();
    });
    holder.appendChild(button);
  });
}
function renderCards() {
  const grid = el('games');
  if (!grid) return;
  grid.replaceChildren();
  const query = state.filters.query.trim().toLocaleLowerCase();
  const filtered = Object.entries(gameData).filter(([key, game]) => {
    const categoryMatch = state.filters.category === 'all' || game.category === state.filters.category;
    const text = `${t(game.title)} ${t(game.description)}`.toLocaleLowerCase();
    return categoryMatch && (!query || text.includes(query));
  });
  if (el('resultsText')) el('resultsText').textContent = t('app.results', { count: filtered.length });
  if (el('emptyState')) el('emptyState').hidden = filtered.length > 0;
  filtered.forEach(([key, game], index) => {
    const card = document.createElement('article');
    card.className = 'game-card';
    const top = document.createElement('div');
    top.className = 'card-topline';
    addText(top, 'span', 'game-number', String(index + 1).padStart(2, '0'));
    addText(top, 'span', `card-badge${key === 'race' || key === 'battle' ? ' hot' : ''}`, t(game.badge));
    card.appendChild(top);
    const visual = document.createElement('div');
    visual.className = `card-visual ${game.visual}`;
    visual.setAttribute('aria-hidden', 'true');
    if (game.thumb) {
      visual.style.backgroundImage = `linear-gradient(180deg, rgba(5,11,21,.04), rgba(5,11,21,.78)), url("${game.thumb}")`;
      visual.classList.add('has-thumb');
    }
    card.appendChild(visual);
    const content = document.createElement('div');
    content.className = 'card-content';
    addText(content, 'h3', '', t(game.title));
    addText(content, 'p', '', t(game.description));
    const meta = document.createElement('div');
    meta.className = 'card-meta';
    addText(meta, 'span', `difficulty ${game.difficulty}`, t(`app.${game.difficulty}`));
    const best = document.createElement('span');
    best.className = 'best';
    best.textContent = `★ ${t('app.best')} `;
    const bestValue = document.createElement('b');
    bestValue.textContent = String(state.bests[key]);
    best.appendChild(bestValue);
    meta.appendChild(best);
    content.appendChild(meta);
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'play-button';
    play.dataset.game = key;
    addText(play, 'span', '', t('app.playNow'));
    addText(play, 'span', '', '←');
    play.addEventListener('click', () => openGame(key));
    content.appendChild(play);
    card.appendChild(content);
    grid.appendChild(card);
  });
}
function renderBests() {
  if (el('bestScore')) el('bestScore').textContent = String(Math.max(0, ...Object.values(state.bests)));
  renderCards();
}
async function loadScores() {
  try {
    let raw = readLocalStore(STORAGE_KEY);
    const fromLegacy = !raw;
    if (!raw) raw = readLocalStore(LEGACY_STORAGE_KEY);
    if (!raw) {
      renderBests();
      return;
    }
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    const sourceKeys = fromLegacy ? { runner: 'star', puzzle: 'memory', race: 'meteor', football: 'click
