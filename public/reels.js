(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }
  function authFetch(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, opts.headers || {});
    return fetch(url, opts);
  }

  window.openFbCommentsSheet = async function(postId, initialComments, onCountChange, postAuthorId) {
    let sheet = document.getElementById('fbCommentsSheet');
    if (sheet) sheet.remove();
    const me = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
    let replyToUser = null;

    sheet = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:100005;display:flex;align-items:flex-end;justify-content:center;', { id: 'fbCommentsSheet' });
    const box = el('div', 'width:100%;max-width:480px;height:72vh;background:#fff;color:#0f172a;border-radius:18px 18px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -8px 30px rgba(0,0,0,0.4);');
    const hdr = el('div', 'padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;font-weight:900;font-size:15px;');
    const titleSpan = el('span', '', { textContent: '💬 Commentaires' });
    const closeBtn = el('button', 'background:#e2e8f0;border:none;width:30px;height:30px;border-radius:50%;font-weight:900;cursor:pointer;', { textContent: '✕', onclick: () => sheet.remove() });
    hdr.append(titleSpan, closeBtn);

    const listDiv = el('div', 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:10px;');
    const replyBanner = el('div', 'display:none;padding:6px 14px;background:#eff6ff;color:#1d4ed8;font-size:12px;font-weight:700;justify-content:space-between;align-items:center;border-top:1px solid #dbeafe;');
    const replyLabel = el('span');
    const cancelReply = el('button', 'background:none;border:none;color:#64748b;font-weight:900;cursor:pointer;', { textContent: '✕', onclick: () => { replyToUser = null; replyBanner.style.display = 'none'; inp.placeholder = 'Écrire un commentaire...'; } });
    replyBanner.append(replyLabel, cancelReply);

    const form = el('div', 'padding:10px 12px;border-top:1px solid #e2e8f0;display:flex;gap:8px;background:#f8fafc;');
    const inp = el('input', 'flex:1;padding:10px 14px;border-radius:99px;border:1px solid #cbd5e1;font-size:14px;', { placeholder: 'Écrire un commentaire...' });
    const send = el('button', 'background:#1877f2;color:#fff;border:none;padding:10px 16px;border-radius:99px;font-weight:800;cursor:pointer;', { textContent: 'Envoyer' });

    function renderList(comments) {
      titleSpan.textContent = '💬 Commentaires (' + comments.length + ')';
      if (typeof onCountChange === 'function') onCountChange(comments.length);
      listDiv.innerHTML = '';
      if (!comments.length) {
        listDiv.innerHTML = '<div style="text-align:center;color:#64748b;padding:30px 10px;font-size:14px;">Aucun commentaire pour le moment. Soyez le premier à réagir !</div>';
        return;
      }
      comments.forEach((c, idx) => {
        const isReply = String(c.content || '').startsWith('↳ @');
        const wrap = el('div', isReply ? 'margin-left:24px;' : '');
        const bubble = el('div', 'background:' + (isReply ? '#eff6ff' : '#f1f5f9') + ';padding:9px 12px;border-radius:14px;display:inline-block;max-width:100%;');
        const who = (c.user && c.user.name) ? c.user.name : 'Membre SAHELNET';
        const isPostAuthor = postAuthorId && c.userId === postAuthorId;
        const badge = isPostAuthor ? ' <span style="background:#dbeafe;color:#1d4ed8;font-size:10px;padding:1px 6px;border-radius:99px;font-weight:800;">Auteur</span>' : '';
        bubble.innerHTML = '<div style="font-weight:800;font-size:13px;color:#0f172a;">' + who + badge + '</div><div style="font-size:14px;margin-top:2px;color:#1e293b;white-space:pre-wrap;">' + (c.content || '') + '</div>';

        const actions = el('div', 'display:flex;align-items:center;gap:12px;margin-top:3px;padding-left:6px;font-size:12px;font-weight:700;color:#64748b;');
        let cLikes = c._likes || 0;
        const likeBtn = el('span', 'cursor:pointer;', {
          textContent: '👍 J\'aime' + (cLikes ? ' (' + cLikes + ')' : ''),
          onclick: () => { cLikes = cLikes ? 0 : 1; c._likes = cLikes; likeBtn.style.color = cLikes ? '#1877f2' : '#64748b'; likeBtn.textContent = '👍 J\'aime' + (cLikes ? ' (' + cLikes + ')' : ''); }
        });
        const repBtn = el('span', 'cursor:pointer;', {
          textContent: '↩️ Répondre',
          onclick: () => {
            replyToUser = who;
            replyLabel.textContent = '↩️ Réponse à ' + who;
            replyBanner.style.display = 'flex';
            inp.placeholder = 'Répondre à ' + who + '...';
            inp.focus();
          }
        });
        const dt = el('span', 'font-weight:400;font-size:11px;', { textContent: c.createdAt ? new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '' });
        actions.append(likeBtn, repBtn, dt);

        if (me && (c.userId === me.id || isPostAuthor)) {
          actions.appendChild(el('span', 'cursor:pointer;color:#dc2626;', {
            textContent: 'Supprimer',
            onclick: () => { currentList.splice(idx, 1); renderList(currentList); }
          }));
        }
        wrap.append(bubble, actions);
        listDiv.appendChild(wrap);
      });
      listDiv.scrollTop = listDiv.scrollHeight;
    }

    let currentList = Array.isArray(initialComments) ? initialComments.slice() : [];
    renderList(currentList);

    send.onclick = async () => {
      const raw = inp.value.trim();
      if (!raw) return;
      const finalTxt = replyToUser ? ('↳ @' + replyToUser + ' : ' + raw) : raw;
      send.disabled = true;
      const r = await authFetch('/api/posts/' + postId + '/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: finalTxt })
      });
      send.disabled = false;
      if (r.ok) {
        const created = await r.json();
        currentList.push(created && created.content ? created : { content: finalTxt, userId: me ? me.id : 0, user: { name: me ? me.name : 'Moi' }, createdAt: new Date().toISOString() });
        inp.value = '';
        replyToUser = null;
        replyBanner.style.display = 'none';
        inp.placeholder = 'Écrire un commentaire...';
        renderList(currentList);
      }
    };
    inp.onkeydown = (e) => { if (e.key === 'Enter') send.click(); };
    sheet.onclick = (e) => { if (e.target === sheet) sheet.remove(); };

    form.append(inp, send);
    box.append(hdr, listDiv, replyBanner, form);
    sheet.appendChild(box);
    document.body.appendChild(sheet);
  };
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
        let cCount = Array.isArray(v.comments) ? v.comments.length : 0;
        const bCom = el('button', 'background:rgba(15,23,42,0.8);color:#fff;border:none;width:50px;height:50px;border-radius:50%;font-size:18px;cursor:pointer;', {
          innerHTML: '💬<br><span style="font-size:11px;font-weight:800;">' + cCount + '</span>',
          onclick: () => window.openFbCommentsSheet(v.id, v.comments || [], (n) => { cCount = n; bCom.innerHTML = '💬<br><span style="font-size:11px;font-weight:800;">' + cCount + '</span>'; })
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