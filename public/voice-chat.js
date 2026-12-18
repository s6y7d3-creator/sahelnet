(function() {
  let mediaRecorder = null, audioChunks = [], recTimer = null, recSec = 0;
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function renderBubbleContent(txt) {
    const t = String(txt || '').trim();
    if (t.startsWith('[VOICE]')) {
      return '<div style="font-size:11px;font-weight:700;margin-bottom:4px;">🎤 Note Vocale AES</div><audio controls src="' + esc(t.slice(7).trim()) + '" style="max-width:220px;height:34px;"></audio>';
    }
    if (t.startsWith('[IMG]')) {
      const url = t.slice(5).trim();
      return '<a href="' + esc(url) + '" target="_blank"><img src="' + esc(url) + '" style="max-width:220px;max-height:220px;border-radius:10px;display:block;" /></a>';
    }
    if (t.startsWith('[VIDEO]')) {
      const rest = t.slice(7).trim(), idx = rest.indexOf('|');
      const fname = idx > -1 ? rest.slice(0, idx) : 'Vidéo AES', url = idx > -1 ? rest.slice(idx + 1) : rest;
      return '<div style="font-size:11px;font-weight:800;margin-bottom:4px;">🎬 ' + esc(fname) + '</div><video controls playsinline src="' + esc(url) + '" style="width:100%;max-width:260px;border-radius:10px;background:#000;display:block;"></video>';
    }
    if (t.startsWith('[FILE]')) {
      const rest = t.slice(6).trim(), idx = rest.indexOf('|');
      const fname = idx > -1 ? rest.slice(0, idx) : 'Document';
      let url = idx > -1 ? rest.slice(idx + 1) : rest;
      if (url.includes('/image/upload/') && /\.(pdf|zip|rar|doc|docx|xls|xlsx|ppt|pptx|apk|txt)$/i.test(fname)) {
        url = url.replace('/image/upload/', '/raw/upload/');
      }
      return '<a href="' + esc(url) + '" target="_blank" download="' + esc(fname) + '" style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:8px;font-weight:800;padding:4px 2px;"><span style="font-size:20px;">📄</span><span style="text-decoration:underline;word-break:break-all;">' + esc(fname) + '</span></a>';
    }
    return esc(t);
  }

  async function renderChatWithReceipts(friendId) {
    const box = document.getElementById('chatBox');
    if (!box || !friendId) return;
    try {
      const r = await fetch('/api/messages/' + friendId, { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (!r.ok) return;
      const msgs = await r.json();
      const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : null;
      box.innerHTML = msgs.map(m => {
        const isMe = meId && m.senderId === meId;
        const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        const receipt = isMe ? (m.read ? '<span style="color:#bae6fd;font-weight:900;margin-left:6px;">✓✓ Reçu et lu</span>' : '<span style="opacity:0.78;margin-left:6px;">✓ Envoyé</span>') : '';
        return '<div style="display:flex;flex-direction:column;align-items:' + (isMe ? 'flex-end' : 'flex-start') + ';margin-bottom:10px;"><div style="max-width:78%;padding:9px 13px;border-radius:16px;background:' + (isMe ? '#1877f2' : '#f1f5f9') + ';color:' + (isMe ? '#fff' : '#0f172a') + ';font-size:14px;line-height:1.4;"><span>' + renderBubbleContent(m.content) + '</span><div style="font-size:10px;text-align:right;margin-top:4px;opacity:0.9;">' + timeStr + receipt + '</div></div></div>';
      }).join('');
      box.scrollTop = box.scrollHeight;
    } catch (e) {}
  }
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.startChat === 'function') {
      const origStart = window.startChat;
      window.startChat = async function(friendId, friendName) {
        await origStart(friendId, friendName);
        await renderChatWithReceipts(friendId);
      };
    }

    const inp = document.getElementById('chatInput');
    if (inp && inp.parentElement && !document.getElementById('btnChatFile')) {
      const row = inp.parentElement;
      const fileInp = document.createElement('input');
      fileInp.type = 'file'; fileInp.id = 'chatFileInput'; fileInp.style.display = 'none';
      fileInp.onchange = async function() {
        const file = this.files && this.files[0];
        if (!file) return;
        if (typeof activeChatUserId === 'undefined' || !activeChatUserId) return alert("Choisissez d'abord un contact.");
        const btnF = document.getElementById('btnChatFile');
        btnF.disabled = true; btnF.textContent = '⏳';
        try {
          const up = await window.uploadLargeFileDirect(file, pct => { btnF.textContent = pct + '%'; });
          const payload = up.isVideo ? ('[VIDEO]' + up.name + ' (' + up.size + ')|' + up.url) : (up.isImage ? ('[IMG]' + up.url) : ('[FILE]' + up.name + ' (' + up.size + ')|' + up.url));
          const rMsg = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token'), 'Content-Type': 'application/json' },
            body: JSON.stringify({ receiverId: activeChatUserId, content: payload })
          });
          if (!rMsg.ok) throw new Error();
          await renderChatWithReceipts(activeChatUserId);
        } catch (e) { alert("Erreur lors de l'envoi du fichier."); }
        finally { btnF.disabled = false; btnF.textContent = '📎'; this.value = ''; }
      };

      const btnFile = document.createElement('button');
      btnFile.type = 'button'; btnFile.id = 'btnChatFile'; btnFile.textContent = '📎';
      btnFile.title = 'Envoyer Vidéo lourde, PDF, ZIP, Word, Photo...';
      btnFile.style.cssText = 'border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 11px;font-size:17px;cursor:pointer;';
      btnFile.onclick = () => fileInp.click();

      const btnVoice = document.createElement('button');
      btnVoice.type = 'button'; btnVoice.id = 'btnChatVoice'; btnVoice.textContent = '🎤';
      btnVoice.style.cssText = 'border:none;background:#16a34a;color:#fff;border-radius:8px;padding:8px 12px;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap;';
      btnVoice.onclick = async () => {
        if (typeof activeChatUserId === 'undefined' || !activeChatUserId) return alert("Choisissez d'abord un contact.");
        if (mediaRecorder && mediaRecorder.state === 'recording') { mediaRecorder.stop(); return; }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioChunks = []; mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
          mediaRecorder.onstop = async () => {
            clearInterval(recTimer); stream.getTracks().forEach(t => t.stop());
            btnVoice.style.background = '#16a34a'; btnVoice.textContent = '⏳'; btnVoice.disabled = true;
            try {
              const blob = new Blob(audioChunks, { type: 'audio/webm' });
              const fd = new FormData(); fd.append('receiverId', activeChatUserId); fd.append('audio', blob, 'note_vocale_aes.webm');
              const r = await fetch('/api/messages/voice', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: fd });
              if (!r.ok) throw new Error();
              await renderChatWithReceipts(activeChatUserId);
            } catch (e) { alert('Erreur envoi note vocale.'); }
            finally { btnVoice.disabled = false; btnVoice.textContent = '🎤'; }
          };
          mediaRecorder.start(); recSec = 0; btnVoice.style.background = '#dc2626'; btnVoice.textContent = '⏹️ 0:00';
          recTimer = setInterval(() => { recSec++; btnVoice.textContent = '⏹️ ' + Math.floor(recSec / 60) + ':' + String(recSec % 60).padStart(2, '0'); }, 1000);
        } catch (err) { alert('Autorisez le micro sur votre navigateur.'); }
      };

      row.insertBefore(fileInp, inp); row.insertBefore(btnFile, inp); row.appendChild(btnVoice);
    }

    setInterval(() => {
      if (typeof activeChatUserId !== 'undefined' && activeChatUserId) {
        const chatView = document.getElementById('chatBox');
        if (chatView && chatView.offsetParent !== null) renderChatWithReceipts(activeChatUserId);
      }
    }, 5000);
  });
})();