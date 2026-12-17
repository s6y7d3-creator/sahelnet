(function() {
  function el(tag, css, props) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (props) Object.assign(e, props);
    return e;
  }
  function safeApi(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({}, opts.headers || {});
    const tk = localStorage.getItem('sahelnet_token');
    if (tk) opts.headers['Authorization'] = 'Bearer ' + tk;
    return fetch(url, opts);
  }
  window.sahelAttachBgBar = function(textarea, onSelectBg) {
    const themes = [
      { id: '', css: 'background:#fff;' },
      { id: 'linear-gradient(135deg,#15803d,#064e3b)', css: 'background:linear-gradient(135deg,#15803d,#064e3b);color:#fff;' },
      { id: 'linear-gradient(135deg,#1d4ed8,#1e3a8a)', css: 'background:linear-gradient(135deg,#1d4ed8,#1e3a8a);color:#fff;' },
      { id: 'linear-gradient(135deg,#dc2626,#eab308)', css: 'background:linear-gradient(135deg,#dc2626,#eab308);color:#fff;' },
      { id: 'linear-gradient(135deg,#7c3aed,#db2777)', css: 'background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff;' },
      { id: 'linear-gradient(135deg,#0f172a,#334155)', css: 'background:linear-gradient(135deg,#0f172a,#334155);color:#fff;' }
    ];
    const bar = el('div', 'display:flex;align-items:center;gap:6px;margin:8px 0;flex-wrap:wrap;');
    bar.appendChild(el('span', 'font-size:12px;font-weight:700;color:#475569;', { textContent: '🎨 Fond :' }));
    themes.forEach(t => {
      const b = el('button', 'width:24px;height:24px;border-radius:6px;border:2px solid #cbd5e1;cursor:pointer;' + t.css, { type: 'button' });
      b.onclick = () => {
        onSelectBg(t.id);
        if (t.id) textarea.style.cssText += ';min-height:110px;text-align:center;font-size:18px;font-weight:800;border-radius:10px;' + t.css;
        else { textarea.style.background = ''; textarea.style.color = ''; textarea.style.minHeight = '65px'; textarea.style.textAlign = ''; textarea.style.fontSize = ''; textarea.style.fontWeight = ''; }
      };
      bar.appendChild(b);
    });
    return bar;
  };
  window.sahelUploadCover = async function(file) {
    const fd = new FormData();
    fd.append('media', file); fd.append('content', 'Couverture');
    const up = await safeApi('/api/posts', { method: 'POST', body: fd });
    if (!up.ok) return null;
    const post = await up.json();
    let urls = []; try { urls = JSON.parse(post.mediaUrls || '[]'); } catch (e) {}
    return urls[0] || null;
  };

  window.openFbVitrineDetail = async function(vitId) {
    const view = document.getElementById('view-vitrines');
    if (!view) return;
    if (typeof switchTab === 'function') switchTab('vitrines');
    Array.from(view.children).forEach(c => { c.style.display = 'none'; });
    let pane = document.getElementById('fbVitrineDetailPane');
    if (pane) pane.remove();
    pane = el('div', '', { id: 'fbVitrineDetailPane' });
    pane.innerHTML = '<div class="card" style="padding:20px;">Chargement de la vitrine...</div>';
    view.appendChild(pane);

    const r = await safeApi('/api/vitrines/' + vitId);
    if (!r.ok) { pane.innerHTML = '<div class="card">Vitrine introuvable.</div>'; return; }
    const v = await r.json();
    const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0;
    const isOwner = v.ownerId === meId;

    pane.innerHTML = '';
    pane.appendChild(el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;margin-bottom:12px;', {
      textContent: '← Retour aux vitrines',
      onclick: () => { pane.remove(); Array.from(view.children).forEach(c => { c.style.display = ''; }); if (typeof loadVitrines === 'function') loadVitrines(); }
    }));

    const head = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:14px;');
    const cov = el('div', 'height:185px;position:relative;background:' + (v.coverImage ? 'url("' + v.coverImage + '") center/cover' : 'linear-gradient(135deg,#0f172a,#1e3a8a)') + ';');
    if (isOwner) {
      const lbl = el('label', 'position:absolute;bottom:12px;right:12px;background:#fff;color:#0f172a;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.25);', { textContent: '📷 Ajouter / Changer photo de couverture' });
      const inp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
      inp.onchange = async () => {
        if (!inp.files[0]) return;
        lbl.textContent = '⏳ Envoi en cours...';
        const url = await window.sahelUploadCover(inp.files[0]);
        if (url) {
          await safeApi('/api/vitrines/' + v.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coverImage: url }) });
          window.openFbVitrineDetail(v.id);
        }
      };
      lbl.appendChild(inp); cov.appendChild(lbl);
    }
    head.appendChild(cov);

    const info = el('div', 'padding:16px 20px;');
    info.append(
      el('div', 'font-size:21px;font-weight:900;color:#0f172a;', { textContent: '🏪 ' + v.name }),
      el('div', 'font-size:13px;color:#475569;margin-top:4px;', { textContent: (v.category || 'Vitrine') + ' • 📍 ' + (v.city || '') + ' (' + (v.country || 'AES') + ')' }),
      el('div', 'font-size:14px;color:#1e293b;margin-top:8px;', { textContent: v.description || 'Bienvenue dans notre vitrine SAHEL-PRO.' })
    );
    head.appendChild(info); pane.appendChild(head);

    if (isOwner) {
      let vitBg = '';
      const box = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:12px;');
      const ta = el('textarea', 'width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:10px;min-height:65px;', { placeholder: 'Publier sur ' + v.name + ' (texte avec fond, photo ou vidéo)...' });
      const bar = window.sahelAttachBgBar(ta, bg => { vitBg = bg; });
      const fIn = el('input', 'margin-top:8px;font-size:12px;', { type: 'file', accept: 'image/*,video/*' });
      const btn = el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:800;cursor:pointer;margin-top:8px;float:right;', {
        textContent: 'Publier sur la vitrine',
        onclick: async () => {
          if (!ta.value.trim() && !fIn.files[0]) return;
          const fd = new FormData();
          const cVal = (vitBg && !fIn.files[0]) ? ('[BG:' + vitBg + ']' + ta.value.trim()) : ta.value.trim();
          fd.append('content', cVal); fd.append('vitrineId', String(v.id)); fd.append('country', v.country || 'Burkina Faso');
          if (fIn.files[0]) fd.append('media', fIn.files[0]);
          const res = await safeApi('/api/posts', { method: 'POST', body: fd });
          if (res.ok) window.openFbVitrineDetail(v.id);
        }
      });
      box.append(ta, bar, fIn, btn, el('div', 'clear:both;'));
      pane.appendChild(box);
    }

    (v.posts || []).forEach(p => {
      const pc = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;');
      pc.append(el('div', 'font-weight:800;font-size:14px;', { textContent: '🏪 ' + v.name + ' • ' + new Date(p.createdAt).toLocaleDateString() }), el('div', 'margin:8px 0;white-space:pre-wrap;', { textContent: p.content || '' }));
      let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
      urls.forEach(u => {
        if (u.includes('/video/') || /\.(mp4|webm|mov)$/i.test(u)) pc.appendChild(el('video', 'width:100%;max-height:360px;border-radius:8px;background:#000;', { controls: true, src: u }));
        else pc.appendChild(el('img', 'width:100%;max-height:380px;object-fit:cover;border-radius:8px;', { src: u }));
      });
      pane.appendChild(pc);
    });
  };
  let storyTimer = null;
  window.openFbStoryViewer = function(stories, startIdx) {
    if (!stories || !stories.length) return;
    let idx = startIdx || 0;
    let ov = document.getElementById('fbStoryOverlay'); if (ov) ov.remove();
    ov = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:999999;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'fbStoryOverlay' });
    const card = el('div', 'width:100%;max-width:410px;height:82vh;max-height:700px;background:#0f172a;border-radius:18px;overflow:hidden;position:relative;display:flex;flex-direction:column;justify-content:space-between;color:#fff;');
    ov.appendChild(card); document.body.appendChild(ov);
    function closeViewer() { if (storyTimer) clearTimeout(storyTimer); ov.remove(); }
    function showAt(i) {
      if (storyTimer) clearTimeout(storyTimer);
      if (i < 0) i = 0;
      if (i >= stories.length) { closeViewer(); return; }
      idx = i; const s = stories[idx]; card.innerHTML = '';
      const prog = el('div', 'display:flex;gap:4px;padding:10px 12px 4px;z-index:5;');
      stories.forEach((_, k) => prog.appendChild(el('div', 'flex:1;height:3px;border-radius:3px;background:' + (k <= idx ? '#22c55e' : 'rgba(255,255,255,0.3)') + ';')));
      const top = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:6px 14px;z-index:5;');
      top.append(el('div', 'font-weight:800;font-size:14px;', { textContent: (s.user ? s.user.name : 'Membre SAHELNET') }), el('button', 'background:rgba(255,255,255,0.2);color:#fff;border:none;width:30px;height:30px;border-radius:50%;font-weight:900;cursor:pointer;', { textContent: '✕', onclick: closeViewer }));
      const stage = el('div', 'flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;padding:18px;text-align:center;');
      const mUrl = s.mediaUrl || '';
      if (mUrl && (mUrl.includes('/video/') || /\.(mp4|webm|mov)$/i.test(mUrl))) {
        const vid = el('video', 'width:100%;height:100%;object-fit:contain;', { src: mUrl, autoplay: true, controls: true, playsInline: true });
        vid.onended = () => showAt(idx + 1); stage.appendChild(vid);
      } else if (mUrl) {
        stage.appendChild(el('img', 'width:100%;height:100%;object-fit:contain;border-radius:10px;', { src: mUrl }));
        storyTimer = setTimeout(() => showAt(idx + 1), 5000);
      } else {
        stage.style.background = s.bgColor || 'linear-gradient(135deg,#15803d,#1e3a8a)';
        stage.appendChild(el('div', 'font-size:24px;font-weight:900;line-height:1.35;', { textContent: s.caption || 'Moment SAHELNET' }));
        storyTimer = setTimeout(() => showAt(idx + 1), 5000);
      }
      stage.append(el('div', 'position:absolute;top:0;bottom:0;left:0;width:26%;cursor:pointer;z-index:4;', { onclick: () => showAt(idx - 1) }), el('div', 'position:absolute;top:0;bottom:0;right:0;width:26%;cursor:pointer;z-index:4;', { onclick: () => showAt(idx + 1) }));
      const foot = el('div', 'padding:10px 12px;background:rgba(15,23,42,0.95);z-index:6;display:flex;flex-direction:column;gap:8px;');
      const emojis = el('div', 'display:flex;justify-content:space-around;');
      ['❤️', '😂', '😮', '😢', '🔥', '👏'].forEach(em => emojis.appendChild(el('button', 'background:rgba(255,255,255,0.12);border:none;border-radius:99px;font-size:20px;padding:4px 10px;cursor:pointer;', {
        textContent: em, onclick: async () => { if (s.userId) await safeApi('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: s.userId, content: 'A réagi ' + em + ' à votre Moment' }) }); }
      })));
      const row = el('div', 'display:flex;gap:6px;');
      const rIn = el('input', 'flex:1;padding:8px 12px;border-radius:99px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.12);color:#fff;font-size:13px;', { placeholder: 'Envoyer un message...' });
      rIn.onfocus = () => { if (storyTimer) clearTimeout(storyTimer); };
      row.append(rIn, el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-weight:800;cursor:pointer;', {
        textContent: 'Envoyer', onclick: async () => { if (!rIn.value.trim() || !s.userId) return; await safeApi('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: s.userId, content: '💬 Réponse Moment : ' + rIn.value.trim() }) }); rIn.value = ''; alert('✅ Envoyé !'); }
      }));
      foot.append(emojis, row); card.append(prog, top, stage, foot);
    }
    showAt(idx);
  };
  window.renderFbReelsAndWatch = async function(mode) {
    let view = document.getElementById('view-' + mode);
    if (!view) {
      const feed = document.getElementById('view-feed');
      if (!feed) return;
      view = el('div', '', { id: 'view-' + mode });
      feed.parentElement.appendChild(view);
    }
    document.querySelectorAll('[id^="view-"]').forEach(v => { v.classList.add('hidden'); v.style.display = 'none'; });
    view.classList.remove('hidden'); view.style.display = 'block';
    view.innerHTML = '<div class="card" style="padding:20px;text-align:center;">Chargement des vidéos SAHELNET...</div>';

    const r = await safeApi('/api/posts');
    const posts = r.ok ? await r.json() : [];
    const videos = posts.filter(p => {
      let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
      const hasVid = urls.some(u => u && (u.includes('/video/') || /\.(mp4|webm|mov|m4v)$/i.test(u)));
      return hasVid || (p.type === 'REEL') || (p.category && p.category.toUpperCase().includes('REEL'));
    });

    if (!videos.length) {
      view.innerHTML = '<div class="card" style="padding:24px;text-align:center;"><b>Aucune vidéo trouvée pour le moment.</b></div>';
      return;
    }
    view.innerHTML = '';
    videos.forEach(p => {
      let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
      const vUrl = urls.find(u => u && (u.includes('/video/') || /\.(mp4|webm|mov|m4v)$/i.test(u))) || urls[0];
      if (!vUrl) return;
      if (mode === 'reels') {
        const card = el('div', 'position:relative;max-width:430px;margin:0 auto 18px;background:#000;border-radius:18px;overflow:hidden;');
        const vid = el('video', 'width:100%;height:74vh;max-height:660px;object-fit:cover;display:block;', { src: vUrl, controls: true, loop: true, playsInline: true });
        const side = el('div', 'position:absolute;right:12px;bottom:85px;display:flex;flex-direction:column;gap:12px;z-index:10;');
        let likes = (p.likes && p.likes.length) || 0;
        const lBtn = el('button', 'background:rgba(15,23,42,0.75);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '👍<br><span style="font-size:11px;">' + likes + '</span>',
          onclick: async () => {
            const lr = await safeApi('/api/posts/' + p.id + '/like', { method: 'POST' });
            if (lr.ok) { const d = await lr.json(); likes = d.likesCount ?? (likes + 1); lBtn.innerHTML = '👍<br><span style="font-size:11px;">' + likes + '</span>'; lBtn.style.background = '#1877f2'; }
          }
        });
        const cBtn = el('button', 'background:rgba(15,23,42,0.75);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '💬<br><span style="font-size:10px;">Avis</span>',
          onclick: async () => { const t = prompt('Commenter ce Reel :'); if (t) { await safeApi('/api/posts/' + p.id + '/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: t }) }); alert('✅ Publié !'); } }
        });
        const sBtn = el('button', 'background:rgba(15,23,42,0.75);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '↗️<br><span style="font-size:10px;">Partager</span>',
          onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(window.location.origin + '/?post=' + p.id); alert('🔗 Lien copié !'); }
        });
        const tBtn = el('button', 'background:#16a34a;color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '💎<br><span style="font-size:9px;">FCFA</span>',
          onclick: () => { if (typeof openTipModal === 'function') openTipModal(p.id, p.author ? p.author.name : 'Créateur'); }
        });
        side.append(lBtn, cBtn, sBtn, tBtn);
        const cap = el('div', 'position:absolute;left:12px;right:72px;bottom:52px;color:#fff;text-shadow:0 1px 4px #000;pointer-events:none;');
        cap.innerHTML = '<b>@' + (p.author ? p.author.name : 'Créateur AES') + '</b><div style="font-size:13px;">' + (p.content || '') + '</div>';
        card.append(vid, side, cap); view.appendChild(card);
      } else {
        const wCard = el('div', 'background:#fff;border-radius:14px;padding:14px;margin-bottom:14px;');
        wCard.append(el('div', 'font-weight:800;margin-bottom:6px;', { textContent: '🎬 ' + (p.author ? p.author.name : 'Membre') }), el('div', 'margin-bottom:8px;', { textContent: p.content || '' }), el('video', 'width:100%;max-height:430px;border-radius:10px;background:#000;', { src: vUrl, controls: true, playsInline: true }));
        view.appendChild(wCard);
      }
    });
  };

  const origSwitch = window.switchTab;
  window.switchTab = function(tab) {
    if (tab === 'reels' || tab === 'watch') { window.renderFbReelsAndWatch(tab); return; }
    if (typeof origSwitch === 'function') origSwitch(tab);
  };

  setInterval(() => {
    const vBox = document.getElementById('vitrinesContainer');
    if (vBox) vBox.querySelectorAll('.card').forEach(card => {
      if (card.dataset.vitBound) return; card.dataset.vitBound = '1';
      card.appendChild(el('button', 'background:#1877f2;color:#fff;border:none;padding:7px 13px;border-radius:8px;font-size:13px;font-weight:700;cursor:pointer;margin-left:8px;', {
        textContent: 'Ouvrir', onclick: async () => { const list = await (await safeApi('/api/vitrines')).json(); const f = list.find(x => card.textContent.includes(x.name)); if (f) window.openFbVitrineDetail(f.id); }
      }));
    });
    const gPane = document.getElementById('fbGroupDetailPane');
    if (gPane && !gPane.dataset.covReady) {
      gPane.dataset.covReady = '1';
      const banner = gPane.querySelector('div[style*="height:150px"], div[style*="height:165px"]');
      const ta = gPane.querySelector('textarea');
      if (banner && !banner.querySelector('input[type="file"]')) {
        banner.style.position = 'relative'; banner.style.height = '180px';
        const lbl = el('label', 'position:absolute;bottom:10px;right:10px;background:#fff;color:#0f172a;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;', { textContent: '📷 Photo de couverture' });
        const inp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
        inp.onchange = async () => { if (!inp.files[0]) return; lbl.textContent = '⏳ Envoi...'; const u = await window.sahelUploadCover(inp.files[0]); const list = await (await safeApi('/api/groups')).json(); const t = gPane.querySelector('div[style*="font-size:20px"], div[style*="font-size:21px"]'); const f = t && list.find(x => t.textContent.includes(x.name)); if (u && f) { await safeApi('/api/groups/' + f.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coverImage: u }) }); window.openFbGroupDetail(f.id); } };
        lbl.appendChild(inp); banner.appendChild(lbl);
      }
      if (ta && !gPane.querySelector('.sahel-bg-bar')) {
        let gBg = ''; const bar = window.sahelAttachBgBar(ta, bg => { gBg = bg; }); bar.className = 'sahel-bg-bar';
        ta.parentElement.insertBefore(bar, ta.nextSibling);
        const pub = Array.from(gPane.querySelectorAll('button')).find(b => b.textContent.trim() === 'Publier');
        if (pub) pub.addEventListener('click', () => { if (gBg && ta.value.trim() && !ta.value.startsWith('[BG:')) ta.value = '[BG:' + gBg + ']' + ta.value.trim(); }, true);
      }
    }
    const addStory = document.querySelector('[onclick="openStoryModal()"]');
    if (addStory && addStory.parentElement) Array.from(addStory.parentElement.children).forEach((card, i) => {
      if (i === 0 || card.dataset.fbStoryBound) return; card.dataset.fbStoryBound = '1'; card.style.cursor = 'pointer';
      card.addEventListener('click', async (e) => { e.preventDefault(); e.stopPropagation(); const r = await safeApi('/api/stories'); const list = r.ok ? await r.json() : []; if (list.length) window.openFbStoryViewer(list, Math.min(i - 1, list.length - 1)); }, true);
    });
  }, 700);
})();