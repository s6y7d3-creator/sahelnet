(function() {
  const MAP = {
    "Un Espace - Un Peuple - Un Destin": { en: "One Space - One People - One Destiny", ar: "فضاء واحد - شعب واحد - مصير واحد", mos: "Zĩ-yɛnga - Nin-buiid a yɛnga - Tẽn-kʋɩɩg a yɛnga", bm: "Yɔrɔ kelen - Jama kelen - Sinsin kelen", ha: "Sarari Ɗaya - Al'umma Ɗaya - Makoma Ɗaya" },
    "Tous": { en: "All", ar: "الكل", mos: "Fãa", bm: "Bɛɛ", ha: "Duka" },
    "Quitter": { en: "Log Out", ar: "خروج", mos: "Yi", bm: "Bɔ", ha: "Fita" },
    "Accueil": { en: "Home", ar: "الرئيسية", mos: "Yiri", bm: "So", ha: "Gida" },
    "Mon Profil Facebook": { en: "My Profile", ar: "ملفي الشخصي", mos: "Mam menga", bm: "N ka ja", ha: "Bayanaina" },
    "Mon Profil": { en: "My Profile", ar: "ملفي الشخصي", mos: "Mam menga", bm: "N ka ja", ha: "Bayanaina" },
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
    "Publier": { en: "Post", ar: "نشر", mos: "Yiis koɛɛga", bm: "A bɔ kɛnɛ kan", ha: "Wallafa" },
    "Sponsoriser": { en: "Boost Post", ar: "ترويج المنشور", mos: "Pʋɩ-n-wilgi", bm: "A jɛnsɛn", ha: "Tallata" },
    "J'aime": { en: "Like", ar: "أعجبني", mos: "M nonga", bm: "A ka di n ye", ha: "So" },
    "Adore": { en: "Love", ar: "أحببته", mos: "M nonga wʋsgo", bm: "A ka di n ye kosɛbɛ", ha: "Ƙauna" },
    "Solidaire": { en: "Solidarity", ar: "تضامن", mos: "Sõng-taaba", bm: "Dɛmɛ-ɲɔgɔn-ma", ha: "Haɗin Kai" },
    "Commenter": { en: "Comment", ar: "تعليق", mos: "Toogs goama", bm: "Kuma fara a kan", ha: "Sharhi" },
    "Partager": { en: "Share", ar: "مشاركة", mos: "Pʋɩ", bm: "A tila", ha: "Raba" },
    "Supprimer": { en: "Delete", ar: "حذف", mos: "Yiisi", bm: "A bɔ yen", ha: "Goge" },
    "Contacts en ligne": { en: "Online Contacts", ar: "جهات الاتصال المتصلة", mos: "Zoodo rãmb sẽn be", bm: "Teri minw bɛ yen", ha: "Abokan da ke kan layi" },
    "Aucun autre membre connecté en ce moment.": { en: "No other member online right now.", ar: "لا يوجد أعضاء آخرون متصلون حالياً.", mos: "Ned a to ka be masã ye.", bm: "Mɔgɔ wɛrɛ tɛ yen sisan.", ha: "Babu wani memba a kan layi yanzu." },
    "Vitrines recommandées": { en: "Recommended Storefronts", ar: "متاجر مقترحة", mos: "Raagã sẽn tar yõodo", bm: "Jagokɛyɔrɔ sugandilenw", ha: "Shagunan da aka ba da shawara" },
    "Visioconférences SAHELNET (1 000 à 10 000+ participants)": { en: "SAHELNET Video Meetings (1,000 to 10,000+ participants)", ar: "مؤتمرات فيديو SAHELNET", mos: "SAHELNET Video tigsgo (1 000 - 10 000+)", bm: "SAHELNET Wideyo lajɛ (1 000 - 10 000+)", ha: "Taron Bidiyo na SAHELNET" },
    "Créez une salle haute capacité et partagez le lien d'invitation à des milliers de personnes.": { en: "Create a high-capacity room and share the invite link with thousands of people.", ar: "أنشئ غرفة عالية السعة وشارك رابط الدعوة مع الآلاف.", mos: "Naan-y tigs-zĩig n pʋɩ bool-sɛbrã ne neb tusa.", bm: "Lajɛyɔrɔ ba dabɔ ka weleli sira tila.", ha: "Ƙirƙiri babban ɗaki kuma raba hanyar gayyata." },
    "Créer & Générer le lien": { en: "Create & Generate Link", ar: "إنشاء وتوليد الرابط", mos: "Naan-y la yɩɩs lɛɛn", bm: "A dabɔ ka sira bɔ", ha: "Ƙirƙira & Samar da Hanyar Haɗi" },
    "Copier lien": { en: "Copy Link", ar: "نسخ الرابط", mos: "Rɩk lɛɛnã", bm: "Sira ta", ha: "Kwafi hanyar haɗi" },
    "Rejoindre": { en: "Join", ar: "انضمام", mos: "Kẽ tigsgo", bm: "Don lajɛ la", ha: "Shiga" }
  };
  const PH_MAP = {
    "Rechercher sur SAHELNET...": { en: "Search SAHELNET...", ar: "البحث في SAHELNET...", mos: "Bao SAHELNET pʋgẽ...", bm: "Ɲini SAHELNET kɔnɔ...", ha: "Bincika a SAHELNET..." },
    "Quoi de neuf sur SAHELNET ?": { en: "What's on your mind on SAHELNET?", ar: "بم تفكر على SAHELNET؟", mos: "Bõe n be yãmb yamẽ SAHELNET?", bm: "Mun bɛ i hakili la SAHELNET kan?", ha: "Me ke zuciyarka a SAHELNET?" },
    "Que vendez-vous ? (Titre, état, quartier/ville...)": { en: "What are you selling? (Title, condition, city...)", ar: "ماذا تبيع؟ (العنوان، الحالة، المدينة...)", mos: "Bõe la y koosd-a? (Yʋʋre, tẽnga...)", bm: "I bɛ mun feere? (Tɔgɔ, dugu...)", ha: "Me kake sayarwa? (Suna, birni...)" },
    "Prix en FCFA (ex: 15000)": { en: "Price in FCFA (e.g. 15000)", ar: "السعر بالفرنك (مثال: 15000)", mos: "Ligdi FCFA (makre: 15000)", bm: "Sɔngɔ FCFA la (misali: 15000)", ha: "Farashi a FCFA (misali: 15000)" },
    "WhatsApp vendeur (ex: 70123456)": { en: "Seller WhatsApp (e.g. 70123456)", ar: "واتساب البائع (مثال: 70123456)", mos: "Koosd WhatsApp (makre: 70123456)", bm: "Feerekɛla WhatsApp (70123456)", ha: "WhatsApp na mai sayarwa (70123456)" },
    "Prix en FCFA (option)": { en: "Price in FCFA (optional)", ar: "السعر بالفرنك (اختياري)", mos: "Ligdi FCFA (sã n datame)", bm: "Sɔngɔ FCFA la (n'i b'a fɛ)", ha: "Farashi a FCFA (zaɓi)" },
    "Sujet de la conférence...": { en: "Meeting topic...", ar: "موضوع المؤتمر...", mos: "Tigsgo yelle...", bm: "Lajɛ barokun...", ha: "Batun taro..." }
  };

  function norm(s) { return String(s || '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
  const REV = {};
  Object.keys(MAP).forEach(fr => {
    REV[norm(fr)] = fr;
    Object.values(MAP[fr]).forEach(tr => { REV[norm(tr)] = fr; });
  });
  const PH_REV = {};
  Object.keys(PH_MAP).forEach(fr => {
    PH_REV[norm(fr)] = fr;
    Object.values(PH_MAP[fr]).forEach(tr => { PH_REV[norm(tr)] = fr; });
  });

    function beautifyMarketplaceCards() {
    document.querySelectorAll('.card').forEach(card => {
      if (card.dataset.snMktCardDone) return;
      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
      let n;
      while ((n = walker.nextNode())) {
        const raw = n.nodeValue || '';
        if (!/\[(MKT|WA):[^\]]+\]/i.test(raw)) continue;
        card.dataset.snMktCardDone = '1';
        let clean = raw, price = '', phone = '';
        const mkt = clean.match(/\[MKT:([^|\]]+)(?:\|([^\]]+))?\]/i);
        if (mkt) { clean = clean.replace(mkt[0], '').trim(); price = mkt[1].trim(); if (mkt[2]) phone = mkt[2].trim(); }
        const wa = clean.match(/\[WA:([^\]]+)\]/i);
        if (wa) { clean = clean.replace(wa[0], '').trim(); if (!phone) phone = wa[1].trim(); }
        const wrap = document.createElement('div');
        let badges = '';
        if (price) badges += '<span style="display:inline-block;background:#dcfce7;color:#15803d;font-weight:900;padding:4px 12px;border-radius:99px;font-size:12px;margin:6px 6px 0 0;">🏷️ ' + price + ' FCFA</span>';
        if (phone) {
          const d = phone.replace(/\D/g, '');
          const waNum = d.length <= 8 ? ('226' + d) : d;
          badges += '<a href="https://wa.me' + waNum + '" target="_blank" rel="noopener" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;font-weight:800;padding:5px 14px;border-radius:99px;font-size:12px;margin-top:6px;">💬 WhatsApp (' + phone + ')</a>';
        }
        wrap.innerHTML = '<div style="font-weight:600;">' + clean + '</div>' + (badges ? '<div>' + badges + '</div>' : '');
        n.parentNode.replaceChild(wrap, n);
        break;
      }
    });
  }

  function translateDOM() {
    const lang = localStorage.getItem('sn_lang') || 'fr';
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const key = norm(node.nodeValue);
      if (!key) continue;
      if (REV[key]) {
        const frKey = REV[key];
        const target = (lang === 'fr') ? frKey : (MAP[frKey][lang] || frKey);
        if (key !== target) node.nodeValue = target;
      }
    }

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      const ph = norm(el.getAttribute('placeholder'));
      if (!ph || !PH_REV[ph]) return;
      const frKey = PH_REV[ph];
      const target = (lang === 'fr') ? frKey : (PH_MAP[frKey][lang] || frKey);
      if (ph !== target) el.setAttribute('placeholder', target);
    });

        const PARTIALS = [
      { keys: ["Support & Réclamations", "Support & Complaints", "الدعم والشكاوى", "Sõngre la Yẽesgo", "Dɛmɛni ni Ɲinikali", "Taimako da Ƙorafi"], tr: { fr: "Support & Réclamations", en: "Support & Complaints", ar: "الدعم والشكاوى", mos: "Sõngre la Yẽesgo", bm: "Dɛmɛni ni Ɲinikali", ha: "Taimako da Ƙorafi" } },
      { keys: ["Parrainage FCFA & Idées", "FCFA Referrals & Ideas", "الإحالات والأفكار", "Ligdi & Tagsgo", "Wari ni Hakilinaw", "Kuɗi da Shawarwari"], tr: { fr: "Parrainage FCFA & Idées", en: "FCFA Referrals & Ideas", ar: "الإحالات والأفكار", mos: "Ligdi & Tagsgo", bm: "Wari ni Hakilinaw", ha: "Kuɗi da Shawarwari" } }
    ];
    document.querySelectorAll('.left-sidebar .menu-item, .left-sidebar div, .left-sidebar span').forEach(el => {
      if (el.children.length > 1) return;
      const txt = norm(el.textContent);
      for (const p of PARTIALS) {
        const matched = p.keys.find(k => txt.includes(k));
        if (matched && matched !== p.tr[lang]) {
          el.innerHTML = el.innerHTML.replace(matched, p.tr[lang]);
        }
      }
    });
    beautifyMarketplaceCards();
  }

  window.translateSahelnetDOM = translateDOM;
  document.addEventListener('DOMContentLoaded', () => {
    translateDOM();
    let timer = null;
    const obs = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(translateDOM, 80);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();