(function() {
  if (window.__snVisioAutoJoinReady) return;
  window.__snVisioAutoJoinReady = true;

  function extractVisioInvite() {
    try {
      const sp = new URLSearchParams(window.location.search || '');
      let slug = sp.get('visio') || sp.get('room') || sp.get('conf');
      let title = sp.get('title') || '';
      if (!slug && window.location.hash && window.location.hash.includes('visio=')) {
        const hp = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        slug = hp.get('visio');
        title = title || hp.get('title') || '';
      }
      if (!slug) {
        const saved = sessionStorage.getItem('sn_pending_visio');
        if (saved) {
          const obj = JSON.parse(saved);
          slug = obj.slug;
          title = obj.title || '';
        }
      }
      if (slug) {
        sessionStorage.setItem('sn_pending_visio', JSON.stringify({ slug, title }));
        return { slug, title: title || ('Conférence ' + slug) };
      }
    } catch {}
    return null;
  }

  function tryEnterInvitedRoom() {
    const invite = extractVisioInvite();
    if (!invite) return;
    if (document.getElementById('sahelVisioOverlay')) {
      sessionStorage.removeItem('sn_pending_visio');
      return;
    }
    if (typeof window.joinVisioCall === 'function') {
      sessionStorage.removeItem('sn_pending_visio');
      window.joinVisioCall(invite.slug, invite.title);
    }
  }

  // Verifier immediatement, apres chargement DOM, et apres connexion utilisateur (PWA)
  tryEnterInvitedRoom();
  document.addEventListener('DOMContentLoaded', tryEnterInvitedRoom);
  window.addEventListener('load', tryEnterInvitedRoom);
  window.addEventListener('popstate', tryEnterInvitedRoom);
  window.addEventListener('hashchange', tryEnterInvitedRoom);
  let tries = 0;
  const bootTimer = setInterval(() => {
    tries++;
    tryEnterInvitedRoom();
    if (document.getElementById('sahelVisioOverlay') || tries > 25) clearInterval(bootTimer);
  }, 400);
})();
