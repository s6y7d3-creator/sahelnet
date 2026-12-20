(function() {
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  window.renderVisioRoomsList = async function() {
    const box = document.getElementById('visioRoomsList') || document.querySelector('[id*="visioList" i]');
    if (!box) return;
    try {
      const res = await fetch('/api/visio', { headers: { Authorization: 'Bearer ' + (localStorage.getItem('sn_token') || '') } });
      const data = await res.json();
      const rooms = Array.isArray(data) ? data : (data.rooms || []);
      if (!rooms.length) {
        box.innerHTML = '<div style="padding:14px;color:#64748b;text-align:center;">Aucune salle active. Créez-en une ci-dessus !</div>';
        return;
      }
      box.innerHTML = rooms.map(rm => {
        const slug = rm.roomSlug || rm.slug || 'SAHELNET-CONF-AES';
        const title = rm.title || 'Conférence SAHELNET AES';
        const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(slug) + '&title=' + encodeURIComponent(title);
        return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:10px;background:#fff;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div>' +
              '<div style="font-weight:900;font-size:16px;">🔴 ' + esc(title) + '</div>' +
              '<div style="font-size:12px;color:#64748b;">Hôte : <b>' + esc(rm.hostName || 'Membre SAHELNET') + '</b> • Capacité : <b>' + Number(rm.maxParticipants || 5000).toLocaleString() + ' personnes</b></div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" data-copy-visio="' + esc(inviteUrl) + '" style="background:#f1f5f9;border:1px solid #cbd5e1;padding:8px 12px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Copier lien</button>' +
              '<button type="button" data-join-slug="' + esc(slug) + '" data-join-title="' + esc(title) + '" style="background:#dc2626;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:800;cursor:pointer;">🎥 Rejoindre</button>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:11px;color:#1877f2;margin-top:6px;word-break:break-all;">Lien : ' + esc(inviteUrl) + '</div>' +
        '</div>';
      }).join('');
    } catch (e) {
      box.innerHTML = '<div style="padding:12px;color:#ef4444;">Erreur de chargement des salles.</div>';
    }
  };
  window.joinVisioCall = function(slug, title) {
    if (typeof window.openSahelnetGoogleMeet === 'function') {
      return window.openSahelnetGoogleMeet(slug || 'SAHELNET-CONF-AES', title || 'Conférence SAHELNET AES');
    }
  };

  document.addEventListener('click', function(e) {
    const copyBtn = e.target.closest('[data-copy-visio]');
    if (copyBtn) {
      const url = copyBtn.getAttribute('data-copy-visio');
      navigator.clipboard?.writeText(url);
      alert('✅ Lien de visioconférence copié :\n' + url);
      return;
    }
    const joinBtn = e.target.closest('[data-join-slug]');
    if (joinBtn) {
      e.preventDefault();
      window.joinVisioCall(joinBtn.getAttribute('data-join-slug'), joinBtn.getAttribute('data-join-title'));
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    window.renderVisioRoomsList();
    const params = new URLSearchParams(window.location.search);
    if (params.get('visio')) {
      setTimeout(() => window.joinVisioCall(params.get('visio'), params.get('title') || 'Conférence SAHELNET AES'), 400);
    }
  });
})();