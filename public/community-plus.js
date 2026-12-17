(function() {
  function el(tag, css, props) {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (props) Object.assign(e, props);
    return e;
  }

  function unlockComposer() {
    const comp = document.querySelector('.composer');
    const inp = document.getElementById('postContent');
    if (comp) { comp.style.position = 'relative'; comp.style.zIndex = '15'; comp.style.pointerEvents = 'auto'; }
    if (inp) {
      inp.disabled = false; inp.readOnly = false; inp.style.pointerEvents = 'auto'; inp.style.cursor = 'text';
      inp.addEventListener('click', (e) => { e.stopPropagation(); inp.focus(); });
    }
    document.querySelectorAll('.modal-backdrop').forEach(m => {
      if (m.style.display === '' || m.style.display === 'none') m.style.pointerEvents = 'none';
      else m.style.pointerEvents = 'auto';
    });
  }

  async function refreshRealOnlineContacts() {
    if (!localStorage.getItem('sahelnet_token')) return;
    try {
      await api('/api/presence/ping', { method: 'POST' });
      const r = await api('/api/presence/online');
      if (!r.ok) return;
      const online = await r.json();
      document.querySelectorAll('.right-sidebar .card, .sidebar-right .card, aside .card').forEach(card => {
        if (card.textContent.includes('Contacts en ligne')) {
          const title = card.querySelector('.sidebar-title');
          card.innerHTML = '';
          if (title) card.appendChild(title);
          if (!online.length) {
            card.appendChild(el('div', 'font-size:12px;color:#64748b;padding:8px 0;', { textContent: 'Aucun autre membre connecté en ce moment.' }));
          } else {
            online.forEach(u => {
              const row = el('div', 'display:flex;align-items:center;gap:10px;padding:7px 4px;border-radius:8px;cursor:pointer;', {
                onclick: () => { if (typeof openChat === 'function') openChat(u.id, u.name); }
              });
              const av = el('div', 'position:relative;width:34px;height:34px;');
              av.appendChild(el('img', 'width:34px;height:34px;border-radius:50%;object-fit:cover;', { src: u.avatar || '/icon-512.png?v=6' }));
              av.appendChild(el('span', 'position:absolute;bottom:0;right:0;width:10px;height:10px;background:#22c55e;border:2px solid #fff;border-radius:50%;'));
              row.append(av, el('span', 'font-weight:700;font-size:13px;color:#0f172a;', { textContent: u.name }));
              card.appendChild(row);
            });
          }
        }
      });
    } catch (e) {}
  }
  window.openFbGroupDetail = async function(groupId) {
    const view = document.getElementById('view-groups');
    if (!view) return;
    if (typeof switchTab === 'function') switchTab('groups');
    view.innerHTML = '<div class="card" style="padding:20px;">Chargement du groupe...</div>';
    const r = await api('/api/groups/' + groupId);
    if (!r.ok) { view.innerHTML = '<div class="card">Erreur de chargement.</div>'; return; }
    const g = await r.json();
    const meId = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.id : 0;
    const myM = (g.members || []).find(m => m.userId === meId);
    const isAdmin = g.creatorId === meId || (myM && myM.role === 'ADMIN');

    view.innerHTML = '';
    view.appendChild(el('button', 'background:#e2e8f0;color:#0f172a;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;margin-bottom:12px;', {
      textContent: '← Retour aux groupes',
      onclick: () => { if (typeof loadGroups === 'function') loadGroups(); }
    }));

    const head = el('div', 'background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:14px;');
    head.appendChild(el('div', 'height:160px;background:' + (g.coverImage ? 'url("' + g.coverImage + '") center/cover' : 'linear-gradient(135deg,#15803d,#0f172a)') + ';'));
    const info = el('div', 'padding:16px 20px;');
    info.append(
      el('div', 'font-size:21px;font-weight:900;color:#0f172a;', { textContent: g.name }),
      el('div', 'font-size:13px;color:#475569;margin-top:4px;', { textContent: (g.privacy === 'PRIVATE' ? '🔒 Groupe Privé' : '🌍 Groupe Public') + ' • ' + (g.country || 'AES') + ' • ' + (g.members ? g.members.length : 1) + ' membre(s)' }),
      el('div', 'font-size:14px;color:#1e293b;margin-top:8px;', { textContent: g.description || 'Bienvenue sur ce groupe SAHELNET.' })
    );

    const tabs = el('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;');
    if (!myM) {
      tabs.appendChild(el('button', 'background:#1877f2;color:#fff;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;', {
        textContent: '+ Rejoindre',
        onclick: async () => { await api('/api/groups/' + g.id + '/join', { method: 'POST' }); window.openFbGroupDetail(g.id); }
      }));
    } else if (g.creatorId !== meId) {
      tabs.appendChild(el('button', 'background:#fee2e2;color:#b91c1c;border:none;padding:8px 14px;border-radius:8px;font-weight:700;cursor:pointer;', {
        textContent: 'Quitter',
        onclick: async () => { await api('/api/groups/' + g.id + '/leave', { method: 'POST' }); window.openFbGroupDetail(g.id); }
      }));
    }

    const bFeed = el('button', 'background:#dcfce7;color:#15803d;border:none;padding:8px 12px;border-radius:8px;font-weight:800;cursor:pointer;', { textContent: '💬 Discussion (' + (g.posts ? g.posts.length : 0) + ')' });
    const bMem = el('button', 'background:#f1f5f9;color:#334155;border:none;padding:8px 12px;border-radius:8px;font-weight:700;cursor:pointer;', { textContent: '👥 Membres (' + (g.members ? g.members.length : 0) + ')' });
    const bSet = isAdmin ? el('button', 'background:#f1f5f9;color:#334155;border:none;padding:8px 12px;border-radius:8px;font-weight:700;cursor:pointer;', { textContent: '⚙️ Paramètres' }) : null;
    tabs.append(bFeed, bMem);
    if (bSet) tabs.appendChild(bSet);
    info.appendChild(tabs);
    head.appendChild(info);
    view.appendChild(head);

    const body = el('div', '');
    view.appendChild(body);
    function renderSub(mode) {
      [bFeed, bMem, bSet].forEach(b => { if (b) { b.style.background = '#f1f5f9'; b.style.color = '#334155'; } });
      body.innerHTML = '';
      if (mode === 'feed') {
        bFeed.style.background = '#dcfce7'; bFeed.style.color = '#15803d';
        if (myM) {
          const box = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:12px;');
          const txt = el('textarea', 'width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:10px;min-height:60px;', { placeholder: 'Publier dans ' + g.name + '...' });
          const fIn = el('input', 'margin-top:8px;font-size:12px;', { type: 'file', accept: 'image/*,video/*' });
          const btn = el('button', 'background:#16a34a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:800;cursor:pointer;margin-top:8px;float:right;', {
            textContent: 'Publier',
            onclick: async () => {
              if (!txt.value.trim() && !fIn.files[0]) return;
              const fd = new FormData();
              fd.append('content', txt.value.trim()); fd.append('groupId', String(g.id)); fd.append('country', g.country || 'AES');
              if (fIn.files[0]) fd.append('media', fIn.files[0]);
              const res = await fetch('/api/posts', { method: 'POST', headers: { Authorization: 'Bearer ' + localStorage.getItem('sahelnet_token') }, body: fd });
              if (res.ok) window.openFbGroupDetail(g.id);
            }
          });
          box.append(txt, fIn, btn, el('div', 'clear:both;'));
          body.appendChild(box);
        }
        (g.posts || []).forEach(p => {
          const pc = el('div', 'background:#fff;border-radius:12px;padding:14px;margin-bottom:10px;');
          pc.append(el('div', 'font-weight:800;font-size:14px;', { textContent: (p.author ? p.author.name : 'Membre') + ' • ' + new Date(p.createdAt).toLocaleDateString() }), el('div', 'margin:8px 0;white-space:pre-wrap;', { textContent: p.content || '' }));
          let urls = []; try { urls = JSON.parse(p.mediaUrls || '[]'); } catch (e) {}
          urls.forEach(u => {
            if (u.includes('/video/') || /\.(mp4|webm|mov)$/i.test(u)) pc.appendChild(el('video', 'width:100%;max-height:360px;border-radius:8px;background:#000;', { controls: true, src: u }));
            else pc.appendChild(el('img', 'width:100%;max-height:380px;object-fit:cover;border-radius:8px;', { src: u }));
          });
          body.appendChild(pc);
        });
      } else if (mode === 'members') {
        bMem.style.background = '#dcfce7'; bMem.style.color = '#15803d';
        const mc = el('div', 'background:#fff;border-radius:12px;padding:14px;');
        (g.members || []).forEach(m => {
          const r = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;');
          r.appendChild(el('div', '', { innerHTML: '<b>' + (m.user ? m.user.name : 'Membre') + '</b> <span style="font-size:11px;background:#e2e8f0;padding:2px 6px;border-radius:6px;">' + m.role + '</span>' }));
          if (isAdmin && m.userId !== g.creatorId) {
            const act = el('div', 'display:flex;gap:6px;');
            act.appendChild(el('button', 'background:#e0f2fe;color:#0369a1;border:none;padding:4px 8px;border-radius:6px;font-size:12px;cursor:pointer;', {
              textContent: m.role === 'ADMIN' ? 'Rétrograder' : 'Admin',
              onclick: async () => { await api('/api/groups/' + g.id + '/members/' + m.userId + '/role', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: m.role === 'ADMIN' ? 'MEMBER' : 'ADMIN' }) }); window.openFbGroupDetail(g.id); }
            }));
            act.appendChild(el('button', 'background:#fee2e2;color:#b91c1c;border:none;padding:4px 8px;border-radius:6px;font-size:12px;cursor:pointer;', {
              textContent: 'Retirer',
              onclick: async () => { await api('/api/groups/' + g.id + '/members/' + m.userId + '/role', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remove: true }) }); window.openFbGroupDetail(g.id); }
            }));
            r.appendChild(act);
          }
          mc.appendChild(r);
        });
        body.appendChild(mc);
      } else if (mode === 'settings' && isAdmin) {
        bSet.style.background = '#dcfce7'; bSet.style.color = '#15803d';
        const sc = el('div', 'background:#fff;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;');
        const nIn = el('input', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.name });
        const dIn = el('textarea', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.description || '' });
        const pSel = el('select', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { innerHTML: '<option value="PUBLIC">🌍 Groupe Public</option><option value="PRIVATE">🔒 Groupe Privé</option>' });
        pSel.value = g.privacy || 'PUBLIC';
        const cIn = el('input', 'padding:9px;border:1px solid #cbd5e1;border-radius:8px;', { value: g.coverImage || '', placeholder: 'URL photo de couverture' });
        sc.append(el('b', '', { textContent: '⚙️ Configuration du Groupe' }), nIn, dIn, pSel, cIn,
          el('button', 'background:#1877f2;color:#fff;border:none;padding:10px;border-radius:8px;font-weight:800;cursor:pointer;', {
            textContent: 'Enregistrer',
            onclick: async () => {
              const res = await api('/api/groups/' + g.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nIn.value, description: dIn.value, privacy: pSel.value, coverImage: cIn.value }) });
              if (res.ok) { alert('✅ Paramètres enregistrés !'); window.openFbGroupDetail(g.id); }
            }
          })
        );
        if (g.creatorId === meId) {
          sc.appendChild(el('button', 'background:#fee2e2;color:#b91c1c;border:none;padding:9px;border-radius:8px;font-weight:700;cursor:pointer;', {
            textContent: '🗑️ Supprimer le groupe',
            onclick: async () => { if (confirm('Supprimer ce groupe ?')) { await api('/api/groups/' + g.id, { method: 'DELETE' }); if (typeof loadGroups === 'function') loadGroups(); } }
          }));
        }
        body.appendChild(sc);
      }
    }
    bFeed.onclick = () => renderSub('feed');
    bMem.onclick = () => renderSub('members');
    if (bSet) bSet.onclick = () => renderSub('settings');
    renderSub('feed');
  };
  function injectAllUi() {
    unlockComposer();
    // 1. Injecter Support & Parrainage juste sous "Mode Eco Data" dans le menu gauche
    if (!document.getElementById('navSupportBtn')) {
      const allItems = Array.from(document.querySelectorAll('div, a, button, li'));
      const ecoItem = allItems.find(x => x.children.length <= 2 && x.textContent && x.textContent.includes('Mode Éco Data'));
      if (ecoItem && ecoItem.parentElement) {
        const menuParent = ecoItem.parentElement;
        const supBtn = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#0f172a;', {
          id: 'navSupportBtn',
          textContent: '🎧 Support & Réclamations',
          onclick: () => window.openSupportModal()
        });
        const refBtn = el('div', 'display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;cursor:pointer;font-weight:700;color:#15803d;', {
          id: 'navReferralBtn',
          textContent: '🎁 Parrainage FCFA & Idées',
          onclick: () => window.openReferralIdeasModal()
        });
        menuParent.insertBefore(supBtn, ecoItem.nextSibling);
        menuParent.insertBefore(refBtn, supBtn.nextSibling);
      }
    }
    // 2. Rendre chaque groupe ouvrable avec son bouton "Ouvrir le groupe"
    const view = document.getElementById('view-groups');
    if (view) {
      view.querySelectorAll('button').forEach(btn => {
        const txt = (btn.textContent || '').trim();
        if ((txt.includes('Membre') || txt.includes('Rejoindre')) && !btn.dataset.fbOpenAdded) {
          btn.dataset.fbOpenAdded = '1';
          const openB = el('button', 'background:#1877f2;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;margin-left:8px;', {
            textContent: 'Ouvrir',
            onclick: async (e) => {
              e.stopPropagation();
              const row = btn.closest('div[style*="flex"], div[style*="border"], .card > div') || btn.parentElement.parentElement;
              const list = await (await api('/api/groups')).json();
              const found = list.find(g => row && row.textContent.includes(g.name));
              if (found) window.openFbGroupDetail(found.id);
            }
          });
          btn.parentElement.insertBefore(openB, btn);
        }
      });
    }
  }

  setInterval(injectAllUi, 800);
  document.addEventListener('DOMContentLoaded', () => {
    injectAllUi();
    refreshRealOnlineContacts();
    setInterval(refreshRealOnlineContacts, 30000);
  });
})();