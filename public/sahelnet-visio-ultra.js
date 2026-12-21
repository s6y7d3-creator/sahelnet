(function() {
  if (window.__snVisioUltraLoaded) return;
  window.__snVisioUltraLoaded = true;

  const st = document.createElement('style');
  st.textContent = `
    #snVisioUltra { position:fixed; inset:0; background:radial-gradient(circle at top,#111827,#030712 75%); color:#fff; z-index:2147483647; display:flex; flex-direction:column; font-family:system-ui,-apple-system,sans-serif; }
    .snv-top { display:flex; justify-content:space-between; align-items:center; padding:12px 18px; background:rgba(15,23,42,.88); backdrop-filter:blur(14px); border-bottom:1px solid rgba(255,255,255,.1); gap:10px; flex-wrap:wrap; }
    .snv-live { background:linear-gradient(135deg,#ef4444,#dc2626); padding:4px 10px; border-radius:999px; font-size:11px; font-weight:900; letter-spacing:.5px; display:inline-flex; align-items:center; gap:5px; }
    .snv-pill { background:rgba(255,255,255,.1); border:1px solid rgba(255,255,255,.14); padding:5px 12px; border-radius:999px; font-size:12.5px; font-weight:800; }
    .snv-btn { border:none; border-radius:12px; padding:9px 14px; font-size:13px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px; color:#fff; transition:transform .12s; }
    .snv-btn:active { transform:scale(.96); }
    .snv-main { flex:1; display:flex; gap:14px; padding:14px; overflow:hidden; position:relative; }
    .snv-grid { flex:1; display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:14px; align-content:center; overflow-y:auto; }
    .snv-tile { position:relative; background:linear-gradient(145deg,#1e293b,#0f172a); border-radius:20px; overflow:hidden; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; border:2px solid rgba(255,255,255,.12); box-shadow:0 12px 32px rgba(0,0,0,.45); }
    .snv-tile.speaking { border-color:#22c55e; box-shadow:0 0 0 3px rgba(34,197,94,.35); }
    .snv-tile video { width:100%; height:100%; object-fit:cover; }
    .snv-avatar { width:82px; height:82px; border-radius:50%; background:linear-gradient(135deg,#0f766e,#16a34a,#eab308); display:flex; align-items:center; justify-content:center; font-size:32px; font-weight:900; color:#fff; box-shadow:0 8px 24px rgba(22,163,74,.4); }
    .snv-tag { position:absolute; bottom:12px; left:12px; background:rgba(2,6,23,.75); backdrop-filter:blur(8px); padding:5px 12px; border-radius:10px; font-size:12.5px; font-weight:800; display:flex; align-items:center; gap:6px; }
    .snv-chat { width:310px; max-width:90vw; background:rgba(15,23,42,.92); backdrop-filter:blur(16px); border:1px solid rgba(255,255,255,.12); border-radius:20px; display:flex; flex-direction:column; overflow:hidden; }
    .snv-dock { padding:12px 16px; background:rgba(15,23,42,.94); border-top:1px solid rgba(255,255,255,.1); display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap; }
    .snv-ctl { background:rgba(255,255,255,.12); color:#fff; border:1px solid rgba(255,255,255,.14); padding:11px 16px; border-radius:999px; font-weight:800; font-size:13px; cursor:pointer; }
    .snv-ctl.off { background:#ef4444; border-color:#ef4444; }
    .snv-float-emo { position:fixed; bottom:90px; font-size:34px; pointer-events:none; animation:snFloatUp 2.2s ease-out forwards; z-index:2147483647; }
    @keyframes snFloatUp { 0%{transform:translateY(0) scale(.7);opacity:1} 100%{transform:translateY(-220px) scale(1.4);opacity:0} }
    @media(max-width:780px){ .snv-main{flex-direction:column} .snv-chat{width:100%;height:190px} }
  `;
  document.head.appendChild(st);

  function spawnEmoji(emo) {
    const d = document.createElement('div');
    d.className = 'snv-float-emo';
    d.textContent = emo;
    d.style.left = (25 + Math.random() * 50) + '%';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2200);
  }
  window.joinVisioCall = async function(slug, title) {
    const cleanRoom = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(cleanRoom) + '&title=' + encodeURIComponent(cleanTitle);

    ['sahelVisioOverlay', 'sahelnetVisioOverlay', 'snVisioUltra'].forEach(id => {
      const old = document.getElementById(id);
      if (old) old.remove();
    });

    const myPeerId = 'sn-' + Math.random().toString(36).slice(2, 10);
    let userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || ('Membre ' + myPeerId.slice(-4)));
    let stream = null, screen = null, mic = true, cam = true, hand = false, closed = false;
    const pcs = new Map(), pendingIce = new Map(), seenSignals = new Set(), seenMsgs = new Set();

    const stopAll = () => {
      closed = true;
      pcs.forEach(pc => { try { pc.close(); } catch {} });
      pcs.clear();
      [stream, screen].forEach(s => { if (s) s.getTracks().forEach(t => t.stop()); });
      stream = null; screen = null;
    };

    const ov = document.createElement('div');
    ov.id = 'snVisioUltra';
    ov.innerHTML =
      '<div class="snv-top"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;"><span class="snv-live">● EN DIRECT</span><b style="font-size:16px;">' + cleanTitle.replace(/</g,'&lt;') + '</b><span id="snvCount" class="snv-pill">👥 1 connecté</span></div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><button type="button" id="snvUnmuteAll" class="snv-btn" style="background:#f59e0b;color:#0f172a;">🔊 Activer le son</button><button type="button" id="snvShareWa" class="snv-btn" style="background:#25d366;">📲 WhatsApp</button><button type="button" id="snvCopy" class="snv-btn" style="background:#2563eb;">🔗 Copier lien</button><button type="button" id="snvBack" class="snv-btn" style="background:#334155;">← Accueil</button></div></div>' +
      '<div class="snv-main"><div id="snvGrid" class="snv-grid"><div class="snv-tile" style="border-color:#22c55e;"><video id="snvMyVid" autoplay playsinline webkit-playsinline muted style="transform:scaleX(-1);"></video><div id="snvMyFb" style="display:none;flex-direction:column;align-items:center;gap:8px;"><div class="snv-avatar">' + userName.charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Caméra coupée</span></div><div class="snv-tag">' + userName.replace(/</g,'&lt;') + ' (Vous) <span id="snvMyHand" style="display:none;">✋</span></div></div></div><div class="snv-chat"><div style="padding:11px 14px;font-weight:800;border-bottom:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;"><span>💬 Chat en direct</span><span style="font-size:11px;color:#22c55e;">● HD</span></div><div id="snvMsgs" style="flex:1;padding:12px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:8px;"><div style="background:rgba(255,255,255,.08);padding:8px 10px;border-radius:10px;color:#cbd5e1;">Salle <b>' + cleanTitle.replace(/</g,'&lt;') + '</b> ouverte.</div></div><form id="snvForm" style="display:flex;gap:6px;padding:10px;border-top:1px solid rgba(255,255,255,.1);"><input id="snvInp" placeholder="Écrire un message..." style="flex:1;padding:9px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;font-size:13px;outline:none;" /><button type="submit" style="background:#16a34a;color:#fff;border:none;padding:9px 14px;border-radius:999px;font-weight:800;cursor:pointer;">➤</button></form></div></div>' +
      '<div class="snv-dock"><button type="button" id="snvMic" class="snv-ctl">🎤 Micro</button><button type="button" id="snvCam" class="snv-ctl">📷 Caméra</button><button type="button" id="snvScr" class="snv-ctl">🖥️ Écran</button><button type="button" id="snvHand" class="snv-ctl">✋ Main</button><button type="button" class="snv-ctl" onclick="window.snSendVisioReact(\'❤️\')">❤️</button><button type="button" class="snv-ctl" onclick="window.snSendVisioReact(\'👏\')">👏</button><button type="button" id="snvEnd" class="snv-ctl off">📞 Raccrocher</button></div>';

    document.body.appendChild(ov);
    const vid = document.getElementById('snvMyVid'), fb = document.getElementById('snvMyFb');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: { echoCancellation: true, noiseSuppression: true } }); vid.srcObject = stream; }
    catch { cam = false; vid.style.display = 'none'; fb.style.display = 'flex'; }
    const sendSignal = async (payload) => {
      if (closed) return null;
      try {
        const r = await fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ peerId: myPeerId, name: userName, hand }, payload || {}))
        });
        return r.ok ? await r.json() : null;
      } catch { return null; }
    };
    window.snSendVisioReact = (emo) => { spawnEmoji(emo); sendSignal({ signal: { type: 'react', emo } }); };

    const ensureRemoteTile = (remoteId, remoteName, remoteHand) => {
      let tile = document.getElementById('sn-tile-' + remoteId);
      if (!tile) {
        tile = document.createElement('div');
        tile.id = 'sn-tile-' + remoteId;
        tile.className = 'snv-tile';
        tile.innerHTML = '<video autoplay playsinline webkit-playsinline style="display:none;"></video><div class="snv-rem-fb" style="display:flex;flex-direction:column;align-items:center;gap:8px;"><div class="snv-avatar">' + (remoteName || 'P').trim().charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Connexion vidéo HD...</span></div><div class="snv-tag"></div>';
        document.getElementById('snvGrid').appendChild(tile);
      }
      tile.querySelector('.snv-tag').textContent = (remoteName || 'Participant') + (remoteHand ? ' ✋' : '');
      return tile;
    };

    const getOrCreatePC = (remoteId, remoteName) => {
      if (pcs.has(remoteId)) return pcs.get(remoteId);
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:https://google.com' }, { urls: 'stun:https://google.com' }, { urls: 'turn:global.relay.metered.ca:80', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }, { urls: 'turn:global.relay.metered.ca:443', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }].join(''), username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
          { urls: ['turn', ':global.relay.metered.ca:443'].join(''), username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }
        ],
        iceCandidatePoolSize: 10
      });
      pcs.set(remoteId, pc);
      if (stream && stream.getTracks().length) stream.getTracks().forEach(t => pc.addTrack(t, stream));
      else { try { pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' }); } catch {} }
      pc.onicecandidate = (ev) => { if (ev.candidate) sendSignal({ target: remoteId, signal: { type: 'candidate', candidate: ev.candidate } }); };
      pc.ontrack = (ev) => {
        const tile = ensureRemoteTile(remoteId, remoteName, false);
        const v = tile.querySelector('video'), rfb = tile.querySelector('.snv-rem-fb');
        if (v) { v.srcObject = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]); v.style.display = 'block'; if (rfb) rfb.style.display = 'none'; v.muted = false; v.volume = 1; v.play().catch(() => {}); }
      };
      return pc;
    };

    const syncLoop = async () => {
      if (closed) return;
      const data = await sendSignal({});
      if (data && data.ok) {
        const peers = data.peers || [];
        document.getElementById('snvCount').textContent = '👥 ' + peers.length + ' connecté' + (peers.length > 1 ? 's' : '');
        const activeIds = new Set(peers.map(p => p.peerId));
        document.querySelectorAll('[id^="sn-tile-"]').forEach(el => {
          const id = el.id.replace('sn-tile-', '');
          if (!activeIds.has(id)) { el.remove(); if (pcs.has(id)) { try { pcs.get(id).close(); } catch {} pcs.delete(id); } }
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
          const s = sig.signal;
          if (s.type === 'react') { spawnEmoji(s.emo || '❤️'); continue; }
          const pc = getOrCreatePC(sig.from, sig.fromName);
          if (s.type === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
            for (const c of (pendingIce.get(sig.from) || [])) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
            pendingIce.delete(sig.from);
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            await sendSignal({ target: sig.from, signal: { type: 'answer', sdp: pc.localDescription } });
          } else if (s.type === 'answer' && pc.signalingState === 'have-local-offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
            for (const c of (pendingIce.get(sig.from) || [])) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
            pendingIce.delete(sig.from);
          } else if (s.type === 'candidate' && s.candidate) {
            if (pc.remoteDescription && pc.remoteDescription.type) { try { await pc.addIceCandidate(new RTCIceCandidate(s.candidate)); } catch {} }
            else { const arr = pendingIce.get(sig.from) || []; arr.push(s.candidate); pendingIce.set(sig.from, arr); }
          }
        }
        const list = document.getElementById('snvMsgs');
        for (const m of (data.messages || [])) {
          if (seenMsgs.has(m.id)) continue;
          seenMsgs.add(m.id);
          const item = document.createElement('div');
          item.style.cssText = 'background:rgba(37,99,235,.28);border:1px solid rgba(96,165,250,.3);padding:8px 11px;border-radius:12px;';
          item.innerHTML = '<b>' + String(m.author).replace(/</g,'&lt;') + ' :</b> ' + String(m.text).replace(/</g,'&lt;');
          list.appendChild(item);
          list.scrollTop = list.scrollHeight;
        }
      }
      if (!closed) setTimeout(syncLoop, 1500);
    };
    syncLoop();

    const leave = () => {
      fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ peerId: myPeerId, leave: true }) }).catch(() => {});
      stopAll(); ov.remove(); sessionStorage.removeItem('sn_pending_visio');
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
    };
    window.addEventListener('beforeunload', leave, { once: true });
    document.getElementById('snvBack').onclick = leave;
    document.getElementById('snvEnd').onclick = leave;
    document.getElementById('snvUnmuteAll').onclick = function() {
      document.querySelectorAll('#snvGrid video').forEach(v => { if (v.id !== 'snvMyVid') { v.muted = false; v.volume = 1; v.play().catch(()=>{}); } });
      this.textContent = '🔊 Son activé'; this.style.background = '#16a34a'; this.style.color = '#fff';
    };
    document.getElementById('snvShareWa').onclick = () => window.open('https://whatsapp.com' + encodeURIComponent('📹 Rejoins notre visioconférence en direct sur SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    document.getElementById('snvCopy').onclick = async () => { try { await navigator.clipboard?.writeText(inviteUrl); } catch {} alert('✅ Lien copié :\n' + inviteUrl); };
    document.getElementById('snvMic').onclick = function() { mic = !mic; if (stream) stream.getAudioTracks().forEach(t => t.enabled = mic); this.textContent = mic ? '🎤 Micro' : '🔇 Micro coupé'; this.classList.toggle('off', !mic); };
    document.getElementById('snvCam').onclick = function() { if (!stream) return; cam = !cam; stream.getVideoTracks().forEach(t => t.enabled = cam); vid.style.display = cam ? 'block' : 'none'; fb.style.display = cam ? 'none' : 'flex'; this.textContent = cam ? '📷 Caméra' : '🚫 Caméra coupée'; this.classList.toggle('off', !cam); };
    document.getElementById('snvScr').onclick = async function() {
      if (screen) { screen.getTracks().forEach(t => t.stop()); screen = null; if (stream && stream.getVideoTracks()[0]) { const ct = stream.getVideoTracks()[0]; pcs.forEach(pc => { const snd = pc.getSenders().find(s => s.track && s.track.kind === 'video'); if (snd) snd.replaceTrack(ct); }); vid.srcObject = stream; vid.style.transform = 'scaleX(-1)'; } this.textContent = '🖥️ Écran'; return; }
      try { screen = await navigator.mediaDevices.getDisplayMedia({ video: true }); const st2 = screen.getVideoTracks()[0]; pcs.forEach(pc => { const snd = pc.getSenders().find(s => s.track && s.track.kind === 'video'); if (snd) snd.replaceTrack(st2); }); vid.srcObject = screen; vid.style.transform = 'none'; vid.style.display = 'block'; fb.style.display = 'none'; this.textContent = '🛑 Arrêter écran'; } catch {}
    };
    document.getElementById('snvHand').onclick = function() { hand = !hand; document.getElementById('snvMyHand').style.display = hand ? 'inline' : 'none'; this.style.background = hand ? '#eab308' : 'rgba(255,255,255,.12)'; this.style.color = hand ? '#0f172a' : '#fff'; sendSignal({}); };
    document.getElementById('snvForm').onsubmit = async (e) => { e.preventDefault(); const inp = document.getElementById('snvInp'); const txt = inp.value.trim(); if (!txt) return; inp.value = ''; await sendSignal({ chat: txt }); };
  };

  function checkPendingInvite() {
    const sp = new URLSearchParams(window.location.search || '');
    let slug = sp.get('visio') || sp.get('room');
    let title = sp.get('title') || '';
    if (!slug && sessionStorage.getItem('sn_pending_visio')) {
      try { const o = JSON.parse(sessionStorage.getItem('sn_pending_visio')); slug = o.slug; title = o.title; } catch {}
    }
    if (slug && !document.getElementById('snVisioUltra')) {
      sessionStorage.setItem('sn_pending_visio', JSON.stringify({ slug, title }));
      window.joinVisioCall(slug, title || ('Conférence ' + slug));
    }
  }
  window.addEventListener('load', () => setTimeout(checkPendingInvite, 500));
  setTimeout(checkPendingInvite, 1100);
})();


