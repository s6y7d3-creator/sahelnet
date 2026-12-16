(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }

  window.openReelsMode = async function() {
    let m = document.getElementById('reelsOverlay');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:#000;z-index:10010;display:flex;flex-direction:column;color:#fff;', { id: 'reelsOverlay' });
      const top = el('div', 'position:absolute;top:0;left:0;right:0;z-index:5;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to bottom,rgba(0,0,0,0.7),transparent);');
      top.append(
        el('div', 'font-weight:900;font-size:17px;', { textContent: 'ðŸŽ¬ Reels AES' }),
        el('button', 'background:rgba(255,255,255,0.2);border:none;color:#fff;width:36px;height:36px;border-radius:50%;font-weight:800;cursor:pointer;', { textContent: 'X', onclick: () => { m.style.display = 'none'; m.querySelectorAll('video').forEach(v => v.pause()); } })
      );
      const scroller = el('div', 'flex:1;overflow-y:scroll;scroll-snap-type:y mandatory;', { id: 'reelsScroller' });
      m.append(top, scroller);
      document.body.appendChild(m);
    }
    m.style.display = 'flex';
    const scroller = document.getElementById('reelsScroller');
    scroller.innerHTML = '<div style="height:100%;display:flex;align-items:center;justify-content:center;">Chargement des Reels AES...</div>';
    try {
      const r = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      const all = await r.json();
      const vids = (Array.isArray(all) ? all : []).filter(p => p.mediaUrl && p.mediaType === 'VIDEO');
      scroller.innerHTML = '';
      if (!vids.length) {
        scroller.appendChild(el('div', 'height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;', { textContent: 'Aucune video publiee pour le moment. Publiez une courte video depuis l Accueil pour la voir ici en plein ecran !' }));
        return;
      }
      vids.forEach(v => {
        const slide = el('div', 'height:100vh;width:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;justify-content:center;background:#000;');
        const vid = el('video', 'width:100%;height:100%;object-fit:contain;', { src: v.mediaUrl, loop: true, playsInline: true, controls: true });
        const info = el('div', 'position:absolute;left:16px;right:70px;bottom:30px;text-shadow:0 2px 6px rgba(0,0,0,0.9);');
        info.append(
          el('div', 'font-weight:800;font-size:15px;margin-bottom:4px;', { textContent: '@' + (v.author ? v.author.name : 'Membre AES') }),
          el('div', 'font-size:13px;opacity:0.95;', { textContent: v.content || '' })
        );
        slide.append(vid, info);
        scroller.appendChild(slide);
      });
      const firstV = scroller.querySelector('video');
      if (firstV) firstV.play().catch(() => {});
    } catch (e) {}
  };
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      const sidebar = document.querySelector('.left-sidebar');
      if (sidebar && !document.getElementById('sideReelsBtn')) {
        const item = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;', {
          id: 'sideReelsBtn',
          textContent: 'ðŸŽ¬ Reels AES (TikTok)',
          onclick: openReelsMode
        });
        sidebar.insertBefore(item, sidebar.children[1] || null);
      }
    }, 800);
  });
})();
