(function() {
  function syncMobileMenu() {
    if (document.getElementById('snMobileQuickMenu')) return;
    const header = document.querySelector('header, .topbar, .navbar');
    if (!header) return;
    const bar = document.createElement('div');
    bar.id = 'snMobileQuickMenu';

    const seen = new Set();
    const sideItems = document.querySelectorAll('aside button, aside a, .sidebar button, .sidebar a, [class*="left" i] button, [class*="menu" i] button');
    sideItems.forEach(el => {
      const label = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!label || label.length > 36 || seen.has(label)) return;
      if (/^(Home|Accueil|Déconnexion|Quitter|Create)$/i.test(label)) return;
      seen.add(label);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.onclick = () => el.click();
      bar.appendChild(btn);
    });

    if (bar.children.length > 0) {
      header.insertAdjacentElement('afterend', bar);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(syncMobileMenu, 600);
    setTimeout(syncMobileMenu, 1800);
  });
})();