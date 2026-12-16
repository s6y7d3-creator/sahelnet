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
    covInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('cover', this.files[0]);
      const r = await fetch('/api/profile/cover', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: fd });
      if (r.ok) { const d = await r.json(); if (d.coverImage) cover.style.backgroundImage = 'url(' + d.coverImage + ')'; alert('Couverture mise a jour !'); }
    };
    cover.append(covInp, el('button', 'position:absolute;right:14px;bottom:14px;background:rgba(15,23,42,0.78);color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;', { textContent: '📷 Changer la couverture', onclick: () => covInp.click() }));

    const topInfo = el('div', 'padding:0 20px 16px;position:relative;');
    const avWrap = el('div', 'display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:-48px;margin-bottom:12px;');
    const avLeft = el('div', 'display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;');

    const avBox = el('div', 'position:relative;width:112px;height:112px;');
    const avImg = el('img', 'width:112px;height:112px;border-radius:50%;object-fit:cover;border:4px solid #fff;background:#e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.15);', { id: 'fbAvatarImg', src: u.avatar || '/icon-512.png?v=6' });
    const avInp = el('input', 'display:none;', { type: 'file', accept: 'image/*' });
    avInp.onchange = async function() {
      if (!this.files || !this.files[0]) return;
      const fd = new FormData(); fd.append('avatar', this.files[0]);
      const r = await fetch('/api/profile', { method: 'PUT', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: fd });
      if (r.ok) { const d = await r.json(); if (d.avatar) { avImg.src = d.avatar; const n = document.getElementById('navAvatar'); if (n) n.src = d.avatar; } alert('Photo mise a jour !'); }
    };
    avBox.append(avImg, avInp, el('button', 'position:absolute;right:2px;bottom:2px;width:32px;height:32px;border-radius:50%;border:2px solid #fff;background:#16a34a;color:#fff;cursor:pointer;font-size:14px;', { textContent: '📷', onclick: () => avInp.click() }));

    const nameBlock = el('div', 'padding-bottom:4px;');
    nameBlock.append(
      el('h2', 'margin:0;font-size:22px;font-weight:900;color:#0f172a;', { id: 'fbUserName', textContent: u.name || 'Membre SAHELNET' }),
      el('div', 'font-size:13px;color:#475569;margin-top:2px;', { id: 'fbUserBio', textContent: u.bio || 'Membre de la communaute AES' }),
      el('div', 'font-size:12px;color:#16a34a;font-weight:700;margin-top:4px;', { id: 'fbUserMeta', textContent: (u.city || u.location || 'Burkina Faso • Mali • Niger') })
    );
    avLeft.append(avBox, nameBlock);

    const btns = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    btns.append(
      el('button', 'background:linear-gradient(135deg,#dc2626,#b91c1c);color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 4px 12px rgba(220,38,38,0.35);', { textContent: '🔴 Passer en Direct', onclick: () => openGoLiveModal() }),
      el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:10px 14px;border-radius:10px;font-weight:700;font-size:13px;cursor:pointer;', { textContent: '✏️ Modifier profil', onclick: () => switchFbSubTab('about') })
    );
    avWrap.append(avLeft, btns);

    const tabs = el('div', 'display:flex;gap:6px;border-top:1px solid #e2e8f0;padding-top:10px;overflow-x:auto;');
    [{ id: 'posts', label: 'Publications' }, { id: 'about', label: 'A propos & Infos' }, { id: 'photos', label: 'Photos' }, { id: 'wallet', label: 'Portefeuille FCFA' }].forEach((tb, i) => {
      tabs.appendChild(el('button', 'border:none;background:' + (i === 0 ? '#dcfce7' : 'transparent') + ';color:' + (i === 0 ? '#15803d' : '#475569') + ';padding:8px 14px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;', { id: 'fbTabBtn_' + tb.id, textContent: tb.label, onclick: () => switchFbSubTab(tb.id) }));
    });

    topInfo.append(avWrap, tabs);
    card.append(cover, topInfo);

    const subArea = el('div', '', { id: 'fbSubArea' });
    vp.insertBefore(subArea, vp.firstChild);
    vp.insertBefore(card, vp.firstChild);

    const oldCards = Array.from(vp.children).filter(c => c !== card && c !== subArea);
    const walletWrap = el('div', 'display:none;', { id: 'fbSec_wallet' });
    if (oldCards[0]) walletWrap.appendChild(oldCards[0]);
    if (oldCards[1]) oldCards[1].style.display = 'none';

    const aboutWrap = el('div', 'background:#fff;border-radius:14px;padding:18px;box-shadow:0 2px 8px rgba(0,0,0,0.06);display:none;', { id: 'fbSec_about' });
    aboutWrap.innerHTML = '<h3 style="margin:0 0 12px;font-size:16px;">Informations personnelles</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:12px;"><input id="fbInName" placeholder="Nom complet" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" /><input id="fbInCity" placeholder="Ville" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" /><input id="fbInWork" placeholder="Travail" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" /><input id="fbInEdu" placeholder="Etudes" style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" /></div><input id="fbInBio" placeholder="Biographie..." style="width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:8px;margin-bottom:12px;box-sizing:border-box;" /><button id="btnSaveFbInfo" style="background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;">Enregistrer</button>';

    subArea.append(el('div', '', { id: 'fbSec_posts' }), aboutWrap, el('div', 'display:none;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;', { id: 'fbSec_photos' }), walletWrap);

    document.getElementById('btnSaveFbInfo').onclick = async () => {
      const r = await fetch('/api/profile/details', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify({ name: document.getElementById('fbInName').value, city: document.getElementById('fbInCity').value, work: document.getElementById('fbInWork').value, education: document.getElementById('fbInEdu').value, bio: document.getElementById('fbInBio').value }) });
      if (r.ok) { window.currentUser = Object.assign(window.currentUser || {}, await r.json()); refreshFbProfileData(); alert('Profil mis a jour !'); }
    };
  }
      document.getElementById('btnCloseWatchLive').onclick = () => { clearInterval(watchTimer); m.style.display = 'none'; };
    }
    m.style.display = 'flex';
    document.getElementById('btnSendLiveComm').onclick = async () => {
      const inp = document.getElementById('watchLiveInput');
      if (!inp.value.trim()) return;
      await fetch('/api/lives/' + liveId + '/comment', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + localStorage.getItem('token') }, body: JSON.stringify({ text: inp.value }) });
      inp.value = '';
    };
    clearInterval(watchTimer);
    watchTimer = setInterval(async () => {
      const r = await fetch('/api/lives/' + liveId + '/stream', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      if (!r.ok) { clearInterval(watchTimer); alert('Ce direct est termine.'); m.style.display = 'none'; return; }
      const d = await r.json();
      document.getElementById('watchLiveTitle').textContent = d.host.name + ' - ' + d.title;
      document.getElementById('watchLiveViewers').textContent = '(' + d.viewers + ' spectateurs)';
      if (d.frame) document.getElementById('watchLiveImg').src = d.frame;
      document.getElementById('watchLiveComments').innerHTML = (d.comments || []).map(c => '<div style="background:rgba(0,0,0,0.6);padding:4px 10px;border-radius:12px;width:fit-content;"><b>' + c.user + ':</b> ' + c.text + '</div>').join('');
    }, 1200);
  };
  async function pollActiveLives() {
    try {
      const r = await fetch('/api/lives', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') } });
      if (!r.ok) return;
      const list = await r.json(), feed = document.getElementById('view-feed');
      if (!feed) return;
      let banner = document.getElementById('activeLivesBanner');
      if (!list.length) { if (banner) banner.remove(); return; }
      if (!banner) { banner = el('div', 'background:linear-gradient(135deg,#991b1b,#dc2626);color:#fff;padding:12px 14px;border-radius:12px;margin-bottom:12px;display:flex;flex-direction:column;gap:8px;', { id: 'activeLivesBanner' }); feed.insertBefore(banner, feed.firstChild); }
      banner.innerHTML = list.map(l => '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div><b>EN DIRECT : ' + l.host.name + '</b> - ' + l.title + ' (' + l.viewers + ' spectateurs)</div><button onclick="watchLive(\'' + l.id + '\')" style="background:#fff;color:#b91c1c;border:none;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">Regarder</button></div>').join('');
    } catch (e) {}
  }
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => { buildFacebookProfile(); refreshFbProfileData(); }, 700);
    const origSwitch = window.switchTab;
    if (typeof origSwitch === 'function') { window.switchTab = function(t) { origSwitch(t); if (t === 'profile') refreshFbProfileData(); }; }
    setInterval(pollActiveLives, 6000);
  });
})();