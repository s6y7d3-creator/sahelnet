(function() {
  // 1. Styles responsives mobile (< 768px) + Barre du bas
  const st = document.createElement('style');
  st.textContent = `
    body:has(#authScreen:not(.hidden)) #mobileBottomNav { display: none !important; }
      #mobileBottomNav { display: none; }
    #pwaInstallBanner { display: none; }
    @media (max-width: 768px) {
      body { padding-bottom: 66px !important; }
      .left-sidebar, .right-sidebar { display: none !important; }
      .layout { display: block !important; padding: 8px !important; max-width: 100% !important; }
      main { width: 100% !important; max-width: 100% !important; margin: 0 !important; }
      .navbar { padding: 8px 12px !important; }
      .nav-search { max-width: 150px !important; }
      .nav-right .nav-icon-btn { display: none !important; }
      .nav-right #navNotifBtn, .nav-right [title="Notifications"] { display: inline-flex !important; }
      body:has(#authScreen:not(.hidden)) #mobileBottomNav { display: none !important; }
      #mobileBottomNav {
        display: flex !important;
        position: fixed;
        bottom: 0; left: 0; right: 0;
        height: 58px;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        z-index: 9990;
        justify-content: space-around;
        align-items: center;
        box-shadow: 0 -2px 10px rgba(0,0,0,0.06);
      }
      .mob-nav-btn {
        background: none; border: none;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 2px; font-size: 11px; font-weight: 600; color: #475569; cursor: pointer; padding: 4px 8px;
      }
      .mob-nav-btn.active { color: #16a34a; font-weight: 800; }
      .mob-nav-icon { font-size: 20px; line-height: 1; }
    }
  `;
  document.head.appendChild(st);

  // 2. Barre de navigation fixe en bas sur telephone
  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('mobileBottomNav')) {
      const nav = document.createElement('nav');
      nav.id = 'mobileBottomNav';
      const items = [
        { id: 'mob-feed', icon: '🏠', label: 'Accueil', act: () => { if (typeof switchTab === 'function') switchTab('feed'); setMobActive('mob-feed'); } },
        { id: 'mob-reels', icon: '🎬', label: 'Reels', act: () => { if (typeof openReelsMode === 'function') openReelsMode(); } },
        { id: 'mob-friends', icon: '👥', label: 'Amis', act: () => { if (typeof switchTab === 'function') switchTab('friends'); setMobActive('mob-friends'); } },
        { id: 'mob-msg', icon: '💬', label: 'Messages', act: () => { if (typeof switchTab === 'function') switchTab('messages'); setMobActive('mob-msg'); } },
        { id: 'mob-prof', icon: '👤', label: 'Profil', act: () => { if (typeof switchTab === 'function') switchTab('profile'); setMobActive('mob-prof'); } }
      ];
      items.forEach((it, idx) => {
        const b = document.createElement('button');
        b.id = it.id;
        b.className = 'mob-nav-btn' + (idx === 0 ? ' active' : '');
        b.innerHTML = '<span class="mob-nav-icon">' + it.icon + '</span><span>' + it.label + '</span>';
        b.onclick = it.act;
        nav.appendChild(b);
      });
      document.body.appendChild(nav);
    }

    // 3. Banniere d'installation Android PWA
    let deferredPrompt = null;
    const banner = document.createElement('div');
    banner.id = 'pwaInstallBanner';
    banner.style.cssText = 'position:fixed;bottom:66px;left:12px;right:12px;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:12px 14px;border-radius:14px;z-index:9995;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,0.3);border:1px solid rgba(34,197,94,0.4);';
    banner.innerHTML = '<div style="display:flex;align-items:center;gap:10px;"><img src="/icon-512.png?v=6" style="width:38px;height:38px;border-radius:10px;" /><div><div style="font-weight:800;font-size:13px;">Installer l\'app SAHELNET</div><div style="font-size:11px;color:#cbd5e1;">Acces rapide sur votre ecran Android</div></div></div><div style="display:flex;gap:6px;"><button id="btnDoInstallPwa" style="background:#16a34a;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Installer</button><button id="btnClosePwa" style="background:rgba(255,255,255,0.15);color:#fff;border:none;width:28px;height:28px;border-radius:50%;cursor:pointer;">X</button></div>';
    document.body.appendChild(banner);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      banner.style.display = 'flex';
    });

    document.getElementById('btnDoInstallPwa').onclick = async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      banner.style.display = 'none';
    };
    document.getElementById('btnClosePwa').onclick = () => { banner.style.display = 'none'; };
  });

  function setMobActive(id) {
    document.querySelectorAll('.mob-nav-btn').forEach(b => b.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
  }
})();

(function() {
  let lastBackPress = 0;

  function pushNavState(tag) {
    try { history.pushState({ sahelnetNav: tag || 'view', t: Date.now() }, ''); } catch (e) {}
  }

  // Initialiser un etat de base pour empecher la fermeture directe
  pushNavState('home');

  // Intercepter les clics qui ouvrent une modale ou un onglet pour empiler l'historique
  document.addEventListener('click', function(e) {
    const t = e.target;
    if (!t) return;
    const clickable = t.closest('button, .menu-item, .nav-icon-btn, [onclick]');
    if (clickable) {
      const txt = (clickable.textContent || clickable.id || '').toLowerCase();
      if (!txt.includes('retour') && !txt.includes('fermer') && clickable.textContent.trim() !== 'X') {
        pushNavState('action');
      }
    }
  }, true);

  window.addEventListener('popstate', function() {
    // 1. Fermer en priorite toute fenetre plein ecran ou modale ouverte
    const overlays = [
      'reelsOverlay', 'liveHostModal', 'liveWatchModal', 'storyViewerModal',
      'storyCreatorModal', 'watchModal', 'callModal', 'chatModal', 'profileModal'
    ];
    for (const id of overlays) {
      const el = document.getElementById(id);
      if (el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none') {
        el.querySelectorAll('video, audio').forEach(m => { try { m.pause(); } catch (e) {} });
        el.style.display = 'none';
        pushNavState('closed_' + id);
        return;
      }
    }

    // Fermer aussi toute modale generique visible (.modal, .overlay)
    const genericModals = Array.from(document.querySelectorAll('.modal, .modal-overlay, [id*="Modal"]'))
      .filter(m => m.style.display && m.style.display !== 'none' && getComputedStyle(m).display !== 'none');
    if (genericModals.length) {
      const topModal = genericModals[genericModals.length - 1];
      topModal.querySelectorAll('video, audio').forEach(m => { try { m.pause(); } catch (e) {} });
      topModal.style.display = 'none';
      pushNavState('closed_modal');
      return;
    }

    // 2. Si on n'est pas sur le fil d'actualite (Accueil), revenir a l'Accueil
    const feed = document.getElementById('view-feed');
    if (feed && (feed.style.display === 'none' || getComputedStyle(feed).display === 'none')) {
      if (typeof switchTab === 'function') switchTab('feed');
      pushNavState('home');
      return;
    }

    // 3. Si on est deja sur l'Accueil : demander un 2e appui rapide pour quitter
    const now = Date.now();
    if (now - lastBackPress < 2000) {
      return; // Laisse Android fermer l'application au 2e appui
    }
    lastBackPress = now;
    pushNavState('home_guard');

    let toast = document.getElementById('sahelBackToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'sahelBackToast';
      toast.style.cssText = 'position:fixed;bottom:76px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.92);color:#fff;padding:10px 18px;border-radius:24px;font-size:13px;font-weight:700;z-index:99999;box-shadow:0 4px 14px rgba(0,0,0,0.3);pointer-events:none;';
      toast.textContent = 'Appuyez encore sur Retour pour quitter SAHELNET';
      document.body.appendChild(toast);
    }
    toast.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.style.display = 'none'; }, 1900);
  });
})();

