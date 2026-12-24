(function() {
  if (window.__sahelnetPulseLoaded) return;
  window.__sahelnetPulseLoaded = true;
  let lastNotifId = parseInt(localStorage.getItem('sn_last_notif_id') || '0', 10);
  let soundEnabled = localStorage.getItem('sn_pulse_sound') !== '0';
  let activeToastTimer = null;

  function playCrystalChime() {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);
        gain.gain.setValueAtTime(0.001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.35);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + idx * 0.09); osc.stop(now + idx * 0.09 + 0.38);
      });
    } catch (e) {}
  }

  function updateAppIconBadge(count) {
    const n = Math.max(0, parseInt(count || 0, 10));
    try {
      if ('setAppBadge' in navigator) {
        if (n > 0) navigator.setAppBadge(n).catch(() => {});
        else if ('clearAppBadge' in navigator) navigator.clearAppBadge().catch(() => {});
      }
    } catch (e) {}
    document.title = (n > 0 ? '(' + n + ') ' : '') + 'SAHELNET — Réseau Social AES';
    const bellBadge = document.getElementById('notifBadge') || document.querySelector('.notif-badge');
    if (bellBadge) {
      bellBadge.textContent = n > 99 ? '99+' : String(n);
      bellBadge.style.display = n > 0 ? 'inline-block' : 'none';
    }
  }

  function triggerSystemNotification(notif) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      const actor = notif.actor || {};
      const n = new Notification((actor.name || 'SAHELNET') + ' • SAHELNET', {
        body: notif.message || 'Nouvelle activité',
        icon: actor.avatar || '/icon-512.png',
        badge: '/icon-512.png',
        tag: 'sahelnet-' + notif.id
      });
      n.onclick = () => { window.focus(); n.close(); };
    } catch (e) {}
  }

  function showDynamicCapsule(notif) {
    let host = document.getElementById('snPulseCapsule');
    if (!host) {
      host = document.createElement('div');
      host.id = 'snPulseCapsule';
      host.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%) translateY(-140%);z-index:999999;width:min(94vw,430px);background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;border:1px solid #22c55e;border-radius:22px;padding:12px 14px;box-shadow:0 18px 45px rgba(0,0,0,0.45);transition:transform .35s ease;font-family:system-ui,sans-serif;';
      document.body.appendChild(host);
    }
    const actor = notif.actor || { id: 0, name: 'SAHELNET', avatar: '/icon-512.png' };
    const safeName = String(actor.name || 'Membre').replace(/</g, '&lt;');
    const safeMsg = String(notif.message || '').replace(/</g, '&lt;');
    const isMsg = notif.type === 'message' && actor.id;

    host.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;">' +
        '<img src="' + (actor.avatar || '/icon-512.png') + '" onerror="this.src=\'/icon-512.png\'" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #22c55e;" />' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-weight:800;font-size:13px;color:#4ade80;">' + safeName + '</div>' +
          '<div style="font-size:13px;color:#f1f5f9;line-height:1.3;">' + safeMsg + '</div>' +
        '</div>' +
        '<button id="snPulseClose" type="button" style="background:rgba(255,255,255,0.12);border:none;color:#fff;width:26px;height:26px;border-radius:50%;cursor:pointer;">✕</button>' +
      '</div>' +
      (isMsg ? '<form id="snPulseQuickReply" style="display:flex;gap:6px;margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.12);"><input id="snPulseReplyInput" type="text" placeholder="Répondre vite..." style="flex:1;background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);color:#fff;border-radius:99px;padding:6px 12px;font-size:12px;outline:none;" /><button type="submit" style="background:#22c55e;color:#052e16;border:none;border-radius:99px;padding:6px 12px;font-weight:800;font-size:12px;cursor:pointer;">Envoyer</button></form>' : '');

    requestAnimationFrame(() => { host.style.transform = 'translateX(-50%) translateY(0)'; });
    const hideToast = () => { host.style.transform = 'translateX(-50%) translateY(-140%)'; };
    if (activeToastTimer) clearTimeout(activeToastTimer);
    activeToastTimer = setTimeout(hideToast, isMsg ? 9000 : 5500);
    document.getElementById('snPulseClose').onclick = hideToast;

    const rf = document.getElementById('snPulseQuickReply');
    if (rf) {
      const ri = document.getElementById('snPulseReplyInput');
      ri.onfocus = () => { if (activeToastTimer) clearTimeout(activeToastTimer); };
      rf.onsubmit = async (e) => {
        e.preventDefault();
        const txt = ri.value.trim(), tk = localStorage.getItem('sahelnet_token');
        if (!txt || !tk) return;
        ri.disabled = true;
        await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
          body: JSON.stringify({ receiverId: actor.id, content: txt })
        });
        host.innerHTML = '<div style="text-align:center;color:#4ade80;font-weight:800;font-size:13px;">✅ Réponse envoyée !</div>';
        setTimeout(hideToast, 1600);
      };
    }
  }

  function injectPulseControls() {
    const navRight = document.querySelector('.nav-right') || document.querySelector('header');
    if (!navRight || document.getElementById('snPulseBarControls')) return;
    const wrap = document.createElement('div');
    wrap.id = 'snPulseBarControls';
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:6px;margin-right:6px;';
    const sb = document.createElement('button');
    sb.type = 'button'; sb.textContent = soundEnabled ? '🔊' : '🔇';
    sb.style.cssText = 'background:#f0f2f5;border:none;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:15px;';
    sb.onclick = () => { soundEnabled = !soundEnabled; localStorage.setItem('sn_pulse_sound', soundEnabled ? '1' : '0'); sb.textContent = soundEnabled ? '🔊' : '🔇'; if (soundEnabled) playCrystalChime(); };
    wrap.appendChild(sb);
    const testBtn = document.createElement('button');
    testBtn.type = 'button'; testBtn.textContent = '🧪'; testBtn.title = 'Tester une notification SAHELNET Pulse';
    testBtn.style.cssText = 'background:#f0f2f5;border:none;border-radius:50%;width:34px;height:34px;cursor:pointer;font-size:15px;';
    testBtn.onclick = () => {
      const demo = { id: Date.now(), type: 'message', read: false, message: '💬 Test en direct : Bienvenue sur SAHELNET Pulse !', actor: { id: 0, name: 'SAHELNET Système', avatar: '/icon-512.png' } };
      playCrystalChime();
      showDynamicCapsule(demo);
      triggerSystemNotification(demo);
      updateAppIconBadge(1);
    };
    wrap.appendChild(testBtn);
    if ('Notification' in window && Notification.permission === 'default') {
      const pb = document.createElement('button');
      pb.type = 'button'; pb.textContent = '🔔 Alertes';
      pb.style.cssText = 'background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:99px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;';
      pb.onclick = async () => { if ((await Notification.requestPermission()) === 'granted') { pb.remove(); playCrystalChime(); } };
      wrap.appendChild(pb);
    }
    navRight.prepend(wrap);
  }

  async function pollPulse() {
    const tk = localStorage.getItem('sahelnet_token');
    if (!tk) return;
    injectPulseControls();
    try {
      const res = await fetch('/api/pulse/summary', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (!res.ok) return;
      const data = await res.json();
      updateAppIconBadge(data.totalUnread);
      const list = Array.isArray(data.latest) ? data.latest : [];
      if (list.length > 0) {
        const newest = list[0];
        if (lastNotifId === 0) {
          lastNotifId = newest.id; localStorage.setItem('sn_last_notif_id', String(lastNotifId));
        } else if (newest.id > lastNotifId) {
          lastNotifId = newest.id; localStorage.setItem('sn_last_notif_id', String(lastNotifId));
          if (!newest.read) { playCrystalChime(); showDynamicCapsule(newest); triggerSystemNotification(newest); }
        }
      }
    } catch (e) {}
  }

  window.addEventListener('load', () => { setTimeout(pollPulse, 800); setInterval(pollPulse, 2500); });
})();

