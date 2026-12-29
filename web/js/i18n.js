/* Arayüz metinleri. Arayüz kaynak dilde gösterilir. */
(function (global) {
  "use strict";

  var LANGS = ["tr", "en", "de", "ar", "zh", "es"];
  var PAIR_KEY = "englearn.pair.v1";
  var SPEECH = { tr: "tr-TR", en: "en-US", de: "de-DE", ar: "ar-SA", zh: "zh-CN", es: "es-ES" };
  var HTML_LANG = { tr: "tr", en: "en", de: "de", ar: "ar", zh: "zh-CN", es: "es" };

  var STRINGS = {
    tr: {
      brandSub: "6 dilde kelime ve cümle öğren",
      startGo: "Başla",
      skip: "İçeriğe geç",
      navHome: "Ana Sayfa", navLessons: "Dersler", navCards: "Kartlar", navQuiz: "Alıştırma", navProgress: "İlerleme",
      homeTitle: "Dile sakin ve düzenli bir başlangıç",
      homeLead: "Kaynak dilinizi ve öğrenmek istediğiniz dili seçin. Kelime kartları, kalıp cümleler ve alıştırmalar bu çifte göre çalışır.",
      startNext: "Sıradaki üniteye başla", openLessons: "Ders listesini aç",
      howTitle: "Nasıl çalışır?",
      howBody: "Her ünitede konu özeti, yirmi dört kelime, kalıp cümleler ve alıştırmalar vardır. İlerlemeniz hedef dile göre bu cihazda saklanır.",
      sourceLang: "Bildiğim dil", targetLang: "Öğrenmek istediğim dil", swapLangs: "Dilleri değiştir",
      completedUnits: "Tamamlanan ünite", learnedWords: "Öğrenilen kelime", nextUnit: "Sıradaki ünite", overall: "Genel ilerleme",
      lessonsTitle: "Ders üniteleri", lessonsLead: "On ünite seçtiğiniz dil çiftine göre açılır. Bir üniteyi açarak kelimeleri ve kalıp cümleleri görebilirsiniz.",
      words: "kelime", sentences: "kalıp cümle", exercises: "alıştırma", learned: "öğrenildi",
      score: "Skor", quizNone: "Alıştırma çözülmedi", done: "Tamamlandı", inProgress: "Devam ediyor", notStarted: "Başlanmadı",
      openUnit: "Üniteyi aç", goCards: "Kartlara geç", goQuiz: "Alıştırmalar", allUnits: "Tüm üniteler",
      wordsTitle: "Kelimeler", sentencesTitle: "Kalıp Cümleler", listen: "Dinle", reading: "Okunuş",
      cardsTitle: "Kelime kartı", cardsLead: "Kartı çevirmek için üzerine dokunun. Ön yüzde hedef dil, arka yüzde kaynak dil ve örnek cümleler vardır.",
      unit: "Ünite", rate: "Okuma hızı", rateNormal: "Normal", rateSlow: "Yavaş",
      flipHint: "Anlamı görmek için kartı çevirin", sourceMeaning: "Kaynak dildeki anlam",
      prev: "Önceki", learnedBtn: "Öğrendim", reviewBtn: "Tekrar Et", next: "Sonraki",
      unitQuiz: "Bu ünitenin alıştırmaları",
      statusLearned: "Bu kelime öğrenildi olarak işaretli.", statusReview: "Bu kelime tekrar listesinde.", statusNone: "Henüz işaretlenmedi.",
      speechOk: "Cihazınızdaki ses motoru ile telaffuz çalınır. İnternet gerekmez.",
      speechTry: "Ses motoru yanıt vermedi veya yüklü ses bulunamadı. Okunuş ipucunu kullanın.",
      speechNone: "Bu cihazda konuşma motoru bulunamadı. Okunuş ipucunu kullanın.",
      speechFallback: "Görsel okunuş yedeği", speechRepeat: "Yüksek sesle tekrar edin",
      listenWord: "Telaffuzu dinle", tryWord: "Telaffuzu dene",
      quizTitle: "Alıştırmalar", quizLead: "Çoktan seçmeli, boşluk doldurma ve cümle kurma sorularıyla üniteyi pekiştirin.",
      question: "Soru", hint: "İpucu", check: "Kontrol et", undo: "Geri al", clear: "Temizle",
      orderHelp: "Karışık kelimelere dokunarak cümleyi kurun.", orderEmpty: "Kelimelere dokunarak cümleyi kurun.",
      correct: "Doğru!", wrong: "Yanlış. Doğru yanıt:", nextQ: "Sonraki soru", seeResult: "Sonucu gör",
      quizDone: "Alıştırma tamamlandı", yourScore: "Puanınız", scoreSaved: "Skor bu cihazda kaydedildi.",
      retry: "Yeniden çöz", seeProgress: "İlerlemeyi gör", savedScore: "Kayıtlı skor", noScore: "Bu ünite için henüz skor kaydı yok.",
      progressTitle: "İlerlemeniz", progressLead: "Tamamlanan üniteler, öğrenilen kelimeler ve skorlar seçili hedef dil için saklanır.",
      reviewList: "Tekrar listesi", solvedQuiz: "Çözülen alıştırma", unitStatus: "Ünite durumu", learnedList: "Öğrenilen kelimeler",
      noLearned: "Henüz öğrenildi olarak işaretlenen kelime yok.", reset: "İlerlemeyi sıfırla",
      resetConfirm: "Bu hedef dildeki ilerleme silinsin mi? Bu işlem geri alınamaz.", resetDone: "İlerleme sıfırlandı.",
      account: "Hesabım", loginRegister: "Giriş / Kayıt", logout: "Çıkış",
      accountLead: "Giriş yaparsanız ilerlemeniz sunucuya kaydedilir. Giriş yapmadan da dersleri kullanabilirsiniz.",
      login: "Giriş Yap", register: "Kayıt Ol", email: "E-posta", password: "Şifre", displayName: "Görünen ad",
      passwordRule: "Şifre en az 8 karakter olmalı ve en az bir harf ile bir rakam içermelidir.",
      sessionOpen: "Oturum açık", username: "Kullanıcı adı", lastSync: "Son eşitleme", neverSync: "Henüz eşitlenmedi",
      syncNow: "Şimdi Eşitle", logoutFull: "Çıkış Yap",
      needEmailPass: "E-posta ve şifre gerekli.", loggingIn: "Giriş yapılıyor…", loginFail: "Giriş başarısız.",
      loginOk: "Giriş başarılı. İlerlemeniz eşitlendi.", needName: "Görünen ad gerekli.", badEmail: "Geçerli bir e-posta adresi girin.",
      registering: "Kayıt yapılıyor…", registerFail: "Kayıt başarısız.", registerOk: "Kayıt tamamlandı. Hoş geldiniz!",
      syncing: "Eşitleniyor…", sessionEnded: "Oturum sona ermiş. Lütfen tekrar giriş yapın.",
      offline: "Çevrimdışısınız. İlerlemeniz bu cihazda saklanıyor.", syncOk: "Eşitleme tamamlandı.",
      syncFail: "Eşitleme yapılamadı. Bağlantınızı kontrol edin.", loggedOut: "Çıkış yapıldı. İlerlemeniz bu cihazda kalmaya devam eder.",
      passLen: "Şifre en az 8 karakter olmalı.", passMix: "Şifre en az bir harf ve bir rakam içermeli.",
      noConnection: "Bağlantı yok.", cardOf: "Kart", flipCard: "Kartı çevir", blankAnswer: "Boşluk yanıtı",
      builtSentence: "Kurulan cümle",
      share: "Paylaş", shareTitle: "Paylaşım kartı", shareClose: "Kapat",
      shareSquare: "Kare", shareStory: "Dikey", themeTeal: "Turkuaz", themeNight: "Gece", themeWarm: "Sıcak",
      shareDevice: "Paylaşım menüsü", shareDownload: "Görseli indir", shareInstagram: "Instagram",
      shareCopyImage: "Görseli kopyala", shareCopyText: "Metni kopyala",
      shareDownloadFirst: "X, Facebook ve Threads görseli kendiliğinden eklemez. Önce görseli indirin.",
      shareInstagramHelp: "Görsel indirildi, Instagram'da yeni gönderi/hikaye olarak yükleyebilirsin.",
      shareCopied: "Panoya kopyalandı.", shareCopyFail: "Kopyalanamadı.", shareShared: "Paylaşım açıldı.", shareFailed: "Kart oluşturulamadı.",
      shareText: "\"{word}\" = \"{meaning}\" — 6 Dil ile {lang} öğreniyorum gurcanhoca.com/6dil",
      langNames: { tr: "Türkçe", en: "İngilizce", de: "Almanca", ar: "Arapça", zh: "Çince", es: "İspanyolca" }
    }
  };

  function copyEn() {
    return {
      brandSub: "Learn words and sentences in 6 languages",
      startGo: "Start", skip: "Skip to content",
      navHome: "Home", navLessons: "Lessons", navCards: "Cards", navQuiz: "Practice", navProgress: "Progress",
      homeTitle: "A calm, steady start in a new language",
      homeLead: "Choose the language you know and the language you want to learn. Cards, phrases and practice follow that pair.",
      startNext: "Start the next unit", openLessons: "Open the lesson list",
      howTitle: "How it works",
      howBody: "Each unit has a summary, twenty-four words, useful sentences and practice. Progress is stored on this device for the target language.",
      sourceLang: "Language I know", targetLang: "Language I want to learn", swapLangs: "Swap languages",
      completedUnits: "Completed units", learnedWords: "Learned words", nextUnit: "Next unit", overall: "Overall progress",
      lessonsTitle: "Lesson units", lessonsLead: "Ten units open for the language pair you chose. Open a unit to see words and useful sentences.",
      words: "words", sentences: "phrases", exercises: "exercises", learned: "learned",
      score: "Score", quizNone: "Practice not done", done: "Completed", inProgress: "In progress", notStarted: "Not started",
      openUnit: "Open unit", goCards: "Go to cards", goQuiz: "Practice", allUnits: "All units",
      wordsTitle: "Words", sentencesTitle: "Useful sentences", listen: "Listen", reading: "Reading",
      cardsTitle: "Word card", cardsLead: "Tap the card to turn it. The front shows the target language; the back shows your language and examples.",
      unit: "Unit", rate: "Speaking rate", rateNormal: "Normal", rateSlow: "Slow",
      flipHint: "Turn the card to see the meaning", sourceMeaning: "Meaning in your language",
      prev: "Previous", learnedBtn: "I know this", reviewBtn: "Review", next: "Next",
      unitQuiz: "Practice for this unit",
      statusLearned: "This word is marked as learned.", statusReview: "This word is on the review list.", statusNone: "Not marked yet.",
      speechOk: "Pronunciation uses the speech engine on your device. No internet is needed.",
      speechTry: "The speech engine did not respond or no voice is installed. Use the reading hint.",
      speechNone: "No speech engine was found on this device. Use the reading hint.",
      speechFallback: "Reading fallback", speechRepeat: "Repeat aloud",
      listenWord: "Listen", tryWord: "Try pronunciation",
      quizTitle: "Practice", quizLead: "Review the unit with multiple choice, gap fill and sentence building.",
      question: "Question", hint: "Hint", check: "Check", undo: "Undo", clear: "Clear",
      orderHelp: "Tap the mixed words to build the sentence.", orderEmpty: "Tap the words to build the sentence.",
      correct: "Correct!", wrong: "Not quite. Correct answer:", nextQ: "Next question", seeResult: "See result",
      quizDone: "Practice finished", yourScore: "Your score", scoreSaved: "The score was saved on this device.",
      retry: "Try again", seeProgress: "See progress", savedScore: "Saved score", noScore: "No score saved for this unit yet.",
      progressTitle: "Your progress", progressLead: "Completed units, learned words and scores are stored for the selected target language.",
      reviewList: "Review list", solvedQuiz: "Completed practice", unitStatus: "Unit status", learnedList: "Learned words",
      noLearned: "No words are marked as learned yet.", reset: "Reset progress",
      resetConfirm: "Delete progress for this target language? This cannot be undone.", resetDone: "Progress was reset.",
      account: "My account", loginRegister: "Log in / Sign up", logout: "Log out",
      accountLead: "If you log in, progress is saved on the server. You can still study without an account.",
      login: "Log in", register: "Sign up", email: "Email", password: "Password", displayName: "Display name",
      passwordRule: "The password must be at least 8 characters and include a letter and a number.",
      sessionOpen: "Signed in", username: "Display name", lastSync: "Last sync", neverSync: "Not synced yet",
      syncNow: "Sync now", logoutFull: "Log out",
      needEmailPass: "Email and password are required.", loggingIn: "Signing in…", loginFail: "Sign-in failed.",
      loginOk: "Signed in. Your progress was synced.", needName: "Display name is required.", badEmail: "Enter a valid email address.",
      registering: "Creating account…", registerFail: "Sign-up failed.", registerOk: "Account created. Welcome!",
      syncing: "Syncing…", sessionEnded: "Your session ended. Please sign in again.",
      offline: "You are offline. Progress stays on this device.", syncOk: "Sync complete.",
      syncFail: "Sync failed. Check your connection.", loggedOut: "Signed out. Progress stays on this device.",
      passLen: "The password must be at least 8 characters.", passMix: "The password must include a letter and a number.",
      noConnection: "No connection.", cardOf: "Card", flipCard: "Turn the card", blankAnswer: "Gap answer",
      builtSentence: "Built sentence",
      share: "Share", shareTitle: "Share card", shareClose: "Close",
      shareSquare: "Square", shareStory: "Story", themeTeal: "Teal", themeNight: "Night", themeWarm: "Warm",
      shareDevice: "Share menu", shareDownload: "Download image", shareInstagram: "Instagram",
      shareCopyImage: "Copy image", shareCopyText: "Copy text",
      shareDownloadFirst: "X, Facebook and Threads cannot attach the image. Download the image first.",
      shareInstagramHelp: "The image was downloaded. You can upload it on Instagram as a new post or story.",
      shareCopied: "Copied to the clipboard.", shareCopyFail: "Could not copy.", shareShared: "Share sheet opened.", shareFailed: "The card could not be created.",
      shareText: "\"{word}\" = \"{meaning}\" — I'm learning {lang} with 6 Dil gurcanhoca.com/6dil",
      langNames: { tr: "Turkish", en: "English", de: "German", ar: "Arabic", zh: "Chinese", es: "Spanish" }
    };
  }

  STRINGS.en = copyEn();
  STRINGS.de = Object.assign(copyEn(), {
    brandSub: "Mehrsprachiges Lernen", skip: "Zum Inhalt",
    navHome: "Start", navLessons: "Lektionen", navCards: "Karten", navQuiz: "Übung", navProgress: "Fortschritt",
    homeTitle: "Ein ruhiger Einstieg in eine neue Sprache",
    homeLead: "Wählen Sie die Sprache, die Sie kennen, und die Sprache, die Sie lernen möchten.",
    startNext: "Nächste Einheit starten", openLessons: "Lektionsliste öffnen", howTitle: "So funktioniert es",
    howBody: "Jede Einheit hat eine Zusammenfassung, vierundzwanzig Wörter, Beispielsätze und Übungen.",
    sourceLang: "Sprache, die ich kann", targetLang: "Sprache, die ich lernen möchte", swapLangs: "Sprachen tauschen",
    completedUnits: "Abgeschlossene Einheiten", learnedWords: "Gelernte Wörter", nextUnit: "Nächste Einheit", overall: "Gesamtfortschritt",
    lessonsTitle: "Lektionen", lessonsLead: "Zehn Einheiten öffnen sich für das gewählte Sprachenpaar.",
    words: "Wörter", sentences: "Sätze", exercises: "Übungen", learned: "gelernt",
    score: "Punktzahl", quizNone: "Übung noch offen", done: "Abgeschlossen", inProgress: "In Arbeit", notStarted: "Nicht begonnen",
    openUnit: "Einheit öffnen", goCards: "Zu den Karten", goQuiz: "Übungen", allUnits: "Alle Einheiten",
    wordsTitle: "Wörter", sentencesTitle: "Beispielsätze", listen: "Anhören", reading: "Aussprache",
    cardsTitle: "Wortkarte", cardsLead: "Tippen Sie auf die Karte. Vorne steht die Zielsprache, hinten Ihre Sprache.",
    unit: "Einheit", rate: "Sprechtempo", rateNormal: "Normal", rateSlow: "Langsam",
    flipHint: "Karte umdrehen, um die Bedeutung zu sehen", sourceMeaning: "Bedeutung in Ihrer Sprache",
    prev: "Zurück", learnedBtn: "Gelernt", reviewBtn: "Wiederholen", next: "Weiter",
    unitQuiz: "Übungen zu dieser Einheit",
    statusLearned: "Dieses Wort ist als gelernt markiert.", statusReview: "Dieses Wort steht auf der Wiederholungsliste.", statusNone: "Noch nicht markiert.",
    listenWord: "Aussprache anhören", tryWord: "Aussprache versuchen",
    quizTitle: "Übungen", quizLead: "Wiederholen Sie die Einheit mit Auswahl, Lückentext und Satzbau.",
    question: "Frage", hint: "Hinweis", check: "Prüfen", undo: "Rückgängig", clear: "Leeren",
    orderHelp: "Tippen Sie die gemischten Wörter an, um den Satz zu bilden.", orderEmpty: "Tippen Sie die Wörter an.",
    correct: "Richtig!", wrong: "Nicht ganz. Richtige Antwort:", nextQ: "Nächste Frage", seeResult: "Ergebnis sehen",
    quizDone: "Übung beendet", yourScore: "Ihre Punktzahl", scoreSaved: "Die Punktzahl wurde auf diesem Gerät gespeichert.",
    retry: "Nochmal", seeProgress: "Fortschritt ansehen", savedScore: "Gespeicherte Punktzahl", noScore: "Für diese Einheit gibt es noch keine Punktzahl.",
    progressTitle: "Ihr Fortschritt", progressLead: "Fortschritt wird für die gewählte Zielsprache gespeichert.",
    reviewList: "Wiederholungsliste", solvedQuiz: "Erledigte Übungen", unitStatus: "Stand der Einheiten", learnedList: "Gelernte Wörter",
    noLearned: "Noch keine Wörter als gelernt markiert.", reset: "Fortschritt zurücksetzen",
    resetConfirm: "Fortschritt für diese Zielsprache löschen?", resetDone: "Fortschritt wurde zurückgesetzt.",
    account: "Mein Konto", loginRegister: "Anmelden / Registrieren", logout: "Abmelden",
    login: "Anmelden", register: "Registrieren", email: "E-Mail", password: "Passwort", displayName: "Anzeigename",
    sessionOpen: "Angemeldet", syncNow: "Jetzt synchronisieren", logoutFull: "Abmelden",
    langNames: { tr: "Türkisch", en: "Englisch", de: "Deutsch", ar: "Arabisch", zh: "Chinesisch", es: "Spanisch" }
  });
  STRINGS.es = Object.assign(copyEn(), {
    brandSub: "Aprendizaje multilingüe", skip: "Saltar al contenido",
    navHome: "Inicio", navLessons: "Lecciones", navCards: "Tarjetas", navQuiz: "Práctica", navProgress: "Progreso",
    homeTitle: "Un comienzo tranquilo en un nuevo idioma",
    homeLead: "Elige el idioma que conoces y el idioma que quieres aprender.",
    startNext: "Empezar la siguiente unidad", openLessons: "Abrir la lista de lecciones", howTitle: "Cómo funciona",
    sourceLang: "Idioma que sé", targetLang: "Idioma que quiero aprender", swapLangs: "Intercambiar idiomas",
    completedUnits: "Unidades completadas", learnedWords: "Palabras aprendidas", nextUnit: "Siguiente unidad", overall: "Progreso general",
    lessonsTitle: "Unidades", openUnit: "Abrir unidad", goCards: "Ir a las tarjetas", goQuiz: "Práctica", allUnits: "Todas las unidades",
    wordsTitle: "Palabras", sentencesTitle: "Frases útiles", listen: "Escuchar", reading: "Pronunciación",
    cardsTitle: "Tarjeta", flipHint: "Gira la tarjeta para ver el significado", sourceMeaning: "Significado en tu idioma",
    prev: "Anterior", learnedBtn: "Aprendida", reviewBtn: "Repasar", next: "Siguiente",
    quizTitle: "Práctica", check: "Comprobar", undo: "Deshacer", clear: "Borrar",
    correct: "¡Correcto!", wrong: "No es correcto. Respuesta:", nextQ: "Siguiente pregunta", seeResult: "Ver resultado",
    progressTitle: "Tu progreso", reset: "Reiniciar progreso",
    account: "Mi cuenta", loginRegister: "Entrar / Registrarse", logout: "Salir",
    login: "Entrar", register: "Registrarse", email: "Correo", password: "Contraseña", displayName: "Nombre visible",
    langNames: { tr: "Turco", en: "Inglés", de: "Alemán", ar: "Árabe", zh: "Chino", es: "Español" }
  });
  STRINGS.ar = Object.assign(copyEn(), {
    brandSub: "تعلم متعدد اللغات", skip: "انتقل إلى المحتوى",
    navHome: "الرئيسية", navLessons: "الدروس", navCards: "البطاقات", navQuiz: "التدريب", navProgress: "التقدم",
    homeTitle: "بداية هادئة في لغة جديدة",
    homeLead: "اختر اللغة التي تعرفها واللغة التي تريد تعلمها.",
    startNext: "ابدأ الوحدة التالية", openLessons: "افتح قائمة الدروس", howTitle: "كيف يعمل",
    sourceLang: "اللغة التي أعرفها", targetLang: "اللغة التي أريد تعلمها", swapLangs: "تبديل اللغتين",
    completedUnits: "الوحدات المكتملة", learnedWords: "الكلمات المتعلمة", nextUnit: "الوحدة التالية", overall: "التقدم العام",
    lessonsTitle: "وحدات الدروس", openUnit: "افتح الوحدة", goCards: "إلى البطاقات", goQuiz: "التدريب", allUnits: "كل الوحدات",
    wordsTitle: "الكلمات", sentencesTitle: "جمل مفيدة", listen: "استمع", reading: "النطق",
    cardsTitle: "بطاقة كلمة", flipHint: "اقلب البطاقة لترى المعنى", sourceMeaning: "المعنى بلغتك",
    prev: "السابق", learnedBtn: "تعلمتها", reviewBtn: "راجع", next: "التالي",
    quizTitle: "التدريب", check: "تحقق", undo: "تراجع", clear: "امسح",
    correct: "صحيح!", wrong: "ليست صحيحة. الإجابة:", nextQ: "السؤال التالي", seeResult: "عرض النتيجة",
    progressTitle: "تقدمك", reset: "إعادة التقدم",
    account: "حسابي", loginRegister: "دخول / تسجيل", logout: "خروج",
    login: "دخول", register: "تسجيل", email: "البريد", password: "كلمة المرور", displayName: "الاسم الظاهر",
    langNames: { tr: "التركية", en: "الإنجليزية", de: "الألمانية", ar: "العربية", zh: "الصينية", es: "الإسبانية" }
  });
  STRINGS.zh = Object.assign(copyEn(), {
    brandSub: "多语言学习", skip: "跳到内容",
    navHome: "首页", navLessons: "课程", navCards: "卡片", navQuiz: "练习", navProgress: "进度",
    homeTitle: "平稳开始一门新语言",
    homeLead: "选择你已经掌握的语言和想学习的语言。",
    startNext: "开始下一单元", openLessons: "打开课程列表", howTitle: "如何使用",
    sourceLang: "我会的语言", targetLang: "我想学的语言", swapLangs: "交换语言",
    completedUnits: "已完成单元", learnedWords: "已学单词", nextUnit: "下一单元", overall: "总进度",
    lessonsTitle: "课程单元", openUnit: "打开单元", goCards: "去卡片", goQuiz: "练习", allUnits: "全部单元",
    wordsTitle: "单词", sentencesTitle: "常用句", listen: "听", reading: "读音",
    cardsTitle: "单词卡", flipHint: "点击卡片查看意思", sourceMeaning: "你的语言中的意思",
    prev: "上一张", learnedBtn: "已学会", reviewBtn: "再复习", next: "下一张",
    quizTitle: "练习", check: "检查", undo: "撤销", clear: "清空",
    correct: "正确！", wrong: "不对。正确答案：", nextQ: "下一题", seeResult: "查看结果",
    progressTitle: "你的进度", reset: "重置进度",
    account: "我的账户", loginRegister: "登录 / 注册", logout: "退出",
    login: "登录", register: "注册", email: "邮箱", password: "密码", displayName: "显示名称",
    langNames: { tr: "土耳其语", en: "英语", de: "德语", ar: "阿拉伯语", zh: "中文", es: "西班牙语" }
  });

  var activePair = null;

  function validPair(value) {
    return Boolean(value && LANGS.indexOf(value.source) !== -1 && LANGS.indexOf(value.target) !== -1 && value.source !== value.target);
  }

  function readStoredPair() {
    var raw = null;
    var parsed = null;
    try {
      raw = global.localStorage.getItem(PAIR_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (err) {
      parsed = null;
    }
    if (validPair(parsed)) {
      return { source: parsed.source, target: parsed.target };
    }
    if (raw) {
      try { global.localStorage.removeItem(PAIR_KEY); } catch (err) {}
    }
    return { source: "tr", target: "en" };
  }

  /* Çift, sayfa açıkken sabit kalır; başka sekmedeki değişiklik içeriği bozmaz. */
  function readPair() {
    if (!activePair) activePair = readStoredPair();
    return { source: activePair.source, target: activePair.target };
  }

  function writePair(source, target) {
    if (LANGS.indexOf(source) === -1) source = "tr";
    if (LANGS.indexOf(target) === -1) target = "en";
    if (source === target) {
      target = LANGS.filter(function (code) { return code !== source; })[0];
    }
    activePair = { source: source, target: target };
    try {
      global.localStorage.setItem(PAIR_KEY, JSON.stringify(activePair));
    } catch (err) {
      /* Depolama kapalıysa seçim yalnızca bu sayfada geçerli olur. */
    }
    return readPair();
  }

  function pair() { return readPair(); }
  function source() { return readPair().source; }
  function target() { return readPair().target; }

  if (global.document && global.addEventListener) {
    /* Geri tuşuyla önbellekten dönen sayfa güncel çifti göstersin. */
    global.addEventListener("pageshow", function (event) {
      var stored;
      if (!event.persisted || !activePair) return;
      stored = readStoredPair();
      if (stored.source !== activePair.source || stored.target !== activePair.target) {
        global.location.reload();
      }
    });
  }

  function t(key) {
    var lang = source();
    var extra = (global.ENGLEARN_I18N_EXTRA && global.ENGLEARN_I18N_EXTRA[lang]) || {};
    var pack = STRINGS[lang] || STRINGS.tr;
    if (extra[key] !== undefined) return extra[key];
    if (pack[key] !== undefined) return pack[key];
    return STRINGS.tr[key] || key;
  }

  function langName(code) {
    var names = t("langNames") || {};
    return names[code] || code;
  }

  function speechLang(code) { return SPEECH[code] || "en-US"; }
  function htmlLang(code) { return HTML_LANG[code] || code; }
  function isRtl(code) { return code === "ar"; }

  function applyDocument() {
    var src = source();
    document.documentElement.lang = htmlLang(src);
    document.documentElement.dir = isRtl(src) ? "rtl" : "ltr";
    document.title = "6 Dil";
    document.documentElement.classList.toggle("lang-ar", src === "ar");
    document.documentElement.classList.toggle("lang-zh", src === "zh");
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n]"), function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-i18n-aria]"), function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria")));
    });
  }

  function markTarget(node, lang) {
    if (!node) return node;
    node.lang = htmlLang(lang);
    node.dir = isRtl(lang) ? "rtl" : "ltr";
    if (lang === "zh") node.classList.add("text-zh");
    if (lang === "ar") node.classList.add("text-ar");
    return node;
  }

  global.EngLearnI18n = {
    langs: LANGS,
    pair: pair,
    source: source,
    target: target,
    writePair: writePair,
    t: t,
    langName: langName,
    speechLang: speechLang,
    htmlLang: htmlLang,
    isRtl: isRtl,
    applyDocument: applyDocument,
    markTarget: markTarget
  };
})(window);
