// ARTIFEX — interazioni homepage
(function () {
  const menuBtn = document.getElementById('menu-btn');
  const overlay = document.getElementById('menu-overlay');
  const langBtn = document.getElementById('lang-toggle');

  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    overlay.hidden = !open;
  }

  menuBtn.addEventListener('click', () => {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
  });

  // Toggle lingua (solo etichetta, come nel prototipo)
  langBtn.addEventListener('click', () => {
    const label = langBtn.querySelector('.lang-code');
    label.textContent = label.textContent === 'EN' ? 'IT' : 'EN';
  });
})();
