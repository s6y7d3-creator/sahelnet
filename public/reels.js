(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }

  window.openReelsMode = async function() {
    let modal = document.getElementById('reelsFullModal');
    if (!modal) {
      modal = el('div', 'position:fixed;inset:0;background:#000;z-index:10001;display:flex;flex-direction:column;color:#fff;', { id: 'reelsFullModal' });
      const topBar = el('div', 'position:absolute;top:0;left:0;right:0;z-index:5;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(to bottom,rgba(0,0,0,0.8),transparent);');
      const title = el('div', 'font-weight:800;font-size:18px;letter-spacing:0.5px;', { textContent: 'Reels AES' });
      const actions = el('div', 'display:flex;gap:8px;align-items:center;');
      const addBtn = el('button', 'background:#16a34a;color:#fff;border:none;padding:7px 14px;border-radius:20px;font-weight:700;font-size:13px;cursor:pointer;', {
        textContent: '+ Publier Reel',
        onclick: () => {
          closeReelsMode();
          if (typeof openStoryModal === 'function') openStoryModal();
          else document.getElementById('postContent')?.focus();
        }
      });
      const closeBtn = el('button', 'background:rgba(255,255,255,0.2);color:#fff;border:none;width:34px;height:34px;border-radius:50%;font-weight:700;cursor:pointer;', {
        textContent: 'X',
        onclick: closeReelsMode
      });
      actions.append(addBtn, closeBtn);
      topBar.append(title, actions);

      const scroller = el('div', 'flex:1;overflow-y:scroll;scroll-snap-type:y mandatory;-webkit-overflow-scrolling:touch;', { id: 'reelsScroller' });
      modal.append(topBar, scroller);
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    await loadReelsFeed();
  };

  window.closeReelsMode = function() {
    const modal = document.getElementById('reelsFullModal');
    if (modal) {
      modal.querySelectorAll('video').forEach(v => v.pause());
      modal.style.display = 'none';
    }
  };
  async function loadReelsFeed() {
    const scroller = document.getElementById('reelsScroller');
    scroller.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;color:#cbd5e1;">Chargement des Reels AES...</div>';
    try {
      const res = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      const posts = await res.json();
      const videos = (Array.isArray(posts) ? posts : []).filter(p => p.mediaUrl && (p.mediaType === 'VIDEO' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p.mediaUrl)));
      scroller.innerHTML = '';
      if (!videos.length) {
        scroller.innerHTML = '<div style="height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;"><div style="font-size:42px;">🎬</div><div style="font-size:18px;font-weight:700;">Aucun Reel disponible pour le moment</div><div style="font-size:14px;color:#94a3b8;">Publiez la premiere video courte de l AES !</div></div>';
        return;
      }
      videos.forEach(p => {
        const slide = el('div', 'height:100vh;width:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;justify-content:center;background:#090d16;overflow:hidden;');
        const vid = el('video', 'width:100%;height:100%;max-width:480px;object-fit:contain;background:#000;', {
          src: p.mediaUrl, loop: true, playsInline: true, controls: false
        });
        vid.onclick = () => { if (vid.paused) vid.play(); else vid.pause(); };

        const side = el('div', 'position:absolute;right:14px;bottom:95px;z-index:4;display:flex;flex-direction:column;gap:16px;align-items:center;');
        const likeBtn = el('button', 'background:rgba(15,23,42,0.65);border:1px solid rgba(255,255,255,0.2);color:#fff;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
          innerHTML: '<span>❤️</span><span style="font-size:11px;font-weight:700;">' + (p._count?.likes || 0) + '</span>',
          onclick: async () => {
            await fetch('/api/posts/' + p.id + '/like', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
            loadReelsFeed();
          }
        });
        const commBtn = el('button', 'background:rgba(15,23,42,0.65);border:1px solid rgba(255,255,255,0.2);color:#fff;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
          innerHTML: '<span>💬</span><span style="font-size:11px;font-weight:700;">' + (p._count?.comments || 0) + '</span>',
          onclick: () => {
            closeReelsMode();
            const inp = document.getElementById('comment-input-' + p.id);
            if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
          }
        });
        const tipBtn = el('button', 'background:linear-gradient(135deg,#16a34a,#15803d);border:none;color:#fff;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(22,163,74,0.45);', {
          innerHTML: '<span>💰</span><span style="font-size:10px;font-weight:800;">FCFA</span>',
          onclick: () => {
            closeReelsMode();
            if (typeof openTipModal === 'function') openTipModal(p.author.id, p.author.name, p.id);
          }
        });
        side.append(likeBtn, commBtn, tipBtn);

        const info = el('div', 'position:absolute;left:0;right:70px;bottom:20px;z-index:4;padding:14px 16px;background:linear-gradient(to top,rgba(0,0,0,0.85),transparent);');
        const authorRow = el('div', 'display:flex;align-items:center;gap:10px;margin-bottom:6px;');
        const av = el('img', 'width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #22c55e;', { src: p.author?.avatar || '/icon-512.png?v=6' });
        const nm = el('div', 'font-weight:700;font-size:15px;', { textContent: p.author?.name || 'Membre AES' });
        authorRow.append(av, nm);
        const cap = el('div', 'font-size:14px;color:#f1f5f9;line-height:1.35;', { textContent: p.content || '' });
        info.append(authorRow, cap);

        slide.append(vid, side, info);
        scroller.appendChild(slide);
      });

      const obs = new IntersectionObserver(entries => {
        entries.forEach(en => {
          const v = en.target.querySelector('video');
          if (!v) return;
          if (en.isIntersecting) v.play().catch(() => {});
          else v.pause();
        });
      }, { root: scroller, threshold: 0.7 });
      scroller.querySelectorAll('div').forEach(d => { if (d.querySelector('video')) obs.observe(d); });
    } catch (e) {
      scroller.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;">Erreur de chargement des Reels</div>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const navRight = document.querySelector('.nav-right');
    if (navRight && !document.getElementById('navReelsBtn')) {
      const btn = el('button', '', { id: 'navReelsBtn', className: 'nav-icon-btn', title: 'Reels AES', textContent: '🎬', onclick: openReelsMode });
      navRight.insertBefore(btn, navRight.children[1] || null);
    }
    const sidebar = document.querySelector('.left-sidebar');
    if (sidebar && !document.getElementById('sideReelsBtn')) {
      const item = el('div', '', {
        id: 'sideReelsBtn',
        className: 'menu-item',
        innerHTML: '<div class="menu-icon" style="background:#fce7f3;color:#db2777;">🎬</div>Reels AES (TikTok)',
        onclick: openReelsMode
      });
      sidebar.insertBefore(item, sidebar.children[1] || null);
    }
  });
})();
  async function loadReelsFeed() {
    const scroller = document.getElementById('reelsScroller');
    scroller.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;color:#cbd5e1;">Chargement des Reels AES...</div>';
    try {
      const res = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      const posts = await res.json();
      const videos = (Array.isArray(posts) ? posts : []).filter(p => p.mediaUrl && (p.mediaType === 'VIDEO' || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(p.mediaUrl)));
      scroller.innerHTML = '';
      if (!videos.length) {
        scroller.innerHTML = '<div style="height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;"><div style="font-size:42px;">🎬</div><div style="font-size:18px;font-weight:700;">Aucun Reel disponible pour le moment</div><div style="font-size:14px;color:#94a3b8;">Publiez la premiere video courte de l AES !</div></div>';
        return;
      }
      videos.forEach(p => {
        const slide = el('div', 'height:100vh;width:100%;scroll-snap-align:start;position:relative;display:flex;align-items:center;justify-content:center;background:#090d16;overflow:hidden;');
        const vid = el('video', 'width:100%;height:100%;max-width:480px;object-fit:contain;background:#000;', {
          src: p.mediaUrl, loop: true, playsInline: true, controls: false
        });
        vid.onclick = () => { if (vid.paused) vid.play(); else vid.pause(); };

        const side = el('div', 'position:absolute;right:14px;bottom:95px;z-index:4;display:flex;flex-direction:column;gap:16px;align-items:center;');
        const likeBtn = el('button', 'background:rgba(15,23,42,0.65);border:1px solid rgba(255,255,255,0.2);color:#fff;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
          innerHTML: '<span>❤️</span><span style="font-size:11px;font-weight:700;">' + (p._count?.likes || 0) + '</span>',
          onclick: async () => {
            await fetch('/api/posts/' + p.id + '/like', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
            loadReelsFeed();
          }
        });
        const commBtn = el('button', 'background:rgba(15,23,42,0.65);border:1px solid rgba(255,255,255,0.2);color:#fff;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
          innerHTML: '<span>💬</span><span style="font-size:11px;font-weight:700;">' + (p._count?.comments || 0) + '</span>',
          onclick: () => {
            closeReelsMode();
            const inp = document.getElementById('comment-input-' + p.id);
            if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
          }
        });
        const tipBtn = el('button', 'background:linear-gradient(135deg,#16a34a,#15803d);border:none;color:#fff;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(22,163,74,0.45);', {
          innerHTML: '<span>💰</span><span style="font-size:10px;font-weight:800;">FCFA</span>',
          onclick: () => {
            closeReelsMode();
            if (typeof openTipModal === 'function') openTipModal(p.author.id, p.author.name, p.id);
          }
        });
        side.append(likeBtn, commBtn, tipBtn);

        const info = el('div', 'position:absolute;left:0;right:70px;bottom:20px;z-index:4;padding:14px 16px;background:linear-gradient(to top,rgba(0,0,0,0.85),transparent);');
        const authorRow = el('div', 'display:flex;align-items:center;gap:10px;margin-bottom:6px;');
        const av = el('img', 'width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #22c55e;', { src: p.author?.avatar || '/icon-512.png?v=6' });
        const nm = el('div', 'font-weight:700;font-size:15px;', { textContent: p.author?.name || 'Membre AES' });
        authorRow.append(av, nm);
        const cap = el('div', 'font-size:14px;color:#f1f5f9;line-height:1.35;', { textContent: p.content || '' });
        info.append(authorRow, cap);

        slide.append(vid, side, info);
        scroller.appendChild(slide);
      });

      const obs = new IntersectionObserver(entries => {
        entries.forEach(en => {
          const v = en.target.querySelector('video');
          if (!v) return;
          if (en.isIntersecting) v.play().catch(() => {});
          else v.pause();
        });
      }, { root: scroller, threshold: 0.7 });
      scroller.querySelectorAll('div').forEach(d => { if (d.querySelector('video')) obs.observe(d); });
    } catch (e) {
      scroller.innerHTML = '<div style="height:100vh;display:flex;align-items:center;justify-content:center;">Erreur de chargement des Reels</div>';
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const navRight = document.querySelector('.nav-right');
    if (navRight && !document.getElementById('navReelsBtn')) {
      const btn = el('button', '', { id: 'navReelsBtn', className: 'nav-icon-btn', title: 'Reels AES', textContent: '🎬', onclick: openReelsMode });
      navRight.insertBefore(btn, navRight.children[1] || null);
    }
    const sidebar = document.querySelector('.left-sidebar');
    if (sidebar && !document.getElementById('sideReelsBtn')) {
      const item = el('div', '', {
        id: 'sideReelsBtn',
        className: 'menu-item',
        innerHTML: '<div class="menu-icon" style="background:#fce7f3;color:#db2777;">🎬</div>Reels AES (TikTok)',
        onclick: openReelsMode
      });
      sidebar.insertBefore(item, sidebar.children[1] || null);
    }
  });
})();