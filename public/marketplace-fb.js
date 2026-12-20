(function() {
  function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function syncComposerForMarket() {
    const isMarket = typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET';
    const catSel = document.getElementById('postCategory');
    const contentInp = document.getElementById('postContent');
    const priceInp = document.getElementById('postPrice');
    if (isMarket) {
      if (catSel) {
        let opt = Array.from(catSel.options).find(o => o.value === 'MARKET');
        if (!opt) { opt = new Option('🛒 Annonce Marketplace', 'MARKET'); catSel.add(opt); }
        catSel.value = 'MARKET';
      }
      if (contentInp) contentInp.placeholder = 'Que vendez-vous ? (Titre de l’article, état, ville/quartier...)';
      if (priceInp) {
        priceInp.placeholder = 'Prix en FCFA (ex: 15000)';
        priceInp.style.border = '2px solid #16a34a';
        priceInp.style.background = '#f0fdf4';
      }
    } else {
      if (contentInp) contentInp.placeholder = 'Quoi de neuf sur SAHELNET ?';
      if (priceInp) { priceInp.style.border = ''; priceInp.style.background = ''; }
    }
  }

  window.openMarketSellerChat = function(sellerId, sellerName, itemTitle) {
    if (!sellerId) return;
    if (typeof switchTab === 'function') switchTab('messages');
    setTimeout(() => {
      if (typeof startChat === 'function') startChat(sellerId, sellerName);
      const inp = document.getElementById('chatInput');
      if (inp && !inp.value) inp.value = 'Bonjour ' + (sellerName || '') + ', votre article "' + (itemTitle || 'Marketplace') + '" sur SAHELNET est-il toujours disponible ?';
    }, 250);
  };

  function renderFacebookMarketplace(filtered) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    const header = '<div class="card" style="padding:14px 16px;margin-bottom:12px;background:linear-gradient(135deg,#065f46,#16a34a);color:#fff;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
      '<div><div style="font-size:18px;font-weight:900;">🛒 Marketplace SAHELNET (FCFA)</div><div style="font-size:12px;opacity:0.92;">Achetez et vendez directement entre membres du Burkina Faso, Mali et Niger • ' + filtered.length + ' annonce(s)</div></div>' +
      '<button type="button" onclick="document.getElementById(\'postContent\').focus()" style="background:#fff;color:#065f46;border:none;padding:8px 14px;border-radius:99px;font-weight:900;font-size:13px;cursor:pointer;">+ Vendre un article</button>' +
    '</div>';

    if (!filtered.length) {
      container.innerHTML = header + '<div class="card" style="padding:28px;text-align:center;color:var(--muted);">Aucune annonce publiée pour le moment. Remplissez le formulaire ci-dessus (titre, prix en FCFA et photo) puis cliquez sur <b>Publier</b> !</div>';
      return;
    }

    const cards = filtered.map(p => {
      const mediaUrl = p.mediaUrl || (p.mediaUrls && p.mediaUrls[0]) || '';
      const isVid = (p.mediaType && p.mediaType.startsWith('video')) || /\.(mp4|webm|mov|ogg)(\?|$)/i.test(mediaUrl);
      const mediaBlock = mediaUrl
        ? (isVid
            ? '<video src="' + esc(mediaUrl) + '" controls playsinline style="width:100%;height:210px;object-fit:cover;background:#000;display:block;"></video>'
            : '<a href="' + esc(mediaUrl) + '" target="_blank"><img src="' + esc(mediaUrl) + '" style="width:100%;height:210px;object-fit:cover;display:block;background:#f1f5f9;" /></a>')
        : '<div style="width:100%;height:170px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);display:flex;align-items:center;justify-content:center;font-size:44px;">🛍️</div>';

      const priceLabel = p.priceFcfa ? Number(p.priceFcfa).toLocaleString() + ' FCFA' : 'Prix à débattre (FCFA)';
      const sellerName = (p.author && p.author.name) ? p.author.name : 'Vendeur SAHELNET';
      const shortTitle = (p.content || 'Article Marketplace').slice(0, 85);
      const isMine = typeof currentUser !== 'undefined' && currentUser && p.authorId === currentUser.id;

      return '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;box-shadow:0 2px 8px rgba(15,23,42,0.05);display:flex;flex-direction:column;justify-content:space-between;">' +
        '<div>' +
          '<div style="position:relative;">' + mediaBlock +
            '<span style="position:absolute;bottom:8px;left:8px;background:rgba(15,23,42,0.85);color:#4ade80;padding:4px 10px;border-radius:8px;font-weight:900;font-size:14px;">' + esc(priceLabel) + '</span>' +
          '</div>' +
          '<div style="padding:12px;">' +
            '<div style="font-weight:800;font-size:14px;color:#0f172a;line-height:1.35;margin-bottom:6px;white-space:pre-line;">' + esc(p.content || 'Article à vendre') + '</div>' +
            '<div style="font-size:12px;color:#64748b;">📍 ' + esc(p.country || 'AES') + ' • 👤 ' + esc(sellerName) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="padding:0 12px 12px 12px;display:flex;gap:6px;">' +
          (isMine
            ? '<span style="flex:1;text-align:center;background:#f1f5f9;color:#334155;padding:8px;border-radius:8px;font-size:12px;font-weight:800;">✅ Votre annonce</span>'
            : '<button type="button" onclick="window.openMarketSellerChat(' + p.authorId + ', \'' + esc(sellerName).replace(/'/g, '') + '\', \'' + esc(shortTitle).replace(/'/g, '') + '\')" style="flex:1;background:#1877f2;color:#fff;border:none;padding:8px 10px;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer;">💬 Contacter le vendeur</button>') +
        '</div>' +
      '</div>';
    }).join('');

    container.innerHTML = header + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;">' + cards + '</div>';
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.filterCategory === 'function') {
      const origFilter = window.filterCategory;
      window.filterCategory = function(cat, el) {
        origFilter(cat, el);
        syncComposerForMarket();
      };
    }
    if (typeof window.renderPosts === 'function') {
      const origRender = window.renderPosts;
      window.renderPosts = function() {
        syncComposerForMarket();
        if (typeof selectedCategory !== 'undefined' && selectedCategory === 'MARKET') {
          const q = (document.getElementById('searchInput')?.value || '').toLowerCase();
          const filtered = (typeof allPosts !== 'undefined' ? allPosts : []).filter(p => {
            if (typeof selectedCountry !== 'undefined' && selectedCountry !== 'ALL') {
              const c = (!p.country || p.country === 'AES') ? ((p.author && p.author.country) || 'Burkina Faso') : p.country;
              if (c !== selectedCountry) return false;
            }
            if (!p.priceFcfa && p.category !== 'MARKET') return false;
            if (q && !(p.content || '').toLowerCase().includes(q) && !(p.author?.name || '').toLowerCase().includes(q)) return false;
            return true;
          });
          renderFacebookMarketplace(filtered);
          return;
        }
        origRender();
      };
    }
  });
})();