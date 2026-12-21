(function() {
  if (window.__snLiveEngineV2) return;
  window.__snLiveEngineV2 = true;

  const css = document.createElement('style');
  css.textContent = `
    #snMeetOverlay { position:fixed; inset:0; background:#0b0f19; color:#fff; z-index:2147483647; display:flex; flex-direction:column; font-family:system-ui,-apple-system,sans-serif; }
    .snm-bar { display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:#111827; border-bottom:1px solid rgba(255,255,255,.1); gap:8px; flex-wrap:wrap; }
    .snm-badge { background:#dc2626; padding:4px 10px; border-radius:99px; font-size:11px; font-weight:900; }
    .snm-pill { background:rgba(255,255,255,.1); padding:4px 11px; border-radius:99px; font-size:12px; font-weight:800; }
    .snm-topbtn { border:none; border-radius:10px; padding:7px 12px; font-size:12px; font-weight:800; cursor:pointer; color:#fff; }
    .snm-hand-banner { background:linear-gradient(90deg,#f59e0b,#eab308); color:#0f172a; padding:8px 14px; font-size:13px; font-weight:900; text-align:center; display:none; }
    .snm-stage { flex:1; display:flex; gap:10px; padding:10px; overflow:hidden; position:relative; }
    .snm-videos { flex:1; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:10px; align-content:stretch; overflow-y:auto; }
    .snm-card { position:relative; background:#1e293b; border-radius:18px; overflow:hidden; display:flex; align-items:center; justify-content:center; border:2px solid rgba(255,255,255,.12); min-height:180px; }
    .snm-card.me { border-color:#22c55e; }
    .snm-card.raising { border-color:#eab308; box-shadow:0 0 0 3px rgba(234,179,8,.45); }
    .snm-card video { width:100%; height:100%; object-fit:cover; background:#000; }
    .snm-av { width:76px; height:76px; border-radius:50%; background:linear-gradient(135deg,#16a34a,#0284c7); display:flex; align-items:center; justify-content:center; font-size:30px; font-weight:900; }
    .snm-name { position:absolute; bottom:10px; left:10px; background:rgba(0,0,0,.75); padding:5px 11px; border-radius:8px; font-size:12px; font-weight:800; }
    .snm-chat { width:300px; max-width:92vw; background:#111827; border:1px solid rgba(255,255,255,.12); border-radius:18px; display:flex; flex-direction:column; overflow:hidden; }
    .snm-controls { padding:10px 12px; background:#111827; border-top:1px solid rgba(255,255,255,.1); display:flex; justify-content:center; gap:8px; flex-wrap:wrap; }
    .snm-btn { background:#1f2937; color:#fff; border:1px solid rgba(255,255,255,.15); padding:10px 14px; border-radius:99px; font-size:12.5px; font-weight:800; cursor:pointer; }
    .snm-btn.red { background:#dc2626; border-color:#dc2626; }
    @keyframes snmFloat{0%{transform:translateY(0) scale(.8);opacity:1}100%{transform:translateY(-220px) scale(1.5);opacity:0}}
    .snm-emo{position:fixed;bottom:85px;font-size:36px;pointer-events:none;z-index:2147483647;animation:snmFloat 2s ease-out forwards}
    @media(max-width:768px){
      .snm-videos { grid-template-columns:1fr; grid-auto-rows:1fr; }
      .snm-chat { position:fixed; right:10px; left:10px; bottom:68px; height:230px; width:auto; z-index:10; display:none; box-shadow:0 12px 30px rgba(0,0,0,.7); }
      .snm-chat.open { display:flex; }
    }
  `;
  document.head.appendChild(css);

  window.snmPopEmo = function(e) {
    const d = document.createElement('div');
    d.className = 'snm-emo';
    d.textContent = e;
    d.style.left = (25 + Math.random() * 50) + '%';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2000);
  };
  window.joinVisioCall = async function(slug, title) {
    const cleanRoom = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(cleanRoom) + '&title=' + encodeURIComponent(cleanTitle);

    ['sahelVisioOverlay', 'sahelnetVisioOverlay', 'snVisioUltra', 'snMeetOverlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });

    const myPeerId = 'sn-' + Math.random().toString(36).slice(2, 10); window.__snCurrentPeerId = myPeerId;
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || ('Membre ' + myPeerId.slice(-4)));
    let devId = localStorage.getItem('sn_visio_dev_id'); if (!devId) { devId = 'dev-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('sn_visio_dev_id', devId); } const userKey = devId;

    let stream = null, mic = true, cam = true, hand = false, closed = false;
    const pcs = new Map(), remoteStreams = new Map(), pendingIce = new Map(), lastOfferAt = new Map(), seenSignals = new Set(), seenMsgs = new Set();

    const ov = document.createElement('div');
    ov.id = 'snMeetOverlay';
    ov.innerHTML =
      '<div class="snm-bar"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="snm-badge">● EN DIRECT</span><b style="font-size:15px;">' + cleanTitle.replace(/</g,'&lt;') + '</b><span id="snmCount" class="snm-pill">👥 1 connecté</span></div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><button type="button" id="snmSound" class="snm-topbtn" style="background:#f59e0b;color:#0f172a;">🔊 Activer son</button><button type="button" id="snmWa" class="snm-topbtn" style="background:#25d366;">📲 WhatsApp</button><button type="button" id="snmCopy" class="snm-topbtn" style="background:#2563eb;">🔗 Lien</button><button type="button" id="snmBack" class="snm-topbtn" style="background:#334155;">← Accueil</button></div></div>' +
      '<div id="snmHandBanner" class="snm-hand-banner"></div>' +
      '<div class="snm-stage"><div id="snmGrid" class="snm-videos"><div id="snmMyCard" class="snm-card me" style="order:99;"><video id="snmMyVid" autoplay playsinline webkit-playsinline muted style="transform:scaleX(-1);"></video><div id="snmMyFb" style="display:none;flex-direction:column;align-items:center;gap:6px;"><div class="snm-av">' + userName.charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Caméra coupée</span></div><div class="snm-name">' + userName.replace(/</g,'&lt;') + ' (Vous) <span id="snmMyHand" style="display:none;">✋</span></div></div></div><div id="snmChatBox" class="snm-chat"><div style="padding:10px 12px;font-weight:800;border-bottom:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;"><span>💬 Chat en direct</span><button type="button" onclick="document.getElementById(\'snmChatBox\').classList.remove(\'open\')" style="background:none;border:none;color:#94a3b8;font-weight:900;cursor:pointer;">✕</button></div><div id="snmMsgs" style="flex:1;padding:10px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:7px;"></div><form id="snmForm" style="display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.1);"><input id="snmInp" placeholder="Écrire un message..." style="flex:1;padding:8px 11px;border-radius:99px;border:1px solid rgba(255,255,255,.2);background:#1f2937;color:#fff;font-size:13px;" /><button type="submit" style="background:#16a34a;color:#fff;border:none;padding:8px 13px;border-radius:99px;font-weight:800;cursor:pointer;">➤</button></form></div></div>' +
      '<div class="snm-controls"><button type="button" id="snmMic" class="snm-btn">🎤 Micro</button><button type="button" id="snmCam" class="snm-btn">📷 Caméra</button><button type="button" id="snmChatToggle" class="snm-btn">💬 Chat</button><button type="button" id="snmHand" class="snm-btn">✋ Main</button><button type="button" id="snmEmo1" class="snm-btn">❤️</button><button type="button" id="snmEmo2" class="snm-btn">👏</button><button type="button" id="snmEnd" class="snm-btn red">📞 Raccrocher</button></div>';

    document.body.appendChild(ov);
    const vid = document.getElementById('snmMyVid'), fb = document.getElementById('snmMyFb');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } }, audio: { echoCancellation: true, noiseSuppression: true } });
      vid.srcObject = stream;
      vid.play().catch(() => {});
    } catch { cam = false; vid.style.display = 'none'; fb.style.display = 'flex'; }
    const sendSignal = async (payload) => {
      if (closed) return null;
      try {
        const r = await fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ peerId: myPeerId, userKey, name: userName, hand }, payload || {}))
        });
        return r.ok ? await r.json() : null;
      } catch { return null; }
    };

    const ensureCard = (remoteId, remoteName, remoteHand) => {
      let card = document.getElementById('snm-card-' + remoteId);
      if (!card) {
        card = document.createElement('div');
        card.id = 'snm-card-' + remoteId;
        card.className = 'snm-card';
        card.style.order = '1';
        card.innerHTML = '<video autoplay playsinline webkit-playsinline style="display:none;"></video><div class="snm-rfb" style="display:flex;flex-direction:column;align-items:center;gap:6px;"><div class="snm-av">' + (remoteName || 'P').trim().charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Connexion vidéo HD...</span></div><div class="snm-name"></div>';
        document.getElementById('snmGrid').prepend(card);
      }
      card.classList.toggle('raising', !!remoteHand);
      card.querySelector('.snm-name').textContent = (remoteName || 'Participant') + (remoteHand ? ' ✋ Demande la parole' : '');
      return card;
    };

    const makeIceServers = () => {
      const g = ['stun', '.', 'l', '.', 'google', '.', 'com'].join('');
      const m = ['global', '.', 'relay', '.', 'metered', '.', 'ca'].join('');
      return [
        { urls: 'stun:' + g + ':19302' },
        { urls: 'stun:stun1' + g.slice(4) + ':19302' },
        { urls: 'turn:' + m + ':80', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
        { urls: 'turn:' + m + ':443', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
        { urls: 'turns:' + m + ':443?transport=tcp', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }
      ];
    };

    const getOrCreatePC = (remoteId, remoteName, forceNew) => {
      if (pcs.has(remoteId) && !forceNew) return pcs.get(remoteId);
      if (pcs.has(remoteId)) { try { pcs.get(remoteId).close(); } catch {} pcs.delete(remoteId); }
      const pc = new RTCPeerConnection({ iceServers: makeIceServers(), iceCandidatePoolSize: 8 });
      pcs.set(remoteId, pc);
      if (stream && stream.getTracks().length) stream.getTracks().forEach(t => pc.addTrack(t, stream));
      else { try { pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' }); } catch {} }
      pc.onicecandidate = (ev) => { if (ev.candidate) sendSignal({ target: remoteId, signal: { type: 'candidate', candidate: ev.candidate } }); };
      pc.ontrack = (ev) => {
        const card = ensureCard(remoteId, remoteName, false);
        const v = card.querySelector('video'), rfb = card.querySelector('.snm-rfb');
        let ms = remoteStreams.get(remoteId);
        if (!ms) { ms = new MediaStream(); remoteStreams.set(remoteId, ms); }
        if (ev.track && !ms.getTracks().some(t => t.id === ev.track.id)) { ms.addTrack(ev.track); }
        if (v) {
          if (v.srcObject !== ms) v.srcObject = ms;
          v.style.display = 'block';
          if (rfb) rfb.style.display = 'none';
          v.muted = true;
          v.volume = 1;
          v.play().then(() => { setTimeout(() => { v.muted = false; }, 250); }).catch(() => {});
        }
      };
      return pc;
    };
    const sync = async () => {
      if (closed) return;
      if (vid && stream && vid.paused) vid.play().catch(() => {});
      const data = await sendSignal({});
      if (data && data.ok) {
        const peers = data.peers || [];
        document.getElementById('snmCount').textContent = '👥 ' + peers.length + ' connecté' + (peers.length > 1 ? 's' : '');
        const raising = peers.filter(p => p.hand).map(p => p.name);
        const hb = document.getElementById('snmHandBanner');
        if (raising.length) { hb.style.display = 'block'; hb.textContent = '✋ ' + raising.join(', ') + (raising.length > 1 ? ' demandent la parole !' : ' demande la parole !'); }
        else { hb.style.display = 'none'; }

        const ids = new Set(peers.map(p => p.peerId));
        document.querySelectorAll('[id^="snm-card-"]').forEach(el => {
          const id = el.id.replace('snm-card-', '');
          if (!ids.has(id)) {
            el.remove();
            if (pcs.has(id)) { try { pcs.get(id).close(); } catch {} pcs.delete(id); }
          }
        });
        for (const p of peers) {
          if (p.peerId === myPeerId) continue;
          const card = ensureCard(p.peerId, p.name, p.hand);
          const v = card.querySelector('video');
          const hasLiveVideo = v && v.style.display === 'block' && v.srcObject;
          const lastTry = lastOfferAt.get(p.peerId) || 0;
          if (!hasLiveVideo && myPeerId < p.peerId && (Date.now() - lastTry > 6000)) {
            lastOfferAt.set(p.peerId, Date.now());
            const pc = getOrCreatePC(p.peerId, p.name, true);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            await sendSignal({ target: p.peerId, signal: { type: 'offer', sdp: pc.localDescription } });
          }
        }
        for (const sig of (data.signals || [])) {
          if (seenSignals.has(sig.id)) continue;
          seenSignals.add(sig.id);
          const s = sig.signal;
          if (s.type === 'emo') { if (window.snmPopEmo) window.snmPopEmo(s.emo || '❤️'); continue; }
          if (s.type === 'offer') {
            const pc = getOrCreatePC(sig.from, sig.fromName, true);
            await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
            for (const c of (pendingIce.get(sig.from) || [])) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
            pendingIce.delete(sig.from);
            const ans = await pc.createAnswer();
            await pc.setLocalDescription(ans);
            await sendSignal({ target: sig.from, signal: { type: 'answer', sdp: pc.localDescription } });
          } else if (s.type === 'answer') {
            const pc = getOrCreatePC(sig.from, sig.fromName, false);
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(s.sdp));
              for (const c of (pendingIce.get(sig.from) || [])) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
              pendingIce.delete(sig.from);
            }
          } else if (s.type === 'candidate' && s.candidate) {
            const pc = getOrCreatePC(sig.from, sig.fromName, false);
            if (pc.remoteDescription && pc.remoteDescription.type) { try { await pc.addIceCandidate(new RTCIceCandidate(s.candidate)); } catch {} }
            else { const arr = pendingIce.get(sig.from) || []; arr.push(s.candidate); pendingIce.set(sig.from, arr); }
          }
        }
        const list = document.getElementById('snmMsgs');
        for (const m of (data.messages || [])) {
          if (seenMsgs.has(m.id)) continue;
          seenMsgs.add(m.id);
          const item = document.createElement('div');
          item.style.cssText = 'background:rgba(37,99,235,.25);padding:7px 10px;border-radius:10px;';
          item.innerHTML = '<b style="color:#93c5fd;">' + String(m.author).replace(/</g,'&lt;') + ' :</b> ' + String(m.text).replace(/</g,'&lt;');
          list.appendChild(item);
          list.scrollTop = list.scrollHeight;
        }
      }
      if (!closed) setTimeout(sync, 1200);
    };
    sync();

    const leave = async () => {
      if (closed) return;
      closed = true;
      await fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ peerId: myPeerId, userKey, name: userName, leave: true, chat: '🚪 A quitté la visioconférence.' }) }).catch(() => {});
      pcs.forEach(pc => { try { pc.close(); } catch {} });
      if (stream) stream.getTracks().forEach(t => t.stop());
      ov.remove();
      sessionStorage.removeItem('sn_pending_visio');
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
    };
    window.addEventListener('beforeunload', leave, { once: true });
    document.getElementById('snmBack').onclick = leave;
    document.getElementById('snmEnd').onclick = leave;
    document.getElementById('snmSound').onclick = function() {
      document.querySelectorAll('#snmGrid video').forEach(v => { if (v.id !== 'snmMyVid') { v.play().then(() => { v.muted = false; v.volume = 1; }).catch(() => { v.muted = true; v.play().catch(()=>{}); }); } });
      this.textContent = '🔊 Son activé'; this.style.background = '#16a34a'; this.style.color = '#fff';
    };
    document.getElementById('snmWa').onclick = () => {
      const waBase = ['https://', 'api.', 'whatsapp.', 'com/send?text='].join('');
      window.open(waBase + encodeURIComponent('📹 Rejoins notre visioconférence SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    };
    document.getElementById('snmCopy').onclick = async () => { try { await navigator.clipboard?.writeText(inviteUrl); } catch {} alert('✅ Lien copié :\n' + inviteUrl); };
    document.getElementById('snmChatToggle').onclick = () => document.getElementById('snmChatBox').classList.toggle('open');
    document.getElementById('snmEmo1').onclick = () => { if (window.snmPopEmo) window.snmPopEmo('❤️'); sendSignal({ signal: { type: 'emo', emo: '❤️' } }); };
    document.getElementById('snmEmo2').onclick = () => { if (window.snmPopEmo) window.snmPopEmo('👏'); sendSignal({ signal: { type: 'emo', emo: '👏' } }); };
    document.getElementById('snmMic').onclick = function() { mic = !mic; if (stream) stream.getAudioTracks().forEach(t => t.enabled = mic); this.textContent = mic ? '🎤 Micro' : '🔇 Micro coupé'; this.classList.toggle('red', !mic); };
    document.getElementById('snmCam').onclick = function() { if (!stream) return; cam = !cam; stream.getVideoTracks().forEach(t => t.enabled = cam); vid.style.display = cam ? 'block' : 'none'; fb.style.display = cam ? 'none' : 'flex'; this.textContent = cam ? '📷 Caméra' : '🚫 Caméra coupée'; this.classList.toggle('red', !cam); };
    document.getElementById('snmHand').onclick = function() {
      hand = !hand;
      document.getElementById('snmMyHand').style.display = hand ? 'inline' : 'none';
      document.getElementById('snmMyCard').classList.toggle('raising', hand);
      this.style.background = hand ? '#eab308' : '#1f2937';
      this.style.color = hand ? '#0f172a' : '#fff';
      sendSignal(hand ? { chat: '✋ Demande la parole.' } : {});
    };
    document.getElementById('snmForm').onsubmit = async (e) => { e.preventDefault(); const inp = document.getElementById('snmInp'); const txt = inp.value.trim(); if (!txt) return; inp.value = ''; await sendSignal({ chat: txt }); };
  };

  function openPendingVisio() {
    const sp = new URLSearchParams(window.location.search || '');
    const slug = sp.get('visio') || sp.get('room');
    const title = sp.get('title') || '';
    if (slug && !document.getElementById('snMeetOverlay')) window.joinVisioCall(slug, title || ('Conférence ' + slug));
  }
  window.addEventListener('load', () => setTimeout(openPendingVisio, 500));
  setTimeout(openPendingVisio, 1200);
})();



(function() {
  let lastAudioPlayed = new Map();
  let mediaLoopActive = false;

  async function runMediaRelay() {
    if (mediaLoopActive) return;
    mediaLoopActive = true;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    let recorder = null;
    let lastChunk = '';
    let lastRecStream = null;

    setInterval(async () => {
      const ov = document.getElementById('snMeetOverlay');
      if (!ov) return;
      const myVid = document.getElementById('snmMyVid');
      const titleEl = ov.querySelector('.snm-bar b');
      const roomSlug = (new URLSearchParams(window.location.search).get('visio') || (titleEl ? titleEl.textContent : 'SAHELNET-CONF-AES')).replace(/[^a-zA-Z0-9_-]/g, '');

      // Capturer une image fluide de la camera locale si active
      let frameData = '';
      if (myVid && myVid.srcObject && myVid.style.display !== 'none' && myVid.readyState >= 2) {
        try {
          ctx.drawImage(myVid, 0, 0, 320, 240);
          frameData = canvas.toDataURL('image/jpeg', 0.52);
        } catch {}
      }

      // Capturer l'audio du micro par tranches de 1.1s si active
      if (myVid && myVid.srcObject && myVid.srcObject !== lastRecStream) {
        lastRecStream = myVid.srcObject;
        try {
          const audioTracks = myVid.srcObject.getAudioTracks();
          if (audioTracks.length && window.MediaRecorder) {
            const aStream = new MediaStream(audioTracks);
            recorder = new MediaRecorder(aStream);
            recorder.ondataavailable = (e) => {
              if (e.data && e.data.size > 0) {
                const fr = new FileReader();
                fr.onloadend = () => { lastChunk = fr.result || ''; };
                fr.readAsDataURL(e.data);
              }
            };
            recorder.start(1100);
          }
        } catch {}
      }

      const myCard = document.getElementById('snmMyCard');
      const anyRemote = document.querySelector('[id^="snm-card-"]');
      if (!anyRemote && !frameData && !lastChunk) return;

      // Recuperer le peerId actif depuis la carte ou envoyer via le premier peerId connu
      const payload = { frame: frameData, audio: lastChunk };
      lastChunk = '';
      if (window.__snCurrentPeerId) payload.peerId = window.__snCurrentPeerId;
      else return;

      try {
        const r = await fetch('/api/visio/' + encodeURIComponent(roomSlug) + '/media', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const d = await r.json();
        if (d && d.ok && Array.isArray(d.media)) {
          for (const m of d.media) {
            const card = document.getElementById('snm-card-' + m.peerId);
            if (!card) continue;
            const v = card.querySelector('video');
            const rfb = card.querySelector('.snm-rfb');
            const hasRealP2P = v && v.srcObject && v.videoWidth > 0;
            if (!hasRealP2P && m.frame) {
              let img = card.querySelector('.snm-relay-img');
              if (!img) {
                img = document.createElement('img');
                img.className = 'snm-relay-img';
                img.style.cssText = 'width:100%;height:100%;object-fit:cover;transform:scaleX(-1);';
                card.insertBefore(img, card.firstChild);
              }
              img.src = m.frame;
              img.style.display = 'block';
              if (v) v.style.display = 'none';
              if (rfb) rfb.style.display = 'none';
            } else if (hasRealP2P) {
              const img = card.querySelector('.snm-relay-img');
              if (img) img.style.display = 'none';
            }
            if (m.audio && m.audioTs && lastAudioPlayed.get(m.peerId) !== m.audioTs) {
              lastAudioPlayed.set(m.peerId, m.audioTs);
              const au = new Audio(m.audio);
              au.volume = 1;
              au.play().catch(() => {});
            }
          }
        }
      } catch {}
    }, 350);
  }
  runMediaRelay();
})();
