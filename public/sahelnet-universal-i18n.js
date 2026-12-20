(function() {
  const MAP = {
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
    "Support & Réclamations": { en: "Support & Complaints", ar: "الدعم والشكاوى", mos: "Sõngre", bm: "Dɛmɛni", ha: "Taimako da Ƙorafi" },
    "Parrainage FCFA & Idées": { en: "FCFA Referrals & Ideas", ar: "الإحالات والأفكار", mos: "Ligdi & Tagsgo", bm: "Wari ni Hakilinaw", ha: "Kuɗi da Shawarwari" },
    "Vitrines & Groupes AES": { en: "AES Storefronts & Groups", ar: "متاجر ومجموعات الساحل", mos: "Raagã la Tigimsã", bm: "Jagokɛyɔrɔw ni Jɛkuluw", ha: "Shaguna da Ƙungiyoyi" },
    "+ Créer": { en: "+ Create", ar: "+ إنشاء", mos: "+ Naane", bm: "+ Dabɔ", ha: "+ Ƙirƙira" },
    "Espace Admin": { en: "Admin Panel", ar: "لوحة الإدارة", mos: "Taoor dãmb zĩiga", bm: "Kuntigiw yɔrɔ", ha: "Sashen Gudanarwa" },
    "Paramètres & Confidentialité": { en: "Settings & Privacy", ar: "الإعدادات والخصوصية", mos: "Sõngre & Yãkre", bm: "Labɛnni ni Gundo", ha: "Saituna da Sirri" },
    "Vitrines recommandées": { en: "Recommended Storefronts", ar: "متاجر مقترحة", mos: "Raagã sẽn tar yõodo", bm: "Jagokɛyɔrɔ sugandilenw", ha: "Shagunan da aka ba da shawara" },
    "← Retour Accueil": { en: "← Back to Home", ar: "← العودة للرئيسية", mos: "← Leb Yiri", bm: "← Segin So", ha: "← Koma Gida" },
    "Espace Comptes & Profil": { en: "Accounts Center & Profile", ar: "مركز الحسابات والملف الشخصي", mos: "Yãmb meng kibare", bm: "Kɔnti ni Ja", ha: "Cibiyar Asusu da Bayani" },
    "Mot de passe & Sécurité": { en: "Password & Security", ar: "كلمة المرور والأمان", mos: "Gũud-goam la Koglgo", bm: "Daɲɛ dogolen ni Lakana", ha: "Kalmar Sirri da Tsaro" },
    "Langue & Région": { en: "Language & Region", ar: "اللغة والمنطقة", mos: "Buud-goam la Tẽnga", bm: "Kan ni Jamana", ha: "Harshe da Yanki" },
    "Confidentialité & Audience": { en: "Privacy & Audience", ar: "الخصوصية والجمهور", mos: "Gundo la Nebã", bm: "Gundo ni Mɔgɔw", ha: "Sirri da Masu Kallo" },
    "Blocage": { en: "Blocking", ar: "الحظر", mos: "Gɩdgre", bm: "Bali", ha: "Toshewa" },
    "Notifications & Affichage": { en: "Notifications & Display", ar: "الإشعارات والعرض", mos: "Kibayã la Yãabo", bm: "Kunnafonw ni Cogoya", ha: "Sanarwa da Nuni" },
    "Vos informations & Compte": { en: "Your Information & Account", ar: "معلوماتك وحسابك", mos: "Yãmb kibayã", bm: "I ka kunnafonw", ha: "Bayananka da Asusu" },
    "Changer de compte & Sortie": { en: "Switch Account & Log Out", ar: "تبديل الحساب وتسجيل الخروج", mos: "Tek kɔnt bɩ Yi", bm: "Kɔnti falen walima Bɔ", ha: "Canja Asusu da Fita" },
    "Audience des publications": { en: "Post Audience", ar: "جمهور المنشورات", mos: "Neb sẽn ne koɛɛgã", bm: "Mɔgɔ minw bɛ bɔli ye", ha: "Masu ganin rubutu" },
    "Qui peut m’écrire en privé": { en: "Who can message me privately", ar: "من يمكنه مراسلتي", mos: "Ãnd n tõe n tool maam koɛɛga", bm: "Jɔn bɛ se ka sɛbɛn ci n ma", ha: "Wa zai iya tura min saƙo" },
    "Afficher mon statut en ligne": { en: "Show my active status", ar: "إظهار حالة النشاط", mos: "Wilg tɩ m bee zĩigã", bm: "A yira ko n bɛ yen", ha: "Nuna ina kan layi" },
    "Confirmations de lecture (✓✓ Lu)": { en: "Read receipts (✓✓ Read)", ar: "إيصالات القراءة (✓✓)", mos: "Karm-n-sɛb bãnde (✓✓)", bm: "Kalan taamashyɛn (✓✓)", ha: "Alamar karantawa (✓✓)" },
    "Publier": { en: "Post", ar: "نشر", mos: "Yiis koɛɛga", bm: "A bɔ kɛnɛ kan", ha: "Wallafa" },
    "J'aime": { en: "Like", ar: "أعجبني", mos: "M nonga", bm: "A ka di n ye", ha: "So" },
    "Commenter": { en: "Comment", ar: "تعليق", mos: "Toogs goama", bm: "Kuma fara a kan", ha: "Sharhi" },
    "Partager": { en: "Share", ar: "مشاركة", mos: "Pʋɩ", bm: "A tila", ha: "Raba" },
    "Rechercher sur SAHELNET...": { en: "Search SAHELNET...", ar: "البحث في SAHELNET...", mos: "Bao SAHELNET pʋgẽ...", bm: "Ɲini SAHELNET kɔnɔ...", ha: "Bincika a SAHELNET..." },
    "Rechercher un paramètre...": { en: "Search a setting...", ar: "البحث في الإعدادات...", mos: "Bao sõngre...", bm: "Labɛnni ɲini...", ha: "Bincika saiti..." },
    "Quoi de neuf sur SAHELNET ?": { en: "What's on your mind on SAHELNET?", ar: "بم تفكر على SAHELNET؟", mos: "Bõe n be yãmb yamẽ?", bm: "Mun bɛ i hakili la?", ha: "Me ke zuciyarka?" }
  };

  const REV = {};
  Object.keys(MAP).forEach(fr => {
    REV[fr] = fr;
    Object.values(MAP[fr]).forEach(tr => { REV[tr] = fr; });
  });

  function translateDOM() {
    const lang = localStorage.getItem('sn_lang') || 'fr';
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const raw = node.nodeValue;
      const trimmed = raw && raw.trim();
      if (!trimmed || !REV[trimmed]) continue;
      const frKey = REV[trimmed];
      const target = (lang === 'fr') ? frKey : (MAP[frKey][lang] || frKey);
      if (trimmed !== target) node.nodeValue = raw.replace(trimmed, target);
    }

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      const ph = (el.getAttribute('placeholder') || '').trim();
      if (!ph || !REV[ph]) return;
      const frKey = REV[ph];
      const target = (lang === 'fr') ? frKey : (MAP[frKey][lang] || frKey);
      if (ph !== target) el.setAttribute('placeholder', target);
    });
  }

  window.translateSahelnetDOM = translateDOM;
  document.addEventListener('DOMContentLoaded', () => {
    translateDOM();
    let timer = null;
    const obs = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(translateDOM, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();