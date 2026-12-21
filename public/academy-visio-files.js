(function() {
  function authH() { return { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }; }
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtSize(b) { if (!b) return ''; return b < 1048576 ? (b / 1024).toFixed(1) + ' Ko' : (b / 1048576).toFixed(1) + ' Mo'; }

  window.uploadLargeFileDirect = async function(file, onProgress) {
    const isVideo = (file.type && file.type.startsWith('video/')) || /\.(mp4|webm|mov|mkv|avi)$/i.test(file.name);
    const isImage = (file.type && file.type.startsWith('image/')) && !/\.pdf$/i.test(file.name);

    // Documents (PDF, ZIP, Word, Excel, APK...) -> Envoi direct sur serveur Express (0 blocage Cloudinary 401)
    if (!isVideo && !isImage) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/files/direct-upload');
        xhr.setRequestHeader('Authorization', 'Bearer ' + localStorage.getItem('sahelnet_token'));
        xhr.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            const d = JSON.parse(xhr.responseText);
            resolve({ url: d.url, name: d.name || file.name, size: fmtSize(file.size), isVideo: false, isImage: false });
          } else reject(new Error('Échec envoi document (' + xhr.status + ')'));
        };
        xhr.onerror = () => reject(new Error('Erreur réseau'));
        const fd = new FormData();
        fd.append('file', file);
        xhr.send(fd);
      });
    }

    // Vidéos lourdes & Images -> Upload direct Cloudinary
    const sigRes = await fetch('/api/upload/raw-signature', { headers: authH() });
    if (!sigRes.ok) throw new Error('Signature upload indisponible');
    const sig = await sigRes.json();
    const resType = isVideo ? 'video' : 'image';
    const url = 'https://cloudinary.com' + sig.cloudName + '/' + resType + '/upload';
    const fd = new FormData();
    fd.append('file', file);
    fd.append('api_key', sig.apiKey);
    fd.append('timestamp', sig.timestamp);
    fd.append('signature', sig.signature);
    fd.append('folder', 'sahelnet_files');
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      xhr.upload.onprogress = e => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const d = JSON.parse(xhr.responseText);
          resolve({ url: d.secure_url, name: file.name, size: fmtSize(file.size), isVideo: isVideo, isImage: isImage });
        } else reject(new Error('Échec envoi média (' + xhr.status + ')'));
      };
      xhr.onerror = () => reject(new Error('Erreur réseau'));
      xhr.send(fd);
    });
  };

  function getMainHost() {
    const feed = document.getElementById('view-feed');
    if (!feed || !feed.parentElement) return null;
    let host = document.getElementById('view-sahel-mega');
    if (!host) {
      host = document.createElement('div');
      host.id = 'view-sahel-mega';
      feed.parentElement.appendChild(host);
    }
    Array.from(feed.parentElement.children).forEach(ch => {
      if (ch.id !== 'view-sahel-mega') ch.classList.add('hidden');
    });
    host.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return host;
  }
    // Protection : masquer view-sahel-mega quand on quitte vers un autre onglet et garder le libelle des boutons mobiles
  if (typeof window.switchTab === 'function') {
    const _origSwitchMega = window.switchTab;
    window.switchTab = function(tab) {
      const mega = document.getElementById('view-sahel-mega');
      if (mega) mega.classList.add('hidden');
      _origSwitchMega(tab);
    };
  }
  if (typeof window.filterCategory === 'function') {
    const _origFilterMega = window.filterCategory;
    window.filterCategory = function(cat, el) {
      const mega = document.getElementById('view-sahel-mega');
      if (mega) mega.classList.add('hidden');
      _origFilterMega(cat, el);
    };
  }
  window.openSahelAcademy = async function() {
    const host = getMainHost();
    if (!host) return;
    host.innerHTML = '<div class="card" style="padding:18px;"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;"><div><h2 style="margin:0;font-size:20px;">🎓 Académie & Formations en Ligne AES</h2><div style="font-size:13px;color:var(--muted);">Intégrez les membres souhaités et partagez vidéos lourdes, PDF, ZIP et cours de toutes tailles.</div></div><button onclick="document.getElementById(\'createCourseBox\').classList.toggle(\'hidden\')" style="background:#16a34a;color:#fff;border:none;padding:10px 16px;border-radius:10px;font-weight:800;cursor:pointer;">+ Créer une Formation</button></div><div id="createCourseBox" class="hidden" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px;margin-bottom:14px;"><input id="crsTitleInp" placeholder="Titre de la formation" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:8px;"><textarea id="crsDescInp" placeholder="Programme et objectifs..." rows="2" style="width:100%;padding:10px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:8px;"></textarea><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><label style="font-size:13px;font-weight:700;"><input type="checkbox" id="crsPublicChk"> Formation publique</label><button onclick="window.submitCreateCourse()" style="background:#1877f2;color:#fff;border:none;padding:9px 18px;border-radius:8px;font-weight:800;cursor:pointer;">Valider</button></div></div><div id="academyCoursesList">Chargement...</div></div>';
    window.loadAcademyCourses();
  };

  window.submitCreateCourse = async function() {
    const title = document.getElementById('crsTitleInp').value.trim(), description = document.getElementById('crsDescInp').value.trim(), isPublic = document.getElementById('crsPublicChk').checked;
    if (!title) return alert('Indiquez le titre.');
    const r = await fetch('/api/academy/courses', { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ title, description, isPublic }) });
    if (r.ok) { document.getElementById('createCourseBox').classList.add('hidden'); window.loadAcademyCourses(); }
  };

  window.loadAcademyCourses = async function() {
    const box = document.getElementById('academyCoursesList');
    if (!box) return;
    const r = await fetch('/api/academy/courses', { headers: authH() });
    const list = r.ok ? await r.json() : [];
    window._sahelCourses = list;
    if (!list.length) { box.innerHTML = '<div style="padding:20px;text-align:center;color:var(--muted);">Aucune formation active. Cliquez sur <b>+ Créer une Formation</b>.</div>'; return; }
    box.innerHTML = list.map((c, idx) => '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:10px;background:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><div><div style="font-weight:900;font-size:16px;">🎓 ' + esc(c.title) + '</div><div style="font-size:13px;color:var(--muted);">Formateur : <b>' + esc(c.ownerName) + '</b> • 👥 ' + c.members.length + ' membre(s) • 📚 ' + c.resources.length + ' support(s)</div></div><button onclick="window.openCourseRoom(' + idx + ')" style="background:#1877f2;color:#fff;border:none;padding:9px 16px;border-radius:9px;font-weight:800;cursor:pointer;">Entrer →</button></div>').join('');
  };

  window.openCourseRoom = function(idx) {
    const c = (window._sahelCourses || [])[idx], host = getMainHost();
    if (!c || !host) return;
    const isOwner = typeof currentUser !== 'undefined' && currentUser && currentUser.id === c.ownerId;
    const membersHtml = c.members.map(m => '<span style="display:inline-flex;align-items:center;gap:6px;background:#eff6ff;border:1px solid #bfdbfe;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;margin:3px;">👤 ' + esc(m.name) + (isOwner && m.id !== c.ownerId ? '<button onclick="window.removeCourseMember(\'' + c.id + '\',' + m.id + ')" style="background:none;border:none;color:#dc2626;font-weight:900;cursor:pointer;">✕</button>' : '') + '</span>').join('');
    const resHtml = c.resources.length ? c.resources.map(r => '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:10px;background:#f8fafc;"><div style="font-weight:800;font-size:14px;margin-bottom:6px;">📦 ' + esc(r.title) + ' (' + esc(r.fileSize || 'Fichier') + ')</div>' + (r.fileType === 'VIDEO' ? '<video src="' + esc(r.fileUrl) + '" controls playsinline style="width:100%;max-height:360px;border-radius:8px;background:#000;"></video>' : '<a href="' + esc(r.fileUrl) + '" target="_blank" download="' + esc(r.fileName) + '" style="display:inline-block;background:#1877f2;color:#fff;padding:7px 14px;border-radius:8px;text-decoration:none;font-weight:800;font-size:13px;">⬇️ Télécharger ' + esc(r.fileName || 'le fichier') + '</a>') + '</div>').join('') : 'Aucun support publié.';
    const chatHtml = c.messages.map(m => '<div style="padding:8px 10px;border-radius:10px;background:#f1f5f9;margin-bottom:6px;font-size:13px;"><b>' + esc(m.senderName) + ' :</b> ' + esc(m.text) + '</div>').join('');
    host.innerHTML = '<div class="card" style="padding:18px;"><button onclick="window.openSahelAcademy()" style="background:#e2e8f0;border:none;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;margin-bottom:10px;">← Toutes les formations</button><h2 style="margin:0 0 4px 0;">🎓 ' + esc(c.title) + '</h2><div style="font-size:13px;color:var(--muted);margin-bottom:12px;">' + esc(c.description) + '</div><div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:12px;margin-bottom:14px;"><div style="font-weight:800;font-size:13px;margin-bottom:6px;">👥 Membres intégrés (' + c.members.length + ') :</div><div>' + membersHtml + '</div>' + (isOwner ? '<div style="margin-top:8px;"><input oninput="window.searchMemberForCourse(\'' + c.id + '\', this.value)" placeholder="Rechercher un membre SAHELNET à intégrer..." style="width:100%;padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;"><div id="courseMemberSearchResults" style="margin-top:6px;"></div></div>' : '') + '</div><div style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:12px;margin-bottom:14px;"><div style="font-weight:800;font-size:13px;margin-bottom:6px;color:#166534;">📤 Publier une vidéo de cours ou un document (PDF, ZIP, Word, Audio...)</div><input id="resCourseTitle" placeholder="Titre du module" style="width:100%;padding:8px;border-radius:8px;border:1px solid #cbd5e1;margin-bottom:8px;"><div style="display:flex;gap:8px;flex-wrap:wrap;"><input type="file" id="resCourseFile" style="flex:1;"><button id="btnUploadCourseRes" onclick="window.uploadCourseResource(\'' + c.id + '\')" style="background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:800;cursor:pointer;">Publier le support</button></div></div><h3>📚 Supports & Vidéos</h3>' + resHtml + '<h3 style="margin-top:16px;">💬 Discussions de classe</h3><div style="max-height:240px;overflow-y:auto;margin-bottom:8px;">' + (chatHtml || 'Posez vos questions ici...') + '</div><div style="display:flex;gap:8px;"><input id="crsChatInp" placeholder="Écrire aux participants..." style="flex:1;padding:9px 12px;border-radius:99px;border:1px solid #cbd5e1;"><button onclick="window.sendCourseChat(\'' + c.id + '\')" style="background:#1877f2;color:#fff;border:none;padding:8px 16px;border-radius:99px;font-weight:800;cursor:pointer;">Envoyer</button></div></div>';
  };
  window.searchMemberForCourse = async function(courseId, q) {
    const resBox = document.getElementById('courseMemberSearchResults');
    if (!resBox || !q.trim()) { if (resBox) resBox.innerHTML = ''; return; }
    const r = await fetch('/api/members/search?q=' + encodeURIComponent(q), { headers: authH() });
    const users = r.ok ? await r.json() : [];
    resBox.innerHTML = users.map(u => '<span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #cbd5e1;padding:4px 8px;border-radius:8px;margin:3px;font-size:12px;">' + esc(u.name) + ' <button onclick="window.addCourseMember(\'' + courseId + '\',' + u.id + ')" style="background:#16a34a;color:#fff;border:none;padding:2px 7px;border-radius:6px;font-weight:800;cursor:pointer;">+ Intégrer</button></span>').join('');
  };

  window.addCourseMember = async function(courseId, userId) {
    const r = await fetch('/api/academy/courses/' + courseId + '/members', { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ userId }) });
    if (r.ok) { await window.loadAcademyCourses(); const idx = (window._sahelCourses || []).findIndex(x => x.id === courseId); if (idx >= 0) window.openCourseRoom(idx); }
  };

  window.removeCourseMember = async function(courseId, userId) {
    const r = await fetch('/api/academy/courses/' + courseId + '/members/' + userId, { method: 'DELETE', headers: authH() });
    if (r.ok) { await window.loadAcademyCourses(); const idx = (window._sahelCourses || []).findIndex(x => x.id === courseId); if (idx >= 0) window.openCourseRoom(idx); }
  };

  window.uploadCourseResource = async function(courseId) {
    const fileInp = document.getElementById('resCourseFile'), titleInp = document.getElementById('resCourseTitle'), btn = document.getElementById('btnUploadCourseRes');
    const file = fileInp && fileInp.files && fileInp.files[0];
    if (!file) return alert('Sélectionnez un fichier.');
    btn.disabled = true;
    try {
      const up = await window.uploadLargeFileDirect(file, pct => { btn.textContent = 'Envoi ' + pct + '%...'; });
      await fetch('/api/academy/courses/' + courseId + '/resources', { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ title: titleInp.value.trim() || up.name, fileUrl: up.url, fileName: up.name, fileSize: up.size, fileType: up.isVideo ? 'VIDEO' : 'FILE' }) });
      await window.loadAcademyCourses();
      const idx = (window._sahelCourses || []).findIndex(x => x.id === courseId);
      if (idx >= 0) window.openCourseRoom(idx);
    } catch (e) { alert('Erreur : ' + e.message); }
    finally { btn.disabled = false; btn.textContent = 'Publier le support'; }
  };

  window.sendCourseChat = async function(courseId) {
    const inp = document.getElementById('crsChatInp'), text = inp ? inp.value.trim() : '';
    if (!text) return;
    await fetch('/api/academy/courses/' + courseId + '/chat', { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    await window.loadAcademyCourses();
    const idx = (window._sahelCourses || []).findIndex(x => x.id === courseId);
    if (idx >= 0) window.openCourseRoom(idx);
  };

  window.openSahelVisio = async function() {
    const host = getMainHost();
    if (!host) return;
    host.innerHTML = '<div class="card" style="padding:18px;"><h2 style="margin:0 0 4px 0;">📹 Visioconférences SAHELNET (1 000 à 10 000+ participants)</h2><div style="font-size:13px;color:var(--muted);margin-bottom:12px;">Créez une salle haute capacité et partagez le lien d\'invitation à des milliers de personnes.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;"><input id="visioTitleInp" placeholder="Sujet de la conférence..." style="flex:2;min-width:200px;padding:10px;border-radius:8px;border:1px solid #cbd5e1;"><select id="visioCapSel" style="padding:10px;border-radius:8px;border:1px solid #cbd5e1;"><option value="1000">1 000 participants</option><option value="5000" selected>5 000 participants</option><option value="10000">10 000+ participants</option></select><button onclick="window.createVisioRoom()" style="background:#16a34a;color:#fff;border:none;padding:10px 18px;border-radius:8px;font-weight:900;cursor:pointer;">Créer & Générer le lien</button></div><div id="visioRoomsList">Chargement...</div></div>';
    window.loadVisioRooms();
  };

  window.createVisioRoom = async function() {
    const title = document.getElementById('visioTitleInp').value.trim(), maxParticipants = document.getElementById('visioCapSel').value;
    if (!title) return alert('Entrez le titre de la visioconférence.');
    const r = await fetch('/api/visio/rooms', { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ title, maxParticipants }) });
    if (r.ok) { document.getElementById('visioTitleInp').value = ''; window.loadVisioRooms(); }
  };

  window.loadVisioRooms = async function() {
    const box = document.getElementById('visioRoomsList');
    if (!box) return;
    const r = await fetch('/api/visio/rooms', { headers: authH() });
    const rooms = r.ok ? await r.json() : [];
    box.innerHTML = rooms.length ? rooms.map(rm => {
      const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(rm.slug) + '&title=' + encodeURIComponent(rm.title);
      return '<div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:10px;background:#fff;"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><div><div style="font-weight:900;font-size:16px;">🔴 ' + esc(rm.title) + '</div><div style="font-size:12px;color:var(--muted);">Hôte : <b>' + esc(rm.hostName) + '</b> • Capacité : <b>' + Number(rm.maxParticipants).toLocaleString() + ' personnes</b></div></div><div style="display:flex;gap:8px;"><button onclick="navigator.clipboard.writeText(\'' + inviteUrl + '\');alert(\'Lien copié !\');" style="background:#f1f5f9;border:1px solid #cbd5e1;padding:8px 12px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Copier lien</button><button onclick="window.joinVisioCall(\'' + esc(rm.slug) + '\',\'' + esc(rm.title) + '\')" style="background:#dc2626;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:900;cursor:pointer;">📹 Rejoindre</button></div></div><div style="margin-top:6px;font-size:11px;color:#334155;word-break:break-all;">Lien : <b>' + inviteUrl + '</b></div></div>';
    }).join('') : 'Aucune visioconférence ouverte.';
  };

  window.joinVisioCall = async function(slug, title) {
    const cleanRoom = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(cleanRoom) + '&title=' + encodeURIComponent(cleanTitle);

    ['sahelVisioOverlay', 'sahelnetVisioOverlay'].forEach(id => {
      const old = document.getElementById(id);
      if (old) old.remove();
    });

    const myPeerId = 'peer-' + Math.random().toString(36).slice(2, 10);
    let userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : '';
    if (!userName) {
      userName = localStorage.getItem('sn_visio_guest') || prompt('Entrez votre nom pour rejoindre la visioconférence :') || ('Invité ' + myPeerId.slice(-4));
      localStorage.setItem('sn_visio_guest', userName);
    }

    let stream = null, screen = null, mic = true, cam = true, hand = false, closed = false;
    const pcs = new Map(), seenSignals = new Set(), seenMsgs = new Set();

    const stopAll = () => {
      closed = true;
      pcs.forEach(pc => { try { pc.close(); } catch {} });
      pcs.clear();
      [stream, screen].forEach(s => { if (s) s.getTracks().forEach(t => t.stop()); });
      stream = null; screen = null;
    };

    const ov = document.createElement('div');
    ov.id = 'sahelVisioOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#202124;color:#fff;z-index:999999;display:flex;flex-direction:column;font-family:system-ui,-apple-system,sans-serif;';
    ov.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;background:#17181a;border-bottom:1px solid #3c4043;flex-wrap:wrap;gap:8px;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<span style="background:#ef4444;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:900;">● EN DIRECT</span>' +
          '<b style="font-size:16px;">' + esc(cleanTitle) + '</b>' +
          '<span id="snGmCount" style="background:#3c4043;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:700;">👥 1 connecté</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<button type="button" id="snGmCopy" style="background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Copier le lien</button>' +
          '<button type="button" id="snGmBack" style="background:#16a34a;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:800;cursor:pointer;">← Retour Accueil</button>' +
        '</div>' +
      '</div>' +
      '<div class="sn-gm-body" style="flex:1;display:flex;gap:12px;padding:14px;overflow:hidden;">' +
        '<div id="snGmGrid" class="sn-gm-grid" style="flex:1;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;align-content:center;overflow-y:auto;">' +
          '<div style="position:relative;background:#3c4043;border-radius:16px;overflow:hidden;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;border:2px solid #8ab4f8;">' +
            '<video id="snGmVid" autoplay playsinline webkit-playsinline muted style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1);"></video>' +
            '<div id="snGmFb" style="display:none;flex-direction:column;align-items:center;gap:8px;"><div style="width:72px;height:72px;border-radius:50%;background:#1877f2;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:900;">' + esc(userName.charAt(0).toUpperCase()) + '</div><div style="font-size:13px;color:#e8eaed;">Caméra désactivée</div></div>' +
            '<div style="position:absolute;bottom:10px;left:12px;background:rgba(0,0,0,.65);padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;">' + esc(userName) + ' (Vous) <span id="snGmHandIcon" style="display:none;">✋</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="sn-gm-chat" style="width:290px;max-width:85vw;background:#fff;color:#0f172a;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;">' +
          '<div style="padding:12px 14px;font-weight:800;border-bottom:1px solid #e2e8f0;">💬 Chat en direct</div>' +
          '<div id="snGmMsgs" style="flex:1;padding:12px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:8px;"><div style="background:#f1f5f9;padding:8px 10px;border-radius:10px;color:#475569;">Salle <b>' + esc(cleanTitle) + '</b> prête.</div></div>' +
          '<form id="snGmForm" style="display:flex;gap:6px;padding:10px;border-top:1px solid #e2e8f0;"><input id="snGmInp" placeholder="Écrire un message..." style="flex:1;padding:8px 10px;border-radius:99px;border:1px solid #cbd5e1;font-size:13px;" /><button type="submit" style="background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-weight:800;cursor:pointer;">➤</button></form>' +
        '</div>' +
      '</div>' +
      '<div class="sn-gm-controls" style="padding:12px 16px;background:#17181a;border-top:1px solid #3c4043;display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '<button type="button" id="snGmMic" style="background:#3c4043;color:#fff;border:none;padding:10px 16px;border-radius:99px;font-weight:800;cursor:pointer;">🎤 Micro</button>' +
        '<button type="button" id="snGmCam" style="background:#3c4043;color:#fff;border:none;padding:10px 16px;border-radius:99px;font-weight:800;cursor:pointer;">📷 Caméra</button>' +
        '<button type="button" id="snGmScr" style="background:#3c4043;color:#fff;border:none;padding:10px 16px;border-radius:99px;font-weight:800;cursor:pointer;">🖥️ Partager écran</button>' +
        '<button type="button" id="snGmHand" style="background:#3c4043;color:#fff;border:none;padding:10px 16px;border-radius:99px;font-weight:800;cursor:pointer;">✋ Lever la main</button>' +
        '<button type="button" id="snGmEnd" style="background:#ea4335;color:#fff;border:none;padding:10px 22px;border-radius:99px;font-weight:900;cursor:pointer;">📞 Raccrocher</button>' +
      '</div>';

    document.body.appendChild(ov);
    const vid = document.getElementById('snGmVid'), fb = document.getElementById('snGmFb');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); vid.srcObject = stream; }
    catch { cam = false; vid.style.display = 'none'; fb.style.display = 'flex'; }
    const sendSignal = async (payload) => {
      if (closed) return null;
      try {
        const r = await fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ peerId: myPeerId, name: userName, hand }, payload || {}))
        });
        return r.ok ? await r.json() : null;
      } catch { return null; }
    };

    const ensureRemoteTile = (remoteId, remoteName, remoteHand) => {
      let tile = document.getElementById('sn-tile-' + remoteId);
      if (!tile) {
        tile = document.createElement('div');
        tile.id = 'sn-tile-' + remoteId;
        tile.style.cssText = 'position:relative;background:#3c4043;border-radius:16px;overflow:hidden;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;border:1px solid #5f6368;';
        tile.innerHTML =
          '<video autoplay playsinline webkit-playsinline style="width:100%;height:100%;object-fit:cover;"></video>' +
          '<div class="sn-rem-badge" style="position:absolute;bottom:10px;left:12px;background:rgba(0,0,0,.65);padding:4px 10px;border-radius:8px;font-size:12px;font-weight:700;"></div>';
        document.getElementById('snGmGrid').appendChild(tile);
      }
      tile.querySelector('.sn-rem-badge').textContent = (remoteName || 'Participant') + (remoteHand ? ' ✋' : '');
      return tile;
    };

    const getOrCreatePC = (remoteId, remoteName) => {
      if (pcs.has(remoteId)) return pcs.get(remoteId);
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:https://google.com' },
          { urls: 'stun:https://google.com' },
          { urls: 'stun:stun.relay.metered.ca:80' },
          { urls: 'turn:global.relay.metered.ca:80', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
          { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
          { urls: 'turn:global.relay.metered.ca:443', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }
        ],
        iceCandidatePoolSize: 10
      });
      pcs.set(remoteId, pc);
      if (stream && stream.getTracks().length) {
        stream.getTracks().forEach(t => pc.addTrack(t, stream));
      } else {
        try { pc.addTransceiver('video', { direction: 'recvonly' }); } catch {}
        try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch {}
      }
      pc.onicecandidate = (ev) => {
        if (ev.candidate) sendSignal({ target: remoteId, signal: { type: 'candidate', candidate: ev.candidate } });
      };
      pc.ontrack = (ev) => {
        const tile = ensureRemoteTile(remoteId, remoteName, false);
        const v = tile.querySelector('video');
        if (v) {
          v.srcObject = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
          v.muted = false;
          v.play().catch(() => {});
        }
      };
      return pc;
    };

    const syncLoop = async () => {
      if (closed) return;
      const data = await sendSignal({});
      if (data && data.ok) {
        const peers = data.peers || [];
        document.getElementById('snGmCount').textContent = '👥 ' + peers.length + ' connecté' + (peers.length > 1 ? 's' : '');
        const activeIds = new Set(peers.map(p => p.peerId));
        document.querySelectorAll('[id^="sn-tile-"]').forEach(el => {
          const id = el.id.replace('sn-tile-', '');
          if (!activeIds.has(id)) {
            el.remove();
            if (pcs.has(id)) { try { pcs.get(id).close(); } catch {} pcs.delete(id); }
          }
        });
        for (const p of peers) {
          if (p.peerId === myPeerId) continue;
          ensureRemoteTile(p.peerId, p.name, p.hand);
          if (!pcs.has(p.peerId) && myPeerId < p.peerId) {
            const pc = getOrCreatePC(p.peerId, p.name);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await sendSignal({ target: p.peerId, signal: { type: 'offer', sdp: pc.localDescription } });
          }
        }
        for (const sig of (data.signals || [])) {
          if (seenSignals.has(sig.id)) continue;
          seenSignals.add(sig.id);
          const pc = getOrCreatePC(sig.from, sig.fromName);
          const s = sig.signal;
          if (s.type === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            await sendSignal({ target: sig.from, signal: { type: 'answer', sdp: pc.localDescription } });
          } else if (s.type === 'answer' && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
          } else if (s.type === 'candidate' && s.candidate) {
            try { await pc.addIceCandidate(new RTCIceCandidate(s.candidate)); } catch {}
          }
        }
        const list = document.getElementById('snGmMsgs');
        for (const m of (data.messages || [])) {
          if (seenMsgs.has(m.id)) continue;
          seenMsgs.add(m.id);
          const item = document.createElement('div');
          item.style.cssText = 'background:#e7f3ff;padding:8px 10px;border-radius:10px;';
          item.innerHTML = '<b>' + esc(m.author) + ' :</b> ' + esc(m.text);
          list.appendChild(item);
          list.scrollTop = list.scrollHeight;
        }
      }
      if (!closed) setTimeout(syncLoop, 1800);
    };
    syncLoop();

    const leave = () => {
      fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ peerId: myPeerId, leave: true })
      }).catch(() => {});
      stopAll();
      ov.remove();
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
    };
    window.addEventListener('beforeunload', leave, { once: true });
    document.getElementById('snGmBack').onclick = leave;
    document.getElementById('snGmEnd').onclick = leave;
    document.getElementById('snGmCopy').onclick = async () => {
      try { await navigator.clipboard?.writeText(inviteUrl); } catch {}
      if (navigator.share) {
        try {
          await navigator.share({ title: 'Rejoins la visioconférence SAHELNET : ' + cleanTitle, text: 'Clique pour rejoindre la réunion en direct sur SAHELNET :', url: inviteUrl });
          return;
        } catch {}
      }
      alert('✅ Lien de visioconférence copié ! Partagez-le sur WhatsApp :\n' + inviteUrl);
    };
    document.getElementById('snGmMic').onclick = function() {
      mic = !mic;
      if (stream) stream.getAudioTracks().forEach(t => t.enabled = mic);
      this.textContent = mic ? '🎤 Micro' : '🔇 Micro coupé';
      this.style.background = mic ? '#3c4043' : '#ea4335';
    };
    document.getElementById('snGmCam').onclick = function() {
      if (!stream) return alert('Autorisez la caméra dans votre navigateur.');
      cam = !cam;
      stream.getVideoTracks().forEach(t => t.enabled = cam);
      vid.style.display = cam ? 'block' : 'none';
      fb.style.display = cam ? 'none' : 'flex';
      this.textContent = cam ? '📷 Caméra' : '🚫 Caméra coupée';
      this.style.background = cam ? '#3c4043' : '#ea4335';
    };
    document.getElementById('snGmScr').onclick = async function() {
      if (screen) {
        screen.getTracks().forEach(t => t.stop()); screen = null;
        if (stream && stream.getVideoTracks()[0]) {
          const camTrack = stream.getVideoTracks()[0];
          pcs.forEach(pc => { const snd = pc.getSenders().find(s => s.track && s.track.kind === 'video'); if (snd) snd.replaceTrack(camTrack); });
          vid.srcObject = stream;
        }
        this.textContent = '🖥️ Partager écran'; this.style.background = '#3c4043'; return;
      }
      try {
        screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        const scrTrack = screen.getVideoTracks()[0];
        pcs.forEach(pc => { const snd = pc.getSenders().find(s => s.track && s.track.kind === 'video'); if (snd) snd.replaceTrack(scrTrack); });
        vid.srcObject = screen;
        this.textContent = '🛑 Arrêter partage'; this.style.background = '#16a34a';
      } catch {}
    };
    document.getElementById('snGmHand').onclick = function() {
      hand = !hand;
      document.getElementById('snGmHandIcon').style.display = hand ? 'inline' : 'none';
      this.style.background = hand ? '#f59e0b' : '#3c4043';
      sendSignal({});
    };
    document.getElementById('snGmForm').onsubmit = async function(e) {
      e.preventDefault();
      const inp = document.getElementById('snGmInp');
      const msg = inp.value.trim();
      if (!msg) return;
      inp.value = '';
      await sendSignal({ chat: msg });
    };
  };

  (function autoJoinFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('visio')) {
      setTimeout(() => window.joinVisioCall(params.get('visio'), params.get('title') || 'Conférence SAHELNET AES'), 300);
    }
  })();
})();

