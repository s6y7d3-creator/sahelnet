(function() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.update()));
  }

  function injectIntoExistingMobileBar() {
    const allBtns = Array.from(document.querySelectorAll('button, a'));
    const vitrinesBtn = allBtns.find(el => /Vitrines/i.test(el.textContent) && el.offsetParent !== null);
    if (!vitrinesBtn || !vitrinesBtn.parentElement) return;
    const mobileBar = vitrinesBtn.parentElement;
    if (mobileBar.dataset.snEnhanced === '1') return;
    mobileBar.dataset.snEnhanced = '1';
    mobileBar.style.overflowX = 'auto';
    mobileBar.style.webkitOverflowScrolling = 'touch';

    const targets = [
      { match: /Cours en ligne/i, label: '🎓 Cours' },
      { match: /Réunions vidéo|Visio/i, label: '🎥 Visio' },
      { match: /Regarder/i, label: '🎬 Vidéos' },
      { match: /économie de données/i, label: '📉 Éco Data' },
      { match: /Assistance/i, label: '🎧 Assistance' },
      { match: /Parrainage/i, label: '🎁 Parrainage' },
      { match: /administration/i, label: '🛡️ Admin' }
    ];

    targets.forEach(t => {
      const desktopBtn = allBtns.find(el => el !== vitrinesBtn && !mobileBar.contains(el) && t.match.test(el.textContent || ''));
      if (!desktopBtn) return;
      const clone = vitrinesBtn.cloneNode(true);
      clone.textContent = t.label;
      clone.onclick = (e) => {
        e.preventDefault();
        desktopBtn.click();
      };
      mobileBar.appendChild(clone);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(injectIntoExistingMobileBar, 400);
    setTimeout(injectIntoExistingMobileBar, 1500);
  });
})();