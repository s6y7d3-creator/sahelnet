(function() {
  function authH() { return { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }; }
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function fmtSize(b) { if (!b) return ''; return b < 1048576 ? (b / 1024).toFixed(1) + ' Ko' : (b / 1048576).toFixed(1) + ' Mo'; }

  window.uploadLargeFileDirect = async function(file, onProgress) {
    const sigRes = await fetch('/api/upload/raw-signature', { headers: authH() });
    if (!sigRes.ok) throw new Error('Signature upload indisponible');
    const sig = await sigRes.json();
    const url = 'https://cloudinary.com' + sig.cloudName + '/' + ((file.type && file.type.startsWith('video/')) ? 'video' : ((file.type && file.type.startsWith('image/') && !/\.pdf$/i.test(file.name)) ? 'image' : 'raw')) + '/upload';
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
          resolve({
            url: d.secure_url,
            name: file.name,
            size: fmtSize(file.size),
            isVideo: (file.type && file.type.startsWith('video/')) || /\.(mp4|webm|mov|mkv|avi)$/i.test(file.name),
            isImage: (file.type && file.type.startsWith('image/')) || /\.(jpg|jpeg|png|gif|webp)$/i.test(file.name)
          });
        } else reject(new Error('Échec envoi (' + xhr.status + ')'));
      };
      xhr.onerror = () => reject(new Error('Erreur réseau'));
      xhr.send(fd);
    });
  };

  function renderRichText(raw) {
    const str = String(raw || '');
    const m = str.match(/\[SAHELFILE\|([^|]+)\|([^|]*)\|([^|]*)\|([^\]]+)\]/);
    if (!m) return esc(str);
    const [, url, name, size, kind] = m;
    const cap = str.replace(m[0], '').trim();
    let media = '';
    if (kind === 'VIDEO') media = '<video src="' + esc(url) + '" controls playsinline style="width:100%;max-width:270px;border-radius:10px;margin-top:4px;display:block;background:#000;"></video>';
    else if (kind === 'IMAGE') media = '<img src="' + esc(url) + '" style="width:100%;max-width:250px;border-radius:10px;margin-top:4px;display:block;">';
    else media = '<a href="' + esc(url) + '" target="_blank" download="' + esc(name) + '" style="display:flex;align-items:center;gap:8px;padding:8px 10px;margin-top:4px;background:rgba(15,23,42,0.12);border-radius:10px;text-decoration:none;color:inherit;font-weight:800;"><span style="font-size:20px;">📄</span><div><div style="font-size:12px;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(name) + '</div><div style="font-size:10px;opacity:0.8;">' + esc(size) + ' • Télécharger</div></div></a>';
    return (cap ? '<div>' + esc(cap) + '</div>' : '') + media;
  }

  function enhanceMessenger() {
    document.querySelectorAll('#chatMessages div, .chat-msg, [id*="msg"] div').forEach(el => {
      if (!el.dataset.richDone && el.textContent && el.textContent.includes('[SAHELFILE|')) {
        el.dataset.richDone = '1';
        el.innerHTML = renderRichText(el.textContent);
      }
    });
    const sendBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Envoyer' && b.closest('#chatModal, .chat-box, [id*="chat"]'));
    if (sendBtn && sendBtn.parentElement && !document.getElementById('sahelChatAttachBtn')) {
      const bar = sendBtn.parentElement;
      const inpFile = document.createElement('input');
      inpFile.type = 'file';
      inpFile.id = 'sahelChatFileInp';
      inpFile.style.display = 'none';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'sahelChatAttachBtn';
      btn.title = 'Envoyer Vidéo lourde, PDF, ZIP, Word, Audio...';
      btn.textContent = '📎';
      btn.style.cssText = 'background:#e2e8f0;color:#0f172a;border:none;border-radius:50%;width:36px;height:36px;font-size:17px;cursor:pointer;flex-shrink:0;font-weight:900;';
      btn.onclick = () => inpFile.click();
      inpFile.onchange = async () => {
        const file = inpFile.files && inpFile.files[0];
        if (!file) return;
        const origTxt = sendBtn.textContent;
        sendBtn.disabled = true;
        try {
          const up = await window.uploadLargeFileDirect(file, pct => { sendBtn.textContent = pct + '%'; });
          const kind = up.isVideo ? 'VIDEO' : (up.isImage ? 'IMAGE' : 'DOC');
          const tok = '[SAHELFILE|' + up.url + '|' + up.name + '|' + up.size + '|' + kind + ']';
          const textInput = bar.querySelector('input[type="text"], input:not([type])');
          if (textInput) { textInput.value = (textInput.value ? textInput.value + ' ' : '') + tok; sendBtn.click(); }
        } catch (err) { alert('Erreur envoi : ' + err.message); }
        finally { sendBtn.disabled = false; sendBtn.textContent = origTxt; inpFile.value = ''; }
      };
      bar.insertBefore(inpFile, bar.firstChild);
      bar.insertBefore(btn, bar.firstChild);
    }
  }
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
    const fileInp = document.getElementById('resCourseFile');
    const titleInp = document.getElementById('resCourseTitle');
    const btn = document.getElementById('btnUploadCourseRes');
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
    const inp = document.getElementById('crsChatInp');
    const text = inp ? inp.value.trim() : '';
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
    const title = document.getElementById('visioTitleInp').value.trim();
    const maxParticipants = document.getElementById('visioCapSel').value;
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
    const jitsiUrl = 'https://jit.si' + encodeURIComponent(slug) + '#userInfo.displayName="' + encodeURIComponent(userName) + '"&config.prejoinPageEnabled=false';
    ov = document.createElement('div');
    ov.id = 'sahelVisioOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#0f172a;z-index:100050;display:flex;flex-direction:column;';
    ov.innerHTML = '<div style="padding:10px 16px;background:#1e293b;color:#fff;display:flex;justify-content:space-between;align-items:center;"><div style="font-weight:900;">📹 ' + esc(title) + '</div><div style="display:flex;gap:8px;"><button onclick="navigator.clipboard.writeText(\'' + inviteUrl + '\');alert(\'Lien copié !\');" style="background:#1877f2;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Inviter</button><button onclick="document.getElementById(\'sahelVisioOverlay\').remove()" style="background:#dc2626;color:#fff;border:none;padding:7px 14px;border-radius:8px;font-weight:900;cursor:pointer;">Quitter</button></div></div><iframe src="' + jitsiUrl + '" allow="camera; microphone; fullscreen; display-capture; autoplay" style="flex:1;width:100%;border:none;"></iframe>';
    document.body.appendChild(ov);
  };

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injectSidebarMenus, 800);
    setInterval(enhanceMessenger, 1200);
    const params = new URLSearchParams(window.location.search);
    if (params.get('visio')) setTimeout(() => window.joinVisioCall(params.get('visio'), params.get('title') || 'Conférence SAHELNET AES'), 1000);
  });
})();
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
    const fileInp = document.getElementById('resCourseFile');
    const titleInp = document.getElementById('resCourseTitle');
    const btn = document.getElementById('btnUploadCourseRes');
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
    const inp = document.getElementById('crsChatInp');
    const text = inp ? inp.value.trim() : '';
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
    const title = document.getElementById('visioTitleInp').value.trim();
    const maxParticipants = document.getElementById('visioCapSel').value;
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
    const jitsiUrl = 'https://jit.si' + encodeURIComponent(slug) + '#userInfo.displayName="' + encodeURIComponent(userName) + '"&config.prejoinPageEnabled=false';
    ov = document.createElement('div');
    ov.id = 'sahelVisioOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#0f172a;z-index:100050;display:flex;flex-direction:column;';
    ov.innerHTML = '<div style="padding:10px 16px;background:#1e293b;color:#fff;display:flex;justify-content:space-between;align-items:center;"><div style="font-weight:900;">📹 ' + esc(title) + '</div><div style="display:flex;gap:8px;"><button onclick="navigator.clipboard.writeText(\'' + inviteUrl + '\');alert(\'Lien copié !\');" style="background:#1877f2;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:800;cursor:pointer;">🔗 Inviter</button><button onclick="document.getElementById(\'sahelVisioOverlay\').remove()" style="background:#dc2626;color:#fff;border:none;padding:7px 14px;border-radius:8px;font-weight:900;cursor:pointer;">Quitter</button></div></div><iframe src="' + jitsiUrl + '" allow="camera; microphone; fullscreen; display-capture; autoplay" style="flex:1;width:100%;border:none;"></iframe>';
    document.body.appendChild(ov);
  };

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injectSidebarMenus, 800);
    setInterval(enhanceMessenger, 1200);
    const params = new URLSearchParams(window.location.search);
    if (params.get('visio')) setTimeout(() => window.joinVisioCall(params.get('visio'), params.get('title') || 'Conférence SAHELNET AES'), 1000);
  });
})();