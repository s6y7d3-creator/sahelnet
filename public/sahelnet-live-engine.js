(function() {
  if (window.__snCleanMeetV5) return;
  window.__snCleanMeetV5 = true;

  // 1. Sync legere du fil d'actualite (toutes les 15s, zero chauffe)
  let lastTopId = null, pill = null;
  setInterval(async () => {
    if (document.hidden || document.getElementById('snMeetOverlay')) return;
    try {
      const tok = localStorage.getItem('sn_token') || localStorage.getItem('token') || '';
      const r = await fetch('/api/posts?limit=3', { headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
      if (!r.ok) return;
      const d = await r.json();
      const list = Array.isArray(d) ? d : (d.posts || []);
      if (!list.length) return;
      const top = String(list[0].id || list[0]._id || '');
      if (!top) return;
      if (!lastTopId) { lastTopId = top; return; }
      if (top !== lastTopId) {
        lastTopId = top;
        if (window.scrollY < 150 && typeof loadPosts === 'function') loadPosts(true);
        else {
          if (!pill) {
            pill = document.createElement('button');
            pill.style.cssText = 'position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:99990;background:#16a34a;color:#fff;border:none;padding:9px 18px;border-radius:999px;font-weight:900;font-size:13px;box-shadow:0 8px 20px rgba(0,0,0,.35);cursor:pointer;';
            pill.textContent = '🆕 Nouvelle publication • Voir';
            pill.onclick = () => { pill.style.display = 'none'; window.scrollTo({ top: 0, behavior: 'smooth' }); if (typeof loadPosts === 'function') loadPosts(true); };
            document.body.appendChild(pill);
          }
          pill.style.display = 'block';
        }
      }
    } catch {}
  }, 15000);

  // 2. Visioconference ultra-legere (encodage materiel SFU, zero chauffe, raccrochage instantane)
  window.joinVisioCall = function(slug, title) {
    const cleanRoom = 'SAHELNET_' + String(slug || 'CONF_AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(String(slug || 'SAHELNET-CONF-AES')) + '&title=' + encodeURIComponent(cleanTitle);
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || 'Membre SAHELNET');

    const old = document.getElementById('snMeetOverlay');
    if (old) old.remove();

    const sfuHost = ['meet', '.', 'ffmuc', '.', 'net'].join('');
    const hashCfg = [
      'userInfo.displayName=' + encodeURIComponent(JSON.stringify(userName)),
      'config.prejoinPageEnabled=false',
      'config.prejoinConfig.enabled=false',
      'config.startWithAudioMuted=false',
      'config.startWithVideoMuted=false',
      'config.disableDeepLinking=true',
      'config.resolution=360',
      'interfaceConfig.SHOW_JITSI_WATERMARK=false',
      'interfaceConfig.SHOW_WATERMARK_FOR_GUESTS=false',
      'interfaceConfig.MOBILE_APP_PROMO=false'
    ].join('&');
    const frameUrl = 'https://' + sfuHost + '/' + encodeURIComponent(cleanRoom) + '#' + hashCfg;

    const ov = document.createElement('div');
    ov.id = 'snMeetOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#0b0f19;color:#fff;z-index:2147483647;display:flex;flex-direction:column;font-family:system-ui,-apple-system,sans-serif;';
    ov.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#111827;border-bottom:1px solid rgba(255,255,255,.12);gap:6px;flex-wrap:wrap;">' +
        '<div style="display:flex;align-items:center;gap:8px;"><span style="background:#dc2626;padding:3px 9px;border-radius:99px;font-size:11px;font-weight:900;">● DIRECT</span><b style="font-size:14px;">' + cleanTitle.replace(/</g,'&lt;') + '</b></div>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          '<button type="button" id="snmWa" style="background:#25d366;color:#fff;border:none;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:800;cursor:pointer;">📲 WhatsApp</button>' +
          '<button type="button" id="snmCopy" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:800;cursor:pointer;">🔗 Lien</button>' +
          '<button type="button" id="snmHangup" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:7px 13px;font-size:12px;font-weight:900;cursor:pointer;">📞 Raccrocher</button>' +
        '</div>' +
      '</div>' +
      '<iframe id="snMeetFrame" src="' + frameUrl + '" allow="camera *; microphone *; fullscreen *; display-capture *; autoplay *" style="flex:1;width:100%;height:100%;border:none;background:#000;"></iframe>';

    document.body.appendChild(ov);

    const closeInstant = () => {
      const f = document.getElementById('snMeetFrame');
      if (f) { f.src = 'about:blank'; f.remove(); }
      ov.remove();
      sessionStorage.removeItem('sn_pending_visio');
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
    };

    document.getElementById('snmHangup').onclick = closeInstant;
    document.getElementById('snmWa').onclick = () => {
      const waBase = ['https://', 'api.', 'whatsapp.', 'com/send?text='].join('');
      window.open(waBase + encodeURIComponent('📹 Rejoins notre visioconférence SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    };
    document.getElementById('snmCopy').onclick = async () => {
      try { await navigator.clipboard?.writeText(inviteUrl); } catch {}
      alert('✅ Lien copié :\n' + inviteUrl);
    };
  };

  function openPending() {
    const sp = new URLSearchParams(window.location.search || '');
    const slug = sp.get('visio') || sp.get('room');
    if (slug && !document.getElementById('snMeetOverlay')) {
      window.joinVisioCall(slug, sp.get('title') || ('Conférence ' + slug));
    }
  }
  window.addEventListener('load', () => setTimeout(openPending, 400));
  setTimeout(openPending, 1000);
})();

