(function() {
  function fixVisioOverlay() {
    const ov = document.getElementById('sahelnetVisioOverlay') || document.querySelector('[id*="visio" i][style*="fixed"]');
    if (!ov || ov.dataset.fixed) return;
    ov.dataset.fixed = '1';
    const topBar = ov.firstElementChild;
    if (topBar && !document.getElementById('snVisioBackBtn')) {
      const back = document.createElement('button');
      back.id = 'snVisioBackBtn';
      back.type = 'button';
      back.textContent = '← Retour Accueil';
      back.style.cssText = 'background:#16a34a;color:#fff;border:none;padding:7px 14px;border-radius:8px;font-weight:800;cursor:pointer;margin-right:8px;';
      back.onclick = function() {
        ov.remove();
        if (window.location.search.includes('visio=')) {
          window.history.replaceState({}, '', '/');
        }
      };
      topBar.prepend(back);
    }
    const iframe = ov.querySelector('iframe');
    if (iframe) {
      iframe.setAttribute('allow', 'camera; microphone; fullscreen; display-capture; autoplay');
      const roomMatch = (iframe.src || '').match(/meet\.jit\.si\/([^?#]+)/);
      const roomName = roomMatch ? roomMatch[1] : 'SAHELNET-CONF-AES';
      const fallback = document.createElement('div');
      fallback.style.cssText = 'position:absolute;bottom:18px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,.92);color:#fff;padding:10px 16px;border-radius:12px;display:flex;align-items:center;gap:10px;z-index:99999;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.35);';
      fallback.innerHTML = '<span>🎥 Si la vidéo est bloquée par le navigateur :</span><a href="https://about:blank' + roomName + '" target="_blank" style="background:#22c55e;color:#fff;text-decoration:none;padding:6px 12px;border-radius:8px;font-weight:800;">Ouvrir la salle en plein écran ↗</a>';
      ov.appendChild(fallback);
    }
  }

    const origWinOpen2 = window.open;
  window.open = function(url, target, features) {
    const u = String(url || '');
    if (/jit\.si|visio=|SAHELNET-CONF/i.test(u)) {
      const m = u.match(/visio=([^&]+)/);
      window.openSahelnetGoogleMeet(m ? decodeURIComponent(m[1]) : 'SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      return null;
    }
    return origWinOpen ? origWinOpen.apply(this, arguments) : null;
  };

  function interceptBrokenVisio() {
    document.querySelectorAll('iframe').forEach(fr => {
      const s = fr.src || '';
      if (/jit\.si|sahelnet-conf/i.test(s)) {
        const box = fr.closest('[style*="fixed"]') || fr.parentElement;
        if (box) box.remove();
        window.openSahelnetGoogleMeet('SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      }
    });
    document.querySelectorAll('a[href*="about:blank"], a[href*="visio="]').forEach(a => {
      if (a.dataset.snHooked) return;
      a.dataset.snHooked = '1';
      a.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.openSahelnetGoogleMeet('SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      }, true);
    });
  }
    const origWinOpen2 = window.open;
  window.open = function(url, target, features) {
    const u = String(url || '');
    if (/jit\.si|visio=|SAHELNET-CONF/i.test(u)) {
      const m = u.match(/visio=([^&]+)/);
      window.openSahelnetGoogleMeet(m ? decodeURIComponent(m[1]) : 'SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      return null;
    }
    return origWinOpen ? origWinOpen.apply(this, arguments) : null;
  };

  function interceptBrokenVisio() {
    document.querySelectorAll('iframe').forEach(fr => {
      const s = fr.src || '';
      if (/jit\.si|sahelnet-conf/i.test(s)) {
        const box = fr.closest('[style*="fixed"]') || fr.parentElement;
        if (box) box.remove();
        window.openSahelnetGoogleMeet('SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      }
    });
    document.querySelectorAll('a[href*="about:blank"], a[href*="visio="]').forEach(a => {
      if (a.dataset.snHooked) return;
      a.dataset.snHooked = '1';
      a.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.openSahelnetGoogleMeet('SAHELNET-CONF-AES', 'Réunion SAHELNET AES');
      }, true);
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    interceptBrokenVisio();
    new MutationObserver(interceptBrokenVisio).observe(document.body, { childList: true, subtree: true });
    interceptBrokenVisio();
    new MutationObserver(interceptBrokenVisio).observe(document.body, { childList: true, subtree: true });
    fixVisioOverlay();
    const obs = new MutationObserver(fixVisioOverlay);
    obs.observe(document.body, { childList: true, subtree: true });
  });
})();
