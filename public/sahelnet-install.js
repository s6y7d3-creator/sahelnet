(function () {
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  window.installSahelnetPC = async function () {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
    } else {
      alert('💻 Pour installer SAHELNET sur votre ordinateur :\n1. Ouvrez SAHELNET dans Google Chrome ou Microsoft Edge.\n2. Cliquez sur l’icône d’installation (écran avec flèche) tout à droite de la barre d’adresse en haut.\n3. Cliquez sur "Installer".');
    }
  };

  function injectDownloadBar() {
    const authCard = document.querySelector('#authScreen .card, #authBox, .auth-card');
    if (authCard && !document.getElementById('snDownloadBoxAuth')) {
      const box = document.createElement('div');
      box.id = 'snDownloadBoxAuth';
      box.style.cssText = 'margin-top:14px;padding:12px;background:#f0fdf4;border:1px solid #86efac;border-radius:12px;text-align:center;';
      box.innerHTML =
        '<div style="font-size:12px;font-weight:800;color:#166534;margin-bottom:8px;">📲 Installer l’application officielle SAHELNET</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
        '<a href="https://github.com/s6y7d3-creator/sahelnet/releases/latest/download/SAHELNET.apk" download="SAHELNET.apk" style="background:#009E49;color:#fff;text-decoration:none;padding:8px 14px;border-radius:99px;font-size:12px;font-weight:800;">🤖 Android (.APK)</a>' +
        '<button type="button" onclick="installSahelnetPC()" style="background:#0f172a;color:#fff;border:none;padding:8px 14px;border-radius:99px;font-size:12px;font-weight:800;cursor:pointer;">💻 Ordinateur (PC / Mac)</button>' +
        '</div>';
      authCard.appendChild(box);
    }

    const leftSidebar = document.querySelector('.layout > div:first-child');
    if (leftSidebar && !document.getElementById('snDownloadBoxSide')) {
      const card = document.createElement('div');
      card.id = 'snDownloadBoxSide';
      card.className = 'card';
      card.style.cssText = 'padding:14px;margin-top:12px;background:linear-gradient(135deg,#f0fdf4,#fefce8);border:1px solid #bbf7d0;';
      card.innerHTML =
        '<div style="font-size:13px;font-weight:800;color:#166534;margin-bottom:8px;">📲 Télécharger SAHELNET</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<a href="https://github.com/s6y7d3-creator/sahelnet/releases/latest/download/SAHELNET.apk" download="SAHELNET.apk" style="display:block;text-align:center;background:#009E49;color:#fff;text-decoration:none;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:800;">🤖 Application Android (.APK)</a>' +
        '<button type="button" onclick="installSahelnetPC()" style="background:#0f172a;color:#fff;border:none;padding:9px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;">💻 Version Ordinateur (PC)</button>' +
        '</div>';
      leftSidebar.appendChild(card);
    }
  }

    function showAndroidApkBannerIfNeeded() {
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    const isNativeCap = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (!isAndroid || isNativeCap || sessionStorage.getItem('sn_apk_banner_closed')) return;
    if (document.getElementById('snAndroidAutoBanner')) return;
    const b = document.createElement('div');
    b.id = 'snAndroidAutoBanner';
    b.style.cssText = 'position:fixed;bottom:14px;left:12px;right:12px;z-index:99999;background:#0f172a;color:#fff;padding:12px 14px;border-radius:14px;box-shadow:0 10px 25px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #009E49;';
    b.innerHTML =
      '<div style="font-size:12px;line-height:1.35;"><b>📲 Application officielle SAHELNET</b><br><span style="color:#cbd5e1;">Installez l’APK pour recevoir vos alertes même appli fermée.</span></div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
      '<a href="https://github.com/s6y7d3-creator/sahelnet/releases/latest/download/SAHELNET.apk" style="background:#009E49;color:#fff;text-decoration:none;padding:8px 12px;border-radius:99px;font-size:12px;font-weight:800;">Installer</a>' +
      '<button type="button" onclick="sessionStorage.setItem(\'sn_apk_banner_closed\',\'1\');this.closest(\'#snAndroidAutoBanner\').remove();" style="background:transparent;border:none;color:#94a3b8;font-size:16px;cursor:pointer;padding:4px;">✕</button>' +
      '</div>';
    document.body.appendChild(b);
  }
  window.addEventListener('load', () => { showAndroidApkBannerIfNeeded(); injectDownloadBar(); setTimeout(injectDownloadBar, 1200); });
})();