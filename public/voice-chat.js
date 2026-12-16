(function() {
  let mediaRecorder = null;
  let audioChunks = [];
  let recTimer = null;
  let recSec = 0;

  function formatChatBubbles() {
    const box = document.getElementById('chatBox');
    if (!box) return;
    box.querySelectorAll('span').forEach(sp => {
      if (sp.dataset.formatted) return;
      const txt = sp.textContent.trim();
      if (txt.startsWith('[VOICE]')) {
        const url = txt.slice(7).trim();
        sp.innerHTML = '<div style="font-size:11px;font-weight:700;margin-bottom:4px;">ðŸŽ¤ Note Vocale AES</div><audio controls src="' + url + '" style="max-width:220px;height:34px;"></audio>';
        sp.dataset.formatted = '1';
      } else if (txt.startsWith('[IMG]')) {
        const url = txt.slice(5).trim();
        sp.innerHTML = '<a href="' + url + '" target="_blank"><img src="' + url + '" style="max-width:210px;max-height:210px;border-radius:10px;display:block;" /></a>';
        sp.dataset.formatted = '1';
      } else if (txt.startsWith('[FILE]')) {
        const rest = txt.slice(6).trim();
        const idx = rest.indexOf('|');
        const fname = idx > -1 ? rest.slice(0, idx) : 'Document';
        const url = idx > -1 ? rest.slice(idx + 1) : rest;
        sp.innerHTML = '<a href="' + url + '" target="_blank" download style="color:inherit;text-decoration:none;display:flex;align-items:center;gap:8px;font-weight:700;"><span>ðŸ“„</span><span style="text-decoration:underline;">' + fname + '</span></a>';
        sp.dataset.formatted = '1';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const inp = document.getElementById('chatInput');
    if (inp && inp.parentElement && !document.getElementById('btnChatFile')) {
      const row = inp.parentElement;

      // 1. Bouton Envoi Fichier / Photo
      const fileInp = document.createElement('input');
      fileInp.type = 'file';
      fileInp.id = 'chatFileInput';
      fileInp.style.display = 'none';
      fileInp.onchange = async function() {
        if (!this.files || !this.files[0]) return;
        if (typeof activeChatUserId === 'undefined' || !activeChatUserId) return alert('Choisissez d abord un contact.');
        const btnF = document.getElementById('btnChatFile');
        btnF.disabled = true; btnF.textContent = 'â³';
        try {
          const fd = new FormData();
          fd.append('receiverId', activeChatUserId);
          fd.append('file', this.files[0]);
          const r = await fetch('/api/messages/file', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') },
            body: fd
          });
          if (!r.ok) throw new Error();
          if (typeof startChat === 'function') startChat(activeChatUserId);
        } catch (e) {
          alert('Erreur lors de l envoi du fichier.');
        } finally {
          btnF.disabled = false; btnF.textContent = 'ðŸ“Ž';
          this.value = '';
        }
      };

      const btnFile = document.createElement('button');
      btnFile.type = 'button';
      btnFile.id = 'btnChatFile';
      btnFile.title = 'Envoyer un fichier, PDF ou photo';
      btnFile.textContent = 'ðŸ“Ž';
      btnFile.style.cssText = 'border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:8px 11px;font-size:17px;cursor:pointer;';
      btnFile.onclick = () => fileInp.click();

      // 2. Bouton Note Vocale (Micro)
      const btnVoice = document.createElement('button');
      btnVoice.type = 'button';
      btnVoice.id = 'btnChatVoice';
      btnVoice.title = 'Enregistrer une note vocale';
      btnVoice.textContent = 'ðŸŽ¤';
      btnVoice.style.cssText = 'border:none;background:#16a34a;color:#fff;border-radius:8px;padding:8px 12px;font-size:15px;font-weight:700;cursor:pointer;white-space:nowrap;';
      btnVoice.onclick = async () => {
        if (typeof activeChatUserId === 'undefined' || !activeChatUserId) return alert('Choisissez d abord un contact.');

        // Arreter et envoyer si en cours d enregistrement
        if (mediaRecorder && mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          return;
        }

        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          audioChunks = [];
          mediaRecorder = new MediaRecorder(stream);
          mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
          mediaRecorder.onstop = async () => {
            clearInterval(recTimer);
            stream.getTracks().forEach(t => t.stop());
            btnVoice.style.background = '#16a34a';
            btnVoice.textContent = 'â³';
            btnVoice.disabled = true;
            try {
              const blob = new Blob(audioChunks, { type: 'audio/webm' });
              const fd = new FormData();
              fd.append('receiverId', activeChatUserId);
              fd.append('audio', blob, 'note_vocale_aes.webm');
              const r = await fetch('/api/messages/voice', {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') },
                body: fd
              });
              if (!r.ok) throw new Error();
              if (typeof startChat === 'function') startChat(activeChatUserId);
            } catch (e) {
              alert('Erreur envoi note vocale.');
            } finally {
              btnVoice.disabled = false;
              btnVoice.textContent = 'ðŸŽ¤';
            }
          };

          mediaRecorder.start();
          recSec = 0;
          btnVoice.style.background = '#dc2626';
          btnVoice.textContent = 'â¹ï¸ 0:00';
          recTimer = setInterval(() => {
            recSec++;
            const m = Math.floor(recSec / 60);
            const s = String(recSec % 60).padStart(2, '0');
            btnVoice.textContent = 'â¹ï¸ ' + m + ':' + s;
          }, 1000);
        } catch (err) {
          alert('Autorisez le micro sur votre navigateur pour envoyer une note vocale.');
        }
      };

      row.insertBefore(fileInp, inp);
      row.insertBefore(btnFile, inp);
      row.appendChild(btnVoice);
    }

    const box = document.getElementById('chatBox');
    if (box) {
      new MutationObserver(formatChatBubbles).observe(box, { childList: true, subtree: true });
    }
  });
})();
