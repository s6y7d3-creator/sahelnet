(function() {
  let bg = 'linear-gradient(135deg,#16a34a,#15803d)', groups = [], gIdx = 0, iIdx = 0, timer = null;
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }
  function avUrl(u) { return u.avatar || '/favicon.ico'; }
  function initModals() {
    if (document.getElementById('storyCreateModal')) return;
    const m1 = el('div', 'position:fixed;inset:0;background:rgba(15,23,42,0.78);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;', { id: 'storyCreateModal' });
    const box1 = el('div', 'background:#fff;width:100%;max-width:400px;padding:20px;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,0.25);');
    const hdr = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;');
    hdr.append(el('h3', 'margin:0;font-size:17px;color:#0f172a;', { textContent: 'Nouveau Moment AES (24h)' }), el('button', 'border:none;background:#f1f5f9;width:30px;height:30px;border-radius:50%;cursor:pointer;font-weight:700;', { textContent: 'X', onclick: () => m1.style.display = 'none' }));
    const prev = el('div', 'height:200px;border-radius:14px;background:' + bg + ';color:#fff;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center;font-size:18px;font-weight:700;margin-bottom:10px;overflow:hidden;', { id: 'storyPreviewBox' });
    prev.appendChild(el('span', '', { id: 'storyPreviewText', textContent: 'Votre message du jour sur SAHELNET...' }));
    const pal = el('div', 'display:flex;gap:8px;margin-bottom:10px;justify-content:center;');
    ['linear-gradient(135deg,#16a34a,#15803d)','linear-gradient(135deg,#1e3a8a,#1d4ed8)','linear-gradient(135deg,#eab308,#ca8a04)','linear-gradient(135deg,#ea580c,#c2410c)','linear-gradient(135deg,#0f172a,#334155)'].forEach(c => {
      pal.appendChild(el('button', 'width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #cbd5e1;background:' + c + ';cursor:pointer;', { type: 'button', onclick: () => { bg = c; prev.style.background = c; } }));
    });
    const inp = el('input', 'width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:10px;box-sizing:border-box;', { id: 'storyTextInput', placeholder: 'Ecrire un texte ou legende...', oninput: function() { const t = document.getElementById('storyPreviewText'); if (t) t.textContent = this.value.trim() || 'Votre message du jour sur SAHELNET...'; } });
    const fileInp = el('input', 'display:none;', { id: 'storyMediaInput', type: 'file', accept: 'image/*,video/*' });
    fileInp.onchange = function() {
      if (!this.files || !this.files[0]) return;
      const f = this.files[0], u = URL.createObjectURL(f); prev.innerHTML = '';
      prev.appendChild(f.type.startsWith('video') ? el('video', 'width:100%;height:100%;object-fit:cover;', { src: u, muted: true, autoplay: true, loop: true }) : el('img', 'width:100%;height:100%;object-fit:cover;', { src: u }));
    };
    const lbl = el('label', 'display:block;padding:10px;border:1px dashed #16a34a;border-radius:10px;text-align:center;color:#15803d;font-weight:600;cursor:pointer;margin-bottom:12px;background:#f0fdf4;', { textContent: 'Choisir Photo ou Video courte' });
    lbl.appendChild(fileInp);
    const subBtn = el('button', 'width:100%;padding:12px;background:#16a34a;color:#fff;border:none;border-radius:10px;font-weight:700;cursor:pointer;', {
      textContent: 'Publier le Moment (24h)',
      onclick: async function() {
        if (!inp.value.trim() && (!fileInp.files || !fileInp.files[0])) return alert('Ajoutez un texte, une photo ou une video.');
        subBtn.disabled = true; subBtn.textContent = 'Publication...';
        try {
          const fd = new FormData(); fd.append('text', inp.value); fd.append('bgColor', bg);
          if (fileInp.files && fileInp.files[0]) fd.append('media', fileInp.files[0]);
          const r = await fetch('/api/stories', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: fd });
          if (!r.ok) throw new Error();
          m1.style.display = 'none'; loadStoriesBar();
        } catch (e) { alert('Erreur publication Moment AES.'); }
        finally { subBtn.disabled = false; subBtn.textContent = 'Publier le Moment (24h)'; }
      }
    });
    box1.append(hdr, prev, pal, inp, lbl, subBtn); m1.appendChild(box1); document.body.appendChild(m1);
    const m2 = el('div', 'position:fixed;inset:0;background:#000;z-index:10000;display:none;flex-direction:column;justify-content:space-between;color:#fff;', { id: 'storyViewerModal' });
    const top = el('div', 'padding:12px 16px;background:linear-gradient(to bottom,rgba(0,0,0,0.75),transparent);z-index:2;');
    const bars = el('div', 'display:flex;gap:4px;margin-bottom:10px;', { id: 'storyProgressBars' });
    const row = el('div', 'display:flex;align-items:center;justify-content:space-between;');
    const uInfo = el('div', 'display:flex;align-items:center;gap:10px;');
    const av = el('img', 'width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid #22c55e;', { id: 'storyViewerAvatar' });
    const meta = el('div');
    meta.append(el('div', 'font-weight:700;font-size:14px;', { id: 'storyViewerName' }), el('div', 'font-size:11px;color:#cbd5e1;', { id: 'storyViewerTime' }));
    uInfo.append(av, meta);
    row.append(uInfo, el('button', 'background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;', { textContent: 'X', onclick: closeViewer }));
    top.append(bars, row);
    const stage = el('div', 'flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;', { id: 'storyViewerStage' });
    stage.append(
      el('div', 'position:absolute;left:0;top:0;bottom:0;width:35%;z-index:3;cursor:pointer;', { onclick: prevItem }),
      el('div', 'position:absolute;right:0;top:0;bottom:0;width:65%;z-index:3;cursor:pointer;', { onclick: nextItem }),
      el('div', 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;', { id: 'storyViewerContent' })
    );
    m2.append(top, stage, el('div', 'padding:16px;text-align:center;background:linear-gradient(to top,rgba(0,0,0,0.85),transparent);font-size:15px;font-weight:600;z-index:2;', { id: 'storyViewerCaption' }));
    document.body.appendChild(m2);
  }
  window.openStoryModal = function() {
    initModals();
    document.getElementById('storyTextInput').value = '';
    document.getElementById('storyMediaInput').value = '';
    const p = document.getElementById('storyPreviewBox'); p.style.background = bg; p.innerHTML = '';
    p.appendChild(el('span', '', { id: 'storyPreviewText', textContent: 'Votre message du jour sur SAHELNET...' }));
    document.getElementById('storyCreateModal').style.display = 'flex';
  };
  function closeViewer() { clearTimeout(timer); document.getElementById('storyViewerModal').style.display = 'none'; }
  function nextItem() { const g = groups[gIdx]; if (g && iIdx + 1 < g.items.length) { iIdx++; renderItem(); } else if (gIdx + 1 < groups.length) { gIdx++; iIdx = 0; renderItem(); } else closeViewer(); }
  function prevItem() { if (iIdx > 0) { iIdx--; renderItem(); } else if (gIdx > 0) { gIdx--; iIdx = 0; renderItem(); } }
  function renderItem() {
    clearTimeout(timer);
    const g = groups[gIdx]; if (!g) return closeViewer();
    const it = g.items[iIdx]; if (!it) return closeViewer();
    document.getElementById('storyViewerAvatar').src = avUrl(g.user);
    document.getElementById('storyViewerName').textContent = g.user.name;
    document.getElementById('storyViewerTime').textContent = new Date(it.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' - ' + (it.viewsCount + 1) + ' vues';
    const bars = document.getElementById('storyProgressBars'); bars.innerHTML = '';
    g.items.forEach((_, i) => bars.appendChild(el('div', 'flex:1;height:3px;border-radius:2px;background:' + (i <= iIdx ? '#22c55e' : 'rgba(255,255,255,0.3)') + ';')));
    const st = document.getElementById('storyViewerStage'), ct = document.getElementById('storyViewerContent'), cp = document.getElementById('storyViewerCaption');
    ct.innerHTML = '';
    if (it.mediaUrl && it.mediaType === 'IMAGE') { st.style.background = '#000'; ct.appendChild(el('img', 'max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;', { src: it.mediaUrl })); cp.textContent = it.text || ''; }
    else if (it.mediaUrl && it.mediaType === 'VIDEO') { st.style.background = '#000'; ct.appendChild(el('video', 'max-width:100%;max-height:100%;border-radius:10px;', { src: it.mediaUrl, autoplay: true, controls: true })); cp.textContent = it.text || ''; }
    else { st.style.background = it.bgColor || 'linear-gradient(135deg,#16a34a,#15803d)'; ct.appendChild(el('div', 'font-size:24px;font-weight:800;line-height:1.4;max-width:500px;', { textContent: it.text || '' })); cp.textContent = ''; }
    fetch('/api/stories/' + it.id + '/view', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } }).catch(() => {});
    timer = setTimeout(nextItem, it.mediaType === 'VIDEO' ? 15000 : 6000);
  }
  window.loadStoriesBar = async function() { if (window.loadFacebookStories) return window.loadFacebookStories();
    initModals();
    try {
      const r = await fetch('/api/stories', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (!r.ok) return;
      groups = await r.json();
      const addCard = document.querySelector('[onclick*="openStoryModal"]');
      if (!addCard || !addCard.parentElement) return;
      const bar = addCard.parentElement;
      bar.querySelectorAll('.dynamic-story-card').forEach(e => e.remove());
      groups.forEach((grp, idx) => {
        const last = grp.items[grp.items.length - 1];
        const card = el('div', 'min-width:110px;max-width:110px;height:165px;border-radius:12px;color:#fff;padding:10px;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;position:relative;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,0.15);background:' + (last.bgColor || '#15803d') + ';', {
          className: 'dynamic-story-card',
          onclick: () => { gIdx = idx; iIdx = 0; document.getElementById('storyViewerModal').style.display = 'flex'; renderItem(); }
        });
        if (last.mediaUrl && last.mediaType === 'IMAGE') card.appendChild(el('img', 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0.85;', { src: last.mediaUrl }));
        card.append(
          el('img', 'width:34px;height:34px;border-radius:50%;object-fit:cover;border:2px solid #22c55e;z-index:1;', { src: avUrl(grp.user) }),
          el('div', 'font-size:12px;font-weight:700;z-index:1;text-shadow:0 1px 3px rgba(0,0,0,0.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;', { textContent: grp.user.name })
        );
        addCard.insertAdjacentElement('afterend', card);
      });
    } catch (e) {}
  };
  document.addEventListener('DOMContentLoaded', () => setTimeout(loadStoriesBar, 900));
})();
