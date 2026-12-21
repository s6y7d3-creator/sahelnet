(function() {
  if (window.__snMeetProLoaded) return;
  window.__snMeetProLoaded = true;

  const css = document.createElement('style');
  css.textContent = `
    #snMeetOverlay { position:fixed; inset:0; background:#0b0f19; color:#fff; z-index:2147483647; display:flex; flex-direction:column; font-family:system-ui,-apple-system,sans-serif; }
    .snm-bar { display:flex; justify-content:space-between; align-items:center; padding:10px 14px; background:#111827; border-bottom:1px solid rgba(255,255,255,.1); gap:8px; flex-wrap:wrap; }
    .snm-badge { background:#dc2626; padding:4px 10px; border-radius:99px; font-size:11px; font-weight:900; }
    .snm-pill { background:rgba(255,255,255,.1); padding:4px 11px; border-radius:99px; font-size:12px; font-weight:800; }
    .snm-topbtn { border:none; border-radius:10px; padding:7px 12px; font-size:12px; font-weight:800; cursor:pointer; color:#fff; }
    .snm-stage { flex:1; display:flex; gap:10px; padding:10px; overflow:hidden; position:relative; }
    .snm-videos { flex:1; display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:10px; align-content:stretch; overflow-y:auto; }
    .snm-card { position:relative; background:#1e293b; border-radius:18px; overflow:hidden; display:flex; align-items:center; justify-content:center; border:2px solid rgba(255,255,255,.12); min-height:180px; }
    .snm-card.me { border-color:#22c55e; }
    .snm-card video { width:100%; height:100%; object-fit:cover; background:#000; }
    .snm-av { width:76px; height:76px; border-radius:50%; background:linear-gradient(135deg,#16a34a,#0284c7); display:flex; align-items:center; justify-content:center; font-size:30px; font-weight:900; }
    .snm-name { position:absolute; bottom:10px; left:10px; background:rgba(0,0,0,.7); padding:4px 10px; border-radius:8px; font-size:12px; font-weight:800; }
    .snm-chat { width:300px; max-width:92vw; background:#111827; border:1px solid rgba(255,255,255,.12); border-radius:18px; display:flex; flex-direction:column; overflow:hidden; }
    .snm-controls { padding:10px 12px; background:#111827; border-top:1px solid rgba(255,255,255,.1); display:flex; justify-content:center; gap:8px; flex-wrap:wrap; }
    .snm-btn { background:#1f2937; color:#fff; border:1px solid rgba(255,255,255,.15); padding:10px 14px; border-radius:99px; font-size:12.5px; font-weight:800; cursor:pointer; }
    .snm-btn.red { background:#dc2626; border-color:#dc2626; }
    @media(max-width:768px){
      .snm-videos { grid-template-columns:1fr; grid-auto-rows:1fr; }
      .snm-chat { position:fixed; right:10px; left:10px; bottom:68px; height:230px; width:auto; z-index:10; display:none; box-shadow:0 12px 30px rgba(0,0,0,.7); }
      .snm-chat.open { display:flex; }
    }
  `;
  document.head.appendChild(css);
  function loadPeerJs() {
    return new Promise((resolve) => {
      if (window.Peer) return resolve(window.Peer);
      const s = document.createElement('script');
      s.src = 'https://unpkg.com' + '/peerjs@1.5.4/dist/peerjs.min.js';
      s.onload = () => resolve(window.Peer || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
  }

  window.joinVisioCall = async function(slug, title) {
    const cleanRoom = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(cleanRoom) + '&title=' + encodeURIComponent(cleanTitle);

    ['sahelVisioOverlay', 'sahelnetVisioOverlay', 'snVisioUltra', 'snMeetOverlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });

    const myPeerId = 'snmeet-' + cleanRoom.toLowerCase() + '-' + Math.random().toString(36).slice(2, 8);
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || ('Membre ' + myPeerId.slice(-4)));
    let stream = null, screen = null, mic = true, cam = true, hand = false, closed = false;
    const calls = new Map(), seenMsgs = new Set();

    const ov = document.createElement('div');
    ov.id = 'snMeetOverlay';
    ov.innerHTML =
      '<div class="snm-bar"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="snm-badge">● EN DIRECT</span><b style="font-size:15px;">' + cleanTitle.replace(/</g,'&lt;') + '</b><span id="snmCount" class="snm-pill">👥 1 connecté</span></div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><button type="button" id="snmSound" class="snm-topbtn" style="background:#f59e0b;color:#0f172a;">🔊 Activer son</button><button type="button" id="snmWa" class="snm-topbtn" style="background:#25d366;">📲 WhatsApp</button><button type="button" id="snmCopy" class="snm-topbtn" style="background:#2563eb;">🔗 Lien</button><button type="button" id="snmBack" class="snm-topbtn" style="background:#334155;">← Accueil</button></div></div>' +
      '<div class="snm-stage"><div id="snmGrid" class="snm-videos"><div id="snmMyCard" class="snm-card me" style="order:99;"><video id="snmMyVid" autoplay playsinline webkit-playsinline muted style="transform:scaleX(-1);"></video><div id="snmMyFb" style="display:none;flex-direction:column;align-items:center;gap:6px;"><div class="snm-av">' + userName.charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Caméra coupée</span></div><div class="snm-name">' + userName.replace(/</g,'&lt;') + ' (Vous) <span id="snmMyHand" style="display:none;">✋</span></div></div></div><div id="snmChatBox" class="snm-chat"><div style="padding:10px 12px;font-weight:800;border-bottom:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;"><span>💬 Chat en direct</span><button type="button" onclick="document.getElementById(\'snmChatBox\').classList.remove(\'open\')" style="background:none;border:none;color:#94a3b8;font-weight:900;cursor:pointer;">✕</button></div><div id="snmMsgs" style="flex:1;padding:10px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:7px;"></div><form id="snmForm" style="display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.1);"><input id="snmInp" placeholder="Écrire un message..." style="flex:1;padding:8px 11px;border-radius:99px;border:1px solid rgba(255,255,255,.2);background:#1f2937;color:#fff;font-size:13px;" /><button type="submit" style="background:#16a34a;color:#fff;border:none;padding:8px 13px;border-radius:99px;font-weight:800;cursor:pointer;">➤</button></form></div></div>' +
      '<div class="snm-controls"><button type="button" id="snmMic" class="snm-btn">🎤 Micro</button><button type="button" id="snmCam" class="snm-btn">📷 Caméra</button><button type="button" id="snmChatToggle" class="snm-btn">💬 Chat</button><button type="button" id="snmHand" class="snm-btn">✋ Main</button><button type="button" id="snmEnd" class="snm-btn red">📞 Raccrocher</button></div>';

    document.body.appendChild(ov);
    const vid = document.getElementById('snmMyVid'), fb = document.getElementById('snmMyFb');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: { echoCancellation: true, noiseSuppression: true } }); vid.srcObject = stream; }
    catch { cam = false; vid.style.display = 'none'; fb.style.display = 'flex'; }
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
      card.querySelector('.snm-name').textContent = (remoteName || 'Participant') + (remoteHand ? ' ✋' : '');
      return card;
    };

    const attachRemoteStream = (remoteId, remoteStream) => {
      const card = ensureCard(remoteId, 'Participant', false);
      const v = card.querySelector('video'), rfb = card.querySelector('.snm-rfb');
      if (v && remoteStream) {
        v.srcObject = remoteStream;
        v.style.display = 'block';
        if (rfb) rfb.style.display = 'none';
        v.muted = false;
        v.volume = 1;
        v.play().catch(() => {});
      }
    };

    const PeerCtor = await loadPeerJs();
    let peer = null;
    if (PeerCtor) {
      peer = new PeerCtor(myPeerId, {
        config: {
          iceServers: [
            { urls: 'stun:' + 'https://google.com' },
            { urls: 'stun:' + 'https://google.com' },
            { urls: 'turn:' + 'global.relay.metered.ca:80', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
            { urls: 'turn:' + 'global.relay.metered.ca:443', username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }
          ]
        }
      });
      peer.on('call', (incoming) => {
        incoming.answer(stream || undefined);
        calls.set(incoming.peer, incoming);
        incoming.on('stream', (remStream) => attachRemoteStream(incoming.peer, remStream));
      });
    }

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

    const sync = async () => {
      if (closed) return;
      const data = await sendSignal({});
      if (data && data.ok) {
        const peers = data.peers || [];
        document.getElementById('snmCount').textContent = '👥 ' + peers.length + ' connecté' + (peers.length > 1 ? 's' : '');
        const ids = new Set(peers.map(p => p.peerId));
        document.querySelectorAll('[id^="snm-card-"]').forEach(el => {
          const id = el.id.replace('snm-card-', '');
          if (!ids.has(id)) { el.remove(); calls.delete(id); }
        });
        for (const p of peers) {
          if (p.peerId === myPeerId) continue;
          ensureCard(p.peerId, p.name, p.hand);
          if (peer && peer.open && !calls.has(p.peerId) && myPeerId < p.peerId) {
            const call = peer.call(p.peerId, stream || new MediaStream());
            if (call) {
              calls.set(p.peerId, call);
              call.on('stream', (remStream) => attachRemoteStream(p.peerId, remStream));
            }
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
    const leave = () => {
      closed = true;
      fetch('/api/visio/' + encodeURIComponent(cleanRoom) + '/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ peerId: myPeerId, leave: true }) }).catch(() => {});
      calls.forEach(c => { try { c.close(); } catch {} });
      if (peer) { try { peer.destroy(); } catch {} }
      [stream, screen].forEach(s => { if (s) s.getTracks().forEach(t => t.stop()); });
      ov.remove();
      sessionStorage.removeItem('sn_pending_visio');
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
    };
    window.addEventListener('beforeunload', leave, { once: true });
    document.getElementById('snmBack').onclick = leave;
    document.getElementById('snmEnd').onclick = leave;
    document.getElementById('snmSound').onclick = function() {
      document.querySelectorAll('#snmGrid video').forEach(v => { if (v.id !== 'snmMyVid') { v.muted = false; v.volume = 1; v.play().catch(()=>{}); } });
      this.textContent = '🔊 Son activé'; this.style.background = '#16a34a'; this.style.color = '#fff';
    };
    document.getElementById('snmWa').onclick = () => window.open('https://whatsapp.com' + encodeURIComponent('📹 Rejoins notre visioconférence SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    document.getElementById('snmCopy').onclick = async () => { try { await navigator.clipboard?.writeText(inviteUrl); } catch {} alert('✅ Lien copié :\n' + inviteUrl); };
    document.getElementById('snmChatToggle').onclick = () => document.getElementById('snmChatBox').classList.toggle('open');
    document.getElementById('snmMic').onclick = function() { mic = !mic; if (stream) stream.getAudioTracks().forEach(t => t.enabled = mic); this.textContent = mic ? '🎤 Micro' : '🔇 Micro coupé'; this.classList.toggle('red', !mic); };
    document.getElementById('snmCam').onclick = function() { if (!stream) return; cam = !cam; stream.getVideoTracks().forEach(t => t.enabled = cam); vid.style.display = cam ? 'block' : 'none'; fb.style.display = cam ? 'none' : 'flex'; this.textContent = cam ? '📷 Caméra' : '🚫 Caméra coupée'; this.classList.toggle('red', !cam); };
    document.getElementById('snmHand').onclick = function() { hand = !hand; document.getElementById('snmMyHand').style.display = hand ? 'inline' : 'none'; this.style.background = hand ? '#eab308' : '#1f2937'; this.style.color = hand ? '#0f172a' : '#fff'; sendSignal({}); };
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


(function(){
  const emoCss = document.createElement('style');
  emoCss.textContent = '@keyframes snmFloat{0%{transform:translateY(0) scale(.8);opacity:1}100%{transform:translateY(-220px) scale(1.5);opacity:0}}.snm-emo{position:fixed;bottom:85px;font-size:36px;pointer-events:none;z-index:2147483647;animation:snmFloat 2s ease-out forwards}';
  document.head.appendChild(emoCss);
  window.snmPopEmo = function(e){
    const d = document.createElement('div');
    d.className = 'snm-emo';
    d.textContent = e;
    d.style.left = (25 + Math.random() * 50) + '%';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2000);
  };
  document.addEventListener('click', (ev) => {
    const t = ev.target;
    if (!t) return;
    if (t.id === 'snmEmo1' || t.id === 'snmEmo2') {
      const emo = t.textContent.trim();
      window.snmPopEmo(emo);
      const inp = document.getElementById('snmInp');
      const form = document.getElementById('snmForm');
      if (inp && form) { inp.value = emo; form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
    }
    if (t.id === 'snmEnd' || t.id === 'snmBack') {
      const inp = document.getElementById('snmInp');
      const form = document.getElementById('snmForm');
      if (inp && form) { inp.value = '🚪 A quitté la visioconférence.'; form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
    }
  }, true);
})();
