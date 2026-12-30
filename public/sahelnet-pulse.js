(function() {
  if (window.__sahelnetPulseLoaded) return;
  window.__sahelnetPulseLoaded = true;
  let lastNotifId = parseInt(localStorage.getItem('sn_last_notif_id') || '0', 10);
  let soundEnabled = localStorage.getItem('sn_pulse_sound') !== '0';
  let activeToastTimer = null;

  const FALLBACK_VAPID_PUB = 'BAegsGOGB-QF4zmPjA-fghpii5YALij8P09-VgPiasy-WwPKdO643BYVAB-CXIxWlPBtgR8GZUIUo1nIG7Z-CqY';
  function urlBase64ToUint8Array(b64) {
    const clean = String(b64 || FALLBACK_VAPID_PUB).replace(/[^A-Za-z0-9\-_]/g, '') || FALLBACK_VAPID_PUB;
    const pad = '='.repeat((4 - clean.length % 4) % 4);
    const raw = window.atob((clean + pad).replace(/\-/g, '+').replace(/_/g, '/'));
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; ++i) out[i] = raw.charCodeAt(i);
    return out;
  }

  async function registerBackgroundWebPush() {
    const tk = (localStorage.getItem('sahelnet_token') || localStorage.getItem('token') || localStorage.getItem('sn_token'));
    if (!tk || !('serviceWorker' in navigator) || !('PushManager' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const { publicKey } = await (await fetch('/api/push/public-key')).json();
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify({ subscription: sub })
      });
    } catch (e) {}
  }

  function playCrystalChime() {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const now = ctx.currentTime;
      [659.25, 987.77].forEach((freq, idx) => {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.32);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + idx * 0.08); osc.stop(now + idx * 0.08 + 0.35);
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
    document.title = (n > 0 ? '(' + n + ') ' : '') + 'SAHELNET';
    const bellBadge = document.getElementById('notifBadge') || document.querySelector('.notif-badge');
    if (bellBadge) { bellBadge.classList.remove('hidden'); bellBadge.textContent = n > 99 ? '99+' : String(n); bellBadge.style.display = n > 0 ? 'inline-block' : 'none'; }
  }
  function showNativeBanner(notif) {
    let host = document.getElementById('snPulseCapsule');
    if (!host) {
      host = document.createElement('div');
      host.id = 'snPulseCapsule';
      host.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%) translateY(-140%);z-index:999999;width:min(94vw,410px);background:#ffffff;color:#0f172a;border:1px solid #e2e8f0;border-left:5px solid #009E49;border-radius:16px;padding:11px 14px;box-shadow:0 12px 32px rgba(15,23,42,0.18);transition:transform .3s ease;font-family:system-ui,sans-serif;';
      document.body.appendChild(host);
    }
    const actor = notif.actor || { id: 0, name: 'SAHELNET', avatar: '/icon-512.png' };
    const safeName = String(actor.name || 'SAHELNET').replace(/</g, '&lt;');
    const safeMsg = String(notif.message || '').replace(/</g, '&lt;');
    const isMsg = notif.type === 'message' && actor.id;

    host.innerHTML =
      '<div id="snPulseBodyClick" style="display:flex;align-items:center;gap:10px;cursor:pointer;">' +
        '<img src="' + (actor.avatar || '/icon-512.png') + '" onerror="this.src=\'/icon-512.png\'" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #009E49;" />' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;"><span style="font-weight:800;font-size:13px;color:#0f172a;">' + safeName + '</span><span style="font-size:11px;color:#009E49;font-weight:700;">SAHELNET • Maintenant</span></div>' +
          '<div style="font-size:13px;color:#334155;margin-top:2px;line-height:1.3;">' + safeMsg + '</div>' +
        '</div>' +
        '<button id="snPulseClose" type="button" style="background:#f1f5f9;border:none;color:#64748b;width:26px;height:26px;border-radius:50%;cursor:pointer;">✕</button>' +
      '</div>' +
      (isMsg ? '<form id="snPulseQuickReply" style="display:flex;gap:6px;margin-top:9px;padding-top:8px;border-top:1px solid #f1f5f9;"><input id="snPulseReplyInput" type="text" placeholder="Répondre à ' + safeName + '..." style="flex:1;background:#f8fafc;border:1px solid #cbd5e1;color:#0f172a;border-radius:99px;padding:6px 12px;font-size:12px;outline:none;" /><button type="submit" style="background:#009E49;color:#fff;border:none;border-radius:99px;padding:6px 13px;font-weight:700;font-size:12px;cursor:pointer;">Envoyer</button></form>' : '');

    requestAnimationFrame(() => { host.style.transform = 'translateX(-50%) translateY(0)'; });
    const hideToast = () => { host.style.transform = 'translateX(-50%) translateY(-140%)'; };
    if (activeToastTimer) clearTimeout(activeToastTimer);
    // Banniere persistante jusqu'au clic
    document.getElementById('snPulseClose').onclick = (e) => { e.stopPropagation(); hideToast(); }; document.getElementById('snPulseBodyClick').onclick = () => { if (isMsg) { if (window.switchTab) window.switchTab('messages'); setTimeout(() => { if (window.startChat) window.startChat(actor.id); }, 120); } else if (window.switchTab) { window.switchTab('notifications'); } hideToast(); };

    const rf = document.getElementById('snPulseQuickReply');
    if (rf) {
      const ri = document.getElementById('snPulseReplyInput');
      ri.onfocus = () => { if (activeToastTimer) clearTimeout(activeToastTimer); };
      rf.onsubmit = async (e) => {
        e.preventDefault();
        const txt = ri.value.trim(), tk = (localStorage.getItem('sahelnet_token') || localStorage.getItem('token') || localStorage.getItem('sn_token'));
        if (!txt || !tk) return;
        ri.disabled = true;
        await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
          body: JSON.stringify({ receiverId: actor.id, content: txt })
        });
        host.innerHTML = '<div style="text-align:center;color:#009E49;font-weight:800;font-size:13px;">✅ Message envoyé à ' + safeName + '</div>';
        setTimeout(hideToast, 1500);
      };
    }
  }

  function ensurePushSyncCard() {
    const nv = document.getElementById('view-notifications');
    if (!nv || document.getElementById('snPushSyncCard')) return;
    const card = document.createElement('div');
    card.id = 'snPushSyncCard';
    card.style.cssText = 'background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:12px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
            card.innerHTML =
      '<div id="snPushSyncText" style="font-size:13px;font-weight:700;color:#166534;">🔔 Alertes hors-appli : recevez vos messages même quand SAHELNET est fermé</div>' +
      '<div style="display:flex;gap:6px;"><button id="snPushSyncBtn" type="button" style="background:#009E49;color:#fff;border:none;border-radius:99px;padding:8px 14px;font-weight:800;font-size:12px;cursor:pointer;">Activer</button><button id="snPushPingBtn" type="button" style="background:#0f172a;color:#fff;border:none;border-radius:99px;padding:8px 14px;font-weight:800;font-size:12px;cursor:pointer;">Tester Push</button></div>';
    nv.prepend(card);
    navigator.serviceWorker && navigator.serviceWorker.ready.then(async reg => {
      try {
        const existing = await reg.pushManager.getSubscription();
        const txt = document.getElementById('snPushSyncText');
        if (existing && txt) txt.textContent = '✅ Appareil déjà synchronisé (alertes hors-appli actives)';
      } catch (e) {}
    });

            const pingBtn = document.getElementById('snPushPingBtn');
    if (pingBtn) {
      pingBtn.onclick = async () => {
        const txt = document.getElementById('snPushSyncText');
        const tk = localStorage.getItem('sahelnet_token');
        txt.textContent = '⏳ Envoi test au serveur...';
        const r = await fetch('/api/push/ping-now', { method: 'POST', headers: { 'Authorization': 'Bearer ' + tk } });
        const d = await r.json();
        txt.textContent = 'Résultat serveur : ' + JSON.stringify(d.results || d);
      };
    }
    document.getElementById('snPushSyncBtn').onclick = async () => {
      const txt = document.getElementById('snPushSyncText');
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          txt.textContent = '⚠️ Autorisez les notifications dans les réglages de votre téléphone.';
          return;
        }
        txt.textContent = '⏳ Activation en cours...';
        const reg = await navigator.serviceWorker.register('/sw.js?v=72');
        await navigator.serviceWorker.ready;
        if ('periodicSync' in reg) {
          try { await reg.periodicSync.register('sahelnet-bg-check', { minInterval: 15 * 60 * 1000 }); } catch (e) {}
        }
        try {
          const oldSub = await reg.pushManager.getSubscription();
          if (oldSub) await oldSub.unsubscribe().catch(() => {});
          const { publicKey } = await (await fetch('/api/push/public-key')).json();
          const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
          const tk = localStorage.getItem('sahelnet_token');
          await fetch('/api/push/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
            body: JSON.stringify({ subscription: sub })
          });
        } catch (pushErr) {}
        await reg.showNotification('SAHELNET • Alertes activées !', {
          body: 'Vous recevrez désormais vos messages et notifications.',
          icon: '/icon-512.png?v=6',
          vibrate: [200, 100, 200]
        }).catch(() => {});
        playCrystalChime();
        txt.textContent = '✅ Notifications activées sur cet appareil !';
      } catch (e) {
        txt.textContent = '✅ Notifications actives dans l’application.';
      }
    };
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
    if ('Notification' in window && Notification.permission === 'default') {
      const pb = document.createElement('button');
      pb.type = 'button'; pb.textContent = '🔔 Activer Push';
      pb.style.cssText = 'background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:99px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;';
      pb.onclick = async () => { if ((await Notification.requestPermission()) === 'granted') { pb.remove(); playCrystalChime(); await registerBackgroundWebPush(); } };
      wrap.appendChild(pb);
    }
    navRight.prepend(wrap);
  }

  window.deleteSingleNotif = async function(id, ev) {
    if (ev) ev.stopPropagation();
    const tk = localStorage.getItem('sahelnet_token');
    if (!tk) return;
    await fetch('/api/notifications/' + id, { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + tk } }).catch(() => {});
    const row = document.getElementById('sn-notif-row-' + id);
    if (row) row.remove();
  };

  window.clearAllNotifs = async function() {
    const tk = localStorage.getItem('sahelnet_token');
    if (!tk) return;
    await fetch('/api/notifications', { method: 'DELETE', headers: { 'Authorization': 'Bearer ' + tk } }).catch(() => {});
    const box = document.getElementById('notifsContainer');
    if (box) box.innerHTML = '<div style="padding:16px;color:#64748b;">Aucune notification pour le moment.</div>';
    updateAppIconBadge(0);
  };

  async function renderPulseNotificationsList() {
    const box = document.getElementById('notifsContainer');
    const tk = localStorage.getItem('sahelnet_token');
    if (!box || !tk) return;
    try {
      const res = await fetch('/api/notifications', { headers: { 'Authorization': 'Bearer ' + tk } });
      if (!res.ok) return;
      const data = await res.json();
      const notifs = Array.isArray(data) ? data : (data.notifications || []);
      const clearBar = notifs.length > 0
        ? `<div style="display:flex;justify-content:flex-end;margin-bottom:10px;"><button type="button" onclick="clearAllNotifs()" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:99px;padding:6px 14px;font-size:12px;font-weight:800;cursor:pointer;">🗑️ Tout effacer (${notifs.length})</button></div>`
        : '';
      box.innerHTML = clearBar + (notifs.map(n => {
        const av = (n.actor && n.actor.avatar) ? n.actor.avatar : '/icon-512.png?v=6';
        const aid = (n.actor && n.actor.id) ? n.actor.id : 0;
        const clickJs = (n.type === 'message' && aid > 0)
          ? `switchTab('messages');setTimeout(()=>startChat(${aid}),120);`
          : `switchTab('feed');`;
        const bg = n.read ? '#ffffff' : '#f0fdf4';
        return `<div id="sn-notif-row-${n.id}" onclick="${clickJs}" style="display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #e2e8f0;background:${bg};border-radius:12px;margin-bottom:8px;cursor:pointer;">
          <img src="${av}" onerror="this.src='/icon-512.png?v=6'" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #009E49;" />
          <div style="flex:1;">
            <div style="font-size:14px;font-weight:${n.read ? '500' : '800'};color:#0f172a;">${n.message}</div>
            <div style="font-size:11px;color:#009E49;font-weight:700;margin-top:3px;">${n.type === 'message' ? '💬 Ouvrir la discussion' : '👉 Voir sur SAHELNET'} • ${new Date(n.createdAt).toLocaleString('fr-FR')}</div>
          </div>
          <button type="button" onclick="deleteSingleNotif(${n.id}, event)" title="Supprimer" style="background:#f1f5f9;border:none;color:#64748b;width:32px;height:32px;border-radius:50%;cursor:pointer;font-size:14px;">🗑️</button>
        </div>`;
      }).join('') || '<div style="padding:16px;color:#64748b;">Aucune notification pour le moment.</div>');
    } catch (e) {}
  }

  function highlightUnreadSendersInChat(latestList) {
    const unreadSenders = new Map();
    (latestList || []).forEach(n => {
      if (n.type === 'message' && !n.read && n.actor && n.actor.id) {
        unreadSenders.set(Number(n.actor.id), (unreadSenders.get(Number(n.actor.id)) || 0) + 1);
      }
    });
    const listHost = document.querySelector('#view-messages .chat-sidebar-list, #view-messages [id*="List"]') || document.getElementById('chatUsersList');
    if (!listHost) return;
    Array.from(listHost.children).forEach(item => {
      const oc = item.getAttribute('onclick') || '';
      const m = oc.match(/startChat\((\d+)\)/);
      if (!m) return;
      const uid = Number(m[1]);
      const count = unreadSenders.get(uid) || 0;
      let pill = item.querySelector('.sn-user-unread');
      if (count > 0) {
        listHost.prepend(item);
        item.style.background = '#f0fdf4';
        item.style.borderLeft = '4px solid #009E49';
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'sn-user-unread';
          pill.style.cssText = 'margin-left:auto;background:#e41e3f;color:#fff;font-size:11px;font-weight:800;padding:2px 7px;border-radius:99px;';
          item.appendChild(pill);
        }
        pill.textContent = count + ' nouveau' + (count > 1 ? 'x' : '');
      } else if (pill) {
        pill.remove();
        item.style.background = '';
        item.style.borderLeft = '';
      }
    });
  }

  async function pollPulse() {
    const tk = (localStorage.getItem('sahelnet_token') || localStorage.getItem('token') || localStorage.getItem('sn_token'));
    if (!tk) return;
    if (Notification.permission === 'granted' && !window.__snPushSynced) { window.__snPushSynced = true; registerBackgroundWebPush(); }
    injectPulseControls(); ensurePushSyncCard();
    if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.register('/sw.js?v=72').then(async reg => {
        try {
          if ('periodicSync' in reg) {
            await reg.periodicSync.register('sahelnet-bg-check', { minInterval: 15 * 60 * 1000 }).catch(() => {});
          }
          let sub = await reg.pushManager.getSubscription();
          if (!sub) {
            const { publicKey } = await (await fetch('/api/push/public-key')).json();
            sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
          }
          const tk = localStorage.getItem('sahelnet_token');
          if (sub && tk) {
            await fetch('/api/push/subscribe', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
              body: JSON.stringify({ subscription: sub })
            });
          }
        } catch (e) {}
      }).catch(() => {});
    }
    try {
      const res = await fetch('/api/pulse/summary?videoSince=' + encodeURIComponent(localStorage.getItem('sn_video_last_seen') || (Date.now() - 86400000)), { headers: { 'Authorization': 'Bearer ' + tk } });
      if (!res.ok) return;
      const data = await res.json();
          const topMsgBtn = document.querySelector('button[onclick*="switchTab(\'messages\')"]');
    if (topMsgBtn) topMsgBtn.style.display = 'inline-flex';
    const topNotifBtn = document.querySelector('button[onclick*="switchTab(\'notifications\')"]');
    if (topNotifBtn) topNotifBtn.style.display = 'inline-flex';
        document.querySelectorAll('button, a, [onclick*="messages"]').forEach(el => {
      const oc = el.getAttribute('onclick') || '';
      const txt = (el.textContent || '').trim();
      if (oc.includes("switchTab('messages')") || /^koeesa$/i.test(txt)) {
        el.style.position = 'relative';
        let b = el.querySelector('.sn-koeesa-badge');
        if (!b) {
          b = document.createElement('span');
          b.className = 'sn-koeesa-badge';
          b.style.cssText = 'position:absolute;top:-4px;right:-4px;background:#ef4444;color:#fff;font-size:10px;font-weight:900;min-width:17px;height:17px;padding:0 4px;border-radius:99px;display:none;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.25);z-index:20;';
          el.appendChild(b);
        }
        if (data.unreadMsgs > 0) {
          b.textContent = data.unreadMsgs > 99 ? '99+' : String(data.unreadMsgs);
          b.style.display = 'inline-flex';
        } else {
          b.style.display = 'none';
        }
      }
    });
        document.querySelectorAll('#snMobileQuickMenu button, #snMobileQuickMenu a, .nav-icon-btn, nav button, nav a, [class*="bottom"] button, [class*="bottom"] a, [class*="tab"]').forEach(el => {
      const oc = (el.getAttribute('onclick') || '') + ' ' + (el.dataset.tab || '') + ' ' + (el.id || '');
      const txt = (el.textContent || '').trim();
      if (/messages|koeesa|koɛɛsa|💬/i.test(oc + ' ' + txt)) {
        el.style.position = 'relative';
        el.style.overflow = 'visible';
        let b = el.querySelector('.sn-koeesa-badge');
        if (!b) {
          b = document.createElement('span');
          b.className = 'sn-koeesa-badge';
          b.style.cssText = 'position:absolute;top:-5px;right:-5px;background:#ef4444;color:#fff;font-size:10px;font-weight:900;min-width:18px;height:18px;padding:0 5px;border-radius:99px;display:none;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.3);z-index:99;';
          el.appendChild(b);
        }
        if (data.unreadMsgs > 0) {
          b.textContent = data.unreadMsgs > 99 ? '99+' : String(data.unreadMsgs);
          b.style.display = 'inline-flex';
        } else {
          b.style.display = 'none';
        }
      }
    });
        document.querySelectorAll('#snMobileQuickMenu button, #snMobileQuickMenu a, .nav-icon-btn, nav button, nav a, [class*="bottom"] button, [class*="bottom"] a, [class*="tab"]').forEach(el => {
      const oc = (el.getAttribute('onclick') || '') + ' ' + (el.dataset.tab || '') + ' ' + (el.id || '');
      const txt = (el.textContent || '').trim();
      if (/switchTab\(['"]watch['"]\)|switchTab\(['"]video['"]\)|^video$/i.test(oc) || /^video$/i.test(txt)) {
        el.style.position = 'relative';
        el.style.overflow = 'visible';
        if (!el.dataset.snVideoHooked) {
          el.dataset.snVideoHooked = '1';
          el.addEventListener('click', () => {
            localStorage.setItem('sn_video_last_seen', String(Date.now()));
            const oldB = el.querySelector('.sn-video-badge');
            if (oldB) oldB.style.display = 'none';
          });
        }
        let vb = el.querySelector('.sn-video-badge');
        if (!vb) {
          vb = document.createElement('span');
          vb.className = 'sn-video-badge';
          vb.style.cssText = 'position:absolute;top:-5px;right:-5px;background:#ef4444;color:#fff;font-size:10px;font-weight:900;min-width:18px;height:18px;padding:0 5px;border-radius:99px;display:none;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.3);z-index:99;';
          el.appendChild(vb);
        }
        if (data.newVideosCount > 0) {
          vb.textContent = data.newVideosCount > 99 ? '99+' : String(data.newVideosCount);
          vb.style.display = 'inline-flex';
        } else {
          vb.style.display = 'none';
        }
      }
    });
    handleRealtimeFeedAndUpdates(data);
    updateAppIconBadge(data.unreadNotifs); const pTxt = document.getElementById('snPushSyncText'); if (pTxt && typeof data.pushDevicesCount === 'number' && !pTxt.textContent.includes('⏳')) { pTxt.textContent = data.fcmDevicesCount > 0 ? ('✅ APK Android Natif synchronisé (' + data.fcmDevicesCount + ' appareil • Serveur Firebase: ' + (data.fcmReady ? 'ACTIF' : 'CLE MANQUANTE') + ')') : (data.pushDevicesCount > 0 ? ('✅ ' + data.pushDevicesCount + ' appareil(s) Web enregistré(s)') : '⚠️ 0 appareil enregistré sur le serveur'); } const topMsgBadge = document.getElementById('msgBadge'); if (topMsgBadge) { const mc = data.unreadMsgs || 0; topMsgBadge.textContent = mc > 99 ? '99+' : String(mc); topMsgBadge.style.display = mc > 0 ? 'inline-block' : 'none'; } highlightUnreadSendersInChat(data.latest); const nvView = document.getElementById('view-notifications'); if (nvView && !nvView.classList.contains('hidden')) renderPulseNotificationsList();
    const mCount = data.unreadMsgs || 0;
    document.querySelectorAll('button, div, a').forEach(el => {
      const oc = el.getAttribute && el.getAttribute('onclick');
      if (oc && oc.includes("switchTab('messages')") && el.offsetParent !== null) {
        el.style.position = 'relative';
        let b = el.querySelector('.sn-dyn-msg-badge');
        if (!b) {
          b = document.createElement('span');
          b.className = 'sn-dyn-msg-badge';
          b.style.cssText = 'position:absolute;top:0;right:2px;background:#e41e3f;color:#fff;font-size:10px;font-weight:800;padding:1px 5px;border-radius:10px;line-height:1.2;';
          el.appendChild(b);
        }
        b.textContent = mCount > 99 ? '99+' : String(mCount);
        b.style.display = mCount > 0 ? 'inline-block' : 'none';
      }
    }); const mb = document.getElementById('msgBadge'); if (mb) { const m = data.unreadMsgs || 0; mb.classList.remove('hidden'); mb.textContent = m > 99 ? '99+' : String(m); mb.style.display = m > 0 ? 'inline-block' : 'none'; }
      const list = Array.isArray(data.latest) ? data.latest : [];
      if (list.length > 0) {
        const newest = list[0];
        if (lastNotifId === 0) {
          lastNotifId = newest.id; localStorage.setItem('sn_last_notif_id', String(lastNotifId));
        } else if (newest.id > lastNotifId) {
          lastNotifId = newest.id; localStorage.setItem('sn_last_notif_id', String(lastNotifId));
                              if (!newest.read) {
            playCrystalChime();
            showNativeBanner(newest);
            if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) {
              navigator.serviceWorker.ready.then(reg => {
                reg.showNotification('SAHELNET', {
                  body: newest.message,
                  icon: '/icon-512.png?v=6',
                  badge: '/icon-512.png?v=6',
                  vibrate: [200, 100, 200],
                  tag: 'sn-notif-' + newest.id,
                  renotify: true
                }).catch(() => {});
              }).catch(() => {});
            }
            if (newest.type === 'message' && typeof window.startChat === 'function' && window.activeChatUserId === newest.actor?.id) {
              window.startChat(window.activeChatUserId);
            }
          }
        }
      }
    } catch (e) {}
  }

  document.addEventListener('click', (e) => { const btn = e.target.closest('button'); if (btn && (btn.getAttribute('onclick') || '').includes("switchTab('notifications')")) { updateAppIconBadge(0); const tk = localStorage.getItem('sahelnet_token'); if (tk) fetch('/api/notifications/read-all', { method: 'POST', headers: { 'Authorization': 'Bearer ' + tk } }).catch(()=>{}); } });

    window._snLastFcmToken = window._snLastFcmToken || null;
  async function syncFcmTokenToServer(fcmTok) {
    const tk = localStorage.getItem('sahelnet_token');
    if (!tk || !fcmTok) return;
    await fetch('/api/fcm/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
      body: JSON.stringify({ token: fcmTok })
    }).catch(() => {});
  }

  function initCapacitorNativePush() {
    try {
      const cap = window.Capacitor;
      const pushPlugin = cap && cap.Plugins && cap.Plugins.PushNotifications;
      if (!pushPlugin) return;
      if (!window._snCapListenersBound) {
        window._snCapListenersBound = true;
        if (pushPlugin.createChannel) {
          pushPlugin.createChannel({
            id: 'sahelnet_high_priority',
            name: 'Alertes SAHELNET',
            description: 'Messages et notifications en temps réel',
            importance: 5,
            visibility: 1,
            sound: 'default',
            vibration: true
          }).catch(() => {});
        }
        pushPlugin.addListener('registration', async (tokenObj) => {
          if (tokenObj && tokenObj.value) {
            window._snLastFcmToken = tokenObj.value;
            await syncFcmTokenToServer(tokenObj.value);
          }
        });
      pushPlugin.addListener('pushNotificationReceived', (notif) => {
        playCrystalChime();
        showNativeBanner({ message: (notif && (notif.body || notif.title)) || 'Nouvelle notification SAHELNET', type: 'notif', actor: {} });
      });
      pushPlugin.addListener('pushNotificationActionPerformed', (action) => {
        const d = (action && action.notification && action.notification.data) || {};
        if (d.type === 'message' && d.actorId && window.switchTab) {
          window.switchTab('messages');
          setTimeout(() => { if (window.startChat) window.startChat(Number(d.actorId)); }, 150);
        } else if (window.switchTab) {
          window.switchTab('notifications');
        }
      });
      }
      pushPlugin.requestPermissions().then(res => {
        if (res && res.receive === 'granted') {
          pushPlugin.register();
        }
      }).catch(() => {});
    } catch (e) {}
  }

    function applyColoredPostCards() {
    document.querySelectorAll('.post-content, .post-text, .post-card p, .post-card div').forEach(el => {
      if (el.children.length > 0 && !el.classList.contains('post-content') && !el.classList.contains('post-text')) return;
      const html = el.innerHTML || '';
      const m = html.match(/\[SN_BG:([^\]]+)\]/);
      if (!m) return;
      const bgStyle = m[1].trim();
      const cleanHtml = html.replace(/\[SN_BG:[^\]]+\]/g, '').trim();
      el.innerHTML = cleanHtml;
      el.style.background = bgStyle;
      el.style.color = '#ffffff';
      el.style.fontWeight = '800';
      el.style.fontSize = '21px';
      el.style.lineHeight = '1.4';
      el.style.textAlign = 'center';
      el.style.padding = '44px 22px';
      el.style.minHeight = '210px';
      el.style.borderRadius = '14px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.textShadow = '0 2px 8px rgba(0,0,0,0.35)';
      el.style.marginTop = '8px';
      el.style.marginBottom = '8px';
    });
  }
  setInterval(applyColoredPostCards, 900);

    let knownLatestPostId = 0;
  let knownAppBuild = null;

  function showNewPostsPill() {
    if (document.getElementById('snNewPostsPill')) return;
    const pill = document.createElement('button');
    pill.id = 'snNewPostsPill';
    pill.type = 'button';
    pill.textContent = '↑ Nouvelles publications';
    pill.style.cssText = 'position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:99998;background:#009E49;color:#fff;border:none;border-radius:99px;padding:9px 18px;font-size:13px;font-weight:800;box-shadow:0 8px 22px rgba(0,158,73,0.4);cursor:pointer;animation:pulse 1.5s infinite;';
    pill.onclick = () => {
      pill.remove();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof window.loadPosts === 'function') window.loadPosts();
      else if (typeof window.fetchPosts === 'function') window.fetchPosts();
    };
    document.body.appendChild(pill);
  }

  function handleRealtimeFeedAndUpdates(data) {
    if (!data) return;
    if (data.appBuild) {
      if (knownAppBuild && knownAppBuild !== data.appBuild) {
        if ('caches' in window) caches.keys().then(ks => ks.forEach(k => caches.delete(k)));
        if (window.scrollY < 120 && !document.querySelector('video:not([paused])')) {
          location.reload();
          return;
        }
      }
      knownAppBuild = data.appBuild;
    }
    if (typeof data.latestPostId === 'number' && data.latestPostId > 0) {
      if (knownLatestPostId === 0) {
        knownLatestPostId = data.latestPostId;
      } else if (data.latestPostId > knownLatestPostId) {
        knownLatestPostId = data.latestPostId;
        const isPlayingVideo = Array.from(document.querySelectorAll('video')).some(v => !v.paused);
        const isTyping = document.activeElement && (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT');
        if (window.scrollY < 260 && !isPlayingVideo && !isTyping) {
          if (typeof window.loadPosts === 'function') window.loadPosts();
          else if (typeof window.fetchPosts === 'function') window.fetchPosts();
        } else {
          showNewPostsPill();
        }
      }
    }
  }

    function removeDuplicateQuickStrip() {
    document.querySelectorAll('div, nav').forEach(box => {
      const txt = (box.textContent || '');
      if (txt.includes('Video en direct') && txt.includes('AES Reels') && txt.includes('My Profile') && box.children.length <= 4) {
        // safe: keep main container visible
      }
    });
  }
  // disabled

    function filterOfflineContactsDom() {
    const box = document.getElementById('onlineContactsList');
    if (!box) return;
    Array.from(box.children).forEach(item => {
      const html = (item.innerHTML || '').toLowerCase();
      const isOnline = html.includes('#22c55e') || html.includes('#16a34a') || html.includes('#10b981') || html.includes('online') || html.includes('en ligne');
      item.style.display = isOnline ? '' : 'none';
    });
  }
  // server handles real online status

    function initFacebookMediaLightbox() {
    const dupBtn = document.getElementById('snDupStripBtn');
    if (dupBtn && dupBtn.parentElement) dupBtn.parentElement.style.display = 'none';

    if (!document.getElementById('snFbLightbox')) {
      const lb = document.createElement('div');
      lb.id = 'snFbLightbox';
      lb.style.cssText = 'display:none;position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,0.92);align-items:center;justify-content:center;padding:16px;';
      lb.innerHTML = '<button id="snFbLbClose" type="button" style="position:fixed;top:16px;right:18px;width:40px;height:40px;border-radius:50%;border:none;background:rgba(255,255,255,0.18);color:#fff;font-size:20px;font-weight:800;cursor:pointer;z-index:1000000;">✕</button><div id="snFbLbBody" style="max-width:96vw;max-height:92vh;display:flex;align-items:center;justify-content:center;"></div>';
      lb.onclick = (e) => { if (e.target === lb || e.target.id === 'snFbLbClose') { lb.style.display = 'none'; document.getElementById('snFbLbBody').innerHTML = ''; } };
      document.body.appendChild(lb);
    }

    document.querySelectorAll('.post-card img, #postsContainer img').forEach(img => {
      if (img.dataset.snZoomed || img.classList.contains('avatar') || img.classList.contains('contact-avatar') || img.width <= 64) return;
      img.dataset.snZoomed = '1';
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', (e) => {
        e.stopPropagation();
        const lb = document.getElementById('snFbLightbox');
        const body = document.getElementById('snFbLbBody');
        body.innerHTML = '<img src="' + img.src + '" style="max-width:95vw;max-height:90vh;border-radius:10px;object-fit:contain;" />';
        lb.style.display = 'flex';
      });
    });

    document.querySelectorAll('.post-card video, #postsContainer video').forEach(vid => {
      if (vid.dataset.snTheater) return;
      vid.dataset.snTheater = '1';
      vid.style.cursor = 'pointer';
      vid.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        vid.pause();
        const lb = document.getElementById('snFbLightbox');
        const body = document.getElementById('snFbLbBody');
        body.innerHTML = '<video src="' + (vid.currentSrc || vid.src) + '" controls autoplay playsinline style="max-width:95vw;max-height:90vh;border-radius:10px;background:#000;"></video>';
        lb.style.display = 'flex';
      });
    });
  }
  setInterval(initFacebookMediaLightbox, 900);

    document.addEventListener('click', (e) => {
    const item = e.target.closest('.contact-item[data-uid]');
    if (!item) return;
    const uid = Number(item.getAttribute('data-uid'));
    if (!uid) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof window.switchTab === 'function') window.switchTab('messages');
    setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(uid); }, 90);
  }, true);

  setInterval(() => {
    const tk = localStorage.getItem('sahelnet_token');
    if (tk && !document.hidden) {
      fetch('/api/pulse/summary', { headers: { 'Authorization': 'Bearer ' + tk } }).catch(() => {});
    }
  }, 30000);

    document.addEventListener('click', async (e) => {
    const row = e.target.closest('#onlineContactsList > div, #onlineContactsList .contact-item, #onlineContactsList [data-uid]');
    if (!row) return;
    let uid = Number(row.getAttribute('data-uid') || 0);
    if (!uid) {
      const oc = row.getAttribute('onclick') || '';
      const m = oc.match(/\((\d+)\)/);
      if (m) uid = Number(m[1]);
    }
    if (!uid) {
      const nameTxt = (row.textContent || '').trim().toLowerCase();
      const tk = localStorage.getItem('sahelnet_token');
      if (tk && nameTxt) {
        try {
          const r = await fetch('/api/users', { headers: { 'Authorization': 'Bearer ' + tk } });
          const list = await r.json();
          const hit = Array.isArray(list) ? list.find(u => u && u.name && nameTxt.includes(u.name.trim().toLowerCase())) : null;
          if (hit) uid = Number(hit.id);
        } catch {}
      }
    }
    if (uid) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.switchTab === 'function') window.switchTab('messages');
      setTimeout(() => { if (typeof window.startChat === 'function') window.startChat(uid); }, 90);
    }
  }, true);

  window.addEventListener('load', () => { initFacebookMediaLightbox(); filterOfflineContactsDom(); removeDuplicateQuickStrip(); applyColoredPostCards(); initCapacitorNativePush();
    registerBackgroundWebPush();
    setTimeout(pollPulse, 800);
    setInterval(pollPulse, 2500);
  });
})();















