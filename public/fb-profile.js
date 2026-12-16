(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }
  function getTk() { return localStorage.getItem('sahelnet_token') || localStorage.getItem('token') || ''; }

  function buildFacebookProfile() {
    const vp = document.getElementById('view-profile');
    if (!vp || document.getElementById('fbProfileCard')) return;
    const u = window.currentUser || {};
    const card = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.08);margin-bottom:16px;', { id: 'fbProfileCard' });
    const cover = el('div', 'height:210px;background:linear-gradient(135deg,#0f172a,#16a34a,#eab308);position:relative;background-size:cover;background-position:center;', { id: 'fbCoverBox' });
    if (u.coverImage) cover.style.backgroundImage = 'url(' + u.coverImage + ')';

    // Label natif garanti 100% fonctionnel sur Windows & Android
    const covLbl = el('label', 'position:absolute;right:14px;bottom:14px;background:rgba(15,23,42,0.85);color:#fff;padding:9px 15px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;display:inline-block;z-index:5;', { textContent: 'Changer la couverture' });
    const covInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    covInp.onchange = function() {
      const file = this.files && this.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function(ev) {
        const img = new Image();
        img.onload = async function() {
          const c = document.createElement('canvas');
          const scale = Math.min(1, 900 / img.width);
          c.width = img.width * scale; c.height = img.height * scale;
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const dataUrl = c.toDataURL('image/jpeg', 0.78);
          cover.style.backgroundImage = 'url(' + dataUrl + ')';
          const r = await fetch('/api/profile/cover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() },
            body: JSON.stringify({ coverData: dataUrl })
          });
          if (r.ok) alert('Photo de couverture enregistree !');
          else alert('Erreur serveur : ' + r.status);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    };
    covLbl.appendChild(covInp);
    cover.appendChild(covLbl);

    const topInfo = el('div', 'padding:0 20px 16px;position:relative;');
    const avWrap = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:-48px;margin-bottom:12px;');
    const avLeft = el('div', 'display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;');
    const avBox = el('div', 'position:relative;width:112px;height:112px;');
    const avImg = el('img', 'width:112px;height:112px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;', { id: 'fbAvatarImg', src: u.avatar || '/icon-512.png?v=6' });
    const avLbl = el('label', 'position:absolute;right:2px;bottom:2px;width:32px;height:32px;border-radius:50%;border:2px solid #fff;background:#16a34a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;font-weight:900;', { textContent: '+' });
    const avInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    avInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('avatar', this.files[0]);
      const r = await fetch('/api/profile', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + getTk() }, body: fd });
      if (r.ok) { const d = await r.json(); if (d.avatar) { avImg.src = d.avatar; const n = document.getElementById('navAvatar'); if (n) n.src = d.avatar; } alert('Photo mise a jour !'); }
    };
    avLbl.appendChild(avInp);
    avBox.append(avImg, avLbl);

    const nameBlock = el('div', 'padding-bottom:4px;');
    nameBlock.append(
      el('h2', 'margin:0;font-size:22px;font-weight:900;color:#0f172a;', { id: 'fbUserName', textContent: u.name || 'Membre SAHELNET' }),
      el('div', 'font-size:13px;color:#475569;margin-top:2px;', { id: 'fbUserBio', textContent: u.bio || 'Membre AES' }),
      el('div', 'font-size:12px;color:#16a34a;font-weight:700;margin-top:4px;', { id: 'fbUserMeta', textContent: u.city || u.location || 'Burkina Faso - Mali - Niger' })
    );
    avLeft.append(avBox, nameBlock);

    const btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    btns.append(
      el('button', 'background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', { id: 'btnGoLiveProf', textContent: 'Passer en Direct', onclick: () => window.openGoLiveModal && window.openGoLiveModal() }),
      el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:10px 14px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;', { id: 'btnEditProf', textContent: 'Modifier profil', onclick: () => window.switchFbSubTab('about') })
    );
    avWrap.append(avLeft, btns);

    const tabs = el('div', 'display:flex;gap:6px;border-top:1px solid #e2e8f0;padding-top:10px;overflow-x:auto;');
    [{ id: 'posts', label: 'Publications' }, { id: 'about', label: 'A propos' }, { id: 'photos', label: 'Photos' }, { id: 'friends', label: 'Amis' }, { id: 'wallet', label: 'Portefeuille FCFA' }].forEach((tb, i) => {
      tabs.appendChild(el('button', 'border:none;background:' + (i === 0 ? '#dcfce7' : 'transparent') + ';color:' + (i === 0 ? '#15803d' : '#475569') + ';padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;', { id: 'fbTabBtn_' + tb.id, textContent: tb.label, onclick: () => window.switchFbSubTab(tb.id) }));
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
      const r = await fetch('/api/profile/details', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() }, body: JSON.stringify({ name: document.getElementById('fbInName').value, city: document.getElementById('fbInCity').value, work: document.getElementById('fbInWork').value, education: document.getElementById('fbInEdu').value, bio: document.getElementById('fbInBio').value }) });
      if (r.ok) { window.currentUser = Object.assign(window.currentUser || {}, await r.json()); loadProfileAll(); alert('Profil mis a jour !'); }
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

  window.viewMemberFbProfile = async function(userId) {
    if (!userId) return;
    if (window.currentUser && String(userId) === String(window.currentUser.id)) {
      if (typeof switchTab === 'function') switchTab('profile');
      return;
    }
    let m = document.getElementById('memberFbModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:rgba(15,23,42,0.8);z-index:10025;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'memberFbModal' });
      const box = el('div', 'background:#f8fafc;width:100%;max-width:600px;max-height:90vh;overflow-y:auto;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,0.35);', { id: 'memberFbBox' });
      m.appendChild(box); document.body.appendChild(m);
    }
    const box = document.getElementById('memberFbBox');
    box.innerHTML = '<div style="padding:30px;text-align:center;font-weight:700;">Chargement du profil...</div>';
    m.style.display = 'flex';
    try {
      const r = await fetch('/api/users/' + userId, { headers: { 'Authorization': 'Bearer ' + getTk() } });
      const data = await r.json();
      const u = data.user || data, posts = data.posts || [];
      box.innerHTML = '';
      const cov = el('div', 'height:175px;background:linear-gradient(135deg,#0f172a,#16a34a,#eab308);position:relative;background-size:cover;background-position:center;');
      if (u.coverImage) cov.style.backgroundImage = 'url(' + u.coverImage + ')';
      cov.appendChild(el('button', 'position:absolute;top:12px;right:12px;background:rgba(0,0,0,0.65);color:#fff;border:none;width:34px;height:34px;border-radius:50%;font-weight:800;cursor:pointer;', { textContent: 'X', onclick: () => { m.style.display = 'none'; } }));
      const head = el('div', 'padding:0 18px 16px;background:#fff;border-bottom:1px solid #e2e8f0;');
      const row = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:10px;margin-top:-44px;margin-bottom:8px;');
      const left = el('div', 'display:flex;align-items:flex-end;gap:12px;');
      left.append(
        el('img', 'width:94px;height:94px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;', { src: u.avatar || '/icon-512.png?v=6' }),
        el('div', '', { innerHTML: '<h3 style="margin:0;font-size:19px;font-weight:900;color:#0f172a;">' + (u.name || 'Membre AES') + '</h3><div style="font-size:12px;color:#16a34a;font-weight:700;">' + (u.city || u.location || u.country || 'AES') + '</div>' })
      );
      const msgBtn = el('button', 'background:#16a34a;color:#fff;border:none;padding:9px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', {
        textContent: 'Message', onclick: () => { m.style.display = 'none'; if (typeof startChat === 'function') startChat(u.id); }
      });
      row.append(left, msgBtn);
      head.append(row, el('div', 'font-size:13px;color:#475569;', { textContent: u.bio || 'Membre de la communaute SAHELNET AES' }));
      const body = el('div', 'padding:14px;');
      body.appendChild(el('div', 'font-weight:800;font-size:14px;margin-bottom:8px;color:#0f172a;', { textContent: 'Publications (' + posts.length + ')' }));
      if (!posts.length) body.appendChild(el('div', 'background:#fff;padding:16px;border-radius:10px;text-align:center;color:#64748b;font-size:13px;', { textContent: 'Aucune publication publique.' }));
      posts.forEach(p => {
        const pc = el('div', 'background:#fff;padding:12px;border-radius:10px;margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,0.05);');
        pc.append(el('div', 'font-size:13px;margin-bottom:6px;', { textContent: p.content || '' }));
        if (p.mediaUrl && p.mediaType === 'IMAGE') pc.appendChild(el('img', 'width:100%;max-height:240px;object-fit:cover;border-radius:8px;', { src: p.mediaUrl }));
        if (p.mediaUrl && p.mediaType === 'VIDEO') pc.appendChild(el('video', 'width:100%;max-height:240px;border-radius:8px;', { controls: true, src: p.mediaUrl }));
        body.appendChild(pc);
      });
      box.append(cov, head, body);
    } catch (e) { box.innerHTML = '<div style="padding:24px;text-align:center;">Impossible de charger ce profil.</div>'; }
  };
  async function loadProfileAll() {
    buildFacebookProfile();
    const tk = getTk();
    if (!tk) return;
    try {
      const r = await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (r.ok) {
        const u = await r.json(); window.currentUser = u;
        if (document.getElementById('fbUserName')) document.getElementById('fbUserName').textContent = u.name || '';
        if (document.getElementById('fbUserBio')) document.getElementById('fbUserBio').textContent = u.bio || 'Membre SAHELNET AES';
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
      const pR = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (pR.ok && window.currentUser) {
        const all = await pR.json(), mine = (Array.isArray(all) ? all : []).filter(p => String(p.authorId || (p.author && p.author.id)) === String(window.currentUser.id));
        const pw = document.getElementById('fbSec_posts');
        if (pw) {
          pw.innerHTML = '';
          if (!mine.length) pw.appendChild(el('div', 'background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune publication sur votre mur.' }));
          mine.forEach(p => {
            const c = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
            c.append(el('div', 'font-size:12px;color:#64748b;margin-bottom:6px;', { textContent: new Date(p.createdAt).toLocaleString() }), el('div', 'font-size:14px;margin-bottom:8px;', { textContent: p.content || '' }));
            if (p.mediaUrl && p.mediaType === 'IMAGE') c.appendChild(el('img', 'width:100%;max-height:320px;object-fit:cover;border-radius:10px;', { src: p.mediaUrl }));
            if (p.mediaUrl && p.mediaType === 'VIDEO') c.appendChild(el('video', 'width:100%;max-height:320px;border-radius:10px;', { controls: true, src: p.mediaUrl }));
            pw.appendChild(c);
          });
        }
        const ph = document.getElementById('fbSec_photos');
        if (ph) {
          ph.innerHTML = '';
          const urls = [];
          if (window.currentUser && window.currentUser.avatar && !window.currentUser.avatar.includes('icon-512')) urls.push(window.currentUser.avatar);
          if (window.currentUser && window.currentUser.coverImage) urls.push(window.currentUser.coverImage);
          mine.forEach(p => {
            const u = p.mediaUrl || p.imageUrl || p.image;
            if (u && (p.mediaType === 'IMAGE' || ['.jpg','.jpeg','.png','.gif','.webp'].some(ext => u.toLowerCase().includes(ext)) || u.startsWith('data:image') || u.includes('/image/upload/'))) {
              if (!urls.includes(u)) urls.push(u);
            }
          });
          if (!urls.length) {
            ph.appendChild(el('div', 'grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune photo publiee.' }));
          } else {
            urls.forEach(src => {
              const im = el('img', 'width:100%;height:140px;object-fit:cover;border-radius:10px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,0.08);', {
                src: src,
                onclick: () => window.open(src, '_blank')
              });
              ph.appendChild(im);
            });
          }
        }
      }
      let fr = await fetch('/api/friends', { headers: { 'Authorization': 'Bearer ' + tk } }); if (!fr.ok) fr = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (fr.ok) {
        const rawFr = await fr.json(), list = (Array.isArray(rawFr) ? rawFr : (rawFr.users || [])).filter(u => !window.currentUser || String(u.id) !== String(window.currentUser.id)), box = document.getElementById('fbSec_friends');
        if (box) {
          box.innerHTML = '';
          if (!list.length) box.appendChild(el('div', 'grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucun membre trouve.' }));
          list.forEach(f => {
            const card = el('div', 'background:#fff;border-radius:12px;padding:12px;box-shadow:0 1px 4px rgba(0,0,0,0.06);display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;cursor:pointer;', {
              onclick: (ev) => { if (ev.target.tagName !== 'BUTTON') window.viewMemberFbProfile(f.id); }
            });
            card.append(
              el('img', 'width:64px;height:64px;border-radius:50%;object-fit:cover;background:#e2e8f0;', { src: f.avatar || '/icon-512.png?v=6' }),
              el('div', 'font-weight:800;font-size:13px;color:#0f172a;text-decoration:underline;', { textContent: f.name || 'Membre AES' }),
              el('div', 'font-size:11px;color:#16a34a;', { textContent: f.country || 'AES' }),
              el('button', 'background:#dcfce7;color:#15803d;border:none;padding:6px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;width:100%;', {
                textContent: 'Message', onclick: () => { if (typeof startChat === 'function') startChat(f.id); }
              })
            );
            box.appendChild(card);
          });
        }
      }
    } catch (e) {}
  }

  function injectShortcuts() {
    const leftSide = document.querySelector('.left-sidebar');
    if (leftSide && !document.getElementById('navFbProfileBtn')) {
      const pBtn = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#0f172a;', {
        id: 'navFbProfileBtn', textContent: 'Mon Profil Facebook',
        onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); loadProfileAll(); }
      });
      leftSide.insertBefore(pBtn, leftSide.children[1] || null);
    }
    const feed = document.getElementById('view-feed');
    if (feed && !document.getElementById('quickLiveBar')) {
      const bar = el('div', 'background:#fff;border-radius:12px;padding:10px 14px;margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;box-shadow:0 1px 4px rgba(0,0,0,0.06);', { id: 'quickLiveBar' });
      bar.append(
        el('button', 'flex:1;background:#fee2e2;color:#b91c1c;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Video en direct', onclick: () => window.openGoLiveModal && window.openGoLiveModal() }),
        el('button', 'flex:1;background:#dcfce7;color:#15803d;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Reels AES', onclick: () => window.openReelsMode && window.openReelsMode() }),
        el('button', 'flex:1;background:#e0f2fe;color:#0369a1;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Mon Profil', onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); loadProfileAll(); } })
      );
      feed.insertBefore(bar, feed.firstChild);
    }
  }


  window.openGoLiveModal = async function() {
    let m = document.getElementById('liveHostModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:rgba(15,23,42,0.88);z-index:10030;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'liveHostModal' });
      const box = el('div', 'background:#0f172a;color:#fff;width:100%;max-width:520px;border-radius:16px;padding:18px;box-shadow:0 12px 35px rgba(0,0,0,0.4);');
      const vid = el('video', 'width:100%;height:270px;background:#000;border-radius:12px;object-fit:cover;margin-bottom:10px;', { id: 'livePreviewVid', autoplay: true, muted: true, playsInline: true });
      const titleIn = el('input', 'width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:10px;box-sizing:border-box;', { id: 'liveTitleInput', placeholder: 'Titre du direct (ex: Actualite AES en direct...)' });
      const row = el('div', 'display:flex;gap:8px;');
      const startB = el('button', 'flex:1;background:#dc2626;color:#fff;border:none;padding:11px;border-radius:10px;font-weight:800;cursor:pointer;', { id: 'btnStartLive', textContent: 'Demarrer le Direct' });
      const closeB = el('button', 'background:#334155;color:#fff;border:none;padding:11px 16px;border-radius:10px;font-weight:700;cursor:pointer;', { textContent: 'Fermer' });
      row.append(startB, closeB);
      box.append(el('div', 'font-weight:900;font-size:17px;margin-bottom:10px;', { textContent: 'Direct Video SAHELNET AES' }), vid, titleIn, row);
      m.appendChild(box);
      document.body.appendChild(m);

      let stream = null, liveId = null, timer = null;
      closeB.onclick = async () => {
        if (timer) clearInterval(timer);
        if (liveId) { await fetch('/api/lives/' + liveId + '/stop', { method: 'POST', headers: { 'Authorization': 'Bearer ' + getTk() } }).catch(() => {}); liveId = null; }
        if (stream) stream.getTracks().forEach(t => t.stop());
        m.style.display = 'none';
      };
      startB.onclick = async () => {
        if (liveId) { closeB.onclick(); return; }
        const r = await fetch('/api/lives/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() },
          body: JSON.stringify({ title: titleIn.value || 'Direct SAHELNET AES' })
        });
        if (!r.ok) { alert('Erreur demarrage direct'); return; }
        const d = await r.json(); liveId = d.id;
        startB.textContent = 'EN DIRECT (Arreter)';
        const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360;
        const ctx = canvas.getContext('2d');
        timer = setInterval(() => {
          if (!liveId) return;
          ctx.drawImage(vid, 0, 0, 480, 360);
          fetch('/api/lives/' + liveId + '/frame', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() },
            body: JSON.stringify({ frame: canvas.toDataURL('image/jpeg', 0.5) })
          }).catch(() => {});
        }, 1200);
      };
      m._openCam = async () => {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          vid.srcObject = stream;
        } catch (e) { alert('Autorisez la camera et le micro pour passer en direct.'); }
      };
    }
    m.style.display = 'flex';
    if (m._openCam) m._openCam();
  };

  document.addEventListener('DOMContentLoaded', () => {
    injectShortcuts();
    loadProfileAll();
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') {
      window.switchTab = function(t) { origSwitch(t); if (t === 'profile') loadProfileAll(); };
    }
  });
})();