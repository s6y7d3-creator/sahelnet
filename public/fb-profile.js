(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }

  function buildFacebookProfile() {
    const vp = document.getElementById('view-profile');
    if (!vp || document.getElementById('fbProfileCard')) return;
    const u = window.currentUser || {};
    const card = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.08);margin-bottom:16px;', { id: 'fbProfileCard' });
    const cover = el('div', 'height:210px;background:linear-gradient(135deg,#0f172a,#16a34a,#eab308);position:relative;background-size:cover;background-position:center;', { id: 'fbCoverBox' });
    if (u.coverImage) cover.style.backgroundImage = 'url(' + u.coverImage + ')';
    const covInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    covInp.onchange = function() {
      if (!this.files || !this.files[0]) return;
      const reader = new FileReader();
      reader.onload = function(ev) {
        const img = new Image();
        img.onload = async function() {
          const c = document.createElement('canvas');
          const maxW = 900, scale = Math.min(1, maxW / img.width);
          c.width = img.width * scale; c.height = img.height * scale;
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const dataUrl = c.toDataURL('image/jpeg', 0.78);
          cover.style.backgroundImage = 'url(' + dataUrl + ')';
          const r = await fetch('/api/profile/cover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') },
            body: JSON.stringify({ coverData: dataUrl })
          });
          if (r.ok) { alert('Photo de couverture enregistree !'); }
          else { alert('Erreur sauvegarde couverture'); }
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(this.files[0]);
    };
    cover.append(covInp, el('button', 'position:absolute;right:14px;bottom:14px;background:rgba(15,23,42,0.78);color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;', { textContent: 'Changer la couverture', onclick: () => covInp.click() }));
    const topInfo = el('div', 'padding:0 20px 16px;position:relative;');
    const avWrap = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:-48px;margin-bottom:12px;');
    const avLeft = el('div', 'display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;');
    const avBox = el('div', 'position:relative;width:112px;height:112px;');
    const avImg = el('img', 'width:112px;height:112px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.15);', { id: 'fbAvatarImg', src: u.avatar || '/icon-512.png?v=6' });
    const avInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    avInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('avatar', this.files[0]);
      const r = await fetch('/api/profile', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: fd });
      if (r.ok) { const d = await r.json(); if (d.avatar) { avImg.src = d.avatar; const n = document.getElementById('navAvatar'); if (n) n.src = d.avatar; } alert('Photo mise a jour !'); }
    };
    avBox.append(avImg, avInp, el('button', 'position:absolute;right:2px;bottom:2px;width:32px;height:32px;border-radius:50%;border:2px solid #fff;background:#16a34a;color:#fff;cursor:pointer;font-size:12px;', { textContent: '+', onclick: () => avInp.click() }));
    const nameBlock = el('div', 'padding-bottom:4px;');
    nameBlock.append(el('h2', 'margin:0;font-size:22px;font-weight:900;color:#0f172a;', { id: 'fbUserName', textContent: u.name || 'Membre SAHELNET' }), el('div', 'font-size:13px;color:#475569;margin-top:2px;', { id: 'fbUserBio', textContent: u.bio || 'Membre AES' }), el('div', 'font-size:12px;color:#16a34a;font-weight:700;margin-top:4px;', { id: 'fbUserMeta', textContent: (u.city || u.location || 'Burkina Faso - Mali - Niger') }));
    avLeft.append(avBox, nameBlock);
    const btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    btns.append(el('button', 'background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Passer en Direct', onclick: () => openGoLiveModal() }), el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:10px 14px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;', { textContent: 'Modifier profil', onclick: () => switchFbSubTab('about') }));
    avWrap.append(avLeft, btns);
    const tabs = el('div', 'display:flex;gap:6px;border-top:1px solid #e2e8f0;padding-top:10px;overflow-x:auto;');
    [{ id: 'posts', label: 'Publications' }, { id: 'about', label: 'A propos' }, { id: 'photos', label: 'Photos' }, { id: 'friends', label: 'Amis' }, { id: 'wallet', label: 'Portefeuille FCFA' }].forEach((tb, i) => {
      tabs.appendChild(el('button', 'border:none;background:' + (i === 0 ? '#dcfce7' : 'transparent') + ';color:' + (i === 0 ? '#15803d' : '#475569') + ';padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;', { id: 'fbTabBtn_' + tb.id, textContent: tb.label, onclick: () => switchFbSubTab(tb.id) }));
    });
    topInfo.append(avWrap, tabs); card.append(cover, topInfo);
    const subArea = el('div', '', { id: 'fbSubArea' });
    vp.insertBefore(subArea, vp.firstChild); vp.insertBefore(card, vp.firstChild);
    const oldCards = Array.from(vp.children).filter(c => c !== card && c !== subArea);
    const walletWrap = el('div', 'display:none;', { id: 'fbSec_wallet' });
    if (oldCards[0]) walletWrap.appendChild(oldCards[0]);
    if (oldCards[1]) oldCards[1].style.display = 'none';
    const aboutWrap = el('div', 'background:#fff;border-radius:14px;padding:18px;display:none;', { id: 'fbSec_about' });
    const grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;');
    grid.append(el('input', 'padding:10px;border:1px solid #cbd5e1;border-radius:8px;', { id: 'fbInName', placeholder: 'Nom complet' }), el('input', 'padding:10px;border:1px solid #cbd5e1;border-radius:8px;', { id: 'fbInCity', placeholder: 'Ville' }), el('input', 'padding:10px;border:1px solid #cbd5e1;border-radius:8px;', { id: 'fbInWork', placeholder: 'Travail' }), el('input', 'padding:10px;border:1px solid #cbd5e1;border-radius:8px;', { id: 'fbInEdu', placeholder: 'Etudes' }));
    const bioIn = el('input', 'width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px;box-sizing:border-box;', { id: 'fbInBio', placeholder: 'Biographie...' });
    const saveB = el('button', 'background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;', { textContent: 'Enregistrer' });
    saveB.onclick = async () => {
      const r = await fetch('/api/profile/details', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: JSON.stringify({ name: document.getElementById('fbInName').value, city: document.getElementById('fbInCity').value, work: document.getElementById('fbInWork').value, education: document.getElementById('fbInEdu').value, bio: document.getElementById('fbInBio').value }) });
      if (r.ok) { window.currentUser = Object.assign(window.currentUser || {}, await r.json()); refreshFbProfileData(); alert('Profil mis a jour !'); }
    };
    aboutWrap.append(el('h3', 'margin:0 0 12px;font-size:16px;', { textContent: 'Informations personnelles' }), grid, bioIn, saveB);
    subArea.append(el('div', '', { id: 'fbSec_posts' }), aboutWrap, el('div', 'display:none;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;', { id: 'fbSec_photos' }), el('div', 'display:none;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;', { id: 'fbSec_friends' }), walletWrap);
  }
  window.switchFbSubTab = function(tab) {
    ['posts', 'about', 'photos', 'friends', 'wallet'].forEach(t => {
      const sec = document.getElementById('fbSec_' + t), btn = document.getElementById('fbTabBtn_' + t);
      if (sec) sec.style.display = (t === tab) ? ((t === 'photos' || t === 'friends') ? 'grid' : 'block') : 'none';
      if (btn) { btn.style.background = (t === tab) ? '#dcfce7' : 'transparent'; btn.style.color = (t === tab) ? '#15803d' : '#475569'; }
    });
  };
  async function refreshFbProfileData() {
    buildFacebookProfile();
    try {
      const meR = await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (meR.ok) {
        const u = await meR.json(); window.currentUser = u;
        document.getElementById('fbUserName').textContent = u.name || '';
        document.getElementById('fbUserBio').textContent = u.bio || 'Membre SAHELNET AES';
        const parts = [u.city || u.location, u.work ? 'Travaille chez ' + u.work : '', u.education ? 'Etudes : ' + u.education : ''].filter(Boolean);
        document.getElementById('fbUserMeta').textContent = parts.join(' - ') || 'Burkina Faso - Mali - Niger';
        if (u.avatar) document.getElementById('fbAvatarImg').src = u.avatar;
        if (u.coverImage) document.getElementById('fbCoverBox').style.backgroundImage = 'url(' + u.coverImage + ')';
        document.getElementById('fbInName').value = u.name || ''; document.getElementById('fbInCity').value = u.city || u.location || '';
        document.getElementById('fbInWork').value = u.work || ''; document.getElementById('fbInEdu').value = u.education || ''; document.getElementById('fbInBio').value = u.bio || '';
      }
      const pR = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (pR.ok && window.currentUser) {
        const all = await pR.json(), mine = (Array.isArray(all) ? all : []).filter(p => p.authorId === window.currentUser.id);
        const pw = document.getElementById('fbSec_posts'); pw.innerHTML = '';
        if (!mine.length) pw.appendChild(el('div', 'background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune publication sur votre mur.' }));
        mine.forEach(p => {
          const card = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
          card.append(el('div', 'font-size:12px;color:#64748b;margin-bottom:6px;', { textContent: new Date(p.createdAt).toLocaleString() }), el('div', 'font-size:14px;margin-bottom:8px;', { textContent: p.content || '' }));
          if (p.mediaUrl && p.mediaType === 'IMAGE') card.appendChild(el('img', 'width:100%;max-height:320px;object-fit:cover;border-radius:10px;', { src: p.mediaUrl }));
          if (p.mediaUrl && p.mediaType === 'VIDEO') card.appendChild(el('video', 'width:100%;max-height:320px;border-radius:10px;', { controls: true, src: p.mediaUrl }));
          pw.appendChild(card);
        });
        const ph = document.getElementById('fbSec_photos'); ph.innerHTML = '';
        const imgs = mine.filter(p => p.mediaUrl && p.mediaType === 'IMAGE');
        if (!imgs.length) ph.appendChild(el('div', 'grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune photo publiee.' }));
        imgs.forEach(p => ph.appendChild(el('img', 'width:100%;height:130px;object-fit:cover;border-radius:10px;', { src: p.mediaUrl })));
      }
    } catch (e) {}
  }
  let liveStream = null, liveRecorder = null, liveChunks = [], activeLiveId = null, frameTimer = null, watchTimer = null;
  window.openGoLiveModal = function() {
    let m = document.getElementById('liveHostModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:#090d16;z-index:10005;display:flex;flex-direction:column;color:#fff;', { id: 'liveHostModal' });
      const top = el('div', 'padding:12px 16px;display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.7);');
      const left = el('div', 'display:flex;align-items:center;gap:8px;');
      left.append(el('span', 'background:#dc2626;padding:4px 10px;border-radius:6px;font-weight:800;font-size:12px;', { id: 'liveBadgeHost', textContent: 'PRET' }), el('span', 'font-size:13px;color:#cbd5e1;', { id: 'liveViewersHost', textContent: '0 spectateurs' }));
      top.append(left, el('button', 'background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;', { textContent: 'X', onclick: stopHostLive }));
      const mid = el('div', 'flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;');
      mid.append(el('video', 'width:100%;height:100%;object-fit:cover;', { id: 'liveHostVideo', autoplay: true, muted: true, playsInline: true }), el('div', 'position:absolute;left:12px;right:12px;bottom:85px;max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;font-size:13px;', { id: 'liveHostComments' }));
      const bot = el('div', 'padding:12px;background:#0f172a;display:flex;gap:8px;');
      bot.append(el('input', 'flex:1;padding:10px;border-radius:8px;border:none;', { id: 'liveTitleInput', placeholder: 'Titre du Direct AES...' }), el('button', 'background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:8px;font-weight:800;cursor:pointer;', { id: 'btnStartStopLive', textContent: 'Demarrer', onclick: toggleHostLive }));
      m.append(top, mid, bot); document.body.appendChild(m);
    }
    m.style.display = 'flex';
    navigator.mediaDevices.getUserMedia({ video: true, audio: true }).then(s => { liveStream = s; document.getElementById('liveHostVideo').srcObject = s; }).catch(() => alert('Autorisez la camera et le micro.'));
  };
  async function toggleHostLive() {
    const btn = document.getElementById('btnStartStopLive');
    if (activeLiveId) { await stopHostLive(); return; }
    const title = document.getElementById('liveTitleInput').value.trim() || 'En direct sur SAHELNET AES';
    const r = await fetch('/api/lives/start', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: JSON.stringify({ title }) });
    if (!r.ok) return;
    activeLiveId = (await r.json()).id; btn.textContent = 'Terminer'; btn.style.background = '#334155';
    document.getElementById('liveBadgeHost').textContent = 'EN DIRECT';
    if (liveStream) { liveChunks = []; try { liveRecorder = new MediaRecorder(liveStream); liveRecorder.ondataavailable = e => { if (e.data.size > 0) liveChunks.push(e.data); }; liveRecorder.start(2000); } catch (e) {} }
    const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360;
    const ctx = canvas.getContext('2d'), vid = document.getElementById('liveHostVideo');
    frameTimer = setInterval(async () => {
      if (!activeLiveId) return;
      ctx.drawImage(vid, 0, 0, 480, 360);
      const sr = await fetch('/api/lives/' + activeLiveId + '/frame', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: JSON.stringify({ frame: canvas.toDataURL('image/jpeg', 0.55) }) });
      if (sr.ok) { const info = await sr.json(); document.getElementById('liveViewersHost').textContent = info.viewers + ' spectateurs'; const box = document.getElementById('liveHostComments'); box.innerHTML = ''; (info.comments || []).forEach(c => box.appendChild(el('div', 'background:rgba(0,0,0,0.55);padding:4px 10px;border-radius:12px;width:fit-content;', { textContent: c.user + ': ' + c.text }))); }
    }, 1200);
  }
  async function stopHostLive() {
    clearInterval(frameTimer); const idToStop = activeLiveId; activeLiveId = null;
    if (liveRecorder && liveRecorder.state !== 'inactive') liveRecorder.stop();
    if (liveStream) { liveStream.getTracks().forEach(t => t.stop()); liveStream = null; }
    if (idToStop) { const fd = new FormData(); if (liveChunks.length) fd.append('replay', new Blob(liveChunks, { type: 'video/webm' }), 'direct_aes.webm'); await fetch('/api/lives/' + idToStop + '/stop', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: fd }).catch(() => {}); }
    const m = document.getElementById('liveHostModal'); if (m) m.style.display = 'none';
    const btn = document.getElementById('btnStartStopLive'); if (btn) { btn.textContent = 'Demarrer'; btn.style.background = '#dc2626'; }
  }
  window.watchLive = function(liveId) {
    let m = document.getElementById('liveWatchModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:#000;z-index:10006;display:flex;flex-direction:column;color:#fff;', { id: 'liveWatchModal' });
      const top = el('div', 'padding:12px 16px;display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,0.75);');
      const left = el('div', ''); left.append(el('span', 'background:#dc2626;padding:3px 8px;border-radius:6px;font-weight:800;font-size:11px;margin-right:8px;', { textContent: 'DIRECT' }), el('strong', '', { id: 'watchLiveTitle' }), el('span', 'font-size:12px;color:#cbd5e1;margin-left:6px;', { id: 'watchLiveViewers' }));
      top.append(left, el('button', 'background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;', { textContent: 'X', onclick: () => { clearInterval(watchTimer); m.style.display = 'none'; } }));
      const mid = el('div', 'flex:1;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;');
      mid.append(el('img', 'width:100%;height:100%;object-fit:contain;', { id: 'watchLiveImg' }), el('div', 'position:absolute;left:12px;right:12px;bottom:14px;max-height:160px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;font-size:13px;', { id: 'watchLiveComments' }));
      const bot = el('div', 'padding:12px;background:#0f172a;display:flex;gap:8px;');
      bot.append(el('input', 'flex:1;padding:10px;border-radius:8px;border:none;', { id: 'watchLiveInput', placeholder: 'Commenter...' }), el('button', 'background:#16a34a;color:#fff;border:none;padding:10px 16px;border-radius:8px;font-weight:700;cursor:pointer;', { id: 'btnSendLiveComm', textContent: 'Envoyer' }));
      m.append(top, mid, bot); document.body.appendChild(m);
    }
    m.style.display = 'flex';
    document.getElementById('btnSendLiveComm').onclick = async () => { const inp = document.getElementById('watchLiveInput'); if (!inp.value.trim()) return; await fetch('/api/lives/' + liveId + '/comment', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: JSON.stringify({ text: inp.value }) }); inp.value = ''; };
    clearInterval(watchTimer);
    watchTimer = setInterval(async () => {
      const r = await fetch('/api/lives/' + liveId + '/stream', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (!r.ok) { clearInterval(watchTimer); alert('Direct termine.'); m.style.display = 'none'; return; }
      const d = await r.json();
      document.getElementById('watchLiveTitle').textContent = d.host.name + ' - ' + d.title;
      document.getElementById('watchLiveViewers').textContent = '(' + d.viewers + ')';
      if (d.frame) document.getElementById('watchLiveImg').src = d.frame;
      const box = document.getElementById('watchLiveComments'); box.innerHTML = ''; (d.comments || []).forEach(c => box.appendChild(el('div', 'background:rgba(0,0,0,0.6);padding:4px 10px;border-radius:12px;width:fit-content;', { textContent: c.user + ': ' + c.text })));
    }, 1200);
  };
  async function pollActiveLives() {
    try {
      const r = await fetch('/api/lives', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (!r.ok) return;
      const list = await r.json(), feed = document.getElementById('view-feed');
      if (!feed) return;
      let banner = document.getElementById('activeLivesBanner');
      if (!list.length) { if (banner) banner.remove(); return; }
      if (!banner) { banner = el('div', 'background:#dc2626;color:#fff;padding:12px 14px;border-radius:12px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px;', { id: 'activeLivesBanner' }); feed.insertBefore(banner, feed.firstChild); }
      banner.innerHTML = '';
      list.forEach(l => {
        const row = el('div', 'display:flex;justify-content:space-between;align-items:center;gap:8px;');
        row.append(el('div', 'font-weight:700;', { textContent: 'EN DIRECT : ' + l.host.name + ' - ' + l.title }), el('button', 'background:#fff;color:#b91c1c;border:none;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;', { textContent: 'Regarder', onclick: () => watchLive(l.id) }));
        banner.appendChild(row);
      });
    } catch (e) {}
  }
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => { buildFacebookProfile(); refreshFbProfileData(); }, 700);
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') { window.switchTab = function(t) { origSwitch(t); if (t === 'profile') refreshFbProfileData(); }; }
    setInterval(pollActiveLives, 6000);

  function injectVisibleShortcuts() {
    const leftSide = document.querySelector('.left-sidebar');
    if (leftSide && !document.getElementById('navFbProfileBtn')) {
      const pBtn = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#0f172a;', {
        id: 'navFbProfileBtn',
        textContent: '👤 Mon Profil Facebook',
        onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); }
      });
      leftSide.insertBefore(pBtn, leftSide.children[1] || null);
    }
    const feed = document.getElementById('view-feed');
    if (feed && !document.getElementById('quickLiveBar')) {
      const bar = el('div', 'background:#fff;border-radius:12px;padding:10px 14px;margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;box-shadow:0 1px 4px rgba(0,0,0,0.06);', { id: 'quickLiveBar' });
      bar.append(
        el('button', 'flex:1;background:#fee2e2;color:#b91c1c;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: '🔴 Video en direct', onclick: () => openGoLiveModal() }),
        el('button', 'flex:1;background:#dcfce7;color:#15803d;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: '🎬 Reels AES', onclick: () => { if (typeof openReelsMode === 'function') openReelsModal(); } }),
        el('button', 'flex:1;background:#e0f2fe;color:#0369a1;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: '👤 Mon Profil', onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); } })
      );
      feed.insertBefore(bar, feed.firstChild);
    }
  }
  setTimeout(injectVisibleShortcuts, 900);

  async function syncRealUserAndFriends() {
    buildFacebookProfile();
    const navAv = document.getElementById('navAvatar');
    if (navAv && navAv.src && !navAv.src.includes('icon-512')) {
      const fbAv = document.getElementById('fbAvatarImg');
      if (fbAv) fbAv.src = navAv.src;
    }
    const tk = localStorage.getItem('sahelnet_token');
    if (!tk) return;
    try {
      const r = await fetch('/api/auth/me', { headers: { 'Authorization': 'Bearer ' + tk } });
      const r2 = r.ok ? r : await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (r2.ok) {
        const u = await r2.json();
        window.currentUser = u;
        if (document.getElementById('fbUserName')) document.getElementById('fbUserName').textContent = u.name || 'Membre SAHELNET';
        if (document.getElementById('fbUserBio')) document.getElementById('fbUserBio').textContent = u.bio || 'Membre de la communaute AES';
        const parts = [u.city || u.location, u.work ? 'Travaille chez ' + u.work : '', u.education ? 'Etudes : ' + u.education : ''].filter(Boolean);
        if (document.getElementById('fbUserMeta')) document.getElementById('fbUserMeta').textContent = parts.join(' - ') || 'Burkina Faso - Mali - Niger';
        if (u.avatar && document.getElementById('fbAvatarImg')) document.getElementById('fbAvatarImg').src = u.avatar;
        if (u.coverImage && document.getElementById('fbCoverBox')) document.getElementById('fbCoverBox').style.backgroundImage = 'url(' + u.coverImage + ')';
        if (document.getElementById('fbInName')) document.getElementById('fbInName').value = u.name || '';
        if (document.getElementById('fbInCity')) document.getElementById('fbInCity').value = u.city || u.location || '';
        if (document.getElementById('fbInWork')) document.getElementById('fbInWork').value = u.work || '';
        if (document.getElementById('fbInEdu')) document.getElementById('fbInEdu').value = u.education || '';
        if (document.getElementById('fbInBio')) document.getElementById('fbInBio').value = u.bio || '';
      }
      const fr = await fetch('/api/friends', { headers: { 'Authorization': 'Bearer ' + tk } });
      const fr2 = fr.ok ? fr : await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (fr2.ok) {
        const raw = await fr2.json();
        const list = Array.isArray(raw) ? raw : (raw.friends || raw.users || []);
        const box = document.getElementById('fbSec_friends');
        if (box) {
          box.innerHTML = '';
          const others = list.filter(x => !window.currentUser || x.id !== window.currentUser.id);
          if (!others.length) {
            box.appendChild(el('div', 'grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucun ami pour le moment. Allez dans Amis & Membres pour ajouter vos contacts AES !' }));
          }
          others.forEach(f => {
            const card = el('div', 'background:#fff;border-radius:12px;padding:12px;box-shadow:0 1px 4px rgba(0,0,0,0.06);display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;cursor:pointer;', { onclick: (ev) => { if (ev.target.tagName !== 'BUTTON') viewMemberFbProfile(f.id); } });
            card.append(
              el('img', 'width:64px;height:64px;border-radius:50%;object-fit:cover;background:#e2e8f0;', { src: f.avatar || '/icon-512.png?v=6' }),
              el('div', 'font-weight:800;font-size:13px;color:#0f172a;', { textContent: f.name || 'Membre AES' }),
              el('div', 'font-size:11px;color:#16a34a;', { textContent: f.city || f.country || 'AES' }),
              el('button', 'background:#dcfce7;color:#15803d;border:none;padding:6px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;width:100%;', {
                textContent: '💬 Message',
                onclick: () => { if (typeof startChat === 'function') startChat(f.id); else if (typeof switchTab === 'function') switchTab('friends'); }
              })
            );
            box.appendChild(card);
          });
        }
      }
    } catch (e) {}
  }
  setInterval(syncRealUserAndFriends, 4000);
  setTimeout(syncRealUserAndFriends, 500);


  });
})();
