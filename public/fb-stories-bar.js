(function() {
  function authH() { return { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }; }
  window.loadFacebookStories = async function() {
    const box = document.getElementById('dynamicUserStories');
    if (!box) return;
    try {
      const r = await fetch('/api/stories', { headers: authH() });
      const stories = r.ok ? await r.json() : [];
      if (!Array.isArray(stories) || !stories.length) { box.innerHTML = ''; return; }
      window._fbStoriesList = stories;
      box.innerHTML = stories.map((st, idx) => {
        const m = st.mediaUrl || '';
        const isVid = m.includes('/video/') || /\.(mp4|webm|mov)$/i.test(m);
        const author = (st.user && st.user.name) ? st.user.name : 'Membre AES';
        const bg = (!isVid && m) ? `background:linear-gradient(to top,rgba(0,0,0,0.82),rgba(0,0,0,0.12)),url('${m}') center/cover;` : `background:${st.bgColor || 'linear-gradient(160deg,#0f172a,#1e3a8a)'};`;
        return `<div onclick="openFbStoryViewer(${idx})" style="min-width:112px;width:112px;height:175px;border-radius:12px;${bg}color:#fff;padding:9px;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;position:relative;overflow:hidden;flex-shrink:0;border:2px solid #1877f2;">${isVid ? `<video src="${m}" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;"></video>` : ''}<div style="position:relative;z-index:2;width:34px;height:34px;border-radius:50%;background:#1877f2;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;">${author.charAt(0).toUpperCase()}</div><div style="position:relative;z-index:2;font-size:12px;font-weight:800;text-shadow:0 1px 4px rgba(0,0,0,0.95);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${author}</div></div>`;
      }).join('');
    } catch (e) {}
  };
  window.openFbStoryViewer = function(startIdx) {
    const list = window._fbStoriesList || [];
    if (!list.length) return;
    let idx = startIdx || 0;
    let ov = document.getElementById('fbStoryOverlay');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'fbStoryOverlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#000;z-index:100020;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;';
    function draw() {
      const st = list[idx];
      if (!st) { ov.remove(); return; }
      const m = st.mediaUrl || '';
      const isVid = m.includes('/video/') || /\.(mp4|webm|mov)$/i.test(m);
      const author = (st.user && st.user.name) ? st.user.name : 'Membre AES';
      const ems = ['❤️','👍','😂','😮','🔥','👏'].map(e => `<button onclick="alert('Réaction ${e} envoyée !')" style="background:rgba(255,255,255,0.2);border:none;border-radius:50%;width:40px;height:40px;cursor:pointer;font-size:20px;">${e}</button>`).join('');
      ov.innerHTML = `<div style="position:relative;width:100%;max-width:440px;height:100vh;background:${st.bgColor || '#0f172a'};display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;"><div style="position:relative;z-index:10;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;background:linear-gradient(to bottom,rgba(0,0,0,0.8),transparent);"><div style="font-weight:900;font-size:15px;">📸 ${author}</div><button onclick="document.getElementById('fbStoryOverlay').remove()" style="background:rgba(255,255,255,0.25);border:none;color:#fff;width:34px;height:34px;border-radius:50%;font-weight:900;cursor:pointer;">✕</button></div><div style="flex:1;display:flex;align-items:center;justify-content:center;position:relative;">${m ? (isVid ? `<video src="${m}" autoplay controls playsinline style="width:100%;height:100%;object-fit:contain;"></video>` : `<img src="${m}" style="width:100%;height:100%;object-fit:contain;">`) : `<div style="padding:28px;font-size:24px;font-weight:900;text-align:center;">${st.caption || ''}</div>`}<div onclick="window._stepFbStory(-1)" style="position:absolute;left:0;top:0;bottom:0;width:28%;cursor:pointer;"></div><div onclick="window._stepFbStory(1)" style="position:absolute;right:0;top:0;bottom:0;width:28%;cursor:pointer;"></div></div><div style="position:relative;z-index:10;padding:12px;background:linear-gradient(to top,rgba(0,0,0,0.9),transparent);"><div style="display:flex;justify-content:center;gap:8px;">${ems}</div></div></div>`;
    }
    window._stepFbStory = function(d) { idx += d; if (idx < 0) idx = 0; if (idx >= list.length) { ov.remove(); return; } draw(); };
    draw();
    document.body.appendChild(ov);
  };
  document.addEventListener('DOMContentLoaded', () => { setTimeout(window.loadFacebookStories, 700); setInterval(window.loadFacebookStories, 25000); });
})();