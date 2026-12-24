(function() {
  if (window.__snCleanMeetV9) return;
  window.__snCleanMeetV9 = true;

  let lastTopId = null, pill = null;
  setInterval(async () => {
    if (document.hidden || document.getElementById('snMeetOverlay')) return;
    try {
      const tok = localStorage.getItem('sn_token') || localStorage.getItem('token') || '';
      const r = await fetch('/api/posts?limit=3', { headers: tok ? { Authorization: 'Bearer ' + tok } : {} });
      if (!r.ok) return;
      const d = await r.json();
      const list = Array.isArray(d) ? d : (d.posts || []);
      if (!list.length) return;
      const top = String(list[0].id || list[0]._id || '');
      if (!top) return;
      if (!lastTopId) { lastTopId = top; return; }
      if (top !== lastTopId) {
        lastTopId = top;
        if (window.scrollY < 150 && typeof loadPosts === 'function') loadPosts(true);
        else {
          if (!pill) {
            pill = document.createElement('button');
            pill.style.cssText = 'position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:99990;background:#16a34a;color:#fff;border:none;padding:9px 18px;border-radius:999px;font-weight:900;font-size:13px;box-shadow:0 8px 20px rgba(0,0,0,.35);cursor:pointer;';
            pill.textContent = '🆕 Nouvelle publication • Voir';
            pill.onclick = () => { pill.style.display = 'none'; window.scrollTo({ top: 0, behavior: 'smooth' }); if (typeof loadPosts === 'function') loadPosts(true); };
            document.body.appendChild(pill);
          }
          pill.style.display = 'block';
        }
      }
    } catch {}
  }, 15000);

  const style = document.createElement('style');
  style.textContent = `
    @keyframes snmFloat{0%{transform:translateY(0) scale(.8);opacity:1}100%{transform:translateY(-220px) scale(1.5);opacity:0}}
    .snm-emo{position:fixed;bottom:84px;font-size:36px;pointer-events:none;z-index:2147483647;animation:snmFloat 2s ease-out forwards}
    .snm-dock{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:7px;padding:8px 12px;background:#0f172a;border:1px solid rgba(255,255,255,.18);border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.65);max-width:96vw;overflow-x:auto;}
    .snm-ubtn{background:#1e293b;color:#fff;border:1px solid rgba(255,255,255,.14);padding:8px 12px;border-radius:999px;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;}
    .snm-ubtn.off{background:#dc2626;border-color:#ef4444;}
    .snm-ubtn.gold{background:#eab308;color:#0f172a;border-color:#fde047;}
    .snm-drawer{position:fixed;right:12px;bottom:72px;width:310px;max-width:92vw;height:260px;background:#0f172a;border:1px solid rgba(255,255,255,.2);border-radius:16px;display:none;flex-direction:column;z-index:2147483647;box-shadow:0 12px 30px rgba(0,0,0,.7);overflow:hidden;}
    .snm-drawer.open{display:flex;}
  `;
  document.head.appendChild(style);

  function popEmo(e) {
    const d = document.createElement('div');
    d.className = 'snm-emo';
    d.textContent = e;
    d.style.left = (25 + Math.random() * 50) + '%';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2000);
  }
  window.joinVisioCall = function(slug, title) {
    const rawSlug = String(slug || 'SAHELNET-CONF-AES');
    const cleanRoom = 'SAHELNET_' + rawSlug.replace(/[^a-zA-Z0-9_-]/g, '');
    const cleanTitle = String(title || 'Conférence SAHELNET AES');
    const inviteUrl = window.location.origin + '/?visio=' + encodeURIComponent(rawSlug) + '&title=' + encodeURIComponent(cleanTitle);
    const userName = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? currentUser.name : (localStorage.getItem('sn_visio_guest') || 'Membre SAHELNET');

    let devId = localStorage.getItem('sn_visio_dev_id');
    if (!devId) { devId = 'dev-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('sn_visio_dev_id', devId); }
    const myPeerId = 'sn-' + Math.random().toString(36).slice(2, 10);

    const old = document.getElementById('snMeetOverlay');
    if (old) old.remove();

    const sfuHost = ['vdo', '.', 'ninja'].join('');
    const peerUid = 'SN' + Math.random().toString(36).slice(2, 8).toUpperCase();
    const frameUrl = 'https://' + sfuHost + '/?room=' + encodeURIComponent(cleanRoom.slice(0, 24)) +
      '&push=' + encodeURIComponent(peerUid) +
      '&label=' + encodeURIComponent(userName) +
      '&autostart&webcam&audiodevice=1&videodevice=1&cleanoutput=0&noheader&ssoptimize&quality=2&maxbitrate=350';

    let micOn = true, camOn = true, handOn = false, closed = false;
    const seenSignals = new Set(), seenMsgs = new Set();

    const ov = document.createElement('div');
    ov.id = 'snMeetOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#070b14;color:#fff;z-index:2147483647;display:flex;flex-direction:column;font-family:system-ui,-apple-system,sans-serif;';
    ov.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#0f172a;border-bottom:1px solid rgba(255,255,255,.12);gap:8px;flex-wrap:wrap;">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<span style="background:#dc2626;padding:3px 9px;border-radius:99px;font-size:11px;font-weight:900;">● DIRECT</span>' +
          '<b style="font-size:14px;">' + cleanTitle.replace(/</g,'&lt;') + '</b>' +
          '<span id="snmCount" style="background:rgba(34,197,94,.2);color:#86efac;padding:3px 9px;border-radius:99px;font-size:12px;font-weight:800;">👥 1 connecté</span>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          '<button type="button" id="snmWa" style="background:#25d366;color:#fff;border:none;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:800;cursor:pointer;">📲 WhatsApp</button>' +
          '<button type="button" id="snmCopy" style="background:#2563eb;color:#fff;border:none;border-radius:8px;padding:7px 11px;font-size:12px;font-weight:800;cursor:pointer;">🔗 Lien</button>' +
        '</div>' +
      '</div>' +
      '<div id="snmHandBanner" style="display:none;background:#eab308;color:#0f172a;padding:7px 12px;font-size:13px;font-weight:900;text-align:center;"></div>' +
      '<div id="snmScreenStage" style="display:none;flex:3;background:#020617;border-bottom:2px solid #eab308;position:relative;align-items:center;justify-content:center;overflow:hidden;"><span id="snmScreenTag" style="position:absolute;top:10px;left:12px;background:rgba(15,23,42,.88);color:#fde047;border:1px solid #eab308;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:900;z-index:2;">🖥️ Présentation</span><img id="snmScreenImg" style="max-width:100%;max-height:100%;object-fit:contain;" /></div><iframe id="snMeetFrame" src="' + frameUrl + '" allow="camera *; microphone *; fullscreen *; display-capture *; autoplay *" style="flex:1;width:100%;height:100%;border:none;background:#000;"></iframe>' +
      '<div id="snmChatBox" class="snm-drawer">' +
        '<div style="padding:10px 12px;font-weight:900;font-size:13px;border-bottom:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:center;"><span>💬 Discussion en direct</span><button type="button" id="snmChatClose" style="background:none;border:none;color:#94a3b8;font-weight:900;font-size:15px;cursor:pointer;">✕</button></div>' +
        '<div id="snmMsgs" style="flex:1;padding:10px;overflow-y:auto;font-size:13px;display:flex;flex-direction:column;gap:7px;"></div>' +
        '<form id="snmForm" style="display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.12);"><input id="snmInp" placeholder="Écrire un message..." style="flex:1;padding:8px 12px;border-radius:99px;border:1px solid rgba(255,255,255,.2);background:#1e293b;color:#fff;font-size:13px;" /><button type="submit" style="background:#16a34a;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-weight:900;cursor:pointer;">➤</button></form>' +
      '</div>' +
      '<div class="snm-dock">' +
        '<button type="button" id="snmMic" class="snm-ubtn">🎤 Micro</button>' +
        '<button type="button" id="snmCam" class="snm-ubtn">📷 Caméra</button><button type="button" id="snmScreen" class="snm-ubtn">🖥️ Écran</button>' +
        '<button type="button" id="snmChatBtn" class="snm-ubtn">💬 Chat</button>' +
        '<button type="button" id="snmHand" class="snm-ubtn">✋ Main</button>' +
        '<button type="button" id="snmEmo1" class="snm-ubtn">❤️</button>' +
        '<button type="button" id="snmEmo2" class="snm-ubtn">👏</button>' +
        '<button type="button" id="snmHangup" class="snm-ubtn off">📞 Raccrocher</button>' +
      '</div>';

    document.body.appendChild(ov);
    const frame = document.getElementById('snMeetFrame');
    const postToFrame = (obj) => { try { if (frame && frame.contentWindow) frame.contentWindow.postMessage(obj, '*'); } catch {} };
    const sendSignal = async (payload) => {
      if (closed) return null;
      try {
        const r = await fetch('/api/visio/' + encodeURIComponent(rawSlug) + '/signal', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ peerId: myPeerId, userKey: devId + '-' + myPeerId, name: userName, hand: handOn, sharing: (typeof _scrStream !== 'undefined' && _scrStream) ? scrSessionId : 0 }, payload || {}))
        });
        return r.ok ? await r.json() : null;
      } catch { return null; }
    };

    const syncRoom = async () => {
      if (closed) return;
      const data = await sendSignal({});
      if (data && data.ok) {
        if (typeof data.stopSeq === 'number') {
  if (lastStopSeq !== -1 && data.stopSeq !== lastStopSeq) { closeIncomingScreen(); }
  lastStopSeq = data.stopSeq;
}
if (scrInFrom && !data.activeScreen) { closeIncomingScreen(); }
const peers = data.peers || [];
lastPeersList = peers;   if (_scrStream) { for (const p of peers) { if (p.peerId && p.peerId !== myPeerId && !scrOutPeers.has(p.peerId)) connectScreenToPeer(p.peerId); } }
        document.getElementById('snmCount').textContent = '👥 ' + peers.length + ' connecté' + (peers.length > 1 ? 's' : '');
        const raising = peers.filter(p => p.hand).map(p => p.name);
        const hb = document.getElementById('snmHandBanner');
        if (raising.length) { hb.style.display = 'block'; hb.textContent = '✋ ' + raising.join(', ') + (raising.length > 1 ? ' demandent la parole !' : ' demande la parole !'); }
        else { hb.style.display = 'none'; }

        for (const sig of (data.signals || [])) {
          if (seenSignals.has(sig.id)) continue;
          seenSignals.add(sig.id);
          if (sig.signal && sig.signal.type === 'emo') popEmo(sig.signal.emo || '❤️'); else handleScreenRtcSignal(sig);
        }
        const list = document.getElementById('snmMsgs');
        for (const m of (data.messages || [])) {
          if (seenMsgs.has(m.id)) continue;
          seenMsgs.add(m.id);
          const item = document.createElement('div');
          item.style.cssText = 'background:rgba(37,99,235,.28);padding:7px 11px;border-radius:12px;';
          item.innerHTML = '<b style="color:#93c5fd;">' + String(m.author).replace(/</g,'&lt;') + ' :</b> ' + String(m.text).replace(/</g,'&lt;');
          list.appendChild(item);
          list.scrollTop = list.scrollHeight;
        }
      }
      if (!closed) setTimeout(syncRoom, 800);
    };
    syncRoom();

    const closeInstant = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (closed) return;
      closed = true;
      if (frame) { try { frame.src = 'about:blank'; frame.remove(); } catch {} }
      try { ov.remove(); } catch {}
      sessionStorage.removeItem('sn_pending_visio');
      if (window.location.search.includes('visio=')) window.history.replaceState({}, '', '/');
      fetch('/api/visio/' + encodeURIComponent(rawSlug) + '/signal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true, body: JSON.stringify({ peerId: myPeerId, userKey: devId + '-' + myPeerId, name: userName, leave: true, chat: '🚪 A quitté la visioconférence.' }) }).catch(() => {});
    };

    window.addEventListener('beforeunload', closeInstant, { once: true });
    const hangBtn = document.getElementById('snmHangup');
    hangBtn.onpointerdown = closeInstant;
    hangBtn.onclick = closeInstant;
    document.getElementById('snmMic').onclick = function() {
      micOn = !micOn;
      postToFrame({ mute: !micOn }); postToFrame({ target: 'mic', action: micOn ? 'unmute' : 'mute' });
      this.textContent = micOn ? '🎤 Micro' : '🔇 Micro coupé';
      this.classList.toggle('off', !micOn);
    };
    document.getElementById('snmCam').onclick = function() {
      camOn = !camOn;
      postToFrame({ camera: camOn }); postToFrame({ target: 'camera', action: camOn ? 'start' : 'stop' });
      this.textContent = camOn ? '📷 Caméra' : '🚫 Caméra coupée';
      this.classList.toggle('off', !camOn);
    };
        let screenOn = false;
    document.getElementById('snmScreen').onclick = function() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        alert('ℹ️ Le partage d’écran est disponible depuis un ordinateur (PC / Mac).');
        return;
      }
      screenOn = !screenOn;
      this.textContent = screenOn ? '🛑 Arrêter écran' : '🖥️ Écran';
      this.classList.toggle('gold', screenOn);
      postToFrame({ screenshare: screenOn }); postToFrame({ target: 'screenshare', action: screenOn ? 'start' : 'stop' });
      if (!screenOn && camOn) postToFrame({ camera: true });
      sendSignal(screenOn ? { chat: '🖥️ Partage son écran en grand.' } : { chat: '📷 A arrêté le partage d’écran.' });
    };
            const rtcCfg = { iceServers: [{ urls: 'stun:' + 'stun.l.' + 'google.com:19302' }, { urls: 'stun:' + 'stun1.l.' + 'google.com:19302' }] };
    const scrOutPeers = new Map();
    const outPendingIce = new Map();
    let scrInPc = null, scrInFrom = null, inPendingIce = [], scrSessionId = 0, lastStopSeq = -1, lastPeersList = [];

    const connectScreenToPeer = async (targetPeerId) => {
      if (!_scrStream || !targetPeerId || targetPeerId === myPeerId) return;
      if (scrOutPeers.has(targetPeerId)) { try { scrOutPeers.get(targetPeerId).close(); } catch {} }
      outPendingIce.set(targetPeerId, []);
      const pc = new RTCPeerConnection(rtcCfg);
      scrOutPeers.set(targetPeerId, pc);
      _scrStream.getTracks().forEach(track => {
        const sender = pc.addTrack(track, _scrStream);
        try { const p = sender.getParameters(); if (!p.encodings) p.encodings = [{}]; p.encodings[0].maxBitrate = 850000; sender.setParameters(p); } catch {}
      });
      pc.onicecandidate = (e) => {
        if (e.candidate) sendSignal({ to: targetPeerId, signal: { type: 'scr-ice', cand: e.candidate } });
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await sendSignal({ to: targetPeerId, signal: { type: 'scr-offer', sdp: offer, sid: scrSessionId } });
    };

    const closeIncomingScreen = () => {
  if (scrInPc) { try { scrInPc.ontrack = null; scrInPc.onicecandidate = null; scrInPc.close(); } catch {} scrInPc = null; }
  scrInFrom = null;
  inPendingIce = [];
  document.querySelectorAll('#snmRemoteScrVid').forEach(v => { try { v.pause(); v.srcObject = null; v.load(); v.remove(); } catch {} });
  const st = document.getElementById('snmScreenStage');
  if (st && !_scrStream) { st.replaceChildren(); st.style.display = 'none'; }
};

    const handleScreenRtcSignal = async (sig) => {
      if (!sig || !sig.signal || sig.from === myPeerId) return;
      if (sig.to && sig.to !== myPeerId) return;
      const d = sig.signal;

      if (d.type === 'scr-offer' && d.sdp) {
        closeIncomingScreen();
        scrInFrom = sig.from;
        inPendingIce = [];
        const pc = new RTCPeerConnection(rtcCfg);
        scrInPc = pc;
        pc.ontrack = (ev) => {
          const st = document.getElementById('snmScreenStage');
          if (st && ev.streams && ev.streams[0]) {
            st.style.flex = '3';
            st.innerHTML = '<span style="position:absolute;top:10px;left:12px;background:rgba(15,23,42,.88);color:#fde047;border:1px solid #eab308;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:900;z-index:2;">🖥️ Écran de ' + String(sig.name || 'Conférencier').replace(/</g,'&lt;') + '</span><video id="snmRemoteScrVid" autoplay playsinline muted style="width:100%;height:100%;object-fit:contain;background:#000;"></video>';
            st.style.display = 'flex';
            const rv = document.getElementById('snmRemoteScrVid');
            if (rv) { rv.srcObject = ev.streams[0]; rv.play().catch(() => {}); }
            if (ev.track) ev.track.onended = () => closeIncomingScreen();
          }
        };
        pc.onicecandidate = (e) => {
          if (e.candidate) sendSignal({ to: sig.from, signal: { type: 'scr-ice', cand: e.candidate } });
        };
        pc.onconnectionstatechange = () => {
          if (pc.connectionState === 'failed' || pc.connectionState === 'closed') closeIncomingScreen();
        };
        await pc.setRemoteDescription(new RTCSessionDescription(d.sdp));
        for (const c of inPendingIce) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
        inPendingIce = [];
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        await sendSignal({ to: sig.from, signal: { type: 'scr-answer', sdp: ans } });
      } else if (d.type === 'scr-answer' && d.sdp) {
        const pc = scrOutPeers.get(sig.from);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(d.sdp));
          const q = outPendingIce.get(sig.from) || [];
          for (const c of q) { try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {} }
          outPendingIce.delete(sig.from);
        }
      } else if (d.type === 'scr-ice' && d.cand) {
        const outPc = scrOutPeers.get(sig.from);
        if (outPc) {
          if (outPc.remoteDescription) { try { await outPc.addIceCandidate(new RTCIceCandidate(d.cand)); } catch {} }
          else { (outPendingIce.get(sig.from) || []).push(d.cand); }
        } else if (scrInPc && scrInFrom === sig.from) {
          if (scrInPc.remoteDescription) { try { await scrInPc.addIceCandidate(new RTCIceCandidate(d.cand)); } catch {} }
          else { inPendingIce.push(d.cand); }
        }
      } else if (d.type === 'scr-stop') {
        closeIncomingScreen();
      }
    };

    const _scrBtn = document.getElementById('snmScreen');
    let _scrStream = null, _scrTimer = null;
    const _stopScr = () => {
      if (_scrTimer) { clearInterval(_scrTimer); _scrTimer = null; }
      if (_scrStream) { _scrStream.getTracks().forEach(t => t.stop()); _scrStream = null; }
      if (_scrBtn) { _scrBtn.textContent = '🖥️ Écran'; _scrBtn.classList.remove('gold'); }
      const st = document.getElementById('snmScreenStage');
      if (st) st.style.display = 'none';
      fetch('/api/visio/' + encodeURIComponent(rawSlug) + '/screen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"active":false}' }).catch(() => {});
    };
    if (_scrBtn) {
      _scrBtn.onclick = async function(ev) {
        ev.preventDefault();
        if (_scrStream) { _stopScr(); sendSignal({ chat: '📷 A arrêté le partage d’écran.' }); return; }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
          alert('ℹ️ Le partage d’écran se lance depuis un PC / Mac.');
          return;
        }
        try {
          scrSessionId = Date.now(); _scrStream = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: 'monitor' }, audio: false });
          _scrBtn.textContent = '🛑 Arrêter écran';
          _scrBtn.classList.add('gold');
          sendSignal({ chat: '🖥️ Partage son écran en direct.' });
          const v = document.createElement('video');
          v.srcObject = _scrStream; v.muted = true; await v.play();
          const c = document.createElement('canvas');
          const x = c.getContext('2d');
          _scrStream.getVideoTracks()[0].onended = () => { _stopScr(); sendSignal({ chat: '📷 A arrêté le partage d’écran.' }); };
          _scrTimer = setInterval(() => {
            if (!_scrStream || v.readyState < 2) return;
            const w = Math.min(640, v.videoWidth || 640);
            const h = Math.round(w * ((v.videoHeight || 450) / (v.videoWidth || 800)));
            c.width = w; c.height = h; x.drawImage(v, 0, 0, w, h);
            const jpg = c.toDataURL('image/jpeg', 0.52);
            const st = document.getElementById('snmScreenStage');
            const im = document.getElementById('snmScreenImg');
            const tg = document.getElementById('snmScreenTag');
            if (st && im) { st.style.display = 'flex'; im.src = jpg; if (tg) tg.textContent = '🖥️ Écran de ' + userName; }
            fetch('/api/visio/' + encodeURIComponent(rawSlug) + '/screen', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ active: true, author: userName, frame: jpg })
            }).catch(() => {});
          }, 700);
        } catch (err) {
          alert('⚠️ Partage annulé ou bloqué par le navigateur : ' + (err && err.message ? err.message : err));
          _stopScr();
        }
      };
    }
        let _lastScrSeq = 0, _emptyCount = 0;
    const _cleanPollScreen = async () => { return;
      if (closed) return;
      if (!_scrStream) {
        try {
          const r = await fetch('/api/visio/' + encodeURIComponent(rawSlug) + '/screen', {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
          });
          const d = await r.json();
          const st = document.getElementById('snmScreenStage');
          const im = document.getElementById('snmScreenImg');
          const tg = document.getElementById('snmScreenTag');
          if (d && d.ok && d.screen && d.screen.frame && st && im) {
            _emptyCount = 0;
            if (d.screen.seq !== _lastScrSeq) {
              _lastScrSeq = d.screen.seq || Date.now();
              im.src = d.screen.frame;
            }
            st.style.display = 'flex';
            if (tg) tg.textContent = '🖥️ Écran de ' + d.screen.author;
          } else if (st) {
            _emptyCount++;
            if (_emptyCount >= 3) { st.style.display = 'none'; _lastScrSeq = 0; }
          }
        } catch {}
      }
      if (!closed) setTimeout(_cleanPollScreen, 750);
    };
    _cleanPollScreen();
    document.getElementById('snmChatBtn').onclick = () => document.getElementById('snmChatBox').classList.toggle('open');
    document.getElementById('snmChatClose').onclick = () => document.getElementById('snmChatBox').classList.remove('open');
    document.getElementById('snmHand').onclick = function() {
      handOn = !handOn;
      this.classList.toggle('gold', handOn);
      sendSignal(handOn ? { chat: '✋ Demande la parole.' } : {});
    };
    document.getElementById('snmEmo1').onclick = () => { popEmo('❤️'); sendSignal({ signal: { type: 'emo', emo: '❤️' } }); };
    document.getElementById('snmEmo2').onclick = () => { popEmo('👏'); sendSignal({ signal: { type: 'emo', emo: '👏' } }); };
    document.getElementById('snmForm').onsubmit = async (e) => { e.preventDefault(); const inp = document.getElementById('snmInp'); const txt = inp.value.trim(); if (!txt) return; inp.value = ''; await sendSignal({ chat: txt }); };
    document.getElementById('snmWa').onclick = () => {
      const waBase = ['https://', 'api.', 'whatsapp.', 'com/send?text='].join('');
      window.open(waBase + encodeURIComponent('📹 Rejoins notre visioconférence SAHELNET (' + cleanTitle + ') :\n' + inviteUrl), '_blank');
    };
    document.getElementById('snmCopy').onclick = async () => {
      try { await navigator.clipboard?.writeText(inviteUrl); } catch {}
      alert('✅ Lien copié :\n' + inviteUrl);
    };
  };

  function openPending() {
    const sp = new URLSearchParams(window.location.search || '');
    const slug = sp.get('visio') || sp.get('room');
    if (slug && !document.getElementById('snMeetOverlay')) {
      window.joinVisioCall(slug, sp.get('title') || ('Conférence ' + slug));
    }
  }
  window.addEventListener('load', () => setTimeout(openPending, 400));
  setTimeout(openPending, 1000);
})();
































