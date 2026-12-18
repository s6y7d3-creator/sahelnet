(function() {
  function authH() { return { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }; }
  function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

  window.loadFacebookStories = async function() {
    const box = document.getElementById('dynamicUserStories');
    if (!box) return;
    document.querySelectorAll('.fb-story-dynamic-card').forEach(el => el.remove());
    try {
      const r = await fetch('/api/stories', { headers: authH() });
      const stories = r.ok ? await r.json() : [];
      if (!Array.isArray(stories) || !stories.length) { box.innerHTML = ''; return; }

      const groups = [];
      const byUser = {};
      stories.forEach(st => {
        const uid = String(st.authorId || st.userId || (st.user && st.user.id) || (st.user && st.user.name) || 'user').toLowerCase().trim();
        if (!byUser[uid]) {
          byUser[uid] = { userId: uid, author: (st.user && st.user.name) ? st.user.name : 'Membre AES', items: [] };
          groups.push(byUser[uid]);
        }
        byUser[uid].items.push(st);
      });
      window._fbStoryGroups = groups;

      box.innerHTML = groups.map((g, gIdx) => {
        const last = g.items[0];
        const m = last.mediaUrl || '';
        const isVid = m.includes('/video/') || /\.(mp4|webm|mov)$/i.test(m);
        const bg = (!isVid && m)
          ? `background:linear-gradient(to top,rgba(0,0,0,0.85),rgba(0,0,0,0.12)),url('${m}') center/cover;`
          : `background:${last.bgColor || 'linear-gradient(160deg,#0f172a,#1e3a8a)'};`;
        const badge = g.items.length > 1 ? `<span style="position:absolute;top:8px;right:8px;z-index:3;background:#1877f2;color:#fff;font-size:11px;font-weight:900;padding:2px 6px;border-radius:99px;">${g.items.length}</span>` : '';
        return `<div onclick="openFbStoryGroup(${gIdx}, 0)" style="min-width:112px;width:112px;height:175px;border-radius:12px;${bg}color:#fff;padding:9px;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;position:relative;overflow:hidden;flex-shrink:0;border:2.5px solid #1877f2;">${badge}${isVid ? `<video src="${m}" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;"></video>` : ''}<div style="position:relative;z-index:2;width:34px;height:34px;border-radius:50%;background:#1877f2;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;">${esc(g.author.charAt(0).toUpperCase())}</div>${!m && last.caption ? `<div style="position:relative;z-index:2;font-size:12px;font-weight:800;text-align:center;line-height:1.2;max-height:68px;overflow:hidden;">${esc(last.caption)}</div>` : ''}<div style="position:relative;z-index:2;font-size:12px;font-weight:800;text-shadow:0 1px 4px rgba(0,0,0,0.95);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(g.author)}</div></div>`;
      }).join('');
    } catch (e) {}
  };

  window.openFbStoryGroup = function(gIdx, sIdx) {
    const groups = window._fbStoryGroups || [];
    const g = groups[gIdx];
    if (!g || !g.items.length) return;
    let idx = sIdx || 0;
    let ov = document.getElementById('fbStoryOverlay');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'fbStoryOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#000;z-index:100020;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;';

    function draw() {
      const st = g.items[idx];
      if (!st) { ov.remove(); return; }
      const m = st.mediaUrl || '';
      const isVid = m.includes('/video/') || /\.(mp4|webm|mov)$/i.test(m);
      const isMine = (typeof currentUser !== 'undefined' && currentUser && st.userId === currentUser.id);
      const bars = g.items.map((_, i) => `<div style="flex:1;height:3px;border-radius:3px;background:${i <= idx ? '#fff' : 'rgba(255,255,255,0.35)'};"></div>`).join('');
      const ems = ['❤️','👍','😂','😮','🔥','👏'].map(e => `<button onclick="alert('Réaction ${e} envoyée à ${esc(g.author)} !')" style="background:rgba(255,255,255,0.2);border:none;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:20px;">${e}</button>`).join('');
      const delBtn = isMine ? `<button onclick="window._delFbStory(${st.id})" style="background:#dc2626;border:none;color:#fff;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;margin-right:6px;">🗑️ Supprimer</button>` : '';
      ov.innerHTML = `<div style="position:relative;width:100%;max-width:440px;height:100vh;background:${st.bgColor || '#0f172a'};display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;"><div style="position:relative;z-index:10;padding:10px 14px;background:linear-gradient(to bottom,rgba(0,0,0,0.85),transparent);"><div style="display:flex;gap:4px;margin-bottom:8px;">${bars}</div><div style="display:flex;justify-content:space-between;align-items:center;"><div style="font-weight:900;font-size:15px;">📸 ${esc(g.author)} <span style="font-size:11px;opacity:0.8;">(${idx + 1}/${g.items.length})</span></div><div>${delBtn}<button onclick="document.getElementById('fbStoryOverlay').remove()" style="background:rgba(255,255,255,0.25);border:none;color:#fff;width:34px;height:34px;border-radius:50%;font-weight:900;cursor:pointer;">✕</button></div></div></div><div style="flex:1;display:flex;align-items:center;justify-content:center;position:relative;">${m ? (isVid ? `<video src="${m}" autoplay controls playsinline style="width:100%;height:100%;object-fit:contain;"></video>` : `<img src="${m}" style="width:100%;height:100%;object-fit:contain;">`) : `<div style="padding:28px;font-size:24px;font-weight:900;text-align:center;">${esc(st.caption || '')}</div>`}<div onclick="window._stepFbStory(-1)" style="position:absolute;left:0;top:0;bottom:0;width:25%;cursor:pointer;"></div><div onclick="window._stepFbStory(1)" style="position:absolute;right:0;top:0;bottom:0;width:25%;cursor:pointer;"></div></div><div style="position:relative;z-index:10;padding:12px;background:linear-gradient(to top,rgba(0,0,0,0.92),transparent);">${m && st.caption ? `<div style="text-align:center;font-size:14px;margin-bottom:8px;">${esc(st.caption)}</div>` : ''}<div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px;">${ems}</div><div style="display:flex;gap:6px;"><input id="fbStoryReplyInp" placeholder="Répondre à ${esc(g.author)}..." style="flex:1;padding:9px 14px;border-radius:99px;border:1px solid rgba(255,255,255,0.35);background:rgba(255,255,255,0.15);color:#fff;font-size:13px;"><button onclick="window._replyFbStory(${st.userId})" style="background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-weight:800;cursor:pointer;">Envoyer</button></div></div></div>`;
    }
    window._stepFbStory = function(d) {
      idx += d;
      if (idx < 0) idx = 0;
      if (idx >= g.items.length) {
        if (gIdx + 1 < groups.length) { openFbStoryGroup(gIdx + 1, 0); return; }
        ov.remove(); return;
      }
      draw();
    };
    window._delFbStory = async function(id) {
      if (!confirm('Supprimer ce statut ?')) return;
      await fetch('/api/stories/' + id, { method: 'DELETE', headers: authH() });
      ov.remove();
      window.loadFacebookStories();
    };
    window._replyFbStory = async function(toUserId) {
      const inp = document.getElementById('fbStoryReplyInp');
      const txt = inp ? inp.value.trim() : '';
      if (!txt || !toUserId) return;
      await fetch('/api/messages/' + toUserId, { method: 'POST', headers: { ...authH(), 'Content-Type': 'application/json' }, body: JSON.stringify({ content: '📸 Réponse à votre statut : ' + txt }) });
      inp.value = '';
      alert('✅ Réponse envoyée en message privé !');
    };
    draw();
    document.body.appendChild(ov);
  };

  document.addEventListener('DOMContentLoaded', () => { setTimeout(window.loadFacebookStories, 700); setInterval(window.loadFacebookStories, 25000); });
})();