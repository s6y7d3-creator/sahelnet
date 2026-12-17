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
  function enhanceGroupAndPageUi() {
    const gPane = document.getElementById('fbGroupDetailPane');
    if (gPane && !gPane.dataset.covReady) {
      gPane.dataset.covReady = '1';
      const banner = gPane.querySelector('div[style*="height:150px"], div[style*="height:165px"]');
      const txtArea = gPane.querySelector('textarea');
      if (banner && !banner.querySelector('input[type="file"]')) {
        banner.style.position = 'relative'; banner.style.height = '180px';
        const lbl = el('label', 'position:absolute;bottom:10px;right:10px;background:#fff;color:#0f172a;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.25);', { textContent: '📷 Photo de couverture' });
        const inp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
        inp.onchange = async () => {
          if (!inp.files[0]) return;
          lbl.textContent = '⏳ Envoi...';
          const url = await window.sahelUploadCover(inp.files[0]);
          const list = await (await safeApi('/api/groups')).json();
          const title = gPane.querySelector('div[style*="font-size:20px"], div[style*="font-size:21px"]');
          const found = title && list.find(x => title.textContent.includes(x.name));
          if (url && found) {
            await safeApi('/api/groups/' + found.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coverImage: url }) });
            window.openFbGroupDetail(found.id);
          }
        };
        lbl.appendChild(inp); banner.appendChild(lbl);
      }
      if (txtArea && !gPane.querySelector('.sahel-bg-bar')) {
        let gBg = '';
        const bar = window.sahelAttachBgBar(txtArea, bg => { gBg = bg; });
        bar.className = 'sahel-bg-bar';
        txtArea.parentElement.insertBefore(bar, txtArea.nextSibling);
        const pubBtn = Array.from(gPane.querySelectorAll('button')).find(b => b.textContent.trim() === 'Publier');
        if (pubBtn) {
          pubBtn.addEventListener('click', () => {
            if (gBg && txtArea.value.trim() && !txtArea.value.startsWith('[BG:')) {
              txtArea.value = '[BG:' + gBg + ']' + txtArea.value.trim();
            }
          }, true);
        }
      }
    }
    const pPane = document.getElementById('fbPageDetailPane');
    if (pPane && !pPane.dataset.bgReady) {
      pPane.dataset.bgReady = '1';
      const firstCard = pPane.querySelector('div[style*="border-radius:14px"]');
      if (firstCard && !pPane.querySelector('textarea')) {
        let pBg = '';
        const box = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:12px;');
        const ta = el('textarea', 'width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:10px;min-height:65px;', { placeholder: 'Publier sur cette vitrine (texte avec fond, photo ou vidéo)...' });
        const bar = window.sahelAttachBgBar(ta, bg => { pBg = bg; });
        const fIn = el('input', 'margin-top:8px;font-size:12px;', { type: 'file', accept: 'image/*,video/*' });
        const btn = el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:800;cursor:pointer;margin-top:8px;float:right;', {
          textContent: 'Publier sur la vitrine',
          onclick: async () => {
            if (!ta.value.trim() && !fIn.files[0]) return;
            const fd = new FormData();
            const cVal = (pBg && !fIn.files[0]) ? ('[BG:' + pBg + ']' + ta.value.trim()) : ta.value.trim();
            fd.append('content', cVal);
            if (fIn.files[0]) fd.append('media', fIn.files[0]);
            const res = await safeApi('/api/posts', { method: 'POST', body: fd });
            if (res.ok) { alert('✅ Publié !'); ta.value = ''; }
          }
        });
        box.append(ta, bar, fIn, btn, el('div', 'clear:both;'));
        firstCard.parentElement.insertBefore(box, firstCard.nextSibling);
      }
    }
  }
  let storyTimer = null;
  window.openFbStoryViewer = function(stories, startIdx) {
    if (!stories || !stories.length) return;
    let idx = startIdx || 0;
    let ov = document.getElementById('fbStoryOverlay'); if (ov) ov.remove();
    ov = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,0.92);z-index:999999;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'fbStoryOverlay' });
    const card = el('div', 'width:100%;max-width:410px;height:82vh;max-height:700px;background:#0f172a;border-radius:18px;overflow:hidden;position:relative;display:flex;flex-direction:column;justify-content:space-between;color:#fff;box-shadow:0 20px 60px rgba(0,0,0,0.6);');
    ov.appendChild(card); document.body.appendChild(ov);

    function closeViewer() { if (storyTimer) clearTimeout(storyTimer); ov.remove(); }
    function showAt(i) {
      if (storyTimer) clearTimeout(storyTimer);
      if (i < 0) i = 0;
      if (i >= stories.length) { closeViewer(); return; }
      idx = i;
      const s = stories[idx];
      card.innerHTML = '';

      // Barre de progression en haut
      const prog = el('div', 'display:flex;gap:4px;padding:10px 12px 4px;z-index:5;');
      stories.forEach((_, k) => {
        const bar = el('div', 'flex:1;height:3px;border-radius:3px;background:' + (k <= idx ? '#22c55e' : 'rgba(255,255,255,0.3)') + ';');
        prog.appendChild(bar);
      });

      // En-tête auteur + bouton fermer
      const top = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:6px 14px;z-index:5;');
      top.append(
        el('div', 'font-weight:800;font-size:14px;', { textContent: (s.user ? s.user.name : 'Membre SAHELNET') + ' • ' + new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }),
        el('button', 'background:rgba(255,255,255,0.2);color:#fff;border:none;width:30px;height:30px;border-radius:50%;font-weight:900;cursor:pointer;', { textContent: '✕', onclick: closeViewer })
      );

      // Contenu (Vidéo, Photo ou Texte sur fond dégradé)
      const stage = el('div', 'flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;padding:18px;text-align:center;');
      const mUrl = s.mediaUrl || '';
      if (mUrl && (mUrl.includes('/video/') || /\.(mp4|webm|mov)$/i.test(mUrl))) {
        const vid = el('video', 'width:100%;height:100%;object-fit:contain;', { src: mUrl, autoplay: true, controls: true, playsInline: true });
        vid.onended = () => showAt(idx + 1);
        stage.appendChild(vid);
      } else if (mUrl) {
        stage.appendChild(el('img', 'width:100%;height:100%;object-fit:contain;border-radius:10px;', { src: mUrl }));
        if (s.caption) stage.appendChild(el('div', 'position:absolute;bottom:14px;left:14px;right:14px;background:rgba(0,0,0,0.6);padding:8px 12px;border-radius:10px;font-size:15px;font-weight:700;', { textContent: s.caption }));
        storyTimer = setTimeout(() => showAt(idx + 1), 5000);
      } else {
        stage.style.background = s.bgColor || 'linear-gradient(135deg,#15803d,#1e3a8a)';
        stage.appendChild(el('div', 'font-size:24px;font-weight:900;line-height:1.35;', { textContent: s.caption || 'Moment SAHELNET' }));
        storyTimer = setTimeout(() => showAt(idx + 1), 5000);
      }

      // Zones clic gauche / droite pour passer au statut précédent / suivant
      const prevZone = el('div', 'position:absolute;top:0;bottom:0;left:0;width:28%;cursor:pointer;z-index:4;', { onclick: () => showAt(idx - 1) });
      const nextZone = el('div', 'position:absolute;top:0;bottom:0;right:0;width:28%;cursor:pointer;z-index:4;', { onclick: () => showAt(idx + 1) });
      stage.append(prevZone, nextZone);

      // Barre du bas : Réactions Emoji + Message direct
      const foot = el('div', 'padding:10px 12px;background:rgba(15,23,42,0.95);z-index:6;display:flex;flex-direction:column;gap:8px;');
      const emojis = el('div', 'display:flex;justify-content:space-around;');
      ['❤️', '😂', '😮', '😢', '🔥', '👏'].forEach(em => {
        const eb = el('button', 'background:rgba(255,255,255,0.12);border:none;border-radius:99px;font-size:20px;padding:4px 10px;cursor:pointer;', {
          textContent: em,
          onclick: async () => {
            if (s.userId) {
              await safeApi('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: s.userId, content: 'A réagi ' + em + ' à votre Moment : "' + (s.caption || 'Photo/Vidéo') + '"' }) });
            }
            const pop = el('div', 'position:absolute;top:45%;left:50%;transform:translate(-50%,-50%);font-size:56px;z-index:9;', { textContent: em });
            stage.appendChild(pop); setTimeout(() => pop.remove(), 700);
          }
        });
        emojis.appendChild(eb);
      });
      const replyRow = el('div', 'display:flex;gap:6px;');
      const rIn = el('input', 'flex:1;padding:8px 12px;border-radius:99px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.12);color:#fff;font-size:13px;', { placeholder: 'Envoyer un message...' });
      rIn.onfocus = () => { if (storyTimer) clearTimeout(storyTimer); };
      const rSend = el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-weight:800;cursor:pointer;', {
        textContent: 'Envoyer',
        onclick: async () => {
          if (!rIn.value.trim() || !s.userId) return;
          await safeApi('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ receiverId: s.userId, content: '💬 Réponse à votre Moment : ' + rIn.value.trim() }) });
          rIn.value = ''; alert('✅ Réponse envoyée en message privé !');
        }
      });
      replyRow.append(rIn, rSend);
      foot.append(emojis, replyRow);
      card.append(prog, top, stage, foot);
    }
    showAt(idx);
  };
  window.renderFbReelsAndWatch = async function(mode) {
    const viewId = mode === 'reels' ? 'view-reels' : 'view-watch';
    const view = document.getElementById(viewId);
    if (!view) return;
    view.innerHTML = '<div class="card" style="padding:20px;text-align:center;">Chargement des vidéos SAHELNET...</div>';
    try {
      const r = await safeApi('/api/posts');
      const posts = r.ok ? await r.json() : [];
      const videos = posts.filter(p => {
        let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
        const hasVid = urls.some(u => u && (u.includes('/video/') || /\.(mp4|webm|mov|m4v)$/i.test(u)));
        return hasVid || (p.type === 'REEL') || (p.category && p.category.toUpperCase().includes('REEL'));
      });
      if (!videos.length) {
        view.innerHTML = '<div class="card" style="padding:24px;text-align:center;"><b>Aucune vidéo ou Reel trouvé pour le moment.</b><div style="color:#64748b;font-size:13px;margin-top:6px;">Publiez une vidéo depuis l\'accueil en choisissant le type Reel ou Vidéo !</div></div>';
        return;
      }
      view.innerHTML = '';
      videos.forEach(p => {
        let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
        const vUrl = urls.find(u => u && (u.includes('/video/') || /\.(mp4|webm|mov|m4v)$/i.test(u))) || urls[0];
        if (!vUrl) return;

        if (mode === 'reels') {
          const card = el('div', 'position:relative;max-width:430px;margin:0 auto 18px;background:#000;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.28);');
          const vid = el('video', 'width:100%;height:74vh;max-height:660px;object-fit:cover;display:block;', { src: vUrl, controls: true, loop: true, playsInline: true });
          const side = el('div', 'position:absolute;right:12px;bottom:85px;display:flex;flex-direction:column;gap:14px;align-items:center;z-index:10;');

          let likeCount = (p.likes && p.likes.length) || 0;
          const likeBtn = el('button', 'background:rgba(15,23,42,0.72);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
            innerHTML: '👍<span style="font-size:11px;font-weight:800;">' + likeCount + '</span>',
            onclick: async () => {
              const lr = await safeApi('/api/posts/' + p.id + '/like', { method: 'POST' });
              if (lr.ok) { const ld = await lr.json(); likeCount = ld.likesCount ?? (likeCount + 1); likeBtn.innerHTML = '👍<span style="font-size:11px;font-weight:800;">' + likeCount + '</span>'; likeBtn.style.background = '#1877f2'; }
            }
          });
          const comBtn = el('button', 'background:rgba(15,23,42,0.72);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
            innerHTML: '💬<span style="font-size:10px;font-weight:700;">Avis</span>',
            onclick: async () => {
              const txt = prompt('Votre commentaire sur ce Reel :');
              if (txt && txt.trim()) { await safeApi('/api/posts/' + p.id + '/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: txt.trim() }) }); alert('✅ Commentaire publié !'); }
            }
          });
          const shareBtn = el('button', 'background:rgba(15,23,42,0.72);color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:20px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
            innerHTML: '↗️<span style="font-size:10px;font-weight:700;">Partager</span>',
            onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(window.location.origin + '/?post=' + p.id); alert('🔗 Lien du Reel copié !'); }
          });
          const tipBtn = el('button', 'background:#16a34a;color:#fff;border:none;width:48px;height:48px;border-radius:50%;font-size:19px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;', {
            innerHTML: '💎<span style="font-size:9px;font-weight:800;">FCFA</span>',
            onclick: () => { if (typeof openTipModal === 'function') openTipModal(p.id, p.author ? p.author.name : 'Créateur'); }
          });
          side.append(likeBtn, comBtn, shareBtn, tipBtn);

          const caption = el('div', 'position:absolute;left:12px;right:72px;bottom:52px;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,0.9);pointer-events:none;');
          caption.innerHTML = '<div style="font-weight:900;font-size:15px;">@' + (p.author ? p.author.name : 'Créateur AES') + '</div><div style="font-size:13px;margin-top:3px;">' + (p.content || '') + '</div>';
          card.append(vid, side, caption);
          view.appendChild(card);
        } else {
          const wCard = el('div', 'background:#fff;border-radius:14px;padding:14px;margin-bottom:14px;box-shadow:0 1px 4px rgba(0,0,0,0.08);');
          wCard.append(
            el('div', 'font-weight:800;font-size:15px;margin-bottom:6px;', { textContent: '🎬 ' + (p.author ? p.author.name : 'Membre') + ' • ' + new Date(p.createdAt).toLocaleDateString() }),
            el('div', 'margin-bottom:8px;font-size:14px;', { textContent: p.content || '' }),
            el('video', 'width:100%;max-height:430px;border-radius:10px;background:#000;', { src: vUrl, controls: true, playsInline: true })
          );
          view.appendChild(wCard);
        }
      });
    } catch (e) { view.innerHTML = '<div class="card">Erreur lors du chargement des vidéos.</div>'; }
  };

  // Intercepter switchTab pour alimenter Reels AES et Watch (Vidéos)
  const prevSwitch = window.switchTab;
  window.switchTab = function(tab) {
    if (typeof prevSwitch === 'function') prevSwitch(tab);
    if (tab === 'reels') window.renderFbReelsAndWatch('reels');
    if (tab === 'watch') window.renderFbReelsAndWatch('watch');
  };

  // Rendre les cartes de Stories cliquables pour lancer le lecteur enchaîné
  function bindStoryCards() {
    document.querySelectorAll('.story-card, [data-story-id]').forEach((card, i) => {
      if (card.dataset.fbStoryBound || card.textContent.includes('Publier un Moment')) return;
      card.dataset.fbStoryBound = '1';
      card.addEventListener('click', async (e) => {
        e.preventDefault(); e.stopPropagation();
        const r = await safeApi('/api/stories');
        const list = r.ok ? await r.json() : [];
        if (list.length) window.openFbStoryViewer(list, Math.min(i, list.length - 1));
      }, true);
    });
  }

  setInterval(() => { enhanceGroupAndPageUi(); bindStoryCards(); }, 700);
})();