(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }
  function authFetch(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, opts.headers || {});
    return fetch(url, opts);
  }

  window.openReelsMode = async function() {
    let m = document.getElementById('reelsOverlay');
    if (m) m.remove();
    m = el('div', 'position:fixed;inset:0;background:#000;z-index:99999;display:flex;flex-direction:column;color:#fff;', { id: 'reelsOverlay' });
    const top = el('div', 'position:absolute;top:0;left:0;right:0;z-index:15;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to bottom,rgba(0,0,0,0.85),transparent);');
    top.append(
      el('div', 'font-weight:900;font-size:17px;', { textContent: '🎬 Reels AES & Vidéos' }),
      el('button', 'background:rgba(255,255,255,0.22);border:none;color:#fff;width:36px;height:36px;border-radius:50%;font-weight:900;font-size:16px;cursor:pointer;', { textContent: '✕', onclick: () => { m.querySelectorAll('video').forEach(v => v.pause()); m.remove(); } })
    );
    const scroller = el('div', 'flex:1;overflow-y:scroll;scroll-snap-type:y mandatory;', { id: 'reelsScroller' });
    m.append(top, scroller);
    document.body.appendChild(m);

    scroller.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-weight:700;">Chargement des Reels AES...</div>';
    try {
      const r = await authFetch('/api/posts');
      const all = r.ok ? await r.json() : [];
      const vids = (Array.isArray(all) ? all : []).map(p => {
        const arr = Array.isArray(p.mediaUrls) ? p.mediaUrls : (typeof p.mediaUrls === 'string' && p.mediaUrls.startsWith('[') ? JSON.parse(p.mediaUrls) : []);
        const urls = arr.concat([p.mediaUrl, p.media]).filter(Boolean);
        const vUrl = urls.find(u => /\/video\/|\.(mp4|webm|mov|m4v|3gp|avi)/i.test(u))
          || ((String(p.mediaType || '').toUpperCase() === 'VIDEO' || String(p.postType || '').toUpperCase() === 'REEL' || String(p.category || '').toUpperCase().includes('REEL')) ? urls[0] : null);
        return vUrl ? Object.assign({}, p, { _videoUrl: vUrl }) : null;
      }).filter(Boolean);

      scroller.innerHTML = '';
      if (!vids.length) {
        scroller.appendChild(el('div', 'height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;', { textContent: 'Aucune vidéo publiée pour le moment. Publiez une vidéo depuis l\'Accueil pour la voir ici !' }));
        return;
      }

      vids.forEach(v => {
        const slide = el('div', 'height:100vh;width:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;justify-content:center;background:#000;');
        const vid = el('video', 'width:100%;height:100%;max-width:480px;object-fit:contain;', { src: v._videoUrl, loop: true, playsInline: true, controls: true });

        const side = el('div', 'position:absolute;right:14px;bottom:95px;display:flex;flex-direction:column;gap:14px;align-items:center;z-index:12;');
        let likes = (v.likes && v.likes.length) || 0;
        const bLike = el('button', 'background:rgba(15,23,42,0.8);color:#fff;border:none;width:50px;height:50px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '👍<br><span style="font-size:11px;font-weight:800;">' + likes + '</span>',
          onclick: async () => {
            const lr = await authFetch('/api/posts/' + v.id + '/like', { method: 'POST' });
            if (lr.ok) { const d = await lr.json(); likes = d.likesCount ?? (likes + 1); bLike.innerHTML = '👍<br><span style="font-size:11px;font-weight:800;">' + likes + '</span>'; bLike.style.background = '#1877f2'; }
          }
        });
        const bCom = el('button', 'background:rgba(15,23,42,0.8);color:#fff;border:none;width:50px;height:50px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '💬<br><span style="font-size:10px;font-weight:700;">Avis</span>',
          onclick: async () => {
            const t = prompt('Votre commentaire sur ce Reel :');
            if (t && t.trim()) { await authFetch('/api/posts/' + v.id + '/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: t.trim() }) }); alert('✅ Commentaire publié !'); }
          }
        });
        const bShare = el('button', 'background:rgba(15,23,42,0.8);color:#fff;border:none;width:50px;height:50px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '↗️<br><span style="font-size:10px;font-weight:700;">Partager</span>',
          onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(window.location.origin + '/?post=' + v.id); alert('🔗 Lien du Reel copié !'); }
        });
        const bTip = el('button', 'background:#16a34a;color:#fff;border:none;width:50px;height:50px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '💎<br><span style="font-size:9px;font-weight:800;">FCFA</span>',
          onclick: () => { if (typeof openTipModal === 'function') openTipModal(v.id, v.author ? v.author.name : 'Créateur AES'); }
        });
        side.append(bLike, bCom, bShare, bTip);

        const info = el('div', 'position:absolute;left:16px;right:76px;bottom:65px;text-shadow:0 2px 6px rgba(0,0,0,0.95);pointer-events:none;z-index:11;');
        info.append(
          el('div', 'font-weight:900;font-size:15px;margin-bottom:4px;', { textContent: '@' + (v.author ? v.author.name : 'Membre AES') }),
          el('div', 'font-size:13px;opacity:0.95;', { textContent: v.content || '' })
        );
        slide.append(vid, side, info);
        scroller.appendChild(slide);
      });
      const firstV = scroller.querySelector('video');
      if (firstV) firstV.play().catch(() => {});
    } catch (e) {
      scroller.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;">Erreur de chargement des vidéos.</div>';
    }
  };
  window.openReelsModal = window.openReelsMode;
})();