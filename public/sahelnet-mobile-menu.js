(function() {
  function removeDuplicateBar() {
    document.querySelectorAll('.layout button, .layout a').forEach(el => {
      if (/^\s*🏪?\s*Vitrines\s*$/i.test(el.textContent || '') && el.parentElement && el.parentElement.children.length <= 4) {
        el.parentElement.style.display = 'none';
      }
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(removeDuplicateBar, 300);
    setTimeout(removeDuplicateBar, 1200);
  });
})();