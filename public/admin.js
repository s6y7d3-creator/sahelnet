(function() {
  function el(t, c, p) { const n = document.createElement(t); if (c) n.style.cssText = c; if (p) Object.assign(n, p); return n; }

  window.openAdminDashboard = async function() {
    let m = document.getElementById('adminDashModal');
    if (!m) {
      m = el('div', 'position:fixed;inset:0;background:rgba(15,23,42,0.82);z-index:10002;display:flex;align-items:center;justify-content:center;padding:12px;', { id: 'adminDashModal' });
      const box = el('div', 'background:#fff;width:100%;max-width:720px;max-height:90vh;overflow-y:auto;border-radius:16px;padding:20px;box-shadow:0 12px 35px rgba(0,0,0,0.3);');
      const hdr = el('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;border-bottom:1px solid #e2e8f0;padding-bottom:10px;');
      hdr.append(
        el('h3', 'margin:0;font-size:18px;color:#0f172a;', { textContent: 'Espace Admin & Statistiques SAHELNET' }),
        el('button', 'border:none;background:#f1f5f9;width:32px;height:32px;border-radius:50%;font-weight:700;cursor:pointer;', { textContent: 'X', onclick: () => m.style.display = 'none' })
      );
      const body = el('div', '', { id: 'adminDashBody' });
      box.append(hdr, body);
      m.appendChild(box);
      document.body.appendChild(m);
    }
    m.style.display = 'flex';
    const body = document.getElementById('adminDashBody');
    body.innerHTML = '<p style="text-align:center;color:#64748b;">Chargement des statistiques...</p>';

    try {
      const r = await fetch('/api/admin/stats', { headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
      if (!r.ok) {
        body.innerHTML = '<div style="padding:20px;text-align:center;color:#dc2626;font-weight:700;">Acces reserve au compte administrateur principal.</div>';
        return;
      }
      const d = await r.json();
      body.innerHTML = '';

      // 1. Cartes statistiques
      const grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:20px;');
      const cards = [
        { lbl: 'Membres AES', val: d.usersCount, bg: '#eff6ff', col: '#1d4ed8' },
        { lbl: 'Publications', val: d.postsCount, bg: '#f0fdf4', col: '#15803d' },
        { lbl: 'Stories 24h', val: d.storiesCount, bg: '#fefce8', col: '#a16207' },
        { lbl: 'Revenus FCFA', val: d.totalFcfa.toLocaleString() + ' F', bg: '#fdf2f8', col: '#be185d' }
      ];
      cards.forEach(c => {
        const card = el('div', 'padding:14px;border-radius:12px;background:' + c.bg + ';color:' + c.col + ';text-align:center;');
        card.append(
          el('div', 'font-size:22px;font-weight:800;', { textContent: c.val }),
          el('div', 'font-size:12px;font-weight:600;margin-top:4px;', { textContent: c.lbl })
        );
        grid.appendChild(card);
      });
      body.appendChild(grid);

      // 2. Paiements Mobile Money
      body.appendChild(el('h4', 'margin:14px 0 8px;font-size:15px;color:#0f172a;', { textContent: 'Derniers Paiements Mobile Money' }));
      if (!d.payments || !d.payments.length) {
        body.appendChild(el('p', 'font-size:13px;color:#64748b;', { textContent: 'Aucun paiement enregistre pour le moment.' }));
      } else {
        d.payments.forEach(p => {
          const row = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;font-size:13px;gap:8px;flex-wrap:wrap;');
          const info = el('div', '', {
            innerHTML: '<strong>' + p.amountFcfa + ' FCFA</strong> (' + p.operator + ' - ' + p.country + ')<br><span style="color:#64748b;">Ref: ' + p.smsRef + ' | ' + p.purpose + '</span>'
          });
          const right = el('div', 'display:flex;align-items:center;gap:8px;');
          if (p.status === 'CONFIRMED') {
            right.appendChild(el('span', 'background:#dcfce7;color:#15803d;padding:4px 10px;border-radius:20px;font-weight:700;font-size:11px;', { textContent: 'CONFIRME' }));
          } else {
            right.appendChild(el('button', 'background:#16a34a;color:#fff;border:none;padding:6px 12px;border-radius:8px;font-weight:700;cursor:pointer;', {
              textContent: 'Valider',
              onclick: async () => {
                await fetch('/api/admin/payments/' + p.id + '/confirm', { method: 'POST', headers: { 'Authorization': 'Bearer ' + localStorage.getItem('sahelnet_token') } });
                openAdminDashboard();
              }
            }));
          }
          row.append(info, right);
          body.appendChild(row);
        });
      }

      // 3. Derniers membres inscrits
      body.appendChild(el('h4', 'margin:16px 0 8px;font-size:15px;color:#0f172a;', { textContent: 'Derniers Membres Inscrits' }));
      (d.recentUsers || []).forEach(u => {
        const uRow = el('div', 'display:flex;justify-content:space-between;padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:13px;');
        uRow.append(
          el('span', 'font-weight:600;', { textContent: '#' + u.id + ' ' + u.name + (u.location ? ' (' + u.location + ')' : '') }),
          el('span', 'color:#64748b;', { textContent: new Date(u.createdAt).toLocaleDateString() })
        );
        body.appendChild(uRow);
      });
    } catch (e) {
      body.innerHTML = '<p style="color:#dc2626;">Erreur de connexion au serveur.</p>';
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.left-sidebar');
    if (sidebar && !document.getElementById('sideAdminBtn')) {
      const item = el('div', '', {
        id: 'sideAdminBtn',
        className: 'menu-item',
        innerHTML: '<div class="menu-icon" style="background:#fee2e2;color:#b91c1c;">ðŸ›¡ï¸</div>Espace Admin',
        onclick: openAdminDashboard
      });
      sidebar.appendChild(item);
    }
  });
})();
