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

  window.joinVisioCall = function(slug, title) {
    let ov = document.getElementById('sahelVisioOverlay');
    if (ov) ov.remove();
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : 'Participant SAHELNET';
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(slug) + '&title=' + encodeURIComponent(title);
    const jitsiUrl = 'https://about:blank' + encodeURIComponent(slug) + '#userInfo.displayName="' + encodeURIComponent(userName) + '"&config.prejoinPageEnabled=false';
    ov = document.createElement('div');
    ov.id = 'sahelVisioOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#0f172a;z-index:100050;display:flex;flex-direction:column;';
    ov.innerHTML = '<div style="padding:10px 16px;background:#1e293b;color:#fff;display:flex;justify-content:space-between;align-items:center;"><div style="font-weight:900;">📹 ' + esc(title) + '</div><div style="display:flex;gap:8px;"><button onclick="navigator.clipboard.writeText(\'' + inviteUrl + '\');alert(\'Lien copié !\');" style="background:#1877f2;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Inviter</button><button onclick="document.getElementById(\'sahelVisioOverlay\').remove()" style="background:#dc2626;color:#fff;border:none;padding:7px 14px;border-radius:8px;font-weight:900;cursor:pointer;">Quitter</button></div></div><iframe src="' + jitsiUrl + '" allow="camera; microphone; fullscreen; display-capture; autoplay" style="flex:1;width:100%;border:none;"></iframe>';
    document.body.appendChild(ov);
  };

  document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('visio')) setTimeout(() => window.joinVisioCall(params.get('visio'), params.get('title') || 'Conférence SAHELNET AES'), 1000);
  });
})();