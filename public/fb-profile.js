(function() {
    function appendPostBody(parent, rawText, compact) {
    const str = String(rawText || '');
    const m = str.match(/^\[SN_BG:([^\]]+)\]([\s\S]*)$/);
    if (m) {
      const bg = m[1];
      const txt = m[2].trim();
      parent.appendChild(el('div', 'background:' + bg + ';color:#fff;font-weight:800;font-size:' + (compact ? '16px' : '20px') + ';min-height:' + (compact ? '140px' : '210px') + ';padding:22px 18px;border-radius:12px;margin-bottom:10px;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.4;white-space:pre-wrap;text-shadow:0 1px 3px rgba(0,0,0,0.35);', { textContent: txt }));
    } else if (str) {
      parent.appendChild(el('div', 'font-size:' + (compact ? '13px' : '14px') + ';color:#1e293b;margin-bottom:10px;line-height:1.5;white-space:pre-wrap;', { textContent: str }));
    }
  }
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }
  function getTk() { return localStorage.getItem('sahelnet_token') || localStorage.getItem('token') || ''; }

  function buildFacebookProfile() {
    const vp = document.getElementById('view-profile');
    if (!vp || document.getElementById('fbProfileCard')) return;
    const u = window.currentUser || {};

    const card = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.08);margin-bottom:14px;', { id: 'fbProfileCard' });
    const cover = el('div', 'height:230px;background:linear-gradient(135deg,#0f172a,#16a34a,#eab308);position:relative;background-size:cover;background-position:center;', { id: 'fbCoverBox' });
    if (u.coverImage) cover.style.backgroundImage = 'url(' + u.coverImage + ')';

    const covLbl = el('label', 'position:absolute;right:14px;bottom:14px;background:rgba(15,23,42,0.85);color:#fff;padding:9px 15px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;z-index:5;', { textContent: 'Changer la couverture' });
    const covInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    covInp.onchange = function() {
      const file = this.files && this.files[0]; if (!file) return;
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
          const r = await fetch('/api/profile/cover', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() }, body: JSON.stringify({ coverData: dataUrl }) });
          if (r.ok) alert('Photo de couverture enregistree !');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    };
    covLbl.appendChild(covInp); cover.appendChild(covLbl);

    const topInfo = el('div', 'padding:0 20px 14px;position:relative;');
    const avWrap = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:-52px;margin-bottom:12px;');
    const avLeft = el('div', 'display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;');
    const avBox = el('div', 'position:relative;width:120px;height:120px;');
    const avImg = el('img', 'width:120px;height:120px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.15);', { id: 'fbAvatarImg', src: u.avatar || '/icon-512.png?v=6' });
    const avLbl = el('label', 'position:absolute;right:4px;bottom:4px;width:34px;height:34px;border-radius:50%;border:2px solid #fff;background:#16a34a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;font-weight:900;', { textContent: '+' });
    const avInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    avInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('avatar', this.files[0]);
      const r = await fetch('/api/profile', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + getTk() }, body: fd });
      if (r.ok) { const d = await r.json(); if (d.avatar) { avImg.src = d.avatar; const n = document.getElementById('navAvatar'); if (n) n.src = d.avatar; } alert('Photo mise a jour !'); }
    };
    avLbl.appendChild(avInp); avBox.append(avImg, avLbl);

    const nameBlock = el('div', 'padding-bottom:4px;');
    nameBlock.append(
      el('h2', 'margin:0;font-size:24px;font-weight:900;color:#0f172a;', { id: 'fbUserName', textContent: u.name || 'Membre SAHELNET' }),
      el('div', 'font-size:13px;color:#64748b;font-weight:700;margin-top:2px;', { id: 'fbFriendsCount', textContent: 'Communaute AES (Burkina - Mali - Niger)' }),
      el('div', 'font-size:13px;color:#334155;margin-top:3px;', { id: 'fbUserBio', textContent: u.bio || '' })
    );
    avLeft.append(avBox, nameBlock);
    const btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    btns.append(
      el('button', 'background:#dc2626;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Passer en Direct', onclick: () => window.openGoLiveModal && window.openGoLiveModal() }),
      el('button', 'background:#16a34a;color:#fff;border:none;padding:10px 15px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: '+ Ajouter a la story', onclick: () => { if (typeof switchTab === 'function') switchTab('feed'); } }),
      el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:10px 15px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;', { textContent: 'Modifier profil', onclick: () => window.switchFbSubTab('about') })
    );
    avWrap.append(avLeft, btns);

    const tabs = el('div', 'display:flex;gap:6px;border-top:1px solid #e2e8f0;padding-top:10px;overflow-x:auto;');
    [{ id: 'posts', label: 'Publications' }, { id: 'about', label: 'À propos' }, { id: 'photos', label: 'Photos' }, { id: 'friends', label: 'Amis' }, { id: 'wallet', label: 'Portefeuille FCFA' }].forEach((tb, i) => {
      tabs.appendChild(el('button', 'border:none;background:' + (i === 0 ? '#dcfce7' : 'transparent') + ';color:' + (i === 0 ? '#15803d' : '#475569') + ';padding:9px 15px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;', { id: 'fbTabBtn_' + tb.id, textContent: tb.label, onclick: () => window.switchFbSubTab(tb.id) }));
    });
    topInfo.append(avWrap, tabs); card.append(cover, topInfo);

    const subArea = el('div', '', { id: 'fbSubArea' });
    vp.insertBefore(subArea, vp.firstChild); vp.insertBefore(card, vp.firstChild);
    const oldCards = Array.from(vp.children).filter(c => c !== card && c !== subArea);
    const walletWrap = el('div', 'display:none;', { id: 'fbSec_wallet' });
    if (oldCards[0]) walletWrap.appendChild(oldCards[0]);
    if (oldCards[1]) oldCards[1].style.display = 'none';

    const postsLayout = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;align-items:start;', { id: 'fbSec_posts' });
    const leftCol = el('div', 'display:flex;flex-direction:column;gap:12px;');
    const introCard = el('div', 'background:#fff;border-radius:14px;padding:16px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
    introCard.append(
      el('h3', 'margin:0 0 10px;font-size:17px;font-weight:900;color:#0f172a;', { textContent: 'Intro' }),
      el('div', 'text-align:center;font-size:14px;color:#334155;padding-bottom:10px;border-bottom:1px solid #f1f5f9;margin-bottom:10px;', { id: 'fbIntroBio', textContent: 'Membre fier de la Confederation AES' }),
      el('div', 'display:flex;flex-direction:column;gap:8px;font-size:13px;color:#1e293b;', { id: 'fbIntroList' }),
      el('button', 'width:100%;margin-top:12px;background:#f1f5f9;color:#0f172a;border:none;padding:9px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;', { textContent: 'Modifier les infos', onclick: () => window.switchFbSubTab('about') })
    );
    const miniPhotos = el('div', 'background:#fff;border-radius:14px;padding:16px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
    miniPhotos.append(
      el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;', { innerHTML: '<strong style="font-size:16px;">Photos</strong><span style="color:#16a34a;font-size:13px;font-weight:700;cursor:pointer;" onclick="switchFbSubTab(\'photos\')">Toutes les photos</span>' }),
      el('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;', { id: 'fbMiniPhotosGrid' })
    );
    const miniFriends = el('div', 'background:#fff;border-radius:14px;padding:16px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
    miniFriends.append(
      el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;', { innerHTML: '<strong style="font-size:16px;">Amis</strong><span style="color:#16a34a;font-size:13px;font-weight:700;cursor:pointer;" onclick="switchFbSubTab(\'friends\')">Voir tous les amis</span>' }),
      el('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;', { id: 'fbMiniFriendsGrid' })
    );
    leftCol.append(introCard, miniPhotos, miniFriends);

    const rightCol = el('div', 'display:flex;flex-direction:column;gap:12px;');
    const composer = el('div', 'background:#fff;border-radius:14px;padding:14px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
    const compTop = el('div', 'display:flex;gap:10px;align-items:center;margin-bottom:10px;');
    const compAv = el('img', 'width:40px;height:40px;border-radius:50%;object-fit:cover;', { id: 'fbCompAvatar', src: u.avatar || '/icon-512.png?v=6' });
    const compIn = el('input', 'flex:1;background:#f1f5f9;border:none;padding:10px 14px;border-radius:20px;font-size:14px;outline:none;', { id: 'fbWallInput', placeholder: 'Exprimez-vous sur votre mur...' });
    const compBtn = el('button', 'background:#16a34a;color:#fff;border:none;padding:9px 16px;border-radius:20px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Publier' });
    compBtn.onclick = async () => {
      const txt = compIn.value.trim(); if (!txt) return;
      const fd = new FormData(); fd.append('content', txt);
      const r = await fetch('/api/posts', { method: 'POST', headers: { 'Authorization': 'Bearer ' + getTk() }, body: fd });
      if (r.ok) { compIn.value = ''; loadProfileAll(); }
    };
    const wallFile = el('input', 'display:none;', { type: 'file', accept: 'image/*,video/*', id: 'fbWallFile' });
    const wallLbl = el('label', 'background:#f1f5f9;color:#15803d;padding:8px 12px;border-radius:20px;font-weight:700;font-size:12px;cursor:pointer;white-space:nowrap;', { textContent: 'Photo/Video' });
    wallLbl.appendChild(wallFile);
    compBtn.onclick = async () => {
      const txt = compIn.value.trim(), f = wallFile.files && wallFile.files[0];
      if (!txt && !f) return;
      const fd = new FormData();
      if (txt) { fd.append('content', txt); fd.append('body', txt); }
      if (f) fd.append('media', f);
      const r = await fetch('/api/posts', { method: 'POST', headers: { 'Authorization': 'Bearer ' + getTk() }, body: fd });
      if (r.ok) { compIn.value = ''; wallFile.value = ''; loadProfileAll(); }
    };
    compTop.append(compAv, compIn, wallLbl, compBtn);
    composer.appendChild(compTop);
    const wallPosts = el('div', '', { id: 'fbWallPostsList' });
    rightCol.append(composer, wallPosts);
    postsLayout.append(leftCol, rightCol);
    const aboutWrap = el('div', 'background:#fff;border-radius:14px;box-shadow:0 1px 4px rgba(0,0,0,0.06);display:none;overflow:hidden;', { id: 'fbSec_about' });
    const aboutGrid = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));');
    const aboutNav = el('div', 'border-right:1px solid #e2e8f0;padding:14px;background:#f8fafc;display:flex;flex-direction:column;gap:4px;');
    aboutNav.appendChild(el('h3', 'margin:0 0 10px;font-size:18px;font-weight:900;color:#0f172a;', { textContent: 'À propos' }));
    const aboutCats = [
      { id: 'overview', label: 'Vue d\'ensemble' },
      { id: 'work', label: 'Emploi et études' },
      { id: 'places', label: 'Lieux de résidence' },
      { id: 'contact', label: 'Coordonnées et infos générales' },
      { id: 'family', label: 'Famille et relations' },
      { id: 'details', label: 'Détails sur vous' }
    ];
    aboutCats.forEach((c, idx) => {
      aboutNav.appendChild(el('button', 'text-align:left;border:none;background:' + (idx === 0 ? '#dcfce7' : 'transparent') + ';color:' + (idx === 0 ? '#15803d' : '#334155') + ';padding:10px 12px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;', {
        id: 'abNav_' + c.id, textContent: c.label,
        onclick: () => {
          aboutCats.forEach(x => {
            const p = document.getElementById('abPane_' + x.id), b = document.getElementById('abNav_' + x.id);
            if (p) p.style.display = (x.id === c.id) ? 'block' : 'none';
            if (b) { b.style.background = (x.id === c.id) ? '#dcfce7' : 'transparent'; b.style.color = (x.id === c.id) ? '#15803d' : '#334155'; }
          });
        }
      }));
    });

    const aboutBody = el('div', 'padding:18px;');
    const inpSt = 'width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:10px;box-sizing:border-box;font-size:13px;';
    const lblSt = 'font-size:12px;font-weight:800;color:#475569;margin-bottom:4px;display:block;';

    const pOverview = el('div', '', { id: 'abPane_overview' });
    pOverview.append(
      el('div', 'font-weight:800;font-size:15px;margin-bottom:12px;color:#0f172a;', { textContent: 'Résumé de votre profil SAHELNET' }),
      el('div', 'font-size:13px;color:#334155;line-height:1.8;', { id: 'abOverviewSummary', textContent: 'Remplissez vos rubriques a gauche pour completer votre profil.' })
    );

    const pWork = el('div', 'display:none;', { id: 'abPane_work' });
    pWork.append(
      el('label', lblSt, { textContent: 'Emploi / Entreprise actuelle' }), el('input', inpSt, { id: 'fbInWork', placeholder: 'Ex: Entrepreneur, Ingenieur, Commercant...' }),
      el('label', lblSt, { textContent: 'Poste / Fonction' }), el('input', inpSt, { id: 'fbInRole', placeholder: 'Ex: Fondateur, Directeur, Etudiant...' }),
      el('label', lblSt, { textContent: 'Universite / Grande ecole / Lycee' }), el('input', inpSt, { id: 'fbInEdu', placeholder: 'Ex: Universite Nazi Boni, Ouaga I...' })
    );

    const pPlaces = el('div', 'display:none;', { id: 'abPane_places' });
    pPlaces.append(
      el('label', lblSt, { textContent: 'Ville actuelle' }), el('input', inpSt, { id: 'fbInCity', placeholder: 'Ex: Bobo-Dioulasso, Ouagadougou, Bamako, Niamey...' }),
      el('label', lblSt, { textContent: 'Ville d origine' }), el('input', inpSt, { id: 'fbInHometown', placeholder: 'Votre ville ou village natal' }),
      el('label', lblSt, { textContent: 'Pays AES' }), el('input', inpSt, { id: 'fbInCountry', placeholder: 'Burkina Faso / Mali / Niger' })
    );

    const pContact = el('div', 'display:none;', { id: 'abPane_contact' });
    pContact.append(
      el('label', lblSt, { textContent: 'Nom complet affiche' }), el('input', inpSt, { id: 'fbInName', placeholder: 'Votre nom complet' }),
      el('label', lblSt, { textContent: 'Telephone / WhatsApp' }), el('input', inpSt, { id: 'fbInPhone', placeholder: '+226 ... / +223 ... / +227 ...' }),
      el('label', lblSt, { textContent: 'Site web ou lien social' }), el('input', inpSt, { id: 'fbInWebsite', placeholder: 'https://...' }),
      el('label', lblSt, { textContent: 'Genre & Langues parlees' }), el('input', inpSt, { id: 'fbInLangs', placeholder: 'Ex: Homme / Femme - Francais, Dioula, Moore, Bambara, Haoussa' })
    );

    const pFamily = el('div', 'display:none;', { id: 'abPane_family' });
    const relSel = el('select', inpSt, { id: 'fbInRelation' });
    ['', 'Celibataire', 'En couple', 'Fiance(e)', 'Marie(e)', 'C est complique'].forEach(v => {
      const o = document.createElement('option'); o.value = v; o.textContent = v || '-- Choisir votre situation amoureuse --'; relSel.appendChild(o);
    });
    pFamily.append(
      el('label', lblSt, { textContent: 'Situation amoureuse' }), relSel,
      el('label', lblSt, { textContent: 'Membres de la famille / Proches' }), el('input', inpSt, { id: 'fbInFamily', placeholder: 'Ex: Freres, soeurs, cousins sur SAHELNET...' })
    );

    const pDetails = el('div', 'display:none;', { id: 'abPane_details' });
    pDetails.append(
      el('label', lblSt, { textContent: 'Biographie (A propos de vous)' }), el('textarea', inpSt + 'min-height:70px;', { id: 'fbInBio', placeholder: 'Decrivez-vous en quelques mots...' }),
      el('label', lblSt, { textContent: 'Surnom / Nom d usage' }), el('input', inpSt, { id: 'fbInNickname', placeholder: 'Votre surnom' }),
      el('label', lblSt, { textContent: 'Citation favorite' }), el('input', inpSt, { id: 'fbInQuote', placeholder: 'Votre devise ou proverbe africain favori' })
    );

    const saveAllBtn = el('button', 'background:#16a34a;color:#fff;border:none;padding:11px 22px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;margin-top:6px;', { textContent: 'Enregistrer toutes mes informations' });
    saveAllBtn.onclick = async () => {
      const extra = {
        role: document.getElementById('fbInRole').value, hometown: document.getElementById('fbInHometown').value,
        country: document.getElementById('fbInCountry').value, phone: document.getElementById('fbInPhone').value,
        website: document.getElementById('fbInWebsite').value, langs: document.getElementById('fbInLangs').value,
        relation: document.getElementById('fbInRelation').value, family: document.getElementById('fbInFamily').value,
        nickname: document.getElementById('fbInNickname').value, quote: document.getElementById('fbInQuote').value
      };
      localStorage.setItem('sahelnet_about_extra', JSON.stringify(extra));
      const r = await fetch('/api/profile/details', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() },
        body: JSON.stringify({
          name: document.getElementById('fbInName').value, city: document.getElementById('fbInCity').value,
          work: document.getElementById('fbInWork').value, education: document.getElementById('fbInEdu').value,
          bio: document.getElementById('fbInBio').value
        })
      });
      if (r.ok) { loadProfileAll(); alert('Toutes vos informations A propos sont enregistrees !'); }
    };

    aboutBody.append(pOverview, pWork, pPlaces, pContact, pFamily, pDetails, saveAllBtn);
    aboutGrid.append(aboutNav, aboutBody);
    aboutWrap.appendChild(aboutGrid);
    subArea.append(postsLayout, aboutWrap, el('div', 'display:none;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;', { id: 'fbSec_photos' }), el('div', 'display:none;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;', { id: 'fbSec_friends' }), walletWrap);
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
    if (window.currentUser && String(userId) === String(window.currentUser.id)) { if (typeof switchTab === 'function') switchTab('profile'); return; }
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
      const data = await r.json(), u = data.user || data, posts = data.posts || [];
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
      row.append(left, el('button', 'background:#16a34a;color:#fff;border:none;padding:9px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Message', onclick: () => { m.style.display = 'none'; if (typeof startChat === 'function') startChat(u.id); } }));
      head.append(row, el('div', 'font-size:13px;color:#475569;', { textContent: u.bio || 'Membre de la communaute SAHELNET AES' }));
      const body = el('div', 'padding:14px;');
      body.appendChild(el('div', 'font-weight:800;font-size:14px;margin-bottom:8px;color:#0f172a;', { textContent: 'Publications (' + posts.length + ')' }));
      posts.forEach(p => {
        const pc = el('div', 'background:#fff;padding:12px;border-radius:10px;margin-bottom:8px;box-shadow:0 1px 3px rgba(0,0,0,0.05);');
        appendPostBody(pc, p.content, true);
        if (p.mediaUrl && p.mediaType === 'IMAGE') pc.appendChild(el('img', 'width:100%;max-height:240px;object-fit:cover;border-radius:8px;', { src: p.mediaUrl }));
        if (p.mediaUrl && p.mediaType === 'VIDEO') pc.appendChild(el('video', 'width:100%;max-height:240px;border-radius:8px;', { controls: true, src: p.mediaUrl }));
        body.appendChild(pc);
      });
      box.append(cov, head, body);
    } catch (e) { box.innerHTML = '<div style="padding:24px;text-align:center;">Impossible de charger ce profil.</div>'; }
  };
  async function loadProfileAll() {
    buildFacebookProfile();
    const tk = getTk(); if (!tk) return;
    let extra = {}; try { extra = JSON.parse(localStorage.getItem('sahelnet_about_extra') || '{}'); } catch (e) {}
    try {
      const r = await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (r.ok) {
        const u = await r.json(); window.currentUser = u;
        if (document.getElementById('fbUserName')) document.getElementById('fbUserName').textContent = u.name || '';
        if (document.getElementById('fbUserBio')) document.getElementById('fbUserBio').textContent = u.bio || '';
        if (document.getElementById('fbIntroBio')) document.getElementById('fbIntroBio').textContent = u.bio || 'Membre fier de la Confederation AES';
        if (u.avatar) {
          if (document.getElementById('fbAvatarImg')) document.getElementById('fbAvatarImg').src = u.avatar;
          if (document.getElementById('fbCompAvatar')) document.getElementById('fbCompAvatar').src = u.avatar;
        }
        if (u.coverImage && document.getElementById('fbCoverBox')) document.getElementById('fbCoverBox').style.backgroundImage = 'url(' + u.coverImage + ')';
        const setV = (id, val) => { const n = document.getElementById(id); if (n) n.value = val || ''; };
        setV('fbInName', u.name); setV('fbInCity', u.city || u.location); setV('fbInWork', u.work); setV('fbInEdu', u.education); setV('fbInBio', u.bio);
        setV('fbInRole', extra.role); setV('fbInHometown', extra.hometown); setV('fbInCountry', extra.country); setV('fbInPhone', extra.phone);
        setV('fbInWebsite', extra.website); setV('fbInLangs', extra.langs); setV('fbInRelation', extra.relation); setV('fbInFamily', extra.family);
        setV('fbInNickname', extra.nickname); setV('fbInQuote', extra.quote);

        const introItems = [
          u.work ? 'Travaille chez ' + u.work + (extra.role ? ' (' + extra.role + ')' : '') : '',
          u.education ? 'A étudié à ' + u.education : '',
          (u.city || u.location) ? 'Habite à ' + (u.city || u.location) : '',
          extra.hometown ? 'Originaire de ' + extra.hometown : '',
          extra.relation ? 'Situation : ' + extra.relation : '',
          extra.phone ? 'Contact : ' + extra.phone : '',
          'Membre SAHELNET AES'
        ].filter(Boolean);
        const iList = document.getElementById('fbIntroList');
        if (iList) iList.innerHTML = introItems.map(t => '<div>• ' + t + '</div>').join('');
        const ov = document.getElementById('abOverviewSummary');
        if (ov) ov.innerHTML = introItems.map(t => '<div style="padding:6px 0;border-bottom:1px solid #f1f5f9;">• ' + t + '</div>').join('');
      }

      const pR = await fetch('/api/posts', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (pR.ok && window.currentUser) {
        const all = await pR.json(), mine = (Array.isArray(all) ? all : []).filter(p => String(p.authorId || (p.author && p.author.id)) === String(window.currentUser.id));
        const pw = document.getElementById('fbWallPostsList');
        if (pw) {
          pw.innerHTML = '';
          if (!mine.length) pw.appendChild(el('div', 'background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune publication sur votre mur.' }));
          mine.forEach(p => {
            const c = el('div', 'background:#fff;border-radius:14px;padding:15px;margin-bottom:12px;box-shadow:0 1px 4px rgba(0,0,0,0.06);');
            const pHead = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;');
            const pLeft = el('div', 'display:flex;align-items:center;gap:10px;');
            pLeft.append(
              el('img', 'width:40px;height:40px;border-radius:50%;object-fit:cover;', { src: window.currentUser.avatar || '/icon-512.png?v=6' }),
              el('div', '', { innerHTML: '<div style="font-weight:800;font-size:14px;color:#0f172a;">' + (window.currentUser.name || 'Membre AES') + '</div><div style="font-size:11px;color:#64748b;">' + new Date(p.createdAt).toLocaleString() + (p.country ? ' • ' + p.country : '') + '</div>' })
            );
            pHead.appendChild(pLeft);
            c.appendChild(pHead);

            if (p.content) {
              appendPostBody(c, p.content, false);
            }

            let medias = [];
            if (Array.isArray(p.mediaUrls)) medias = p.mediaUrls.filter(Boolean);
            else if (typeof p.mediaUrls === 'string' && p.mediaUrls.trim()) {
              try { const parsed = JSON.parse(p.mediaUrls); if (Array.isArray(parsed)) medias = parsed.filter(Boolean); } catch (e) { medias = p.mediaUrls.split(',').map(s => s.trim()).filter(Boolean); }
            }
            if (p.mediaUrl && !medias.includes(p.mediaUrl)) medias.unshift(p.mediaUrl);

            if (medias.length) {
              const mGrid = el('div', medias.length > 1 ? 'display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-bottom:8px;' : 'margin-bottom:8px;');
              medias.forEach(u => {
                const isVid = String(p.mediaType || '').toUpperCase().includes('VIDEO') || u.includes('/video/') || ['.mp4','.webm','.mov','.ogg'].some(ext => u.toLowerCase().includes(ext));
                if (isVid) {
                  const vidWrap = el('div', 'background:#000;border-radius:10px;overflow:hidden;');
                  const vidSrc = (typeof ecoData !== 'undefined' && ecoData && u.includes('/upload/')) ? u.replace('/upload/', '/upload/q_auto:eco,w_854/') : u;
                  const vidEl = el('video', 'width:100%;max-height:520px;display:block;', { className: 'post-media', controls: true, playsInline: true, src: vidSrc, onplay: () => { if (typeof regView === 'function') regView(p.id); } });
                  const bar = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#0f172a;color:#fff;font-size:12px;');
                  const vcSpan = el('span', '', { id: 'vc-' + p.id, textContent: String.fromCodePoint(0x1F441) + String.fromCharCode(0xFE0F) + ' ' + (p.viewsCount || 0) + ' vues' });
                  const wBtn = el('button', 'background:#1877f2;color:#fff;border:none;padding:5px 12px;border-radius:6px;font-weight:700;cursor:pointer;', {
                    type: 'button',
                    textContent: String.fromCodePoint(0x1F3AC) + ' Mode Watch (Plein ' + String.fromCharCode(0x00E9) + 'cran & Qualit' + String.fromCharCode(0x00E9) + ')',
                    onclick: () => { if (typeof openWatchModal === 'function') openWatchModal(p.id, u, (p.author && p.author.name) || 'Membre', (p.content || '').replace(/[\r\n]+/g, ' '), p.authorId, p.viewsCount || 0); }
                  });
                  bar.append(vcSpan, wBtn);
                  vidWrap.append(vidEl, bar);
                  mGrid.appendChild(vidWrap);
                } else {
                  mGrid.appendChild(el('img', 'width:100%;' + (medias.length > 1 ? 'height:190px;' : 'max-height:380px;') + 'object-fit:cover;border-radius:10px;cursor:pointer;', { src: u, onclick: () => window.open(u, '_blank') }));
                }
              });
              c.appendChild(mGrid);
            }

            const likesCount = Array.isArray(p.likes) ? p.likes.length : (p._count && p._count.likes ? p._count.likes : 0);
            const comsCount = Array.isArray(p.comments) ? p.comments.length : (p._count && p._count.comments ? p._count.comments : 0);
            const pFoot = el('div', 'display:flex;justify-content:space-around;border-top:1px solid #f1f5f9;padding-top:9px;margin-top:6px;font-size:13px;font-weight:700;color:#475569;');
            const likeBtn = el('button', 'background:none;border:none;color:#475569;font-weight:700;font-size:13px;cursor:pointer;', { textContent: 'J aime (' + likesCount + ')' });
            likeBtn.onclick = async () => {
              const r = await fetch('/api/posts/' + p.id + '/like', { method: 'POST', headers: { 'Authorization': 'Bearer ' + getTk() } });
              if (r.ok) loadProfileAll();
            };
            const comBtn = el('button', 'background:none;border:none;color:#475569;font-weight:700;font-size:13px;cursor:pointer;', { textContent: 'Commenter (' + comsCount + ')' });
            comBtn.onclick = () => { if (typeof switchTab === 'function') switchTab('feed'); };
            pFoot.append(likeBtn, comBtn);
            c.appendChild(pFoot);
            pw.appendChild(c);
          });
        }
        const ph = document.getElementById('fbSec_photos'), miniPh = document.getElementById('fbMiniPhotosGrid');
        const urls = [];
        if (window.currentUser.avatar && !window.currentUser.avatar.includes('icon-512')) urls.push(window.currentUser.avatar);
        if (window.currentUser.coverImage) urls.push(window.currentUser.coverImage);
        mine.forEach(p => {
          let listU = []; if (Array.isArray(p.mediaUrls)) listU = p.mediaUrls; else if (typeof p.mediaUrls === 'string') { try { listU = JSON.parse(p.mediaUrls); } catch(e){} } if (p.mediaUrl) listU.push(p.mediaUrl);
          listU.forEach(u => {
          if (u && (p.mediaType === 'IMAGE' || ['.jpg','.jpeg','.png','.gif','.webp'].some(ext => u.toLowerCase().includes(ext)) || u.startsWith('data:image') || u.includes('/image/upload/'))) {
            if (!urls.includes(u)) urls.push(u);
          }
          });
        });
        if (ph) {
          ph.innerHTML = '';
          if (!urls.length) ph.appendChild(el('div', 'grid-column:1/-1;background:#fff;padding:20px;border-radius:12px;text-align:center;color:#64748b;', { textContent: 'Aucune photo.' }));
          urls.forEach(src => ph.appendChild(el('img', 'width:100%;height:140px;object-fit:cover;border-radius:10px;cursor:pointer;', { src, onclick: () => window.open(src, '_blank') })));
        }
        if (miniPh) {
          miniPh.innerHTML = '';
          urls.slice(0, 6).forEach(src => miniPh.appendChild(el('img', 'width:100%;height:78px;object-fit:cover;border-radius:8px;cursor:pointer;', { src, onclick: () => window.switchFbSubTab('photos') })));
        }
      }
      let fr = await fetch('/api/friends', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (!fr.ok) fr = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (fr.ok) {
        const rawFr = await fr.json(), list = (Array.isArray(rawFr) ? rawFr : (rawFr.users || [])).filter(u => !window.currentUser || String(u.id) !== String(window.currentUser.id));
        list = Array.isArray(list) ? list.filter(u => u && u.relation === 'FRIENDS') : []; const box = document.getElementById('fbSec_friends'), miniFr = document.getElementById('fbMiniFriendsGrid');
        if (document.getElementById('fbFriendsCount')) document.getElementById('fbFriendsCount').textContent = list.length + ' ami(s) AES';
        if (box) {
          box.innerHTML = '';
          list.forEach(f => {
            const card = el('div', 'background:#fff;border-radius:12px;padding:12px;box-shadow:0 1px 4px rgba(0,0,0,0.06);display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;cursor:pointer;', { onclick: (ev) => { if (ev.target.tagName !== 'BUTTON') window.viewMemberFbProfile(f.id); } });
            card.append(
              el('img', 'width:64px;height:64px;border-radius:50%;object-fit:cover;background:#e2e8f0;', { src: f.avatar || '/icon-512.png?v=6' }),
              el('div', 'font-weight:800;font-size:13px;color:#0f172a;text-decoration:underline;', { textContent: f.name || 'Membre AES' }),
              el('button', 'background:#dcfce7;color:#15803d;border:none;padding:6px 12px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;width:100%;', { textContent: 'Message', onclick: () => { if (typeof switchTab === 'function') switchTab('messages'); setTimeout(() => { if (typeof startChat === 'function') startChat(f.id); }, 90); } })
            );
            box.appendChild(card);
          });
        }
        if (miniFr) {
          miniFr.innerHTML = '';
          list.slice(0, 6).forEach(f => {
            const item = el('div', 'cursor:pointer;text-align:center;', { onclick: () => window.viewMemberFbProfile(f.id) });
            item.append(el('img', 'width:100%;height:72px;object-fit:cover;border-radius:8px;', { src: f.avatar || '/icon-512.png?v=6' }), el('div', 'font-size:11px;font-weight:700;color:#0f172a;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', { textContent: f.name || '' }));
            miniFr.appendChild(item);
          });
        }
      }
    } catch (e) {}
  }

  window.openGoLiveModal = async function() {
    let m = document.getElementById('liveHostModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:rgba(15,23,42,0.88);z-index:10030;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'liveHostModal' });
      const box = el('div', 'background:#0f172a;color:#fff;width:100%;max-width:520px;border-radius:16px;padding:18px;');
      const vid = el('video', 'width:100%;height:270px;background:#000;border-radius:12px;object-fit:cover;margin-bottom:10px;', { autoplay: true, muted: true, playsInline: true });
      const titleIn = el('input', 'width:100%;padding:10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;margin-bottom:10px;box-sizing:border-box;', { placeholder: 'Titre du direct...' });
      const row = el('div', 'display:flex;gap:8px;');
      const startB = el('button', 'flex:1;background:#dc2626;color:#fff;border:none;padding:11px;border-radius:10px;font-weight:800;cursor:pointer;', { textContent: 'Demarrer le Direct' });
      const closeB = el('button', 'background:#334155;color:#fff;border:none;padding:11px 16px;border-radius:10px;font-weight:700;cursor:pointer;', { textContent: 'Fermer' });
      row.append(startB, closeB); box.append(el('div', 'font-weight:900;font-size:17px;margin-bottom:10px;', { textContent: 'Direct Video SAHELNET AES' }), vid, titleIn, row); m.appendChild(box); document.body.appendChild(m);
      let stream = null, liveId = null, timer = null;
      closeB.onclick = async () => { if (timer) clearInterval(timer); if (liveId) { await fetch('/api/lives/' + liveId + '/stop', { method: 'POST', headers: { 'Authorization': 'Bearer ' + getTk() } }).catch(() => {}); liveId = null; } if (stream) stream.getTracks().forEach(t => t.stop()); m.style.display = 'none'; };
      startB.onclick = async () => {
        if (liveId) { closeB.onclick(); return; }
        const r = await fetch('/api/lives/start', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() }, body: JSON.stringify({ title: titleIn.value || 'Direct SAHELNET AES' }) });
        if (!r.ok) return; const d = await r.json(); liveId = d.id; startB.textContent = 'EN DIRECT (Arreter)';
        const canvas = document.createElement('canvas'); canvas.width = 480; canvas.height = 360; const ctx = canvas.getContext('2d');
        timer = setInterval(() => { if (!liveId) return; ctx.drawImage(vid, 0, 0, 480, 360); fetch('/api/lives/' + liveId + '/frame', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + getTk() }, body: JSON.stringify({ frame: canvas.toDataURL('image/jpeg', 0.5) }) }).catch(() => {}); }, 1200);
      };
      m._openCam = async () => { try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); vid.srcObject = stream; } catch (e) { alert('Autorisez la camera.'); } };
    }
    m.style.display = 'flex'; if (m._openCam) m._openCam();
  };

  function injectShortcuts() {
    const leftSide = document.querySelector('.left-sidebar');
    if (leftSide && !document.getElementById('navFbProfileBtn')) {
      leftSide.insertBefore(el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#0f172a;', { id: 'navFbProfileBtn', textContent: 'Mon Profil Facebook', onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); loadProfileAll(); } }), leftSide.children[1] || null);
    }
    const feed = document.getElementById('view-feed');
    if (feed && !document.getElementById('quickLiveBar')) {
      const bar = el('div', 'background:#fff;border-radius:12px;padding:10px 14px;margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;box-shadow:0 1px 4px rgba(0,0,0,0.06);', { id: 'quickLiveBar' });
      bar.append(
        el('button', 'flex:1;background:#fee2e2;color:#b91c1c;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Video en direct', id: 'snDupStripBtn', onclick: () => window.openGoLiveModal && window.openGoLiveModal() }),
        el('button', 'flex:1;background:#dcfce7;color:#15803d;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Reels AES', onclick: () => window.openReelsMode && window.openReelsMode() }),
        el('button', 'flex:1;background:#e0f2fe;color:#0369a1;border:none;padding:9px 12px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;', { textContent: 'Mon Profil', onclick: () => { if (typeof switchTab === 'function') switchTab('profile'); loadProfileAll(); } })
      );
      feed.insertBefore(bar, feed.firstChild);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    injectShortcuts(); loadProfileAll();
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') { window.switchTab = function(t) { origSwitch(t); if (t === 'profile') loadProfileAll(); }; }
  });
})();

(function() {
  window._sahelVidPos = window._sahelVidPos || {};

  function getVidPostId(v) {
    if (!v) return null;
    if (v.dataset && v.dataset.postId) return v.dataset.postId;
    const onp = v.getAttribute('onplay') || '';
    const m = onp.match(/regView\((\d+)\)/);
    if (m) { v.dataset.postId = m[1]; return m[1]; }
    if (v.parentElement) {
      const vc = v.parentElement.querySelector('[id^="vc-"]');
      if (vc) {
        const pid = vc.id.replace('vc-', '');
        v.dataset.postId = pid;
        return pid;
      }
    }
    return null;
  }

  function getViewedSet() {
    const uid = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser.id : 'guest';
    try { return new Set(JSON.parse(localStorage.getItem('sahelnet_viewed_' + uid) || '[]').map(String)); } catch (e) { return new Set(); }
  }

  function saveViewedSet(s) {
    const uid = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? currentUser.id : 'guest';
    try { localStorage.setItem('sahelnet_viewed_' + uid, JSON.stringify(Array.from(s))); } catch (e) {}
  }

  window.addEventListener('DOMContentLoaded', () => {
    const origRegView = window.regView;
    if (typeof origRegView === 'function') {
      window.regView = async function(pid) {
        const key = String(pid);
        const viewed = getViewedSet();
        if (viewed.has(key) || window['v_' + key]) return;
        window['v_' + key] = true;
        viewed.add(key);
        saveViewedSet(viewed);
        try {
          const r = await api('/api/posts/' + pid + '/view', { method: 'POST' });
          if (r.ok) {
            const d = await r.json();
            document.querySelectorAll('#vc-' + pid).forEach(el => { el.textContent = '\uD83D\uDC41\uFE0F ' + d.viewsCount + ' vues'; });
            const wv = document.getElementById('watchViewsText');
            if (wv && String(wv.dataset.pid) === key) wv.textContent = '\uD83D\uDC41\uFE0F ' + d.viewsCount + ' vues';
          }
        } catch (e) {}
      };
    }

    const origOpenWatch = window.openWatchModal;
    if (typeof origOpenWatch === 'function') {
      window.openWatchModal = function(pid, url, authName, txt, aid, views) {
        const already = getViewedSet().has(String(pid));
        origOpenWatch(pid, url, authName, txt, aid, views);
        const wv = document.getElementById('watchViewsText');
        if (wv) {
          wv.dataset.pid = String(pid);
          wv.textContent = '\uD83D\uDC41\uFE0F ' + (already ? (views || 0) : ((views || 0) + 1)) + ' vues';
        }
        const wp = document.getElementById('watchVideoPlayer');
        if (wp) {
          wp.dataset.postId = String(pid);
          const savedT = window._sahelVidPos[String(pid)];
          if (savedT && savedT > 0.5) {
            wp.addEventListener('loadedmetadata', function onMeta() {
              wp.removeEventListener('loadedmetadata', onMeta);
              try { wp.currentTime = savedT; } catch (err) {}
            });
          }
        }
      };
    }
  });

  document.addEventListener('play', function(e) {
    const v = e.target;
    if (!v || v.tagName !== 'VIDEO') return;
    const pid = getVidPostId(v);
    document.querySelectorAll('video').forEach(other => {
      if (other !== v && !other.paused) other.pause();
    });
    if (pid && window._sahelVidPos[pid] && Math.abs(v.currentTime - window._sahelVidPos[pid]) > 1) {
      try { v.currentTime = window._sahelVidPos[pid]; } catch (err) {}
    }
  }, true);

  document.addEventListener('timeupdate', function(e) {
    const v = e.target;
    if (!v || v.tagName !== 'VIDEO' || v.paused) return;
    const pid = getVidPostId(v);
    if (pid) {
      window._sahelVidPos[pid] = v.currentTime;
      document.querySelectorAll('video').forEach(other => {
        if (other !== v && getVidPostId(other) === pid && Math.abs(other.currentTime - v.currentTime) > 1.5) {
          try { other.currentTime = v.currentTime; } catch (err) {}
        }
      });
    }
  }, true);
})();


