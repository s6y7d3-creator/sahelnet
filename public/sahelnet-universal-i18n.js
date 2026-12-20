(function() {
  const MAP = {
    "Un Espace - Un Peuple - Un Destin": { en: "One Space - One People - One Destiny", ar: "فضاء واحد - شعب واحد - مصير واحد", mos: "Zĩ-yɛnga - Nin-buiid a yɛnga - Tẽn-kʋɩɩg a yɛnga", bm: "Yɔrɔ kelen - Jama kelen - Sinsin kelen", ha: "Sarari Ɗaya - Al'umma Ɗaya - Makoma Ɗaya" },
    "Ensemble, connectons l'AES": { en: "One Space - One People - One Destiny", ar: "فضاء واحد - شعب واحد - مصير واحد", mos: "Zĩ-yɛnga - Nin-buiid a yɛnga - Tẽn-kʋɩɩg a yɛnga", bm: "Yɔrɔ kelen - Jama kelen - Sinsin kelen", ha: "Sarari Ɗaya - Al'umma Ɗaya - Makoma Ɗaya" },
    "Tous": { en: "All", ar: "الكل", mos: "Fãa", bm: "Bɛɛ", ha: "Duka" },
    "Quitter": { en: "Log Out", ar: "خروج", mos: "Yi", bm: "Bɔ", ha: "Fita" },
    "Accueil": { en: "Home", ar: "الرئيسية", mos: "Yiri", bm: "So", ha: "Gida" },
    "Amis & Membres": { en: "Friends & Members", ar: "الأصدقاء والأعضاء", mos: "Zoodo rãmba", bm: "Teriw ni mɔgɔw", ha: "Abokai da Membobi" },
    "Vitrines SAHEL-PRO": { en: "SAHEL-PRO Storefronts", ar: "متاجر الساحل برو", mos: "Raagã SAHEL-PRO", bm: "Jagokɛyɔrɔw", ha: "Shagunan SAHEL-PRO" },
    "Groupes & Communautés": { en: "Groups & Communities", ar: "المجموعات والمجتمعات", mos: "Tigimsã", bm: "Jɛkuluw", ha: "Ƙungiyoyi" },
    "Formations en ligne": { en: "Online Courses", ar: "دورات تدريبية", mos: "Zãmsgo", bm: "Kalanw", ha: "Darussa" },
    "Visio-Conférences (1000+)": { en: "Video Meetings (1000+)", ar: "مؤتمرات الفيديو (+1000)", mos: "Video tigsgo (1000+)", bm: "Wideyo lajɛ (1000+)", ha: "Taron Bidiyo (1000+)" },
    "Marketplace (FCFA)": { en: "Marketplace (FCFA)", ar: "المتجر (FCFA)", mos: "Raagã (FCFA)", bm: "Suguba (FCFA)", ha: "Kasuwa (FCFA)" },
    "Watch (Vidéos)": { en: "Watch (Videos)", ar: "فيديو Watch", mos: "Video rãmba", bm: "Wideyow", ha: "Bidiyo" },
    "Mode Éco Data : OFF": { en: "Data Saver Mode: OFF", ar: "توفير البيانات: إيقاف", mos: "Data sõngre: OFF", bm: "Data marali: OFF", ha: "Tattalin Data: OFF" },
    "Mode Éco Data : ON": { en: "Data Saver Mode: ON", ar: "توفير البيانات: تشغيل", mos: "Data sõngre: ON", bm: "Data marali: ON", ha: "Tattalin Data: ON" },
    "Support & Réclamations": { en: "Support & Complaints", ar: "الدعم والشكاوى", mos: "Sõngre la Yẽesgo", bm: "Dɛmɛni ni Ɲinikali", ha: "Taimako da Ƙorafi" },
    "Parrainage FCFA & Idées": { en: "FCFA Referrals & Ideas", ar: "الإحالات والأفكار", mos: "Ligdi & Tagsgo", bm: "Wari ni Hakilinaw", ha: "Kuɗi da Shawarwari" },
    "Vitrines & Groupes AES": { en: "AES Storefronts & Groups", ar: "متاجر ومجموعات الساحل", mos: "Raagã la Tigimsã", bm: "Jagokɛyɔrɔw ni Jɛkuluw", ha: "Shaguna da Ƙungiyoyi" },
    "+ Créer": { en: "+ Create", ar: "+ إنشاء", mos: "+ Naane", bm: "+ Dabɔ", ha: "+ Ƙirƙira" },
    "Espace Admin": { en: "Admin Panel", ar: "لوحة الإدارة", mos: "Taoor dãmb zĩiga", bm: "Kuntigiw yɔrɔ", ha: "Sashen Gudanarwa" },
    "Paramètres & Confidentialité": { en: "Settings & Privacy", ar: "الإعدادات والخصوصية", mos: "Sõngre & Yãkre", bm: "Labɛnni ni Gundo", ha: "Saituna da Sirri" },
    "Vidéo en direct": { en: "Live Video", ar: "بث مباشر", mos: "Video toogo", bm: "Wideyo kɛnɛ kan", ha: "Bidiyo Kai Tsaye" },
    "Reels AES": { en: "AES Reels", ar: "ريلز الساحل", mos: "Video rãmba AES", bm: "AES Wideyo surunw", ha: "Bidiyon AES" },
    "Mon Profil": { en: "My Profile", ar: "ملفي الشخصي", mos: "Mam menga", bm: "N ka ja", ha: "Bayanaina" },
    "Publier un Moment AES": { en: "Share an AES Story", ar: "نشر قصة الساحل", mos: "Yiis kibare AES", bm: "Kibaru dɔ bɔ AES", ha: "Wallafa Labarin AES" },
    "Actualités Burkina Faso": { en: "Burkina Faso News", ar: "أخبار بوركينا فاسو", mos: "Burkina Faso kibayã", bm: "Burkina Faso kunnafonw", ha: "Labaran Burkina Faso" },
    "Actualités Mali": { en: "Mali News", ar: "أخبار مالي", mos: "Mali kibayã", bm: "Mali kunnafonw", ha: "Labaran Mali" },
    "Actualités Niger": { en: "Niger News", ar: "أخبار النيجر", mos: "Niger kibayã", bm: "Nijɛri kunnafonw", ha: "Labaran Nijar" },
    "Fond :": { en: "Background:", ar: "الخلفية:", mos: "Pʋgẽ:", bm: "Kɔfɛ:", ha: "Bango:" },
        "Offre / Produit à vendre": { en: "Offer / Item for sale", ar: "عرض / منتج للبيع", mos: "Teed sẽn koosd", bm: "Fɛn feereta", ha: "Kayan sayarwa" },
    "Demande / Recherche": { en: "Request / Looking for", ar: "طلب / بحث عن", mos: "Baoodo", bm: "Ɲinini", ha: "Nema" },
    "Service / Prestation": { en: "Service", ar: "خدمة", mos: "Tʋʋm sõngre", bm: "Baara", ha: "Aiki" },
    "Publication": { en: "Post", ar: "منشور", mos: "Koɛɛga", bm: "Bɔli", ha: "Rubutu" },
    "Actualité / Discussion": { en: "News / Discussion", ar: "أخبار / نقاش", mos: "Kibare / Sõsgre", bm: "Kunnafoni / Baro", ha: "Labarai / Tattaunawa" },
    "Photo / Vidéo": { en: "Photo / Video", ar: "صورة / فيديو", mos: "Foto / Video", bm: "Ja / Wideyo", ha: "Hoto / Bidiyo" },
        "Visioconférences SAHELNET (1 000 à 10 000+ participants)": { en: "SAHELNET Video Meetings (1,000 to 10,000+ participants)", ar: "مؤتمرات فيديو SAHELNET (1000 إلى +10000 مشارك)", mos: "SAHELNET Video tigsgo (neb 1 000 hali 10 000+)", bm: "SAHELNET Wideyo lajɛ (mɔgɔ 1 000 fo 10 000+)", ha: "Taron Bidiyo na SAHELNET (mutane 1,000 zuwa 10,000+)" },
    "Créez une salle haute capacité et partagez le lien d'invitation à des milliers de personnes.": { en: "Create a high-capacity room and share the invite link with thousands of people.", ar: "أنشئ غرفة عالية السعة وشارك رابط الدعوة مع الآلاف.", mos: "Naan-y tigs-zĩig n pʋɩ bool-sɛbrã ne neb tusa.", bm: "Lajɛyɔrɔ ba dabɔ ka weleli sira tila mɔgɔ waaw ma.", ha: "Ƙirƙiri babban ɗaki kuma raba hanyar gayyata ga dubban mutane." },
    "Créer & Générer le lien": { en: "Create & Generate Link", ar: "إنشاء وتوليد الرابط", mos: "Naan-y la yɩɩs lɛɛn", bm: "A dabɔ ka sira bɔ", ha: "Ƙirƙira & Samar da Hanyar Haɗi" },
    "Copier lien": { en: "Copy Link", ar: "نسخ الرابط", mos: "Rɩk lɛɛnã", bm: "Sira ta", ha: "Kwafi hanyar haɗi" },
    "Rejoindre": { en: "Join", ar: "انضمام", mos: "Kẽ tigsgo", bm: "Don lajɛ la", ha: "Shiga" },
    "5 000 participants": { en: "5,000 participants", ar: "5000 مشارك", mos: "Neb 5 000", bm: "Mɔgɔ 5 000", ha: "Mutane 5,000" },
    "1 000 participants": { en: "1,000 participants", ar: "1000 مشارك", mos: "Neb 1 000", bm: "Mɔgɔ 1 000", ha: "Mutane 1,000" },
    "10 000+ participants": { en: "10,000+ participants", ar: "+10000 مشارك", mos: "Neb 10 000+", bm: "Mɔgɔ 10 000+", ha: "Mutane 10,000+" },
    "Publier": { en: "Post", ar: "نشر", mos: "Yiis koɛɛga", bm: "A bɔ kɛnɛ kan", ha: "Wallafa" },
    "Contacts en ligne": { en: "Online Contacts", ar: "جهات الاتصال المتصلة", mos: "Zoodo rãmb sẽn be", bm: "Teri minw bɛ yen", ha: "Abokan da ke kan layi" },
    "Aucun autre membre connecté en ce moment.": { en: "No other member online right now.", ar: "لا يوجد أعضاء آخرون متصلون حالياً.", mos: "Ned a to ka be masã ye.", bm: "Mɔgɔ wɛrɛ tɛ yen sisan.", ha: "Babu wani memba a kan layi yanzu." },
    "Vitrines recommandées": { en: "Recommended Storefronts", ar: "متاجر مقترحة", mos: "Raagã sẽn tar yõodo", bm: "Jagokɛyɔrɔ sugandilenw", ha: "Shagunan da aka ba da shawara" },
    "Installer l'app SAHELNET": { en: "Install SAHELNET App", ar: "تثبيت تطبيق SAHELNET", mos: "Sũ SAHELNET appli", bm: "SAHELNET appli bila i ka masin kɔnɔ", ha: "Sanya manhajar SAHELNET" },
    "Accès rapide sur votre écran Android": { en: "Quick access on your Android screen", ar: "وصول سريع على شاشة أندرويد", mos: "Kẽ tao-tao Android zugu", bm: "A da yɛlɛ joona Android kan", ha: "Shiga cikin sauri a wayar Android" },
    "Installer": { en: "Install", ar: "تثبيت", mos: "Sũ", bm: "A bila", ha: "Sanya" },
        "Sponsoriser": { en: "Boost Post", ar: "ترويج المنشور", mos: "Pʋɩ-n-wilgi", bm: "A jɛnsɛn", ha: "Tallata" },
    "Adore": { en: "Love", ar: "أحببته", mos: "M nonga wʋsgo", bm: "A ka di n ye kosɛbɛ", ha: "Ƙauna" },
    "Solidaire": { en: "Solidarity", ar: "تضامن", mos: "Sõng-taaba", bm: "Dɛmɛ-ɲɔgɔn-ma", ha: "Haɗin Kai" },
    "Supprimer": { en: "Delete", ar: "حذف", mos: "Yiisi", bm: "A bɔ yen", ha: "Goge" },
    "Informations personnelles": { en: "Personal Information", ar: "المعلومات الشخصية", mos: "Yãmb meng kibare", bm: "I yɛrɛ ka kunnafonw", ha: "Bayanai na Keɓaɓɓu" },
    "Nom complet": { en: "Full Name", ar: "الاسم الكامل", mos: "Yʋ-peelem", bm: "Tɔgɔ bɛɛ", ha: "Cikakken Suna" },
    "Adresse Email": { en: "Email Address", ar: "البريد الإلكتروني", mos: "Email adres", bm: "Email ladɛrɛsi", ha: "Adireshin Imel" },
    "Pays AES": { en: "AES Country", ar: "دولة الساحل", mos: "AES tẽnga", bm: "AES jamana", ha: "Ƙasar AES" },
    "Ville / Quartier": { en: "City / Neighborhood", ar: "المدينة / الحي", mos: "Tẽnga / Saka", bm: "Dugu / Kin", ha: "Birni / Unguwa" },
    "Profession": { en: "Occupation", ar: "المهنة", mos: "Tʋʋmde", bm: "Baara", ha: "Sana'a" },
    "Études / Université": { en: "Education / University", ar: "الدراسة / الجامعة", mos: "Lekoll / Inivɛrsite", bm: "Kalan / Iniwɛrisite", ha: "Karatu / Jami'a" },
    "Bio": { en: "Bio", ar: "نبذة عني", mos: "Kibar koɛɛga", bm: "Kunnafoni surun", ha: "Tarihi" },
    "Nom, email, ville, pays AES, bio": { en: "Name, email, city, AES country, bio", ar: "الاسم، البريد، المدينة، البلد", mos: "Yʋʋre, email, tẽnga, kibare", bm: "Tɔgɔ, email, dugu, jamana", ha: "Suna, imel, birni, ƙasa" },
    "Mot de passe, alertes, sessions": { en: "Password, alerts, sessions", ar: "كلمة المرور، التنبيهات، الجلسات", mos: "Gũud-goam la koglgo", bm: "Daɲɛ dogolen ni lakana", ha: "Kalmar sirri da tsaro" },
    "Français, English, العربية, Mooré, Bambara, Hausa": { en: "Choose interface language", ar: "اختر لغة الواجهة", mos: "Yãk buud-goamã", bm: "Kan sugandi", ha: "Zaɓi harshe" },
    "Publications, messages, statut en ligne": { en: "Posts, messages, online status", ar: "المنشورات، الرسائل، الحالة", mos: "Koɛɛs la gundo", bm: "Bɔliw ni gundo", ha: "Rubutu, saƙonni, layi" },
    "Gérer les personnes bloquées": { en: "Manage blocked people", ar: "إدارة المحظورين", mos: "Neb nins sẽn gɩdgã", bm: "Mɔgɔ balilenw", ha: "Sarrafa waɗanda aka toshe" },
    "Mode Sombre, sons, alertes": { en: "Dark mode, sounds, alerts", ar: "الوضع الليلي، الأصوات، التنبيهات", mos: "Lik-yĩng la bʋʋre", bm: "Dibi cogoya ni mankanw", ha: "Yanayin duhu da sauti" },
    "Télécharger vos données, suppression": { en: "Download your data, deletion", ar: "تنزيل بياناتك، الحذف", mos: "Rɩk yãmb kibayã", bm: "I ka kunnafonw ta", ha: "Sauke bayananka, gogewa" },
    "Basculer de compte ou déconnexion": { en: "Switch account or log out", ar: "تبديل الحساب أو الخروج", mos: "Tek kɔnt bɩ yi", bm: "Kɔnti falen walima bɔ", ha: "Canja asusu ko fita" },
    "Support & Réclamations": { en: "Support & Complaints", ar: "الدعم والشكاوى", mos: "Sõngre la Yẽesgo", bm: "Dɛmɛni ni Ɲinikali", ha: "Taimako da Ƙorafi" },
    "Parrainage FCFA & Idées": { en: "FCFA Referrals & Ideas", ar: "الإحالات والأفكار", mos: "Ligdi la Tagsgo", bm: "Wari ni Hakilinaw", ha: "Kuɗi da Shawarwari" },
    "J'aime": { en: "Like", ar: "أعجبني", mos: "M nonga", bm: "A ka di n ye", ha: "So" },
    "Commenter": { en: "Comment", ar: "تعليق", mos: "Toogs goama", bm: "Kuma fara a kan", ha: "Sharhi" },
    "Partager": { en: "Share", ar: "مشاركة", mos: "Pʋɩ", bm: "A tila", ha: "Raba" }
  };
  const PH_MAP = {
    "Rechercher sur SAHELNET...": { en: "Search SAHELNET...", ar: "البحث في SAHELNET...", mos: "Bao SAHELNET pʋgẽ...", bm: "Ɲini SAHELNET kɔnɔ...", ha: "Bincika a SAHELNET..." },
    "Quoi de neuf sur SAHELNET ?": { en: "What's on your mind on SAHELNET?", ar: "بم تفكر على SAHELNET؟", mos: "Bõe n be yãmb yamẽ SAHELNET?", bm: "Mun bɛ i hakili la SAHELNET kan?", ha: "Me ke zuciyarka a SAHELNET?" },
        "Que vendez-vous ? (Titre, état, quartier/ville...)": { en: "What are you selling? (Title, condition, city...)", ar: "ماذا تبيع؟ (العنوان، الحالة، المدينة...)", mos: "Bõe la y koosd-a? (Yʋʋre, tẽnga...)", bm: "I bɛ mun feere? (Tɔgɔ, dugu...)", ha: "Me kake sayarwa? (Suna, birni...)" },
    "Prix en FCFA (ex: 15000)": { en: "Price in FCFA (e.g. 15000)", ar: "السعر بالفرنك (مثال: 15000)", mos: "Ligdi FCFA (makre: 15000)", bm: "Sɔngɔ FCFA la (misali: 15000)", ha: "Farashi a FCFA (misali: 15000)" },
    "WhatsApp vendeur (ex: 70123456)": { en: "Seller WhatsApp (e.g. 70123456)", ar: "واتساب البائع (مثال: 70123456)", mos: "Koosd WhatsApp (makre: 70123456)", bm: "Feerekɛla WhatsApp (70123456)", ha: "WhatsApp na mai sayarwa (70123456)" },
    "Sujet de la conférence...": { en: "Meeting topic...", ar: "موضوع المؤتمر...", mos: "Tigsgo yelle...", bm: "Lajɛ barokun...", ha: "Batun taro..." },
    "Prix en FCFA (option)": { en: "Price in FCFA (optional)", ar: "السعر بالفرنك (اختياري)", mos: "Ligdi FCFA (sã n datame)", bm: "Sɔngɔ FCFA la (n'i b'a fɛ)", ha: "Farashi a FCFA (zaɓi)" },
    "Rechercher un paramètre...": { en: "Search a setting...", ar: "البحث في الإعدادات...", mos: "Bao sõngre...", bm: "Labɛnni ɲini...", ha: "Bincika saiti..." }
  };

  const REV = {};
  Object.keys(MAP).forEach(fr => {
    REV[fr] = fr;
    Object.values(MAP[fr]).forEach(tr => { REV[tr] = fr; });
  });
  const PH_REV = {};
  Object.keys(PH_MAP).forEach(fr => {
    PH_REV[fr] = fr;
    Object.values(PH_MAP[fr]).forEach(tr => { PH_REV[tr] = fr; });
  });

  const DYN = [
    { re: /^(\d+)\s+(réactions?|reactions?|تفاعلات|nonga|diya|so)$/i, t: { fr: "$1 réactions", en: "$1 reactions", ar: "$1 تفاعلات", mos: "$1 nonga", bm: "$1 diya", ha: "$1 so" } },
    { re: /^(\d+)\s+(commentaires?|comments?|تعليقات|goama|kumaw|sharhi)$/i, t: { fr: "$1 commentaires", en: "$1 comments", ar: "$1 تعليقات", mos: "$1 goama", bm: "$1 kumaw", ha: "$1 sharhi" } },
    { re: /^(\d+)\s+(partages?|shares?|مشاركات|pʋɩɩsgo|tilali|rabawa)$/i, t: { fr: "$1 partages", en: "$1 shares", ar: "$1 مشاركات", mos: "$1 pʋɩɩsgo", bm: "$1 tilali", ha: "$1 rabawa" } }
  ];

  function translateDOM() {
    const lang = localStorage.getItem('sn_lang') || 'fr';
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const raw = node.nodeValue;
      const trimmed = raw && raw.replace(/\s+/g, " ").trim();
      if (!trimmed) continue;
      if (REV[trimmed]) {
        const frKey = REV[trimmed];
        const target = (lang === 'fr') ? frKey : (MAP[frKey][lang] || frKey);
        if (trimmed !== target) node.nodeValue = raw.replace(trimmed, target);
        continue;
      }
      for (const d of DYN) {
        if (d.re.test(trimmed)) {
          const target = trimmed.replace(d.re, d.t[lang] || d.t.fr);
          if (trimmed !== target) node.nodeValue = raw.replace(trimmed, target);
          break;
        }
      }
    }

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      const ph = (el.getAttribute('placeholder') || '').trim();
      if (!ph || !PH_REV[ph]) return;
      const frKey = PH_REV[ph];
      const target = (lang === 'fr') ? frKey : (PH_MAP[frKey][lang] || frKey);
      if (ph !== target) el.setAttribute('placeholder', target);
    });
  }

  
  function beautifyMarketplaceTags() {
    document.querySelectorAll('.post-content, .card p, .card div').forEach(el => {
      if (el.children.length > 0 || el.dataset.mktDone) return;
      const txt = el.textContent || '';
      if (!txt.includes('[MKT:') && !txt.includes('[WA:')) return;
      let clean = txt;
      let priceHtml = '';
      let waHtml = '';
      const mkt = clean.match(/\[MKT:([^|\]]+)(?:\|([^\]]+))?\]/);
      if (mkt) {
        clean = clean.replace(mkt[0], '').trim();
        priceHtml = '<span style="display:inline-block;background:#dcfce7;color:#15803d;font-weight:900;padding:3px 10px;border-radius:99px;font-size:12px;margin-right:6px;">🏷️ ' + mkt[1] + ' FCFA</span>';
        if (mkt[2]) {
          const num = mkt[2].replace(/\D/g, '');
          waHtml = '<a href="https://wa.me' + (num.length <= 8 ? '226' + num : num) + '" target="_blank" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;font-weight:800;padding:4px 12px;border-radius:99px;font-size:12px;">💬 WhatsApp (' + mkt[2] + ')</a>';
        }
      }
      const wa = clean.match(/\[WA:([^\]]+)\]/);
      if (wa) {
        clean = clean.replace(wa[0], '').trim();
        const num = wa[1].replace(/\D/g, '');
        waHtml = '<a href="https://wa.me' + (num.length <= 8 ? '226' + num : num) + '" target="_blank" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;font-weight:800;padding:4px 12px;border-radius:99px;font-size:12px;">💬 WhatsApp (' + wa[1] + ')</a>';
      }
      el.dataset.mktDone = '1'; el.innerHTML = '<div>' + clean + '</div>' + (priceHtml || waHtml ? '<div style="margin-top:8px;">' + priceHtml + waHtml + '</div>' : '');
    });
  }
  window.translateSahelnetDOM = function() { translateDOM(); beautifyMarketplaceTags(); beautifyMarketplaceTags(); };
  document.addEventListener('DOMContentLoaded', () => {
    translateDOM(); beautifyMarketplaceTags();
    let timer = null;
    const obs = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(translateDOM, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();