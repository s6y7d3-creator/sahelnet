(function() {
  if (window.__sahelFriendsProLoaded) return;
  window.__sahelFriendsProLoaded = true;

  const css = document.createElement('style');
  css.textContent = `
    .sn-fr-wrap { display:flex; flex-direction:column; gap:14px; }
    .sn-fr-hero { background:linear-gradient(135deg,#0f766e,#15803d 55%,#ca8a04); color:#fff; border-radius:18px; padding:18px; box-shadow:0 8px 24px rgba(15,118,110,.22); }
    .sn-fr-search { width:100%; border:none; border-radius:12px; padding:11px 14px; font-size:14px; margin-top:12px; outline:none; background:#fff; color:#0f172a; }
    .sn-fr-tabs { display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; }
    .sn-fr-tab { flex:0 0 auto; border:1px solid #e2e8f0; background:#fff; color:#334155; font-weight:800; font-size:13px; padding:9px 14px; border-radius:999px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; }
    .sn-fr-tab.active { background:#0f766e; color:#fff; border-color:#0f766e; }
    .sn-fr-badge { background:rgba(15,23,42,.08); padding:2px 7px; border-radius:999px; font-size:11.5px; }
    .sn-fr-tab.active .sn-fr-badge { background:rgba(255,255,255,.22); color:#fff; }
    .sn-fr-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:12px; }
    .sn-fr-card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:14px; display:flex; align-items:center; gap:12px; box-shadow:0 2px 10px rgba(15,23,42,.04); cursor:pointer; }
    .sn-fr-av-box { position:relative; width:54px; height:54px; flex-shrink:0; }
    .sn-fr-av { width:54px; height:54px; border-radius:50%; object-fit:cover; background:linear-gradient(135deg,#0f766e,#16a34a); color:#fff; font-weight:900; font-size:20px; display:flex; align-items:center; justify-content:center; border:2px solid #fff; }
    .sn-fr-dot { position:absolute; bottom:2px; right:2px; width:13px; height:13px; border-radius:50%; border:2.5px solid #fff; background:#94a3b8; }
    .sn-fr-dot.on { background:#22c55e; }
    .sn-fr-info { flex:1; min-width:0; }
    .sn-fr-name { font-weight:800; font-size:15px; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sn-fr-sub { font-size:12px; color:#64748b; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .sn-fr-actions { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
    .sn-fr-btn { border:none; border-radius:10px; padding:7px 12px; font-size:12.5px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px; }
    .sn-fr-btn-primary { background:#0f766e; color:#fff; }
    .sn-fr-btn-green { background:#16a34a; color:#fff; }
    .sn-fr-btn-soft { background:#f1f5f9; color:#334155; }
    .sn-fr-btn-danger { background:#fee2e2; color:#dc2626; }
    .sn-pub-prof { background:#fff; border-radius:18px; overflow:hidden; border:1px solid #e2e8f0; margin-bottom:14px; }
    .sn-pub-cover { height:160px; background:linear-gradient(125deg,#0f766e,#16a34a 55%,#eab308); position:relative; background-size:cover; background-position:center; }
    .sn-pub-back { position:absolute; top:12px; left:12px; background:rgba(15,23,42,.72); color:#fff; border:none; border-radius:999px; padding:8px 14px; font-weight:800; font-size:13px; cursor:pointer; }
    .sn-pub-body{ padding:0 18px 18px; }
    .sn-pub-av-wrap { margin-top:-44px; display:flex; align-items:flex-end; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .sn-pub-av { width:88px; height:88px; border-radius:50%; object-fit:cover; border:4px solid #fff; background:#0f766e; color:#fff; font-size:32px; font-weight:900; display:flex; align-items:center; justify-content:center; }
    .sn-pub-pills { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
    .sn-pub-pill { background:#f8fafc; border:1px solid #e2e8f0; border-radius:999px; padding:5px 11px; font-size:12px; font-weight:700; color:#334155; }
  `;
  document.head.appendChild(css);

  let activeSubTab = 'ALL_FRIENDS', searchQuery = '', cachedUsers = [], viewingMemberId = null;

  function avHtml(u, cls) {
    if (u.avatar && !u.avatar.includes('icon-512.png')) return `<img src="${u.avatar}" class="${cls}" />`;
    return `<div class="${cls}">${(u.name || 'S').trim().charAt(0).toUpperCase()}</div>`;
  }

  function cardHtml(u) {
    let on = Boolean(u.isOnline);
    const st = on ? '<span style="color:#16a34a;font-weight:700;">● En ligne maintenant</span>' : (u.lastSeen ? '○ Vu à ' + new Date(u.lastSeen).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '○ Hors ligne');
    const sub = [u.city || u.location || u.country, u.bio].filter(Boolean).join(' • ') || 'Membre AES';
    let btns = '';
    if (u.relation === 'FRIENDS') btns = `<button class="sn-fr-btn sn-fr-btn-primary" onclick="event.stopPropagation();startChat(${u.id})">💬 Message</button><button class="sn-fr-btn sn-fr-btn-soft" onclick="event.stopPropagation();window.openMemberProfile(${u.id})">👤 Profil</button>`;
    else if (u.relation === 'RECEIVED') btns = `<button class="sn-fr-btn sn-fr-btn-green" onclick="event.stopPropagation();window.snFriendRespond(${u.requestId},'ACCEPTED')">✓ Accepter</button><button class="sn-fr-btn sn-fr-btn-danger" onclick="event.stopPropagation();window.snFriendRespond(${u.requestId},'REJECTED')">✕ Refuser</button>`;
    else if (u.relation === 'SENT') btns = `<span class="sn-fr-btn sn-fr-btn-soft">⏳ Demande envoyée</span><button class="sn-fr-btn sn-fr-btn-soft" onclick="event.stopPropagation();window.openMemberProfile(${u.id})">👤 Profil</button>`;
    else btns = `<button class="sn-fr-btn sn-fr-btn-primary" onclick="event.stopPropagation();window.snFriendAdd(${u.id})">➕ Ajouter</button><button class="sn-fr-btn sn-fr-btn-soft" onclick="event.stopPropagation();window.openMemberProfile(${u.id})">👤 Profil</button>`;
    return `<div class="sn-fr-card" onclick="window.openMemberProfile(${u.id})"><div class="sn-fr-av-box">${avHtml(u, 'sn-fr-av')}<span class="sn-fr-dot${on ? ' on' : ''}"></span></div><div class="sn-fr-info"><div class="sn-fr-name">${u.name || 'Membre'}</div><div class="sn-fr-sub">${st}</div><div class="sn-fr-sub">${sub}</div><div class="sn-fr-actions">${btns}</div></div></div>`;
  }
  function renderHub() {
    const view = document.getElementById('view-friends');
    if (!view || viewingMemberId) return;
    const friends = cachedUsers.filter(u => u.relation === 'FRIENDS');
    const online = friends.filter(u => u.isOnline);
    const rec = cachedUsers.filter(u => u.relation === 'RECEIVED');
    const sent = cachedUsers.filter(u => u.relation === 'SENT');
    const sug = cachedUsers.filter(u => u.relation === 'NONE');
    const q = searchQuery.toLowerCase().trim();
    const fil = a => !q ? a : a.filter(u => (u.name||'').toLowerCase().includes(q) || (u.bio||'').toLowerCase().includes(q) || (u.city||u.location||'').toLowerCase().includes(q));
    let body = '';
    if (activeSubTab === 'ONLINE') {
      const list = fil(online);
      body = list.length ? `<div class="sn-fr-grid">${list.map(cardHtml).join('')}</div>` : '<div class="card" style="text-align:center;padding:26px;color:#64748b;">😴 <strong>Aucun ami connecté pour le moment</strong></div>';
    } else if (activeSubTab === 'ALL_FRIENDS') {
      const list = fil([...friends].sort((a,b) => (b.isOnline?1:0)-(a.isOnline?1:0)));
      body = list.length ? `<div class="sn-fr-grid">${list.map(cardHtml).join('')}</div>` : '<div class="card" style="text-align:center;padding:26px;color:#64748b;">🤝 <strong>Aucun ami dans la liste</strong><br><button class="sn-fr-btn sn-fr-btn-primary" style="margin-top:10px;" onclick="window.setFriendsSubTab(\'SUGGESTIONS\')">✨ Voir les suggestions</button></div>';
    } else if (activeSubTab === 'INVITES') {
      const rList = fil(rec), sList = fil(sent);
      body = `<div class="card"><h4 style="margin:0 0 10px;">📩 Invitations reçues (${rList.length})</h4>${rList.length ? `<div class="sn-fr-grid">${rList.map(cardHtml).join('')}</div>` : '<p style="color:#64748b;margin:0;">Aucune invitation reçue.</p>'}</div><div class="card"><h4 style="margin:0 0 10px;">📤 Demandes envoyées (${sList.length})</h4>${sList.length ? `<div class="sn-fr-grid">${sList.map(cardHtml).join('')}</div>` : '<p style="color:#64748b;margin:0;">Aucune demande envoyée.</p>'}</div>`;
    } else {
      const list = fil(sug);
      body = list.length ? `<div class="sn-fr-grid">${list.map(cardHtml).join('')}</div>` : '<div class="card" style="text-align:center;padding:26px;color:#64748b;">Aucune suggestion disponible.</div>';
    }
    view.innerHTML = `<div class="sn-fr-wrap"><div class="sn-fr-hero"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><div><div style="font-size:19px;font-weight:900;">👥 Zoodo • Réseau & Amis AES</div><div style="font-size:12.5px;opacity:.92;">Touchez un membre pour voir son profil complet et ses publications</div></div><button class="sn-fr-btn" style="background:rgba(255,255,255,.22);color:#fff;" onclick="window.setFriendsSubTab('ONLINE')">🟢 ${online.length} en ligne</button></div><input type="search" class="sn-fr-search" placeholder="🔍 Rechercher un ami, un membre ou une ville..." value="${searchQuery.replace(/"/g, '&quot;')}" oninput="window.searchFriendsHub(this.value)" /></div><div class="sn-fr-tabs"><button class="sn-fr-tab${activeSubTab==='ALL_FRIENDS'?' active':''}" onclick="window.setFriendsSubTab('ALL_FRIENDS')">👥 Mes amis <span class="sn-fr-badge">${friends.length}</span></button><button class="sn-fr-tab${activeSubTab==='ONLINE'?' active':''}" onclick="window.setFriendsSubTab('ONLINE')">🟢 En ligne <span class="sn-fr-badge">${online.length}</span></button><button class="sn-fr-tab${activeSubTab==='SUGGESTIONS'?' active':''}" onclick="window.setFriendsSubTab('SUGGESTIONS')">✨ Suggestions <span class="sn-fr-badge">${sug.length}</span></button><button class="sn-fr-tab${activeSubTab==='INVITES'?' active':''}" onclick="window.setFriendsSubTab('INVITES')">📩 Invitations <span class="sn-fr-badge">${rec.length+sent.length}</span></button></div>${body}</div>`;
  }

  window.setFriendsSubTab = function(t) { viewingMemberId = null; activeSubTab = t; renderHub(); };
  window.searchFriendsHub = function(v) { searchQuery = v || ''; renderHub(); };
  window.snFriendAdd = async function(id) { const r = await api('/api/friends/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({receiverId:id})}); if(r.ok){await loadUsers(); if(viewingMemberId===id) window.openMemberProfile(id);} };
  window.snFriendRespond = async function(reqId, act) { const r = await api('/api/friends/respond',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:reqId,action:act})}); if(r.ok){await loadUsers(); if(viewingMemberId) window.openMemberProfile(viewingMemberId);} };
  window.openOnlineFriendsOnly = async function() { viewingMemberId = null; activeSubTab = 'ONLINE'; if(typeof switchTab==='function') switchTab('friends'); await loadUsers(); };

  window.openMemberProfile = async function(userId) {
    if (typeof currentUser !== 'undefined' && currentUser && Number(userId) === Number(currentUser.id)) { viewingMemberId = null; if(typeof switchTab==='function') switchTab('profile'); return; }
    viewingMemberId = Number(userId);
    if (typeof switchTab === 'function') switchTab('friends');
    const view = document.getElementById('view-friends');
    if (!view) return;
    view.innerHTML = '<div class="card" style="text-align:center;padding:30px;">⏳ Chargement du profil et des publications...</div>';
    const res = await api('/api/users/' + userId);
    if (!res.ok) { view.innerHTML = '<div class="card">Profil introuvable <button class="sn-fr-btn sn-fr-btn-soft" onclick="window.closeMemberProfile()">← Retour</button></div>'; return; }
    const u = await res.json();
    const relObj = cachedUsers.find(x => Number(x.id) === Number(u.id)) || {};
    const rel = relObj.relation || 'NONE';
    let on = Boolean(u.isOnline);
    const cov = u.coverImage ? `background-image:url('${u.coverImage}');` : '';
    let relBtn = `<button class="sn-fr-btn sn-fr-btn-primary" onclick="window.snFriendAdd(${u.id})">➕ Ajouter en ami</button>`;
    if (rel === 'FRIENDS') relBtn = '<span class="sn-fr-btn sn-fr-btn-soft">✓ Amis</span>';
    else if (rel === 'RECEIVED') relBtn = `<button class="sn-fr-btn sn-fr-btn-green" onclick="window.snFriendRespond(${relObj.requestId},'ACCEPTED')">✓ Accepter</button>`;
    else if (rel === 'SENT') relBtn = '<span class="sn-fr-btn sn-fr-btn-soft">⏳ Demande envoyée</span>';
    const cachedRef = cachedUsers.find(x => Number(x.id) === Number(u.id));
    on = Boolean(u.isOnline || (cachedRef && cachedRef.isOnline));
    const seenPostIds = new Set();
    const posts = (Array.isArray(u.posts) ? u.posts : []).filter(p => {
      if (!p || !p.id || seenPostIds.has(p.id)) return false;
      seenPostIds.add(p.id);
      return true;
    });
    const postsHtml = posts.length ? posts.map(p => {
      const m = p.mediaUrl || (p.mediaUrls && p.mediaUrls[0]) || '';
      const isVid = m && ((p.mediaType && p.mediaType.startsWith('video')) || m.includes('/video/') || /\.(mp4|webm|mov)(\?|$)/i.test(m));
      const mHtml = m ? (isVid ? `<video src="${m}" controls playsinline style="width:100%;max-height:380px;border-radius:12px;margin-top:10px;background:#000;"></video>` : `<img src="${m}" style="width:100%;max-height:420px;object-fit:cover;border-radius:12px;margin-top:10px;" />`) : '';
      const rawTxt = String(p.content || '');
      const bgMatch = rawTxt.match(/^\[SN_BG:([^\]]+)\]([\s\S]*)$/);
      const contentHtml = bgMatch
        ? `<div style="background:${bgMatch[1]};color:#fff;font-weight:800;font-size:19px;min-height:190px;padding:22px 18px;border-radius:12px;margin-top:10px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.4;white-space:pre-wrap;">${bgMatch[2].trim()}</div>`
        : (rawTxt ? `<div class="post-content" style="margin-top:8px;">${rawTxt}</div>` : '');
      return `<div class="card" style="margin-bottom:12px;"><div class="post-header">${avHtml(u,'avatar-sm')}<div><div class="post-author">${u.name}</div><div class="post-meta">${new Date(p.createdAt).toLocaleString()}</div></div></div>${contentHtml}${mHtml}<div style="margin-top:10px;padding-top:8px;border-top:1px solid #f1f5f9;font-size:13px;font-weight:700;color:#475569;">👍 ${p.likes?p.likes.length:0} J'aime • 💬 ${p.comments?p.comments.length:0} Commentaires</div></div>`;
    }).join('') : '<div class="card" style="text-align:center;padding:24px;color:#64748b;">📭 Aucune publication pour le moment.</div>';
    view.innerHTML = `<div class="sn-pub-prof"><div class="sn-pub-cover" style="${cov}"><button class="sn-pub-back" onclick="window.closeMemberProfile()">← Retour aux amis</button></div><div class="sn-pub-body"><div class="sn-pub-av-wrap">${avHtml(u,'sn-pub-av')}<div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="sn-fr-btn sn-fr-btn-primary" onclick="startChat(${u.id})">💬 Envoyer un message</button>${relBtn}</div></div><h2 style="margin:10px 0 2px;font-size:21px;font-weight:900;">${u.name}</h2><div style="font-size:13px;font-weight:700;color:${on?'#16a34a':'#64748b'};">${on?'● En ligne maintenant':'○ Hors ligne'}</div>${u.bio?`<p style="margin:8px 0 0;color:#334155;">${u.bio}</p>`:''}<div class="sn-pub-pills">${(u.city||u.location)?`<span class="sn-pub-pill">📍 ${u.city||u.location}</span>`:''}${u.work?`<span class="sn-pub-pill">💼 ${u.work}</span>`:''}<span class="sn-pub-pill">📝 ${posts.length} publication(s)</span></div></div></div><div style="margin:6px 0 10px;font-size:16px;font-weight:900;">📰 Publications de ${u.name}</div>${postsHtml}`;
  };

      window.addEventListener('click', function(e) {
    const item = e.target && e.target.closest ? e.target.closest('#onlineContactsList .contact-item, #onlineContactsList > div[data-uid]') : null;
    if (!item) return;
    const uid = Number(item.getAttribute('data-uid') || 0);
    if (!uid) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const msgBtn = document.querySelector('button[onclick*="messages"]');
    if (msgBtn) msgBtn.click();
    document.querySelectorAll('[id^="view-"]').forEach(v => { v.classList.add('hidden'); v.style.display = 'none'; });
    const vm = document.getElementById('view-messages');
    if (vm) { vm.classList.remove('hidden'); vm.style.display = 'block'; }
    setTimeout(() => {
      const mb = document.querySelector('button[title="Messages"], button[onclick*="messages"]'); if (mb) mb.click(); setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(uid); }, 90);
    }, 80);
  }, true);
    document.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest ? e.target.closest('[data-sn-chat]') : null;
    if (!btn) return;
    const uid = Number(btn.getAttribute('data-sn-chat') || 0);
    if (!uid) return;
    if (typeof window.startChat === 'function') {
      window.startChat(uid);
    } else if (typeof window.snOpenDirectChat === 'function') {
      window.snOpenDirectChat(uid);
    }
  });
    window.addEventListener('pointerdown', function(e) {
    const box = document.getElementById('onlineContactsList');
    if (!box || !box.contains(e.target)) return;
    const item = e.target.closest('[data-sn-chat], [data-uid], .contact-item, button, div');
    if (!item || item === box) return;
    let uid = Number(item.getAttribute('data-sn-chat') || item.getAttribute('data-uid') || 0);
    if (!uid) {
      const txt = (item.textContent || '').trim().toLowerCase();
      const pool = cachedUsers.length ? cachedUsers : (window._snChatUsersCache || []);
      const hit = pool.find(u => u && u.name && txt.includes(u.name.trim().toLowerCase()));
      if (hit) uid = Number(hit.id);
    }
    if (uid) {
      e.preventDefault();
      e.stopPropagation();
      const mb = document.querySelector('button[title="Messages"], button[onclick*="messages"]'); if (mb) mb.click(); setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(uid); }, 90);
    }
  }, true);
  window.snOpenDirectChat = function(uid) {
    const id = Number(uid);
    if (!id) return;
    document.querySelectorAll('[id^="view-"]').forEach(v => { v.classList.add('hidden'); v.style.display = 'none'; });
    const vm = document.getElementById('view-messages');
    if (vm) { vm.classList.remove('hidden'); vm.style.display = 'block'; }
    if (typeof window.switchTab === 'function') { try { window.switchTab('messages'); } catch {} }
    if (typeof window.startChat === 'function') { window.startChat(id); }
    else { setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(id); }, 120); }
  };
    function snSendPresencePing() {
    const tk = localStorage.getItem('sahelnet_token');
    if (tk && !document.hidden) {
      fetch('/api/presence/ping', { method: 'POST', headers: { 'Authorization': 'Bearer ' + tk } }).catch(() => {});
    }
  }
  snSendPresencePing();
  setInterval(snSendPresencePing, 15000);
  setInterval(() => {
    if (!document.hidden && typeof window.loadUsers === 'function') window.loadUsers();
  }, 6000);
  window.closeMemberProfile = function() { viewingMemberId = null; renderHub(); };
  window.loadUsers = async function() { const r = await api('/api/users'); if(!r.ok) return; cachedUsers = await r.json(); window._snChatUsersCache = cachedUsers; if(typeof window.renderSnChatUsersList==='function') window.renderSnChatUsersList(cachedUsers);
const oBox = document.getElementById('onlineContactsList');
if (oBox) {
  const onList = cachedUsers.filter(u => u && u.isOnline === true && u.relation === 'FRIENDS');
  const nextKey = onList.map(u => u.id + ':' + u.name).join('|') || 'EMPTY';
  if (oBox.dataset.lastKey !== nextKey) {
    oBox.dataset.lastKey = nextKey;
    oBox.innerHTML = onList.length === 0
      ? '<div style="font-size:12px;color:#64748b;padding:8px 4px;">Aucun ami en ligne pour le moment</div>'
      : onList.map(u => `<div class="contact-item" data-sn-chat="${u.id}" onclick="window.snOpenDirectChat(${u.id})" style="width:100%;cursor:pointer;border-radius:10px;padding:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;"><div style="display:flex;align-items:center;gap:10px;min-width:0;"><div class="contact-avatar-wrap"><img class="contact-avatar" src="${u.avatar || '/icon-512.png?v=6'}" /><span class="contact-dot"></span></div><span style="font-weight:700;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${u.name}</span></div><button type="button" onclick="event.stopPropagation();window.snOpenDirectChat(${u.id})" style="background:#dcfce7;color:#15803d;border:none;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:800;cursor:pointer;flex-shrink:0;">💬</button></div>`).join('');
  }
}
renderHub(); };
  document.addEventListener('click', function(e) { const el = e.target.closest('.post-author'); if(el && typeof allPosts !== 'undefined') { const name = el.textContent.split('•')[0].trim(); const f = allPosts.find(p => p.author && p.author.name === name); if(f && f.authorId) window.openMemberProfile(f.authorId); } });
  loadUsers = window.loadUsers;
  if (typeof token !== 'undefined' && token) { setTimeout(() => window.loadUsers(), 250); }
})();















  function snBindOnlineRows() {
    const box = document.getElementById('onlineContactsList');
    if (!box) return;
    const pool = (Array.isArray(cachedUsers) && cachedUsers.length) ? cachedUsers : (window._snChatUsersCache || []);
    box.querySelectorAll(':scope > div, .contact-item').forEach(row => {
      if (row.dataset.snBound) return;
      row.dataset.snBound = '1';
      row.style.cursor = 'pointer';
      row.onclick = async function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        let uid = Number(row.getAttribute('data-sn-chat') || row.getAttribute('data-uid') || 0);
        if (!uid) {
          const txt = (row.textContent || '').replace(/💬/g, '').trim().toLowerCase();
          let list = pool;
          if (!list.length && typeof api === 'function') {
            const r = await api('/api/users');
            if (r && r.ok) list = await r.json();
          }
          const hit = list.find(u => u && u.name && txt.includes(u.name.trim().toLowerCase()));
          if (hit) uid = Number(hit.id);
        }
        if (uid) {
          const mb = document.querySelector('button[title="Messages"], button[onclick*="messages"]');
          if (mb) mb.click();
          setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(uid); }, 80);
        }
      };
    });
  }
  setInterval(snBindOnlineRows, 1200);

  function snEnsureOnlineSidebarCard() {
    const aside = document.querySelector('.right-sidebar');
    if (!aside) return;
    let box = document.getElementById('onlineContactsList');
    if (!box) {
      const card = document.createElement('div');
      card.className = 'card';
      card.style.cssText = 'padding:14px;margin-bottom:14px;';
      card.innerHTML = '<div style="font-weight:800;font-size:15px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;"><span>🟢 Contacts en ligne</span></div><div id="onlineContactsList"></div>';
      aside.insertBefore(card, aside.firstChild);
      box = document.getElementById('onlineContactsList');
    } else if (box.parentElement) {
      box.parentElement.style.display = 'block';
    }
  }
  setInterval(snEnsureOnlineSidebarCard, 1200);
