(function() {
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function setLeftMenuActive(el) {
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    if (el && el.classList) el.classList.add('active');
  }

  function ensureWhatsAppInput() {
    const priceInp = document.getElementById('postPrice');
    if (!priceInp || !priceInp.parentElement || document.getElementById('postWhatsapp')) return;
    const waInp = document.createElement('input');
    waInp.type = 'tel'; waInp.id = 'postWhatsapp'; waInp.placeholder = 'WhatsApp vendeur (ex: 70123456)';
    waInp.style.cssText = 'width:195px;display:none;border:2px solid #16a34a;background:#f0fdf4;';
    priceInp.parentElement.appendChild(waInp);
  }

  function syncComposerForMarket() {
    ensureWhatsAppInput();
    const catSel = document.getElementById('postCategory');
    const isMarket = (typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET') || (catSel && catSel.value === 'MARKET');
    const contentInp = document.getElementById('postContent');
    const priceInp = document.getElementById('postPrice');
    const waInp = document.getElementById('postWhatsapp');
    if (isMarket) {
      if (catSel && typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET') catSel.value = 'MARKET';
      if (contentInp) contentInp.placeholder = 'Que vendez-vous ? (Titre, état, quartier/ville...)';
      if (priceInp) { priceInp.placeholder = 'Prix en FCFA (ex: 15000)'; priceInp.style.border = '2px solid #16a34a'; priceInp.style.background = '#f0fdf4'; }
      if (waInp) waInp.style.display = 'inline-block';
    } else {
      if (contentInp) contentInp.placeholder = 'Quoi de neuf sur SAHELNET ?';
      if (priceInp) { priceInp.style.border = ''; priceInp.style.background = ''; }
      if (waInp) waInp.style.display = 'none';
    }
  }

  function normalizeWaPhone(num, country) {
    let d = String(num || '').replace(/[^\d]/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.length === 8) d = ((country && country.includes('Mali')) ? '223' : ((country && country.includes('Niger')) ? '227' : '226')) + d;
    return d;
  }

  function parseMarketMeta(p) {
    const raw = (p && p.content) || '';
    const mkt = raw.match(/\[MKT:([^|\]]*)\|([^\]]*)\]/);
    const waOld = raw.match(/\[WA:([+\d\s-]+)\]/);
    const price = (mkt && mkt[1]) ? Number(mkt[1]) : (p && p.priceFcfa ? Number(p.priceFcfa) : 0);
    const rawPhone = (mkt && mkt[2]) ? mkt[2] : (waOld ? waOld[1] : ((p && p.author && p.author.phone) || ''));
    const waPhone = normalizeWaPhone(rawPhone, p && p.country);
    const isMarket = Boolean(mkt) || Boolean(waOld) || Boolean(price) || (p && p.category === 'MARKET');
    const cleanText = raw.replace(/\s*\[MKT:[^\]]*\]\s*/g, ' ').replace(/\s*\[WA:[^\]]*\]\s*/g, ' ').trim();
    return { isMarket, price, waPhone, cleanText };
  }

  window.openMarketSellerChat = function(sellerId, sellerName, itemTitle) {
    if (!sellerId) return;
    if (typeof switchTab === 'function') switchTab('messages');
    setTimeout(() => {
      if (typeof startChat === 'function') startChat(sellerId, sellerName);
      const inp = document.getElementById('chatInput');
      if (inp && !inp.value) inp.value = 'Bonjour ' + (sellerName || '') + ', votre article "' + (itemTitle || 'Marketplace') + '" sur SAHELNET est-il disponible ?';
    }, 250);
  };
  function renderFacebookMarketplace(filtered) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    const header = '<div class="card" style="padding:14px 16px;margin-bottom:12px;background:linear-gradient(135deg,#065f46,#16a34a);color:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><div><div style="font-size:18px;font-weight:900;">🛒 Marketplace SAHELNET (FCFA)</div><div style="font-size:12px;opacity:0.92;">Burkina Faso • Mali • Niger • ' + filtered.length + ' annonce(s)</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button type="button" onclick="window.switchTab(\'feed\')" style="background:rgba(255,255,255,0.2);color:#fff;border:1px solid rgba(255,255,255,0.45);padding:8px 12px;border-radius:99px;font-weight:800;font-size:12px;cursor:pointer;">← Retour Accueil</button><button type="button" onclick="document.getElementById(\'postContent\').focus()" style="background:#fff;color:#065f46;border:none;padding:8px 14px;border-radius:99px;font-weight:900;font-size:12px;cursor:pointer;">+ Vendre un article</button></div></div>';
    if (!filtered.length) {
      container.innerHTML = header + '<div class="card" style="padding:28px;text-align:center;color:var(--muted);">Aucune annonce publiée. Remplissez le formulaire ci-dessus (titre, prix FCFA, WhatsApp et photo) puis cliquez sur <b>Publier</b> !</div>';
      return;
    }
    const cards = filtered.map(p => {
      const meta = parseMarketMeta(p);
      const mediaUrl = p.mediaUrl || (p.mediaUrls && p.mediaUrls[0]) || '';
      const isVid = (p.mediaType && p.mediaType.startsWith('video')) || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(mediaUrl);
      const mediaBlock = mediaUrl ? (isVid ? '<video src="' + esc(mediaUrl) + '" controls playsinline style="width:100%;height:210px;object-fit:cover;background:#000;display:block;"></video>' : '<a href="' + esc(mediaUrl) + '" target="_blank"><img src="' + esc(mediaUrl) + '" style="width:100%;height:210px;object-fit:cover;display:block;background:#f1f5f9;" /></a>') : '<div style="width:100%;height:170px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);display:flex;align-items:center;justify-content:center;font-size:44px;">🛍️</div>';
      const priceLabel = meta.price ? '💰 ' + meta.price.toLocaleString() + ' FCFA' : '💰 Prix à débattre (FCFA)';
      const sellerName = (p.author && p.author.name) ? p.author.name : 'Vendeur SAHELNET';
      const textClean = meta.cleanText || 'Article à vendre';
      const shortTitle = textClean.slice(0, 70);
      const waText = encodeURIComponent('Bonjour ' + sellerName + ', je suis intéressé par votre article sur SAHELNET Marketplace : ' + shortTitle + ' (' + priceLabel + ')');
      const waHref = 'https://' + 'wa.me/' + esc(meta.waPhone) + '?text=' + waText;
      const waBtn = meta.waPhone ? '<a href="' + waHref + '" target="_blank" style="flex:1;text-align:center;background:#25D366;color:#fff;text-decoration:none;padding:8px 8px;border-radius:8px;font-weight:900;font-size:12px;">💬 WhatsApp</a>' : '';
      const isMine = typeof currentUser !== 'undefined' && currentUser && p.authorId === currentUser.id;
      return '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;box-shadow:0 2px 8px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;"><div><div style="position:relative;">' + mediaBlock + '<span style="position:absolute;bottom:8px;left:8px;background:rgba(15,23,42,0.92);color:#4ade80;padding:4px 10px;border-radius:8px;font-weight:900;font-size:14px;">' + esc(priceLabel) + '</span></div><div style="padding:12px;"><div style="font-weight:800;font-size:14px;color:#0f172a;line-height:1.35;margin-bottom:6px;white-space:pre-line;">' + esc(textClean) + '</div><div style="font-size:12px;color:#64748b;">📍 ' + esc(p.country || 'AES') + ' • 👤 ' + esc(sellerName) + '</div></div></div><div style="padding:0 12px 12px 12px;display:flex;gap:6px;flex-wrap:wrap;">' + waBtn + (isMine ? '<span style="flex:1;text-align:center;background:#f1f5f9;color:#334155;padding:8px;border-radius:8px;font-size:12px;font-weight:800;">✅ Votre annonce</span>' : '<button type="button" onclick="window.openMarketSellerChat(' + p.authorId + ', \'' + esc(sellerName).replace(/'/g, '') + '\', \'' + esc(shortTitle).replace(/'/g, '') + '\')" style="flex:1;background:#1877f2;color:#fff;border:none;padding:8px 8px;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer;">💬 Message</button>') + '</div></div>';
    }).join('');
    container.innerHTML = header + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">' + cards + '</div>';
  }

  document.addEventListener('DOMContentLoaded', () => {
    ensureWhatsAppInput();
    document.querySelectorAll('.menu-item').forEach(item => {
      item.addEventListener('click', function() { setLeftMenuActive(this); });
    });
    const catSel = document.getElementById('postCategory');
    if (catSel) catSel.addEventListener('change', syncComposerForMarket);
    if (typeof window.switchTab === 'function') {
      const origSwitch = window.switchTab;
      window.switchTab = function(tab) {
        origSwitch(tab);
        if (tab === 'feed' && !window._keepMarketCat) {
          const homeItem = document.querySelector('.menu-item[onclick*="switchTab(\'feed\')"]');
          if (homeItem) setLeftMenuActive(homeItem);
        }
      };
    }
    if (typeof window.filterCategory === 'function') {
      const origFilter = window.filterCategory;
      window.filterCategory = function(cat, el) {
        if (el) setLeftMenuActive(el);
        if (cat === 'MARKET') { window._keepMarketCat = true; if (typeof switchTab === 'function') switchTab('feed'); window._keepMarketCat = false; selectedCategory = 'MARKET'; syncComposerForMarket(); renderPosts(); return; }
        origFilter(cat, el); syncComposerForMarket();
      };
    }
    if (typeof window.renderPosts === 'function') {
      const origRender = window.renderPosts;
      window.renderPosts = function() {
        syncComposerForMarket();
        if (typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET') {
          const q = (document.getElementById('searchInput')?.value || '').toLowerCase();
          const filtered = (typeof allPosts !== 'undefined' ? allPosts : []).filter(p => {
            if (typeof selectedCountry !== 'undefined' && selectedCountry !== 'ALL') {
              const c = (!p.country || p.country === 'AES') ? ((p.author && p.author.country) || 'Burkina Faso') : p.country;
              if (c !== selectedCountry) return false;
            }
            const meta = parseMarketMeta(p);
            if (!meta.isMarket) return false;
            if (q && !meta.cleanText.toLowerCase().includes(q) && !(p.author?.name || '').toLowerCase().includes(q)) return false;
            return true;
          });
          renderFacebookMarketplace(filtered);
          return;
        }
        origRender();
        const container = document.getElementById('postsContainer');
        if (container) {
          container.querySelectorAll('.card').forEach(card => {
            const rawTxt = card.innerHTML;
            const mkt = rawTxt.match(/\[MKT:([^|\]]*)\|([^\]]*)\]/);
            const waOld = rawTxt.match(/\[WA:([+\d\s-]+)\]/);
            if ((mkt || waOld) && !card.dataset.waAdded) {
              card.dataset.waAdded = '1';
              const priceVal = (mkt && mkt[1]) ? Number(mkt[1]) : 0;
              const numVal = (mkt && mkt[2]) ? mkt[2] : (waOld ? waOld[1] : '');
              const cleanNum = normalizeWaPhone(numVal, 'Burkina Faso');
              card.innerHTML = card.innerHTML.replace(/\s*\[MKT:[^\]]*\]\s*/g, ' ').replace(/\s*\[WA:[^\]]*\]\s*/g, ' ');
              const bar = document.createElement('div');
              bar.style.cssText = 'padding:8px 16px 12px 16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
              if (priceVal) bar.innerHTML += '<span style="background:#ecfdf5;color:#065f46;border:1px solid #86efac;padding:6px 12px;border-radius:8px;font-weight:900;font-size:13px;">💰 ' + priceVal.toLocaleString() + ' FCFA</span>';
              if (cleanNum) bar.innerHTML += '<a href="https://' + 'wa.me/' + cleanNum + '" target="_blank" style="background:#25D366;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:900;font-size:13px;">💬 Contacter sur WhatsApp</a>';
              if (bar.innerHTML) card.appendChild(bar);
            }
          });
        }
      };
    }
  });
})();

// Mise a jour automatique de la bande de section active (Multilingue + Toutes sections)
(function() {
  const BANNER_I18N = {
    fr: {
      prefix: "📍 Vous êtes dans :", homeBtn: "🏠 Accueil",
      feed: "🏠 Fil d'actualité AES", MARKET: "🛒 Marketplace SAHELNET (FCFA)",
      vitrines: "🏪 Vitrines SAHEL-PRO", groups: "🏛️ Groupes & Communautés",
      friends: "🟢 Amis & Membres en ligne", messages: "💬 Messagerie Privée",
      notifications: "🔔 Notifications", profile: "👤 Mon Profil SAHELNET",
      academy: "🎓 Cours en ligne (Académie)", visio: "📹 Visio-Conférence (1000+)",
      videos: "🎬 Watch (Vidéos & Reels)", ecodata: "📶 Mode Éco Data activé",
      support: "💬 Support & Réclamations", parrainage: "🎁 Parrainage FCFA & Idées",
      admin: "🛡️ Administration SAHELNET", settings: "⚙️ Paramètres & Confidentialité"
    },
    en: {
      prefix: "📍 You are in:", homeBtn: "🏠 Home",
      feed: "🏠 AES News Feed", MARKET: "🛒 SAHELNET Marketplace (FCFA)",
      vitrines: "🏪 SAHEL-PRO Storefronts", groups: "🏛️ Groups & Communities",
      friends: "🟢 Friends & Online Members", messages: "💬 Private Messages",
      notifications: "🔔 Notifications", profile: "👤 My SAHELNET Profile",
      academy: "🎓 Online Courses (Academy)", visio: "📹 Video Meeting (1000+)",
      videos: "🎬 Watch (Videos & Reels)", ecodata: "📶 Data Saver Mode",
      support: "💬 Support & Help", parrainage: "🎁 FCFA Referrals & Ideas",
      admin: "🛡️ SAHELNET Administration", settings: "⚙️ Settings & Privacy"
    },
    ar: {
      prefix: "📍 أنت الآن في:", homeBtn: "🏠 الرئيسية",
      feed: "🏠 آخر الأخبار AES", MARKET: "🛒 متجر SAHELNET (FCFA)",
      vitrines: "🏪 متاجر الساحل برو", groups: "🏛️ المجموعات والمجتمعات",
      friends: "🟢 الأصدقاء والمتصلون الآن", messages: "💬 الرسائل الخاصة",
      notifications: "🔔 الإشعارات", profile: "👤 ملفي الشخصي",
      academy: "🎓 دورات تدريبية أونلاين", visio: "📹 مؤتمر فيديو (+1000)",
      videos: "🎬 Watch (فيديو)", ecodata: "📶 وضع توفير البيانات",
      support: "💬 الدعم والشكاوى", parrainage: "🎁 الإحالات والأفكار",
      admin: "🛡️ إدارة SAHELNET", settings: "⚙️ الإعدادات والخصوصية"
    },
    mos: {
      prefix: "📍 Yãmb bee:", homeBtn: "🏠 Yiri",
      feed: "🏠 Kibar-kãsems AES", MARKET: "🛒 Raagã SAHELNET (FCFA)",
      vitrines: "🏪 Raagã SAHEL-PRO", groups: "🏛️ Tigimsã",
      friends: "🟢 Zoodo rãmba", messages: "💬 Koɛɛs zĩiga",
      notifications: "🔔 Kibar-paalga", profile: "👤 Mam Profil",
      academy: "🎓 Zãmsgo (Cours)", visio: "📹 Video tigsgo (1000+)",
      videos: "🎬 Video rãmba", ecodata: "📶 Éco Data",
      support: "💬 Sõngre (Support)", parrainage: "🎁 Ligdi & Tagsgo",
      admin: "🛡️ Admin SAHELNET", settings: "⚙️ Sõngre & Yãkre"
    },
    bm: {
      prefix: "📍 I bɛ:", homeBtn: "🏠 So",
      feed: "🏠 Kunafoniw AES", MARKET: "🛒 Suguba SAHELNET (FCFA)",
      vitrines: "🏪 Jagokɛyɔrɔw SAHEL-PRO", groups: "🏛️ Jɛkuluw",
      friends: "🟢 Teriw ni mɔgɔw", messages: "💬 Cikanw",
      notifications: "🔔 Kunafoni kuraw", profile: "👤 N ka Profil",
      academy: "🎓 Kalanw (Cours)", visio: "📹 Wideyo lajɛ (1000+)",
      videos: "🎬 Wideyow", ecodata: "📶 Éco Data",
      support: "💬 Dɛmɛni (Support)", parrainage: "🎁 Wari ni Hakilinaw",
      admin: "🛡️ Admin SAHELNET", settings: "⚙️ Labɛnni ni Gundo"
    },
    ha: {
      prefix: "📍 Kana cikin:", homeBtn: "🏠 Gida",
      feed: "🏠 Labaran AES", MARKET: "🛒 Kasuwar SAHELNET (FCFA)",
      vitrines: "🏪 Shagunan SAHEL-PRO", groups: "🏛️ Ƙungiyoyi",
      friends: "🟢 Abokai a kan layi", messages: "💬 Saƙonni",
      notifications: "🔔 Sanarwa", profile: "👤 Bayanaina",
      academy: "🎓 Darussa (Courses)", visio: "📹 Taron Bidiyo (1000+)",
      videos: "🎬 Bidiyo", ecodata: "📶 Éco Data",
      support: "💬 Taimako (Support)", parrainage: "🎁 Kuɗi da Shawarwari",
      admin: "🛡️ Gudanarwa (Admin)", settings: "⚙️ Saituna da Sirri"
    }
  };
  const SECTION_BG = {
    feed: "linear-gradient(90deg,#0f172a,#1e3a8a)", MARKET: "linear-gradient(90deg,#065f46,#15803d)",
    vitrines: "linear-gradient(90deg,#7c2d12,#c2410c)", groups: "linear-gradient(90deg,#1e3a8a,#2563eb)",
    friends: "linear-gradient(90deg,#0f766e,#0d9488)", messages: "linear-gradient(90deg,#1d4ed8,#3b82f6)",
    notifications: "linear-gradient(90deg,#b45309,#d97706)", profile: "linear-gradient(90deg,#334155,#0f172a)",
    academy: "linear-gradient(90deg,#4c1d95,#6d28d9)", visio: "linear-gradient(90deg,#831843,#be185d)",
    videos: "linear-gradient(90deg,#991b1b,#dc2626)", ecodata: "linear-gradient(90deg,#14532d,#16a34a)",
    support: "linear-gradient(90deg,#1e40af,#3b82f6)", parrainage: "linear-gradient(90deg,#78350f,#d97706)",
    admin: "linear-gradient(90deg,#111827,#374151)", settings: "linear-gradient(90deg,#1e293b,#475569)"
  };

  window._snCurrentSectionKey = 'feed';
  window.updateSnSectionBanner = function(key) {
    if (key) window._snCurrentSectionKey = key;
    const activeKey = window._snCurrentSectionKey || 'feed';
    const lang = localStorage.getItem('sn_lang') || 'fr';
    const dict = BANNER_I18N[lang] || BANNER_I18N.fr;
    const bar = document.getElementById('snActiveSectionBanner');
    const lbl = document.getElementById('snActiveSectionLabel');
    if (!bar || !lbl) return;
    const homeBtn = bar.querySelector('button');
    if (homeBtn) homeBtn.textContent = dict.homeBtn;
    lbl.textContent = dict.prefix + " " + (dict[activeKey] || activeKey);
    bar.style.background = SECTION_BG[activeKey] || SECTION_BG.feed;
  };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, .menu-item');
    if (!btn) return;
    const oc = btn.getAttribute('onclick') || '';
    const txt = btn.textContent || '';
    if (oc.includes('openSahelAcademy')) window.updateSnSectionBanner('academy');
    else if (oc.includes('openSahelVisio')) window.updateSnSectionBanner('visio');
    else if (oc.includes('openReelsModal')) window.updateSnSectionBanner('videos');
    else if (oc.includes('toggleEcoData')) window.updateSnSectionBanner('ecodata');
    else if (oc.includes('openSupportModal') || /Support|Assistance/i.test(txt)) window.updateSnSectionBanner('support');
    else if (/Parrainage/i.test(txt)) window.updateSnSectionBanner('parrainage');
    else if (/Admin|administration/i.test(txt)) window.updateSnSectionBanner('admin');
    else if (oc.includes('openFacebookSettings') || /Paramètres/i.test(txt)) window.updateSnSectionBanner('settings');
  });

  document.addEventListener('DOMContentLoaded', () => {
    window.updateSnSectionBanner('feed');
    setInterval(() => {
      const curLang = localStorage.getItem('sn_lang') || 'fr';
      if (window._snLastBannerLang !== curLang) {
        window._snLastBannerLang = curLang;
        window.updateSnSectionBanner();
      }
    }, 500);

    if (typeof window.switchTab === 'function') {
      const orig = window.switchTab;
      window.switchTab = function(tab) {
        orig(tab);
        window.updateSnSectionBanner((tab === 'feed' && typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET') ? 'MARKET' : tab);
      };
    }
    if (typeof window.filterCategory === 'function') {
      const origF = window.filterCategory;
      window.filterCategory = function(cat, el) {
        origF(cat, el);
        window.updateSnSectionBanner(cat === 'MARKET' ? 'MARKET' : 'feed');
      };
    }
  });
})();

// Verrouiller les libelles des boutons de la barre mobile pour qu'ils ne deviennent jamais vides
(function() {
  const DEFAULT_LABELS = [
    "🏪 Vitrines", "🛒 Marché FCFA", "🏛️ Groupes", "🎓 Cours en ligne",
    "📹 Visio (1000+)", "🎬 Vidéos", "📶 Éco Data", "💬 Support",
    "🟢 En ligne", "🎁 Parrainage FCFA", "🛡️ Admin", "⚙️ Paramètres"
  ];
  setInterval(() => {
    const bar = document.getElementById('snMobileQuickMenu');
    if (!bar) return;
    bar.querySelectorAll('button').forEach((b, i) => {
      if (!b.textContent.trim() && DEFAULT_LABELS[i]) b.textContent = DEFAULT_LABELS[i];
    });
  }, 400);
})();

// Synchronisation multilingue de la barre de navigation fixe en bas (Mobile)
(function() {
  const BOTTOM_NAV_I18N = {
    fr: { home: "Accueil", reels: "Reels", friends: "Amis", messages: "Messages", profile: "Profil" },
    en: { home: "Home", reels: "Reels", friends: "Friends", messages: "Messages", profile: "Profile" },
    ar: { home: "الرئيسية", reels: "ريلز", friends: "الأصدقاء", messages: "الرسائل", profile: "الملف" },
    mos: { home: "Yiri", reels: "Video", friends: "Zoodo", messages: "Koɛɛsa", profile: "Profil" },
    bm: { home: "So", reels: "Wideyo", friends: "Teriw", messages: "Cikanw", profile: "Profil" },
    ha: { home: "Gida", reels: "Bidiyo", friends: "Abokai", messages: "Saƙonni", profile: "Bayani" }
  };

  function syncBottomMobileNav() {
    const lang = localStorage.getItem('sn_lang') || 'fr';
    const d = BOTTOM_NAV_I18N[lang] || BOTTOM_NAV_I18N.fr;
    document.querySelectorAll('nav button, .mobile-bottom-nav button, .bottom-nav button, [id*="bottom"] button, [class*="bottom"] button').forEach(btn => {
      const oc = btn.getAttribute('onclick') || '';
      const spans = btn.querySelectorAll('span, div');
      const target = spans.length ? spans[spans.length - 1] : btn;
      if (oc.includes("'feed'")) target.textContent = d.home;
      else if (oc.includes('openReelsModal') || oc.includes("'reels'")) target.textContent = d.reels;
      else if (oc.includes("'friends'")) target.textContent = d.friends;
      else if (oc.includes("'messages'")) target.textContent = d.messages;
      else if (oc.includes("'profile'")) target.textContent = d.profile;
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    syncBottomMobileNav();
    setInterval(syncBottomMobileNav, 600);
  });
})();
