(function() {
  if (window.__snLiveEngineLoaded) return;
  window.__snLiveEngineLoaded = true;

  // 1. SYNCHRONISATION CONTINUE DU RESEAU (COMME FACEBOOK)
  let lastKnownTopPostId = null;
  let feedBanner = null;

  function showNewPostsPill(count) {
    if (!feedBanner) {
      feedBanner = document.createElement('button');
      feedBanner.type = 'button';
      feedBanner.style.cssText = 'position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:99990;background:linear-gradient(135deg,#16a34a,#0284c7);color:#fff;border:none;padding:9px 18px;border-radius:999px;font-weight:900;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.35);cursor:pointer;display:none;align-items:center;gap:6px;';
      feedBanner.onclick = async () => {
        feedBanner.style.display = 'none';
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (typeof loadPosts === 'function') await loadPosts(true);
        else if (typeof fetchPosts === 'function') await fetchPosts();
      };
      document.body.appendChild(feedBanner);
    }
    feedBanner.textContent = '🆕 ' + (count > 1 ? count + ' nouvelles publications' : 'Nouvelle publication') + ' en direct • Voir';
    feedBanner.style.display = 'inline-flex';
  }

  setInterval(async () => {
    if (document.hidden || document.getElementById('snMeetOverlay')) return;
    try {
      const tok = localStorage.getItem('sn_token') || localStorage.getItem('token') || '';
      const r = await fetch('/api/posts?limit=5', { headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
      if (!r.ok) return;
      const data = await r.json();
      const list = Array.isArray(data) ? data : (data.posts || []);
      if (!list.length) return;
      const topId = String(list[0].id || list[0]._id || '');
      if (!topId) return;
      if (!lastKnownTopPostId) { lastKnownTopPostId = topId; return; }
      if (topId !== lastKnownTopPostId) {
        const idx = list.findIndex(p => String(p.id || p._id) === lastKnownTopPostId);
        const diff = idx > 0 ? idx : 1;
        lastKnownTopPostId = topId;
        if (window.scrollY < 180 && typeof loadPosts === 'function') {
          loadPosts(true);
        } else {
          showNewPostsPill(diff);
        }
      }
    } catch {}
  }, 5000);
  window.joinVisioCall = async function(slug, title) {
    const cleanRoom = String(slug || 'SAHELNET-CONF-AES').replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(cleanRoom) + '&title=' + encodeURIComponent(cleanTitle);

    ['sahelVisioOverlay', 'sahelnetVisioOverlay', 'snVisioUltra', 'snMeetOverlay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });

    const myPeerId = 'sn-' + Math.random().toString(36).slice(2, 10);
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || ('Membre ' + myPeerId.slice(-4)));
    const userKey = (typeof currentUser !== 'undefined' && currentUser && currentUser.id) ? ('uid-' + currentUser.id) : userName.trim().toLowerCase();

    let stream = null, mic = true, cam = true, hand = false, closed = false;
    const pcs = new Map(), pendingIce = new Map(), seenSignals = new Set(), seenMsgs = new Set();

    const ov = document.createElement('div');
    ov.id = 'snMeetOverlay';
    ov.innerHTML =
      '<div class="snm-bar"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="snm-badge">● EN DIRECT</span><b style="font-size:15px;">' + cleanTitle.replace(/</g,'&lt;') + '</b><span id="snmCount" class="snm-pill">👥 1 connecté</span></div><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><button type="button" id="snmSound" class="snm-topbtn" style="background:#f59e0b;color:#0f172a;">🔊 Activer son</button><button type="button" id="snmWa" class="snm-topbtn" style="background:#25d366;">📲 WhatsApp</button><button type="button" id="snmCopy" class="snm-topbtn" style="background:#2563eb;">🔗 Lien</button><button type="button" id="snmBack" class="snm-topbtn" style="background:#334155;">← Accueil</button></div></div>' +
      '<div class="snm-stage"><div id="snmGrid" class="snm-videos"><div id="snmMyCard" class="snm-card me" style="order:99;"><video id="snmMyVid" autoplay playsinline webkit-playsinline muted style="transform:scaleX(-1);"></video><div id="snmMyFb" style="display:none;flex-direction:column;align-items:center;gap:6px;"><div class="snm-av">' + userName.charAt(0).toUpperCase() + '</div><span style="font-size:12px;color:#94a3b8;">Caméra coupée</span></div><div class="snm-name">' + userName.replace(/</g,'&lt;') + ' (Vous) <span id="snmMyHand" style="display:none;">✋</span></div></div></div><div id="snmChatBox" class="snm-chat"><div style="padding:10px 12px;font-weight:800;border-bottom:1px solid rgba(255,255,255,.1);display:flex;justify-content:space-between;"><span>💬 Chat en direct</span><button type="button" onclick="document.getElementById(\'snmChatBox\').classList.remove(\'open\')" style="background:none;border:none;color:#94a3b8;font-weight:900;cursor:pointer;">✕</button></div><div id="snmMsgs" style="flex:1;padding:10px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:7px;"></div><form id="snmForm" style="display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.1);"><input id="snmInp" placeholder="Écrire un message..." style="flex:1;padding:8px 11px;border-radius:99px;border:1px solid rgba(255,255,255,.2);background:#1f2937;color:#fff;font-size:13px;" /><button type="submit" style="background:#16a34a;color:#fff;border:none;padding:8px 13px;border-radius:99px;font-weight:800;cursor:pointer;">➤</button></form></div></div>' +
      '<div class="snm-controls"><button type="button" id="snmMic" class="snm-btn">🎤 Micro</button><button type="button" id="snmCam" class="snm-btn">📷 Caméra</button><button type="button" id="snmChatToggle" class="snm-btn">💬 Chat</button><button type="button" id="snmHand" class="snm-btn">✋ Main</button><button type="button" id="snmEmo1" class="snm-btn">❤️</button><button type="button" id="snmEmo2" class="snm-btn">👏</button><button type="button" id="snmEnd" class="snm-btn red">📞 Raccrocher</button></div>';

    document.body.appendChild(ov);
    const vid = document.getElementById('snmMyVid'), fb = document.getElementById('snmMyFb');
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: { echoCancellation: true, noiseSuppression: true } }); vid.srcObject = stream; }
    catch { cam = false; vid.style.display = 'none'; fb.style.display = 'flex'; }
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
      card.querySelector('.snm-name').textContent = (remoteName || 'Participant') + (remoteHand ? ' ✋' : '');
      return card;
    };

    const getOrCreatePC = (remoteId, remoteName) => {
      if (pcs.has(remoteId)) return pcs.get(remoteId);
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: ['turn', ':global.relay.metered.ca:80'].join(''), username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' },
          { urls: ['turn', ':global.relay.metered.ca:443'].join(''), username: 'e8dd65b92f62d3e365b93657', credential: 'uWdWNmkhvyqTEAcO' }
        ]
      });
      pcs.set(remoteId, pc);
      if (stream && stream.getTracks().length) stream.getTracks().forEach(t => pc.addTrack(t, stream));
      else { try { pc.addTransceiver('video', { direction: 'recvonly' }); pc.addTransceiver('audio', { direction: 'recvonly' }); } catch {} }
      pc.onicecandidate = (ev) => { if (ev.candidate) sendSignal({ target: remoteId, signal: { type: 'candidate', candidate: ev.candidate } }); };
      pc.ontrack = (ev) => {
        const card = ensureCard(remoteId, remoteName, false);
        const v = card.querySelector('video'), rfb = card.querySelector('.snm-rfb');
        if (v) {
          v.srcObject = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
          v.style.display = 'block';
          if (rfb) rfb.style.display = 'none';
          v.muted = false; v.volume = 1; v.play().catch(() => {});
        }
      };
      return pc;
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
          if (!ids.has(id)) {
            el.remove();
            if (pcs.has(id)) { try { pcs.get(id).close(); } catch {} pcs.delete(id); }
          }
        });
        for (const p of peers) {
          if (p.peerId === myPeerId) continue;
          ensureCard(p.peerId, p.name, p.hand);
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
          if (s.type === 'emo') { if (window.snmPopEmo) window.snmPopEmo(s.emo || '❤️'); continue; }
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
      document.querySelectorAll('#snmGrid video').forEach(v => { if (v.id !== 'snmMyVid') { v.muted = false; v.volume = 1; v.play().catch(()=>{}); } });
      this.textContent = '🔊 Son activé'; this.style.background = '#16a34a'; this.style.color = '#fff';
    };
    document.getElementById('snmWa').onclick = () => window.open('https://api.whatsapp.com/send?text=' + '/send?text=' + encodeURIComponent('📹 Rejoins notre visioconférence SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    document.getElementById('snmCopy').onclick = async () => { try { await navigator.clipboard?.writeText(inviteUrl); } catch {} alert('✅ Lien copié :\n' + inviteUrl); };
    document.getElementById('snmChatToggle').onclick = () => document.getElementById('snmChatBox').classList.toggle('open');
    document.getElementById('snmEmo1').onclick = () => { if (window.snmPopEmo) window.snmPopEmo('❤️'); sendSignal({ signal: { type: 'emo', emo: '❤️' } }); };
    document.getElementById('snmEmo2').onclick = () => { if (window.snmPopEmo) window.snmPopEmo('👏'); sendSignal({ signal: { type: 'emo', emo: '👏' } }); };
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


