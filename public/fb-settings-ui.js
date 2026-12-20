(function() {
  const I18N = {
    fr: {
      home: 'Accueil', friends: 'Amis & Membres', vitrines: 'Vitrines SAHEL-PRO', groups: 'Groupes & Communautés',
      formations: 'Formations en ligne', visio: 'Visio-Conférences (1000+)', market: 'Marketplace (FCFA)',
      watch: 'Watch (Vidéos)', support: 'Support & Réclamations', parrainage: 'Parrainage FCFA & Idées',
      settings: 'Paramètres & Confidentialité', search: 'Rechercher sur SAHELNET...',
      whatsNew: 'Quoi de neuf sur SAHELNET ?', publish: 'Publier', backHome: '← Retour Accueil',
      save: '💾 Enregistrer les modifications', secTitle: 'Paramètres & Confidentialité'
    },
    en: {
      home: 'Home', friends: 'Friends & Members', vitrines: 'SAHEL-PRO Storefronts', groups: 'Groups & Communities',
      formations: 'Online Courses', visio: 'Video Meetings (1000+)', market: 'Marketplace (FCFA)',
      watch: 'Watch (Videos)', support: 'Support & Help', parrainage: 'FCFA Referrals & Ideas',
      settings: 'Settings & Privacy', search: 'Search SAHELNET...',
      whatsNew: "What's on your mind on SAHELNET?", publish: 'Post', backHome: '← Back to Home',
      save: '💾 Save changes', secTitle: 'Settings & Privacy'
    },
    ar: {
      home: 'الرئيسية', friends: 'الأصدقاء والأعضاء', vitrines: 'متاجر الساحل برو', groups: 'المجموعات والمجتمعات',
      formations: 'دورات تدريبية', visio: 'مؤتمرات الفيديو (+1000)', market: 'المتجر (FCFA)',
      watch: 'فيديو Watch', support: 'الدعم والشكاوى', parrainage: 'الإحالات والأفكار',
      settings: 'الإعدادات والخصوصية', search: 'البحث في SAHELNET...',
      whatsNew: 'بم تفكر على SAHELNET؟', publish: 'نشر', backHome: '← العودة للرئيسية',
      save: '💾 حفظ التغييرات', secTitle: 'الإعدادات والخصوصية'
    },
    mos: {
      home: 'Yiri (Accueil)', friends: 'Zoodo rãmba', vitrines: 'Raagã SAHEL-PRO', groups: 'Tigimsã',
      formations: 'Zãmsgo', visio: 'Video tigsgo (1000+)', market: 'Raagã (FCFA)',
      watch: 'Video rãmba', support: 'Sõngre', parrainage: 'Ligdi & Tagsgo',
      settings: 'Sõngre & Yãkre', search: 'Bao SAHELNET pʋgẽ...',
      whatsNew: 'Bõe n be yãmb yamẽ SAHELNET?', publish: 'Yiis koɛɛga', backHome: '← Leb Yiri',
      save: '💾 Bĩng yãkre', secTitle: 'Sõngre & Yãkre'
    },
    bm: {
      home: 'So (Accueil)', friends: 'Teriw ni mɔgɔw', vitrines: 'Jagokɛyɔrɔw', groups: 'Jɛkuluw',
      formations: 'Kalanw', visio: 'Wideyo lajɛ (1000+)', market: 'Suguba (FCFA)',
      watch: 'Wideyow', support: 'Dɛmɛni', parrainage: 'Wari ni Hakilinaw',
      settings: 'Labɛnni ni Gundo', search: 'Ɲini SAHELNET kɔnɔ...',
      whatsNew: 'Mun bɛ i hakili la SAHELNET kan?', publish: 'A bɔ kɛnɛ kan', backHome: '← Segin So',
      save: '💾 A mara', secTitle: 'Labɛnni ni Gundo'
    },
    ha: {
      home: 'Gida (Accueil)', friends: 'Abokai da Membobi', vitrines: 'Shagunan SAHEL-PRO', groups: 'Ƙungiyoyi',
      formations: 'Darussa', visio: 'Taron Bidiyo (1000+)', market: 'Kasuwa (FCFA)',
      watch: 'Bidiyo', support: 'Taimako', parrainage: 'Kuɗi da Shawarwari',
      settings: 'Saituna da Sirri', search: 'Bincika a SAHELNET...',
      whatsNew: 'Me ke zuciyarka a SAHELNET?', publish: 'Wallafa', backHome: '← Koma Gida',
      save: '💾 Ajiye canje-canje', secTitle: 'Saituna da Sirri'
    }
  };

  let state = { user: null, prefs: {}, tab: 'account', q: '', subPage: false };
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function t(key) {
    const lang = (state.prefs && state.prefs.language) || localStorage.getItem('sn_lang') || 'fr';
    return (I18N[lang] && I18N[lang][key]) || I18N.fr[key] || key;
  }

  function replaceMenuText(el, newText) {
    if (!el) return;
    for (const node of el.childNodes) {
      if (node.nodeType === 3 && node.textContent.trim()) { node.textContent = newText; return; }
    }
  }

  function applyLanguageAndTheme(prefs) {
    const p = prefs || state.prefs || {};
    const lang = p.language || localStorage.getItem('sn_lang') || 'fr';
    localStorage.setItem('sn_lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
    const d = I18N[lang] || I18N.fr;

    const si = document.getElementById('searchInput');
    if (si) si.placeholder = d.search;
    const pc = document.getElementById('postContent');
    if (pc && (typeof selectedCategory === 'undefined' || selectedCategory !== 'MARKET')) pc.placeholder = d.whatsNew;
    const setLbl = document.getElementById('fbSettingsMenuLabel');
    if (setLbl) setLbl.textContent = d.settings;

    document.querySelectorAll('.left-sidebar .menu-item').forEach(item => {
      const oc = item.getAttribute('onclick') || '';
      if (oc.includes("'feed'")) replaceMenuText(item, d.home);
      else if (oc.includes("'friends'")) replaceMenuText(item, d.friends);
      else if (oc.includes("'vitrines'")) replaceMenuText(item, d.vitrines);
      else if (oc.includes("'groups'")) replaceMenuText(item, d.groups);
      else if (oc.includes("'MARKET'")) replaceMenuText(item, d.market);
      else if (oc.includes("openReelsModal")) replaceMenuText(item, d.watch);
    });

    const theme = p.theme || localStorage.getItem('sn_theme') || 'light';
    localStorage.setItem('sn_theme', theme);
    let darkStyle = document.getElementById('sn-dark-mode-css');
    if (theme === 'dark') {
      if (!darkStyle) {
        darkStyle = document.createElement('style'); darkStyle.id = 'sn-dark-mode-css';
        darkStyle.textContent = 'body{background:#18191a !important;color:#e4e6eb !important;} .topbar,.card,.left-sidebar,.right-sidebar{background:#242526 !important;color:#e4e6eb !important;border-color:#3a3b3c !important;} input,select,textarea{background:#3a3b3c !important;color:#e4e6eb !important;border-color:#4e4f50 !important;} .menu-item:hover{background:#3a3b3c !important;}';
        document.head.appendChild(darkStyle);
      }
    } else if (darkStyle) { darkStyle.remove(); }
  }

  function syncUserFromGlobal() {
    if (typeof currentUser !== 'undefined' && currentUser && currentUser.email) {
      state.user = { ...(state.user || {}), ...currentUser };
    }
    try {
      const cachedPrefs = JSON.parse(localStorage.getItem('sn_user_prefs') || '{}');
      state.prefs = { ...cachedPrefs, ...state.prefs };
    } catch {}
  }

  function rememberCurrentAccount(user) {
    if (!user || !user.email) return;
    try {
      const list = JSON.parse(localStorage.getItem('sn_saved_accounts') || '[]');
      const tok = (typeof token !== 'undefined' && token) ? token : (localStorage.getItem('token') || localStorage.getItem('sahelnet_token') || '');
      const filtered = list.filter(a => a.email !== user.email);
      filtered.unshift({ id: user.id, name: user.name, email: user.email, avatar: user.avatar || '', token: tok });
      localStorage.setItem('sn_saved_accounts', JSON.stringify(filtered.slice(0, 5)));
    } catch {}
  }

  window.switchSavedAccount = function(email) {
    try {
      const list = JSON.parse(localStorage.getItem('sn_saved_accounts') || '[]');
      const found = list.find(a => a.email === email);
      if (found && found.token) {
        localStorage.setItem('token', found.token); localStorage.setItem('sahelnet_token', found.token);
        location.reload(); return;
      }
    } catch {}
    window.fbFullLogout(email);
  };

  window.fbFullLogout = function(prefillEmail) {
    if (prefillEmail) localStorage.setItem('sn_prefill_email', prefillEmail);
    localStorage.removeItem('token'); localStorage.removeItem('sahelnet_token');
    location.reload();
  };

  async function loadSettingsData() {
    syncUserFromGlobal();
    try {
      const r = await api('/api/settings/me');
      if (r.ok) {
        const d = await r.json();
        if (d.user) state.user = { ...(state.user || {}), ...d.user };
        if (d.prefs) {
          state.prefs = { ...state.prefs, ...d.prefs };
          localStorage.setItem('sn_user_prefs', JSON.stringify(state.prefs));
        }
      }
    } catch {}
    if (state.user) rememberCurrentAccount(state.user);
    applyLanguageAndTheme(state.prefs);
  }
  function sw(id, checked) {
    return '<label style="position:relative;display:inline-block;width:44px;height:24px;flex-shrink:0;cursor:pointer;"><input type="checkbox" id="' + id + '" ' + (checked ? 'checked' : '') + ' onchange="window.fbTogglePref(\'' + id + '\', this.checked)" style="opacity:0;width:0;height:0;"><span style="position:absolute;inset:0;background:' + (checked ? '#1877f2' : '#cbd5e1') + ';border-radius:99px;transition:.2s;"></span><span style="position:absolute;top:3px;left:' + (checked ? '23px' : '3px') + ';width:18px;height:18px;background:#fff;border-radius:50%;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.25);"></span></label>';
  }

  async function savePrefsRemoteAndLocal(patch) {
    state.prefs = { ...state.prefs, ...patch };
    localStorage.setItem('sn_user_prefs', JSON.stringify(state.prefs));
    applyLanguageAndTheme(state.prefs);
    renderSettingsView();
    try {
      await api('/api/settings/prefs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    } catch {}
  }

  window.fbTogglePref = function(key, val) { savePrefsRemoteAndLocal({ [key]: val }); };
  window.fbSetSelectPref = function(key, val) { savePrefsRemoteAndLocal({ [key]: val }); };

  window.fbSaveProfile = async function() {
    const body = {
      name: document.getElementById('set_name').value,
      email: document.getElementById('set_email').value,
      location: document.getElementById('set_location').value,
      city: document.getElementById('set_city').value,
      work: document.getElementById('set_work').value,
      education: document.getElementById('set_edu').value,
      bio: document.getElementById('set_bio').value
    };
    const r = await api('/api/settings/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return alert(d.error || 'Erreur lors de la mise à jour');
    state.user = { ...state.user, ...(d.user || body) };
    if (typeof currentUser !== 'undefined' && currentUser) Object.assign(currentUser, state.user);
    rememberCurrentAccount(state.user);
    alert('✅ Informations personnelles synchronisées et enregistrées !');
    renderSettingsView();
  };

  window.fbChangePassword = async function() {
    const currentPassword = document.getElementById('set_old_pw').value;
    const newPassword = document.getElementById('set_new_pw').value;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return alert('Entrez votre ancien mot de passe et un nouveau mot de passe (6 caractères minimum).');
    }
    const r = await api('/api/settings/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return alert(d.error || 'Ancien mot de passe incorrect');
    document.getElementById('set_old_pw').value = '';
    document.getElementById('set_new_pw').value = '';
    alert('✅ Mot de passe modifié avec succès !');
  };

  window.fbBlockUser = function() {
    const name = (document.getElementById('set_block_name')?.value || '').trim();
    if (!name) return;
    const list = Array.isArray(state.prefs.blockedUsers) ? [...state.prefs.blockedUsers] : [];
    if (!list.includes(name)) list.push(name);
    savePrefsRemoteAndLocal({ blockedUsers: list });
  };

  window.fbUnblockUser = function(name) {
    savePrefsRemoteAndLocal({ blockedUsers: (state.prefs.blockedUsers || []).filter(x => x !== name) });
  };

  window.fbDownloadData = async function() {
    let payload = null;
    try {
      const r = await api('/api/settings/export');
      if (r.ok) payload = await r.json();
    } catch {}
    if (!payload) {
      syncUserFromGlobal();
      const myPosts = (typeof allPosts !== 'undefined' && Array.isArray(allPosts) && state.user)
        ? allPosts.filter(p => p.authorId === state.user.id) : [];
      payload = { exportedAt: new Date().toISOString(), platform: 'SAHELNET AES', user: state.user, prefs: state.prefs, postsCount: myPosts.length, posts: myPosts };
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sahelnet-donnees-' + (state.user?.id || 'compte') + '.json';
    a.click();
  };

  window.fbDeleteAccount = async function() {
    if (!confirm('⚠️ Voulez-vous vraiment supprimer définitivement votre compte SAHELNET et toutes vos publications ?')) return;
    const r = await api('/api/settings/account', { method: 'DELETE' });
    if (r.ok) window.fbFullLogout();
    else alert('Erreur lors de la suppression.');
  };

  function getViewContainer() {
    let v = document.getElementById('view-fb-settings');
    if (!v) {
      const feed = document.getElementById('view-feed');
      v = document.createElement('div'); v.id = 'view-fb-settings'; v.className = 'hidden';
      if (feed && feed.parentElement) feed.parentElement.appendChild(v); else document.body.appendChild(v);
    }
    return v;
  }

  window.openFacebookSettings = async function(initialTab, openSub) { state.subPage = !!openSub;
    document.querySelectorAll('main > div, [id^="view-"]').forEach(el => {
      if (el.id !== 'view-fb-settings') el.classList.add('hidden');
    });
    if (initialTab) state.tab = initialTab;
    ['feed', 'vitrines', 'friends', 'messages', 'notifications', 'profile', 'groups', 'sahel-mega'].forEach(t => {
      const el = document.getElementById('view-' + t); if (el) el.classList.add('hidden');
    });
    const ph = document.getElementById('profileHeaderCard'); if (ph) ph.classList.add('hidden');
    const vc = getViewContainer();
    vc.classList.remove('hidden');
    if (window.innerWidth <= 768) {
      vc.style.cssText = 'position:fixed;inset:56px 0 64px 0;z-index:850;background:#f0f2f5;overflow-y:auto;padding:12px;';
    } else {
      vc.style.cssText = '';
    }
    window.scrollTo(0, 0);
    syncUserFromGlobal();
    renderSettingsView();
    await loadSettingsData();
    renderSettingsView();
  };
  window.backToSettingsMain = function() { state.subPage = false; renderSettingsView(); };
  window.backToSettingsMain = function() { state.subPage = false; renderSettingsView(); };
  function renderSettingsView() {
    syncUserFromGlobal();
    const v = getViewContainer();
    const u = state.user || {};
    const p = state.prefs || {};
    const navItems = [
      { id: 'account', icon: '👤', label: 'Espace Comptes & Profil', desc: 'Nom, email, ville, pays AES, bio' },
      { id: 'security', icon: '🔒', label: 'Mot de passe & Sécurité', desc: 'Mot de passe, alertes, sessions' },
      { id: 'language', icon: '🌐', label: 'Langue & Région', desc: 'Français, English, العربية, Mooré, Bambara, Hausa' },
      { id: 'privacy', icon: '🛡️', label: 'Confidentialité & Audience', desc: 'Publications, messages, statut en ligne' },
      { id: 'blocking', icon: '🚫', label: 'Blocage', desc: 'Gérer les personnes bloquées' },
      { id: 'notifs', icon: '🔔', label: 'Notifications & Affichage', desc: 'Mode Sombre, sons, alertes' },
      { id: 'data', icon: '📦', label: 'Vos informations & Compte', desc: 'Télécharger vos données, suppression' },
      { id: 'accounts_switch', icon: '🔄', label: 'Changer de compte & Sortie', desc: 'Basculer de compte ou déconnexion' }
    ].filter(it => !state.q || (it.label + ' ' + it.desc).toLowerCase().includes(state.q.toLowerCase()));

    const navHtml = navItems.map(it => {
      const act = state.tab === it.id;
      return '<div onclick="window.openFacebookSettings(\'' + it.id + '\', true)" style="display:flex;align-items:center;gap:10px;padding:10px;border-radius:10px;cursor:pointer;margin-bottom:4px;background:' + (act ? '#e7f3ff' : 'transparent') + ';color:' + (act ? '#1877f2' : 'inherit') + ';font-weight:' + (act ? '800' : '600') + ';"><span style="width:34px;height:34px;border-radius:50%;background:' + (act ? '#1877f2' : '#f1f5f9') + ';color:' + (act ? '#fff' : '#0f172a') + ';display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">' + it.icon + '</span><div><div style="font-size:13px;line-height:1.2;">' + esc(it.label) + '</div><div style="font-size:11px;opacity:.72;font-weight:500;">' + esc(it.desc) + '</div></div></div>';
    }).join('');

    let panel = '';
    if (state.tab === 'account') {
      panel = '<h3 style="margin:0 0 12px;">👤 Informations personnelles</h3>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">' +
          '<div><label style="font-size:12px;font-weight:700;">Nom complet</label><input id="set_name" value="' + esc(u.name || '') + '" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;" /></div>' +
          '<div><label style="font-size:12px;font-weight:700;">Adresse Email</label><input id="set_email" type="email" value="' + esc(u.email || '') + '" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;" /></div>' +
          '<div><label style="font-size:12px;font-weight:700;">Pays AES</label><select id="set_location" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;"><option value="Burkina Faso" ' + (u.location === 'Burkina Faso' ? 'selected' : '') + '>🇧🇫 Burkina Faso</option><option value="Mali" ' + (u.location === 'Mali' ? 'selected' : '') + '>🇲🇱 Mali</option><option value="Niger" ' + (u.location === 'Niger' ? 'selected' : '') + '>🇳🇪 Niger</option><option value="AES" ' + (!u.location || u.location === 'AES' ? 'selected' : '') + '>🌍 Espace AES / Diaspora</option></select></div>' +
          '<div><label style="font-size:12px;font-weight:700;">Ville / Quartier</label><input id="set_city" value="' + esc(u.city || '') + '" placeholder="Bobo-Dioulasso, Ouagadougou..." style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;" /></div>' +
          '<div><label style="font-size:12px;font-weight:700;">Profession</label><input id="set_work" value="' + esc(u.work || '') + '" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;" /></div>' +
          '<div><label style="font-size:12px;font-weight:700;">Études / Université</label><input id="set_edu" value="' + esc(u.education || '') + '" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;" /></div>' +
        '</div>' +
        '<div style="margin-top:12px;"><label style="font-size:12px;font-weight:700;">Bio</label><textarea id="set_bio" rows="3" style="width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;margin-top:4px;">' + esc(u.bio || '') + '</textarea></div>' +
        '<button type="button" onclick="window.fbSaveProfile()" style="margin-top:14px;background:#1877f2;color:#fff;border:none;padding:11px 20px;border-radius:10px;font-weight:800;cursor:pointer;">' + esc(t('save')) + '</button>';
    } else if (state.tab === 'security') {
      panel = '<h3 style="margin:0 0 12px;">🔒 Mot de passe & Sécurité</h3>' +
        '<div style="padding:14px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:14px;"><div style="font-weight:800;margin-bottom:10px;">Changer le mot de passe</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;"><input type="password" id="set_old_pw" placeholder="Ancien mot de passe" style="padding:10px;border-radius:10px;border:1px solid #cbd5e1;" /><input type="password" id="set_new_pw" placeholder="Nouveau mot de passe (min 6)" style="padding:10px;border-radius:10px;border:1px solid #cbd5e1;" /></div><button type="button" onclick="window.fbChangePassword()" style="margin-top:10px;background:#0f172a;color:#fff;border:none;padding:9px 16px;border-radius:10px;font-weight:800;cursor:pointer;">Mettre à jour</button></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><div><div style="font-weight:700;">Alertes de connexion</div><div style="font-size:12px;color:#64748b;">Notifier lors d’une connexion depuis un nouvel appareil</div></div>' + sw('loginAlerts', p.loginAlerts !== false) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;"><div><div style="font-weight:700;">Session active</div><div style="font-size:12px;color:#16a34a;">● Connecté maintenant (' + esc(navigator.platform || 'Web') + ')</div></div><button type="button" onclick="window.fbFullLogout()" style="background:#fee2e2;color:#dc2626;border:none;padding:8px 14px;border-radius:8px;font-weight:800;cursor:pointer;">Déconnecter</button></div>';
    } else if (state.tab === 'language') {
      const langs = [{ code: 'fr', label: 'Français (AES)' }, { code: 'en', label: 'English' }, { code: 'ar', label: 'العربية (Arabe)' }, { code: 'mos', label: 'Mooré (Burkina Faso)' }, { code: 'bm', label: 'Bambara / Dioula' }, { code: 'ha', label: 'Hausa (Niger)' }];
      panel = '<h3 style="margin:0 0 12px;">🌐 Langue & Région</h3>' + langs.map(l => {
        const sel = (p.language || 'fr') === l.code;
        return '<div onclick="window.fbSetSelectPref(\'language\',\'' + l.code + '\')" style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border:1px solid ' + (sel ? '#1877f2' : '#e2e8f0') + ';background:' + (sel ? '#eff6ff' : 'transparent') + ';border-radius:12px;margin-bottom:8px;cursor:pointer;"><b>' + esc(l.label) + '</b><span style="font-weight:800;color:' + (sel ? '#1877f2' : '#64748b') + ';">' + (sel ? '✓ Actif' : 'Choisir') + '</span></div>';
      }).join('');
    } else if (state.tab === 'privacy') {
      panel = '<h3 style="margin:0 0 12px;">🛡️ Confidentialité & Audience</h3>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>Audience des publications</b><select onchange="window.fbSetSelectPref(\'postAudience\', this.value)" style="padding:8px 12px;border-radius:10px;border:1px solid #cbd5e1;"><option value="PUBLIC" ' + (p.postAudience === 'PUBLIC' ? 'selected' : '') + '>🌍 Public AES</option><option value="FRIENDS" ' + (p.postAudience === 'FRIENDS' ? 'selected' : '') + '>👥 Amis</option><option value="ONLY_ME" ' + (p.postAudience === 'ONLY_ME' ? 'selected' : '') + '>🔒 Moi uniquement</option></select></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>Qui peut m’écrire en privé</b><select onchange="window.fbSetSelectPref(\'messagePrivacy\', this.value)" style="padding:8px 12px;border-radius:10px;border:1px solid #cbd5e1;"><option value="EVERYONE" ' + (p.messagePrivacy === 'EVERYONE' ? 'selected' : '') + '>💬 Tout le monde</option><option value="FRIENDS" ' + (p.messagePrivacy === 'FRIENDS' ? 'selected' : '') + '>👥 Amis uniquement</option></select></div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>Afficher mon statut en ligne</b>' + sw('onlineStatus', p.onlineStatus !== false) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;"><b>Confirmations de lecture (✓✓ Lu)</b>' + sw('readReceipts', p.readReceipts !== false) + '</div>';
    }    else if (state.tab === 'blocking') {
      const blocked = Array.isArray(p.blockedUsers) ? p.blockedUsers : [];
      panel = '<h3 style="margin:0 0 12px;">🚫 Personnes bloquées</h3><div style="display:flex;gap:8px;margin-bottom:12px;"><input id="set_block_name" placeholder="Nom du membre à bloquer..." style="flex:1;padding:10px;border-radius:10px;border:1px solid #cbd5e1;" /><button type="button" onclick="window.fbBlockUser()" style="background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;cursor:pointer;">Bloquer</button></div>' +
        (blocked.length ? blocked.map(b => '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:6px;"><b>🚫 ' + esc(b) + '</b><button type="button" onclick="window.fbUnblockUser(\'' + esc(b).replace(/'/g, '') + '\')" style="background:#f1f5f9;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;">Débloquer</button></div>').join('') : '<div style="padding:18px;text-align:center;color:#64748b;">Aucune personne bloquée.</div>');
    } else if (state.tab === 'notifs') {
      panel = '<h3 style="margin:0 0 12px;">🔔 Notifications & Mode Sombre</h3>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>🌙 Mode Sombre (Dark Mode Facebook)</b>' + sw('theme_dark', p.theme === 'dark') + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>Sons de notifications et appels</b>' + sw('notifSound', p.notifSound !== false) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid #e2e8f0;"><b>Alertes Messages privés</b>' + sw('notifMessages', p.notifMessages !== false) + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;"><b>Alertes Marketplace (FCFA)</b>' + sw('notifMarket', p.notifMarket !== false) + '</div>';
    } else if (state.tab === 'data') {
      panel = '<h3 style="margin:0 0 12px;">📦 Vos informations & Compte</h3>' +
        '<div style="padding:14px;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><div><b>📥 Télécharger vos informations SAHELNET</b><div style="font-size:12px;color:#64748b;">Profil, réglages et publications au format JSON.</div></div><button type="button" onclick="window.fbDownloadData()" style="background:#1877f2;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;cursor:pointer;">Télécharger (.json)</button></div>' +
        '<div style="padding:14px;border:1px solid #fecaca;background:#fef2f2;border-radius:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><div><b style="color:#991b1b;">⚠️ Supprimer définitivement le compte</b><div style="font-size:12px;color:#b91c1c;">Action irréversible.</div></div><button type="button" onclick="window.fbDeleteAccount()" style="background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;cursor:pointer;">Supprimer</button></div>';
    } else if (state.tab === 'accounts_switch') {
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem('sn_saved_accounts') || '[]'); } catch {}
      panel = '<h3 style="margin:0 0 12px;">🔄 Changer de compte & Déconnexion</h3>' +
        saved.map(acc => {
          const isCur = u.email && acc.email === u.email;
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:2px solid ' + (isCur ? '#16a34a' : '#e2e8f0') + ';border-radius:12px;margin-bottom:8px;"><div><b>' + esc(acc.name) + '</b> ' + (isCur ? '<span style="color:#16a34a;font-size:12px;">● Actif</span>' : '') + '<div style="font-size:12px;color:#64748b;">' + esc(acc.email) + '</div></div>' + (isCur ? '<span style="font-size:12px;font-weight:800;color:#16a34a;">Connecté</span>' : '<button type="button" onclick="window.switchSavedAccount(\'' + esc(acc.email).replace(/'/g, '') + '\')" style="background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:10px;font-weight:800;cursor:pointer;">Basculer</button>') + '</div>';
        }).join('') +
        '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;"><button type="button" onclick="window.fbFullLogout()" style="flex:1;background:#eff6ff;color:#1877f2;border:1px solid #bfdbfe;padding:11px 16px;border-radius:10px;font-weight:800;cursor:pointer;">➕ Ajouter / Changer de compte</button><button type="button" onclick="window.fbFullLogout()" style="flex:1;background:#dc2626;color:#fff;border:none;padding:11px 16px;border-radius:10px;font-weight:800;cursor:pointer;">🚪 Se déconnecter</button></div>';
    }

    v.innerHTML = '<div class="card" style="padding:14px 18px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><div><div style="font-size:19px;font-weight:900;">⚙️ ' + esc(t('secTitle')) + '</div><div style="font-size:12px;color:#64748b;">Espace Comptes SAHELNET • ' + esc(u.name || '') + ' (' + esc(u.email || '') + ')</div></div><button type="button" onclick="window.switchTab(\'feed\')" style="background:#1877f2;color:#fff;border:none;padding:9px 16px;border-radius:99px;font-weight:800;font-size:13px;cursor:pointer;">' + esc(t('backHome')) + '</button></div>' +
      '<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">' +
        '<div class="card" style="padding:12px;flex:' + (window.innerWidth <= 768 ? '1 1 100%' : '0 0 245px') + ';min-width:220px;' + (window.innerWidth <= 768 && state.subPage ? 'display:none;' : '') + '"><input type="search" value="' + esc(state.q) + '" oninput="window._fbSearchSet(this.value)" placeholder="🔍 Rechercher un paramètre..." style="width:100%;padding:9px 12px;border-radius:99px;border:1px solid #cbd5e1;margin-bottom:10px;font-size:13px;" />' + navHtml + '</div>' +
        '<div class="card" style="padding:18px;flex:1 1 320px;min-width:0;' + (window.innerWidth <= 768 && !state.subPage ? 'display:none;' : '') + '">' +
        (state.subPage ? '<button type="button" onclick="window.backToSettingsMain()" style="background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:10px;font-weight:800;margin-bottom:14px;cursor:pointer;">← Retour aux paramètres</button>' : '') +
        panel +
      '</div>' +
      '</div>';

    const dm = document.getElementById('theme_dark');
    if (dm) dm.onchange = function() { window.fbSetSelectPref('theme', this.checked ? 'dark' : 'light'); };
  }

  window._fbSearchSet = function(val) { state.q = val; renderSettingsView(); };

  document.addEventListener('DOMContentLoaded', () => {
    const leftMenu = document.querySelector('.left-sidebar');
    if (leftMenu && !document.getElementById('fbSettingsMenuBtn')) {
      const btn = document.createElement('div');
      btn.id = 'fbSettingsMenuBtn'; btn.className = 'menu-item';
      btn.onclick = function() { document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active')); btn.classList.add('active'); window.openFacebookSettings('account'); };
      btn.innerHTML = '<div class="menu-icon" style="background:#e2e8f0;color:#0f172a;">⚙️</div><span id="fbSettingsMenuLabel">Paramètres & Confidentialité</span>';
      leftMenu.appendChild(btn);
    }
    if (typeof window.switchTab === 'function') {
      const origSwitch = window.switchTab;
      window.switchTab = function(tab) { const sv = document.getElementById('view-fb-settings'); if (sv) { sv.classList.add('hidden'); sv.style.cssText = ''; } origSwitch(tab); };
    }
    setTimeout(() => { syncUserFromGlobal(); applyLanguageAndTheme(state.prefs); loadSettingsData(); }, 600);
  });
})();



