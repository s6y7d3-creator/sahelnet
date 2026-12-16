(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }

  function buildFacebookProfile() {
    const vp = document.getElementById('view-profile');
    if (!vp || document.getElementById('fbProfileCard')) return;

    const u = window.currentUser || {};
    const card = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.08);margin-bottom:16px;', { id: 'fbProfileCard' });

    // 1. Photo de couverture
    const cover = el('div', 'height:210px;background:linear-gradient(135deg,#0f172a,#16a34a,#eab308);position:relative;background-size:cover;background-position:center;', { id: 'fbCoverBox' });
    if (u.coverImage) cover.style.backgroundImage = 'url(' + u.coverImage + ')';

    const covInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    covInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('cover', this.files[0]);
      const r = await fetch('/api/profile/cover', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: fd });
      if (r.ok) {
        const d = await r.json();
        if (d.coverImage) cover.style.backgroundImage = 'url(' + d.coverImage + ')';
        alert('Photo de couverture mise a jour !');
      }
    };
    const covBtn = el('button', 'position:absolute;right:14px;bottom:14px;background:rgba(15,23,42,0.78);color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;', {
      textContent: '📷 Changer la couverture',
      onclick: () => covInp.click()
    });
    cover.append(covInp, covBtn);

    // 2. Photo de profil ronde + Infos + Boutons d action
    const topInfo = el('div', 'padding:0 20px 16px;position:relative;');
    const avWrap = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:-48px;margin-bottom:12px;');
    const avLeft = el('div', 'display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;');

    const avBox = el('div', 'position:relative;width:112px;height:112px;');
    const avImg = el('img', 'width:112px;height:112px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.15);', {
      id: 'fbAvatarImg',
      src: u.avatar || '/icon-512.png?v=6'
    });
    const avInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    avInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('avatar', this.files[0]);
      const r = await fetch('/api/profile', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: fd });
      if (r.ok) {
        const d = await r.json();
        if (d.avatar) { avImg.src = d.avatar; const navAv = document.getElementById('navAvatar'); if (navAv) navAv.src = d.avatar; }
        alert('Photo de profil mise a jour !');
      }
    };
    const avCam = el('button', 'position:absolute;right:2px;bottom:2px;width:32px;height:32px;border-radius:50%;border:2px solid #fff;background:#16a34a;color:#fff;cursor:pointer;font-size:14px;', {
      textContent: '📷',
      onclick: () => avInp.click()
    });
    avBox.append(avImg, avInp, avCam);

    const nameBlock = el('div', 'padding-bottom:4px;');
    nameBlock.append(
      el('h2', 'margin:0;font-size:22px;font-weight:900;color:#0f172a;', { id: 'fbUserName', textContent: u.name || 'Membre SAHELNET' }),
      el('div', 'font-size:13px;color:#475569;margin-top:2px;', { id: 'fbUserBio', textContent: u.bio || 'Membre de la communaute AES' }),
      el('div', 'font-size:12px;color:#16a34a;font-weight:700;margin-top:4px;', { id: 'fbUserMeta', textContent: (u.city || u.location || 'Burkina Faso / Mali / Niger') })
    );
    avLeft.append(avBox, nameBlock);

    const btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    const liveBtn = el('button', 'background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 4px 12px rgba(220,38,38,0.35);', {
      textContent: '🔴 Passer en Direct',
      onclick: () => openGoLiveModal()
    });
    const editBtn = el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:10px 14px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;', {
      textContent: '✏️ Modifier profil',
      onclick: () => switchFbSubTab('about')
    });
    btns.append(liveBtn, editBtn);
    avWrap.append(avLeft, btns);

    // 3. Onglets Facebook
    const tabs = el('div', 'display:flex;gap:6px;border-top:1px solid #e2e8f0;padding-top:10px;overflow-x:auto;');
    [
      { id: 'posts', label: 'Publications' },
      { id: 'about', label: 'A propos & Infos' },
      { id: 'photos', label: 'Photos' },
      { id: 'wallet', label: 'Portefeuille FCFA' }
    ].forEach((tb, i) => {
      tabs.appendChild(el('button', 'border:none;background:' + (i === 0 ? '#dcfce7' : 'transparent') + ';color:' + (i === 0 ? '#15803d' : '#475569') + ';padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;', {
        id: 'fbTabBtn_' + tb.id,
        textContent: tb.label,
        onclick: () => switchFbSubTab(tb.id)
      }));
    });

    topInfo.append(avWrap, tabs);
    card.append(cover, topInfo);

    const subArea = el('div', '', { id: 'fbSubArea' });
    vp.insertBefore(subArea, vp.firstChild);
    vp.insertBefore(card, vp.firstChild);

    // Deplacer les cartes existantes (portefeuille + formulaire) dans des conteneurs propres
    const oldCards = Array.from(vp.children).filter(c => c !== card && c !== subArea);
    const walletWrap = el('div', 'display:none;', { id: 'fbSec_wallet' });
    if (oldCards[0]) walletWrap.appendChild(oldCards[0]);
    if (oldCards[1]) oldCards[1].style.display = 'none';

    const aboutWrap = el('div', 'background:#fff;border-radius:14px;padding:18px;box-shadow:0 2px 8px rgba(0,0,0,0.06);display:none;', { id: 'fbSec_about' });
    aboutWrap.innerHTML = '<h3 style="margin:0 0 12px;font-size:16px;">Informations personnelles (Profil Facebook)</h3>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;">' +
      '<input id="fbInName" placeholder="Nom complet" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
      '<input id="fbInCity" placeholder="Ville (ex: Bobo-Dioulasso, Bamako, Niamey)" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
      '<input id="fbInWork" placeholder="Travail / Entreprise" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
      '<input id="fbInEdu" placeholder="Etudes / Universite" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />' +
      '</div>' +
      '<input id="fbInBio" placeholder="Biographie..." style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px;box-sizing:border-box;" />' +
      '<button id="btnSaveFbInfo" style="background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;">Enregistrer mes informations</button>';

    const postsWrap = el('div', '', { id: 'fbSec_posts' });
    const photosWrap = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;display:none;', { id: 'fbSec_photos' });

    subArea.append(postsWrap, aboutWrap, photosWrap, walletWrap);

    document.getElementById('btnSaveFbInfo').onclick = async () => {
      const payload = {
        name: document.getElementById('fbInName').value,
        city: document.getElementById('fbInCity').value,
        work: document.getElementById('fbInWork').value,
        education: document.getElementById('fbInEdu').value,
        bio: document.getElementById('fbInBio').value
      };
      const r = await fetch('/api/profile/details', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        const up = await r.json();
        window.currentUser = Object.assign(window.currentUser || {}, up);
        refreshFbProfileData();
        alert('Profil mis a jour !');
      }
    };
  }
  window.switchFbSubTab = function(tab) {
    ['posts', 'about', 'photos', 'wallet'].forEach(t => {
      const sec = document.getElementById('fbSec_' + t);
      const btn = document.getElementById('fbTabBtn_' + t);
      if (sec) sec.style.display = (t === tab) ? (t === 'photos' ? 'grid' : 'block') : 'none';
      if (btn) {
        btn.style.background = (t === tab) ? '#dcfce7' : 'transparent';
        btn.style.color = (t === tab) ? '#15803d' : '#475569';
      }
    });
  };

  async function refreshFbProfileData() {
    buildFacebookProfile();
    try {
      const meR = await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      if (meR.ok) {
        const u = await meR.json();
        window.currentUser = u;
        document.getElementById('fbUserName').textContent = u.name || '';
        document.getElementById('fbUserBio').textContent = u.bio || 'Membre SAHELNET AES';
        const parts = [u.city || u.location, u.work ? 'Travaille chez ' + u.work : '', u.education ? 'Etudes : ' + u.education : ''].filter(Boolean);
        document.getElementById('fbUserMeta').textContent = parts.join(' - ') || 'Burkina Faso - Mali - Niger';
        if (u.avatar) document.getElementById('fbAvatarImg').src = u.avatar;
        if (u.coverImage) document.getElementById('fbCoverBox').style.backgroundImage = 'url(' + u.coverImage + ')';
        document.getElementById('fbInName').value = u.name || '';
        document.getElementById('fbInCity').value = u.city || u.location || '';
        document.getElementById('fbInWork').value = u.work || '';
        document.getElementById('fbInEdu').value = u.education || '';
        document.getElementById('fbInBio').value = u.bio || '';
      }
      const pR = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      if (pR.ok && window.currentUser) {
        const all = await pR.json();
        const mine = (Array.isArray(all) ? all : []).filter(p => p.authorId === window.currentUser.id);
        const pw = document.getElementById('fbSec_posts');
        pw.innerHTML = mine.length ? mine.map(p => '<div style="background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;box-shadow:0 1px 4px rgba(0,0,0,0.06);"><div style="font-size:12px;color:#64748b;margin-bottom:6px;">' + new Date(p.createdAt).toLocaleString() + '</div><div style="font-size:14px;margin-bottom:8px;">' + (p.content || '') + '</div>' + (p.mediaUrl && p.mediaType === 'IMAGE' ? '<img src="' + p.mediaUrl + '" style="width:100%;max-height:320px;object-fit:cover;border-radius:10px;" />' : '') + (p.mediaUrl && p.mediaType === 'VIDEO' ? '<video controls src="' + p.mediaUrl + '" style="width:100%;max-height:320px;border-radius:10px;"></video>' : '') + '</div>').join('') : '<div style="background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;">Aucune publication sur votre mur pour le moment.</div>';
        const ph = document.getElementById('fbSec_photos');
        const imgs = mine.filter(p => p.mediaUrl && p.mediaType === 'IMAGE');
        ph.innerHTML = imgs.length ? imgs.map(p => '<img src="' + p.mediaUrl + '" style="width:100%;height:130px;object-fit:cover;border-radius:10px;" />').join('') : '<div style="grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;">Aucune photo publiee.</div>';
      }
    } catch (e) {}
  }
    setInterval(pollActiveLives, 6000);
  });
})();