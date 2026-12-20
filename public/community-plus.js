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

  function unlockComposer() {
    const comp = document.querySelector('.composer');
    const inp = document.getElementById('postContent');
    if (comp) { comp.style.position = 'relative'; comp.style.zIndex = '15'; comp.style.pointerEvents = 'auto'; }
    if (inp) { inp.disabled = false; inp.readOnly = false; inp.style.pointerEvents = 'auto'; inp.style.cursor = 'text'; }
  }

  async function refreshRealOnlineContacts() {
    if (!localStorage.getItem('sahelnet_token')) return;
    try {
      await safeApi('/api/presence/ping', { method: 'POST' });
      const r = await safeApi('/api/presence/online');
      if (!r.ok) return;
      const online = await r.json();
      document.querySelectorAll('.right-sidebar .card, .sidebar-right .card, aside .card').forEach(card => {
        if (card.textContent.includes('Contacts en ligne')) {
          const title = card.querySelector('.sidebar-title');
          card.innerHTML = '';
          if (title) card.appendChild(title);
          if (!online.length) {
            card.appendChild(el('div', 'font-size:12px;color:#64748b;padding:8px 0;', { textContent: 'Aucun autre membre connecté en ce moment.' }));
          } else {
            online.forEach(u => {
              const row = el('div', 'display:flex;align-items:center;gap:10px;padding:7px 4px;border-radius:8px;cursor:pointer;', {
                onclick: () => { if (typeof openChat === 'function') openChat(u.id, u.name); }
              });
              const av = el('div', 'position:relative;width:34px;height:34px;');
              av.appendChild(el('img', 'width:34px;height:34px;border-radius:50%;object-fit:cover;', { src: u.avatar || '/icon-512.png?v=6' }));
              av.appendChild(el('span', 'position:absolute;bottom:0;right:0;width:10px;height:10px;background:#22c55e;border:2px solid #fff;border-radius:50%;'));
              row.append(av, el('span', 'font-weight:700;font-size:13px;color:#0f172a;', { textContent: u.name }));
              card.appendChild(row);
            });
          }
        }
      });
    } catch (e) {}
  }

  window.loadGroups = async function() {
    const box = document.getElementById('groupsContainer');
    const detail = document.getElementById('fbGroupDetailPane');
    if (detail) detail.remove();
    const view = document.getElementById('view-groups');
    if (view) Array.from(view.children).forEach(c => { c.style.display = ''; });
    if (!box) return;
    box.innerHTML = '<div style="color:#64748b;padding:8px 0;">Chargement des communautés...</div>';
    try {
      const r = await safeApi('/api/groups');
      if (!r.ok) { box.innerHTML = '<div style="color:#b91c1c;">Impossible de charger les groupes.</div>'; return; }
      const list = await r.json();
      if (!list.length) {
        box.innerHTML = '<div style="color:#64748b;padding:10px 0;">Aucun groupe créé pour le moment. Créez le premier ci-dessus !</div>';
        return;
      }
      box.innerHTML = '';
      const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0;
      list.forEach(g => {
        const isMember = g.creatorId === meId || (g.members && g.members.some(m => m.userId === meId));
        const card = el('div', 'background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;margin-bottom:14px;box-shadow:0 2px 6px rgba(0,0,0,0.06);');
        const cov = el('div', 'height:145px;background:' + (g.coverImage ? 'url("' + g.coverImage + '") center/cover' : 'linear-gradient(135deg,#15803d,#0f172a)') + ';cursor:pointer;position:relative;', { onclick: () => window.openFbGroupDetail(g.id) });
        cov.innerHTML = `<span style="position:absolute;top:10px;left:10px;background:rgba(15,23,42,0.75);color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;">${g.privacy === 'PRIVATE' ? '🔒 Groupe Privé' : '🌍 Groupe Public'} • ${g.country || 'AES'}</span>`;
        const body = el('div', 'padding:12px 14px;');
        const info = el('div', 'cursor:pointer;', { onclick: () => window.openFbGroupDetail(g.id) });
        info.innerHTML = `<div style="font-size:17px;font-weight:900;color:#0f172a;">🏛️ ${g.name}</div><div style="font-size:13px;color:#475569;margin-top:4px;">${g.description || 'Communauté officielle SAHELNET'}</div><div style="font-size:12px;color:#16a34a;font-weight:800;margin-top:6px;">👥 ${(g._count && g._count.members) || (g.members && g.members.length) || 1} membre(s) • ${(g._count && g._count.posts) || (g.posts && g.posts.length) || 0} publication(s)</div>`;
        const btns = el('div', 'display:flex;gap:8px;margin-top:10px;');
        btns.appendChild(el('button', 'flex:1;background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;', {
          textContent: 'Ouvrir le groupe',
          onclick: () => window.openFbGroupDetail(g.id)
        }));
        if (!isMember) {
          btns.appendChild(el('button', 'background:#dcfce7;color:#15803d;border:none;padding:8px 14px;border-radius:8px;font-size:13px;font-weight:800;cursor:pointer;', {
            textContent: '+ Rejoindre',
            onclick: async () => { await safeApi('/api/groups/' + g.id + '/join', { method: 'POST' }); window.loadGroups(); }
          }));
        }
        body.append(info, btns);
        card.append(cov, body);
        box.appendChild(card);
      });
    } catch (e) { box.innerHTML = '<div style="color:#b91c1c;">Erreur réseau.</div>'; }
  };
  window.openFbGroupDetail = async function(groupId) {
    const view = document.getElementById('view-groups');
    if (!view) return;
    if (typeof switchTab === 'function') switchTab('groups');
    Array.from(view.children).forEach(c => { c.style.display = 'none'; });
    let pane = document.getElementById('fbGroupDetailPane');
    if (pane) pane.remove();
    pane = el('div', '', { id: 'fbGroupDetailPane' });
    pane.innerHTML = '<div class="card" style="padding:20px;">Chargement du groupe...</div>';
    view.appendChild(pane);

    const r = await safeApi('/api/groups/' + groupId);
    if (!r.ok) { pane.innerHTML = '<div class="card">Erreur de chargement.</div>'; return; }
    const g = await r.json();
    const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0;
    const myM = (g.members || []).find(m => m.userId === meId);
    const isAdmin = g.creatorId === meId || (myM && myM.role === 'ADMIN');

    pane.innerHTML = '';
    pane.appendChild(el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;margin-bottom:12px;', {
      textContent: '← Retour aux groupes',
      onclick: () => window.loadGroups()
    }));

    const head = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:14px;');
    const covBanner = el('div', 'position:relative;height:185px;background:' + (g.coverImage ? 'url("' + g.coverImage + '") center/cover' : 'linear-gradient(135deg,#15803d,#0f172a)') + ';');
    if (isAdmin) {
      const covLbl = el('label', 'position:absolute;bottom:10px;right:12px;background:#fff;color:#0f172a;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.35);', { textContent: '📷 Photo de couverture' });
      const covInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
      covInp.onchange = async () => {
        if (!covInp.files[0]) return;
        covLbl.textContent = '⏳ Envoi...';
        const fd = new FormData(); fd.append('media', covInp.files[0]); fd.append('content', 'Couverture groupe');
        const up = await safeApi('/api/posts', { method: 'POST', body: fd });
        if (up.ok) {
          const p = await up.json();
          let uList = Array.isArray(p.mediaUrls) ? p.mediaUrls : JSON.parse(p.mediaUrls || '[]');
          if (uList[0]) {
            await safeApi('/api/groups/' + g.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coverImage: uList[0] }) });
            if (p.id) await safeApi('/api/posts/' + p.id, { method: 'DELETE' });
            window.openFbGroupDetail(g.id);
          }
        }
      };
      covLbl.appendChild(covInp); covBanner.appendChild(covLbl);
    }
    head.appendChild(covBanner);
    const info = el('div', 'padding:16px 20px;');
    info.append(
      el('div', 'font-size:20px;font-weight:900;color:#0f172a;', { textContent: g.name }),
      el('div', 'font-size:13px;color:#475569;margin-top:4px;', { textContent: (g.privacy === 'PRIVATE' ? '🔒 Privé' : '🌍 Public') + ' • ' + (g.country || 'AES') + ' • ' + (g.members ? g.members.length : 1) + ' membre(s)' }),
      el('div', 'font-size:14px;color:#1e293b;margin-top:8px;', { textContent: g.description || 'Bienvenue dans ce groupe SAHELNET.' })
    );

    const tabs = el('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid #e2e8f0;');
    const bFeed = el('button', 'background:#dcfce7;color:#15803d;border:none;padding:8px 12px;border-radius:8px;font-weight:800;cursor:pointer;', { textContent: '💬 Discussion (' + (g.posts ? g.posts.length : 0) + ')' });
    const bMem = el('button', 'background:#f1f5f9;color:#334155;border:none;padding:8px 12px;border-radius:8px;font-weight:700;cursor:pointer;', { textContent: '👥 Membres (' + (g.members ? g.members.length : 0) + ')' });
    const bSet = isAdmin ? el('button', 'background:#f1f5f9;color:#334155;border:none;padding:8px 12px;border-radius:8px;font-weight:700;cursor:pointer;', { textContent: '⚙️ Paramètres' }) : null;
    tabs.append(bFeed, bMem); if (bSet) tabs.appendChild(bSet);
    info.appendChild(tabs); head.appendChild(info); pane.appendChild(head);

    const body = el('div', ''); pane.appendChild(body);
    function renderSub(mode) {
      [bFeed, bMem, bSet].forEach(b => { if (b) { b.style.background = '#f1f5f9'; b.style.color = '#334155'; } });
      body.innerHTML = '';
      if (mode === 'feed') {
        bFeed.style.background = '#dcfce7'; bFeed.style.color = '#15803d';
        if (myM) {
          let selBg = '';
          const box = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:12px;');
          const txt = el('textarea', 'width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:10px;min-height:65px;', { placeholder: 'Publier dans ' + g.name + '...' });
          const bgBar = el('div', 'display:flex;align-items:center;gap:6px;margin:8px 0;flex-wrap:wrap;');
          bgBar.appendChild(el('span', 'font-size:12px;font-weight:700;color:#475569;', { textContent: '🎨 Fond :' }));
          ['', 'linear-gradient(135deg,#15803d,#064e3b)', 'linear-gradient(135deg,#1d4ed8,#1e3a8a)', 'linear-gradient(135deg,#dc2626,#eab308)', 'linear-gradient(135deg,#7c3aed,#db2777)', 'linear-gradient(135deg,#0f172a,#334155)'].forEach(bg => {
            const sw = el('button', 'width:24px;height:24px;border-radius:6px;border:2px solid #cbd5e1;cursor:pointer;background:' + (bg || '#fff') + ';', { type: 'button' });
            sw.onclick = () => {
              selBg = bg;
              if (bg) { txt.style.background = bg; txt.style.color = '#fff'; txt.style.minHeight = '115px'; txt.style.textAlign = 'center'; txt.style.fontSize = '18px'; txt.style.fontWeight = '800'; }
              else { txt.style.background = ''; txt.style.color = ''; txt.style.minHeight = '65px'; txt.style.textAlign = ''; txt.style.fontSize = ''; txt.style.fontWeight = ''; }
            };
            bgBar.appendChild(sw);
          });
          const fIn = el('input', 'margin-top:6px;font-size:12px;', { type: 'file', accept: 'image/*,video/*' });
          const btn = el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:800;cursor:pointer;margin-top:6px;float:right;', {
            textContent: 'Publier',
            onclick: async () => {
              if (!txt.value.trim() && !fIn.files[0]) return;
              const fd = new FormData();
              const finalTxt = (selBg && !fIn.files[0]) ? ('[BG:' + selBg + ']' + txt.value.trim()) : txt.value.trim();
              fd.append('content', finalTxt); fd.append('groupId', String(g.id)); fd.append('country', g.country || 'AES');
              if (fIn.files[0]) fd.append('media', fIn.files[0]);
              const res = await safeApi('/api/posts', { method: 'POST', body: fd });
              if (res.ok) window.openFbGroupDetail(g.id);
            }
          });
          box.append(txt, bgBar, fIn, btn, el('div', 'clear:both;')); body.appendChild(box);
        }
        (g.posts || []).forEach(p => {
          const pc = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;');
          pc.appendChild(el('div', 'font-weight:800;font-size:14px;', { textContent: (p.author ? p.author.name : 'Membre') + ' • ' + new Date(p.createdAt).toLocaleDateString() }));
          const rawC = p.content || '';
          const bgM = rawC.match(/^\[BG:([^\]]+)\]([\s\S]*)$/);
          if (bgM) {
            pc.appendChild(el('div', 'margin:10px 0;padding:28px 16px;border-radius:12px;background:' + bgM[1] + ';color:#fff;font-size:20px;font-weight:900;text-align:center;min-height:130px;display:flex;align-items:center;justify-content:center;white-space:pre-wrap;', { textContent: bgM[2] }));
          } else {
            pc.appendChild(el('div', 'margin:8px 0;white-space:pre-wrap;', { textContent: rawC }));
          }
          let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
          urls.forEach(u => {
            if (u.includes('/video/') || /\.(mp4|webm|mov)$/i.test(u)) pc.appendChild(el('video', 'width:100%;max-height:360px;border-radius:8px;background:#000;', { controls: true, src: u }));
            else pc.appendChild(el('img', 'width:100%;max-height:380px;object-fit:cover;border-radius:8px;', { src: u }));
          });
          body.appendChild(pc);
        });
      } else if (mode === 'members') {
        bMem.style.background = '#dcfce7'; bMem.style.color = '#15803d';
        const mc = el('div', 'background:#fff;border-radius:12px;padding:14px;');
        (g.members || []).forEach(m => {
          const r = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;');
          r.appendChild(el('div', '', { innerHTML: '<b>' + (m.user ? m.user.name : 'Membre') + '</b> <span style="font-size:11px;background:#e2e8f0;padding:2px 6px;border-radius:6px;">' + m.role + '</span>' }));
          if (isAdmin && m.userId !== g.creatorId) {
            const act = el('div', 'display:flex;gap:6px;');
            act.appendChild(el('button', 'background:#e0f2fe;color:#0369a1;border:none;padding:4px 8px;border-radius:6px;font-size:12px;cursor:pointer;', {
              textContent: m.role === 'ADMIN' ? 'Rétrograder' : 'Admin',
              onclick: async () => { await safeApi('/api/groups/' + g.id + '/members/' + m.userId + '/role', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN' }) }); window.openFbGroupDetail(g.id); }
            }));
            act.appendChild(el('button', 'background:#fee2e2;color:#b91c1c;border:none;padding:4px 8px;border-radius:6px;font-size:12px;cursor:pointer;', {
              textContent: 'Retirer',
              onclick: async () => { await safeApi('/api/groups/' + g.id + '/members/' + m.userId + '/role', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remove: true }) }); window.openFbGroupDetail(g.id); }
            }));
            r.appendChild(act);
          }
          mc.appendChild(r);
        });
        body.appendChild(mc);
      } else if (mode === 'settings' && isAdmin) {
        bSet.style.background = '#dcfce7'; bSet.style.color = '#15803d';
        const sc = el('div', 'background:#fff;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;');
        const nIn = el('input', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.name });
        const dIn = el('textarea', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.description || '' });
        const pSel = el('select', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { innerHTML: '<option value="PUBLIC">🌍 Groupe Public</option><option value="PRIVATE">🔒 Groupe Privé</option>' });
        pSel.value = g.privacy || 'PUBLIC';
        const cIn = el('input', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.coverImage || '', placeholder: 'URL photo de couverture' });
        sc.append(el('b', '', { textContent: '⚙️ Configuration du Groupe' }), nIn, dIn, pSel, cIn,
          el('button', 'background:#1877f2;color:#fff;border:none;padding:10px;border-radius:8px;font-weight:800;cursor:pointer;', {
            textContent: 'Enregistrer',
            onclick: async () => {
              const res = await safeApi('/api/groups/' + g.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nIn.value, description: dIn.value, privacy: pSel.value, coverImage: cIn.value }) });
              if (res.ok) { alert('✅ Paramètres enregistrés !'); window.openFbGroupDetail(g.id); }
            }
          })
        );
        if (g.creatorId === meId) {
          sc.appendChild(el('button', 'background:#fee2e2;color:#b91c1c;border:none;padding:9px;border-radius:8px;font-weight:700;cursor:pointer;', {
            textContent: '🗑️ Supprimer le groupe',
            onclick: async () => { if (confirm('Supprimer ce groupe ?')) { await safeApi('/api/groups/' + g.id, { method: 'DELETE' }); window.loadGroups(); } }
          }));
        }
        body.appendChild(sc);
      }
    }
    bFeed.onclick = () => renderSub('feed');
    bMem.onclick = () => renderSub('members');
    if (bSet) bSet.onclick = () => renderSub('settings');
    renderSub('feed');
  };
  window.openSupportModal = async function() {
    let m = document.getElementById('sahelSupportModal'); if (m) m.remove();
    m = el('div', 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(15,23,42,0.72);z-index:999999;display:flex;align-items:center;justify-content:center;padding:14px;', { id: 'sahelSupportModal' });
    const box = el('div', 'background:#fff;border-radius:16px;max-width:500px;width:100%;max-height:88vh;overflow-y:auto;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.35);');
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 style="margin:0;font-size:17px;">🎧 Service Support & Réclamations</h3><button onclick="document.getElementById('sahelSupportModal').remove()" style="border:none;background:#f1f5f9;border-radius:50%;width:30px;height:30px;cursor:pointer;font-weight:900;">✕</button></div>
      <select id="supCat" style="width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;"><option value="PAIEMENT_SPONSOR">💰 Paiement effectué mais publication non sponsorisée</option><option value="WALLET">🏦 Problème Portefeuille / Retrait FCFA</option><option value="BUG">🛠️ Bug technique ou sécurité</option></select>
      <input id="supSmsRef" placeholder="ID de transaction SMS (ex: PP261216.1945.A12345)" style="width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;" />
      <input id="supAmount" type="number" placeholder="Montant payé en FCFA (ex: 500)" style="width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:8px;" />
      <textarea id="supMsg" placeholder="Décrivez votre problème..." style="width:100%;padding:9px;border:1px solid #cbd5e1;border-radius:8px;min-height:70px;margin-bottom:8px;"></textarea>
      <button id="supSendBtn" style="width:100%;background:#16a34a;color:#fff;border:none;padding:10px;border-radius:8px;font-weight:800;cursor:pointer;">Envoyer au Support SAHELNET</button>
      <div id="supList" style="margin-top:12px;font-size:13px;"></div>`;
    m.appendChild(box); document.body.appendChild(m);
    document.getElementById('supSendBtn').onclick = async () => {
      const res = await safeApi('/api/support/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: document.getElementById('supCat').value, subject: document.getElementById('supCat').selectedOptions[0].text, smsRef: document.getElementById('supSmsRef').value, amountFcfa: document.getElementById('supAmount').value, message: document.getElementById('supMsg').value }) });
      const d = await res.json(); if (!res.ok) return alert(d.error || 'Erreur');
      alert('✅ Réclamation (' + d.ticket.id + ') envoyée au Support !'); window.openSupportModal();
    };
    const tr = await safeApi('/api/support/tickets');
    if (tr.ok) {
      const td = await tr.json();
      document.getElementById('supList').innerHTML = td.tickets.map(t => `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;margin-top:6px;"><b>${t.id}</b> (${t.status}) : ${t.message} ${td.isAdmin && t.status !== 'RESOLU' ? `<button onclick="fetch('/api/support/tickets/${t.id}/resolve',{method:'POST',headers:{Authorization:'Bearer '+localStorage.getItem('sahelnet_token')}}).then(()=>openSupportModal())" style="background:#16a34a;color:#fff;border:none;padding:3px 8px;border-radius:5px;font-size:11px;cursor:pointer;margin-left:6px;">Résoudre</button>` : ''}</div>`).join('');
    }
  };

  window.openReferralIdeasModal = async function() {
    let m = document.getElementById('sahelRefModal'); if (m) m.remove();
    const r = await safeApi('/api/referrals/me');
    const data = r.ok ? await r.json() : { code: 'SAHEL-1', earningsFcfa: 0 };
    const link = window.location.origin + '/?ref=' + data.code;
    m = el('div', 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(15,23,42,0.72);z-index:999999;display:flex;align-items:center;justify-content:center;padding:14px;', { id: 'sahelRefModal' });
    const box = el('div', 'background:#fff;border-radius:16px;max-width:500px;width:100%;max-height:88vh;overflow-y:auto;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.35);');
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 style="margin:0;font-size:17px;">🎁 Parrainage FCFA & Idées SAHELNET</h3><button onclick="document.getElementById('sahelRefModal').remove()" style="border:none;background:#f1f5f9;border-radius:50%;width:30px;height:30px;cursor:pointer;font-weight:900;">✕</button></div>
      <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:12px;margin-bottom:12px;"><b style="color:#15803d;">💰 +250 FCFA par ami invité !</b><div style="font-size:12px;margin-top:4px;">Solde : <b>${data.earningsFcfa} FCFA</b> • Code : <b>${data.code}</b></div><input readonly value="${link}" style="width:100%;padding:7px;border:1px solid #bbf7d0;border-radius:6px;margin-top:6px;font-size:12px;" /><button onclick="navigator.clipboard&&navigator.clipboard.writeText('${link}');alert('✅ Lien copié !')" style="margin-top:6px;width:100%;background:#16a34a;color:#fff;border:none;padding:8px;border-radius:8px;font-weight:700;cursor:pointer;">📋 Copier mon lien d'invitation</button></div>
      <div style="display:flex;gap:6px;margin-bottom:12px;"><input id="refCodeIn" placeholder="Entrer un code parrain (ex: SAHEL-1)" style="flex:1;padding:8px;border:1px solid #cbd5e1;border-radius:8px;" /><button id="refClaimBtn" style="background:#1877f2;color:#fff;border:none;padding:8px 12px;border-radius:8px;font-weight:700;cursor:pointer;">Valider</button></div>
      <textarea id="ideaDescIn" placeholder="💡 Proposer une idée pour améliorer SAHELNET..." style="width:100%;padding:8px;border:1px solid #cbd5e1;border-radius:8px;min-height:60px;margin-bottom:6px;"></textarea>
      <button id="ideaSendBtn" style="width:100%;background:#0f172a;color:#fff;border:none;padding:9px;border-radius:8px;font-weight:700;cursor:pointer;">Envoyer ma recommandation</button>`;
    m.appendChild(box); document.body.appendChild(m);
    document.getElementById('refClaimBtn').onclick = async () => {
      const res = await safeApi('/api/referrals/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: document.getElementById('refCodeIn').value }) });
      const d = await res.json(); alert(d.message || d.error); if (res.ok) window.openReferralIdeasModal();
    };
    document.getElementById('ideaSendBtn').onclick = async () => {
      const res = await safeApi('/api/ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ description: document.getElementById('ideaDescIn').value }) });
      if (!res.ok) return alert('Erreur'); alert('🙏 Merci ! Suggestion envoyée à SAHELNET.'); document.getElementById('ideaDescIn').value = '';
    };
  };

  const origSwitchTab = window.switchTab;
  window.switchTab = function(tab) {
    document.querySelectorAll('[id^="view-"]').forEach(v => {
      v.classList.add('hidden');
      v.style.display = 'none';
    });
    if (typeof origSwitchTab === 'function') {
      try { origSwitchTab(tab); } catch (e) {}
    }
    const target = document.getElementById('view-' + tab);
    if (target) {
      target.classList.remove('hidden');
      target.style.display = 'block';
    }
    if (tab === 'groups' && typeof window.loadGroups === 'function') {
      window.loadGroups();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  async function updateSupportBadge() {
    if (!localStorage.getItem('sahelnet_token')) return;
    try {
      const r = await safeApi('/api/support/tickets');
      if (!r.ok) return;
      const d = await r.json();
      const openCount = (d.tickets || []).filter(t => t.status !== 'RESOLU').length;
      const btn = document.getElementById('navSupportBtn');
      if (btn) {
        btn.innerHTML = '🎧 Support & Réclamations' + (openCount > 0 ? ' <span style="background:#ef4444;color:#fff;font-size:11px;padding:1px 7px;border-radius:99px;margin-left:auto;">' + openCount + '</span>' : '');
      }
    } catch (e) {}
  }

  function injectAllUi() {
    unlockComposer();
    if (!document.getElementById('navSupportBtn')) {
      const ecoItem = Array.from(document.querySelectorAll('.menu-item, .nav-item, div, a, button')).find(x => x.offsetParent !== null && x.children.length <= 3 && x.textContent && x.textContent.includes('Mode Éco Data') && x.textContent.length < 60);
      if (ecoItem && ecoItem.parentElement) {
        const p = ecoItem.parentElement;
        const sup = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#0f172a;margin-top:4px;position:relative;z-index:20;', { id: 'navSupportBtn', textContent: '🎧 Support & Réclamations' });
        sup.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); window.openSupportModal(); });
        const ref = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#15803d;position:relative;z-index:20;', { id: 'navReferralBtn', textContent: '🎁 Parrainage FCFA & Idées' });
        ref.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); window.openReferralIdeasModal(); });
        p.insertBefore(sup, ecoItem.nextSibling);
        p.insertBefore(ref, sup.nextSibling);
        updateSupportBadge();
      }
    }
    const gBox = document.getElementById('groupsContainer');
    if (gBox && gBox.textContent.includes('Chargement des groupes')) window.loadGroups();
  }

  injectAllUi();
  refreshRealOnlineContacts();
  setInterval(injectAllUi, 800);
  setInterval(() => { refreshRealOnlineContacts(); updateSupportBadge(); }, 25000);

  window.openFbPageDetail = async function(pageId) {
    const view = document.getElementById('view-pages');
    if (!view) return;
    if (typeof switchTab === 'function') switchTab('pages');
    Array.from(view.children).forEach(c => { c.style.display = 'none'; });
    let pane = document.getElementById('fbPageDetailPane');
    if (pane) pane.remove();
    pane = el('div', '', { id: 'fbPageDetailPane' });
    pane.innerHTML = '<div class="card" style="padding:20px;">Chargement de la vitrine...</div>';
    view.appendChild(pane);

    const r = await safeApi('/api/pages/' + pageId);
    if (!r.ok) { pane.innerHTML = '<div class="card">Vitrine introuvable.</div>'; return; }
    const p = await r.json();
    const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0;
    const isOwner = p.ownerId === meId;

    pane.innerHTML = '';
    pane.appendChild(el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;margin-bottom:12px;', {
      textContent: '← Retour aux vitrines',
      onclick: () => {
        pane.remove();
        Array.from(view.children).forEach(c => { c.style.display = ''; });
        if (typeof loadPages === 'function') loadPages();
      }
    }));

    const head = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:14px;');
    const coverDiv = el('div', 'height:175px;position:relative;background:' + (p.coverImage ? 'url("' + p.coverImage + '") center/cover' : 'linear-gradient(135deg,#0f172a,#1e3a8a)') + ';');
    if (isOwner) {
      const covBtn = el('label', 'position:absolute;bottom:10px;right:10px;background:rgba(15,23,42,0.82);color:#fff;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;', { textContent: '📷 Changer photo de couverture' });
      const covIn = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
      covIn.onchange = async () => {
        if (!covIn.files[0]) return;
        const fd = new FormData(); fd.append('media', covIn.files[0]); fd.append('content', 'Mise à jour couverture vitrine');
        const up = await safeApi('/api/posts', { method: 'POST', body: fd });
        if (up.ok) {
          const post = await up.json();
          let urls = []; try { urls = JSON.parse(post.mediaUrls || '[]'); } catch (e) {}
          if (urls[0]) {
            await safeApi('/api/pages/' + p.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ coverImage: urls[0] }) });
            window.openFbPageDetail(p.id);
          }
        }
      };
      covBtn.appendChild(covIn);
      coverDiv.appendChild(covBtn);
    }
    head.appendChild(coverDiv);

    const info = el('div', 'padding:16px 20px;');
    info.append(
      el('div', 'font-size:21px;font-weight:900;color:#0f172a;', { textContent: '🏪 ' + p.name }),
      el('div', 'font-size:13px;color:#475569;margin-top:4px;', { textContent: (p.category || 'Boutique SAHEL-PRO') + ' • ' + (p.country || 'AES') + ' • ' + ((p.followers && p.followers.length) || 0) + ' abonné(s)' }),
      el('div', 'font-size:14px;color:#1e293b;margin-top:8px;', { textContent: p.description || 'Bienvenue dans notre vitrine officielle SAHEL-PRO.' })
    );

    if (isOwner) {
      const editBox = el('div', 'margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;display:flex;flex-direction:column;gap:8px;');
      const nIn = el('input', 'padding:8px;border:1px solid #cbd5e1;border-radius:8px;', { value: p.name, placeholder: 'Nom de la vitrine' });
      const dIn = el('textarea', 'padding:8px;border:1px solid #cbd5e1;border-radius:8px;', { value: p.description || '', placeholder: 'Description / Catalogue...' });
      const cIn = el('input', 'padding:8px;border:1px solid #cbd5e1;border-radius:8px;', { value: p.coverImage || '', placeholder: 'Ou coller le lien URL de la couverture' });
      const saveB = el('button', 'background:#1877f2;color:#fff;border:none;padding:9px;border-radius:8px;font-weight:800;cursor:pointer;', {
        textContent: '💾 Enregistrer les modifications de la vitrine',
        onclick: async () => {
          const res = await safeApi('/api/pages/' + p.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nIn.value, description: dIn.value, coverImage: cIn.value }) });
          if (res.ok) { alert('✅ Vitrine mise à jour !'); window.openFbPageDetail(p.id); }
        }
      });
      editBox.append(el('b', 'font-size:13px;', { textContent: '⚙️ Personnaliser ma vitrine' }), nIn, dIn, cIn, saveB);
      info.appendChild(editBox);
    }
    head.appendChild(info);
    pane.appendChild(head);
  };

  function setupMobileBarAndPages() {
    // 1. Barre horizontale mobile pour accéder aux Vitrines, Marketplace, En ligne, Support, Parrainage
    if (window.innerWidth <= 900 && !document.getElementById('sahelMobileRibbon')) {
      const mainTarget = document.querySelector('#view-feed, main, .main-content');
      if (mainTarget && mainTarget.parentElement) {
        const ribbon = el('div', 'display:flex;gap:8px;overflow-x:auto;padding:8px 10px;background:#fff;border-bottom:1px solid #e2e8f0;margin-bottom:10px;position:sticky;top:54px;z-index:40;', { id: 'sahelMobileRibbon' });
        const items = [
          { label: '🏪 Vitrines', fn: () => window.switchTab('pages') },
          { label: '🛒 Marché FCFA', fn: () => window.filterCategory('MARKET') },
          { label: '🏛️ Groupes', fn: () => window.switchTab('groups') },
          { label: '🟢 En ligne', fn: async () => {
            const r = await safeApi('/api/presence/online');
            const list = r.ok ? await r.json() : [];
            if (!list.length) return alert('Aucun autre membre connecté en ce moment.');
            alert('🟢 Membres en ligne :\n' + list.map(u => '• ' + u.name).join('\n'));
          }},
          { label: '🎧 Support', fn: () => window.openSupportModal() },
          { label: '🎁 Parrainage', fn: () => window.openReferralIdeasModal() }
        ];
        items.forEach(it => {
          const b = el('button', 'white-space:nowrap;background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;padding:6px 12px;border-radius:99px;font-size:12px;font-weight:800;cursor:pointer;', { textContent: it.label });
          b.onclick = it.fn;
//           ribbon.appendChild(b);
        });
        mainTarget.parentElement.insertBefore(ribbon, mainTarget);
      }
    }
    // 2. Bouton "Ouvrir" sur chaque vitrine SAHEL-PRO
    const pView = document.getElementById('view-pages');
    if (pView) {
      pView.querySelectorAll('button').forEach(btn => {
        const t = (btn.textContent || '').trim();
        if ((t.includes('Suivre') || t.includes('Abonné')) && !btn.dataset.fbPageBound) {
          btn.dataset.fbPageBound = '1';
          const openB = el('button', 'background:#1877f2;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;margin-right:6px;', {
            textContent: 'Ouvrir',
            onclick: async (e) => {
              e.stopPropagation();
              const row = btn.closest('div[style*="flex"], div[style*="border"]') || btn.parentElement.parentElement;
              const list = await (await safeApi('/api/pages')).json();
              const found = list.find(x => row && row.textContent.includes(x.name));
              if (found) window.openFbPageDetail(found.id);
            }
          });
          btn.parentElement.insertBefore(openB, btn);
        }
      });
    }
  }
  setInterval(setupMobileBarAndPages, 900);

  const FB_BG_THEMES = [
    { id: '', label: 'Normal', css: '' },
    { id: 'linear-gradient(135deg,#15803d,#064e3b)', label: 'Vert Sahel', css: 'background:linear-gradient(135deg,#15803d,#064e3b);color:#fff;' },
    { id: 'linear-gradient(135deg,#1d4ed8,#1e3a8a)', label: 'Bleu Royal', css: 'background:linear-gradient(135deg,#1d4ed8,#1e3a8a);color:#fff;' },
    { id: 'linear-gradient(135deg,#dc2626,#eab308)', label: 'AES Or', css: 'background:linear-gradient(135deg,#dc2626,#eab308);color:#fff;' },
    { id: 'linear-gradient(135deg,#7c3aed,#db2777)', label: 'Violet', css: 'background:linear-gradient(135deg,#7c3aed,#db2777);color:#fff;' },
    { id: 'linear-gradient(135deg,#0f172a,#334155)', label: 'Nuit', css: 'background:linear-gradient(135deg,#0f172a,#334155);color:#fff;' }
  ];
  window.selectedPostBg = '';

  function setupFbColoredBackgrounds() {
    const inp = document.getElementById('postContent');
    if (inp && !document.getElementById('fbBgPicker')) {
      const bar = el('div', 'display:flex;align-items:center;gap:6px;margin:8px 0;flex-wrap:wrap;', { id: 'fbBgPicker' });
      bar.appendChild(el('span', 'font-size:12px;font-weight:700;color:#475569;', { textContent: '🎨 Fond :' }));
      FB_BG_THEMES.forEach(t => {
        const dot = el('button', 'width:24px;height:24px;border-radius:6px;border:2px solid #cbd5e1;cursor:pointer;' + (t.css || 'background:#fff;'), {
          type: 'button',
          title: t.label,
          onclick: () => {
            window.selectedPostBg = t.id;
            if (t.id) {
              inp.style.cssText += ';min-height:130px;text-align:center;font-size:20px;font-weight:800;display:flex;align-items:center;justify-content:center;border-radius:12px;' + t.css;
            } else {
              inp.style.background = ''; inp.style.color = ''; inp.style.minHeight = ''; inp.style.textAlign = ''; inp.style.fontSize = ''; inp.style.fontWeight = '';
            }
          }
        });
        bar.appendChild(dot);
      });
      inp.parentElement.insertBefore(bar, inp.nextSibling);

      // Intercepter fetch('/api/posts') pour joindre le marqueur de fond si choisi
      const origFetch = window.fetch;
      window.fetch = function(url, opts) {
        if (typeof url === 'string' && url === '/api/posts' && opts && opts.method === 'POST' && opts.body instanceof FormData && window.selectedPostBg) {
          const c = opts.body.get('content') || '';
          if (c && !c.startsWith('[BG:')) {
            opts.body.set('content', '[BG:' + window.selectedPostBg + ']' + c);
          }
          window.selectedPostBg = '';
          inp.style.background = ''; inp.style.color = ''; inp.style.minHeight = ''; inp.style.textAlign = ''; inp.style.fontSize = ''; inp.style.fontWeight = '';
        }
        return origFetch.apply(this, arguments);
      };
    }

    // Transformer les posts marques [BG:...] en belles cartes colorees facon Facebook
    document.querySelectorAll('.post-content, .post-text, p, div').forEach(node => {
      if (node.children.length === 0 && node.textContent && node.textContent.startsWith('[BG:')) {
        const m = node.textContent.match(/^\[BG:([^\]]+)\]([\s\S]*)$/);
        if (m) {
          node.textContent = m[2];
          node.style.cssText = 'background:' + m[1] + ';color:#fff;min-height:190px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:22px;font-weight:900;padding:24px;border-radius:12px;margin:10px 0;line-height:1.35;white-space:pre-wrap;';
        }
      }
    });
  }
  setInterval(setupFbColoredBackgrounds, 700);
})();

