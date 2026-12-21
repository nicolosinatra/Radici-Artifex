// ARTIFEX — script condiviso da tutte le pagine
(function () {
  // ---------- Menu (iniettato in ogni pagina, così si modifica in un posto solo) ----------
  const SPRITE = 'assets/img/menu-sprite.png';
  const MENU_LINKS = [
    { href: 'esplorare-griglia.html', label: '1.ESPLORARE', match: ['esplorare-griglia.html', 'esplorare-mappa.html', 'ambiti.html', 'bacheca1-espansa.html'] },
    { href: 'documentarsi.html', label: '2.DOCUMENTARSI' },
    { href: 'sperimentare.html', label: '3.SPERIMENTARE' },
    { href: 'about.html', label: '4.ABOUT' },
  ];

  const current = location.pathname.split('/').pop() || 'index.html';

  const items = MENU_LINKS.map((l, i) => {
    const isCurrent = (l.match || [l.href]).includes(current);
    const last = i === MENU_LINKS.length - 1 ? ' menu-item--last' : '';
    return `<li><a href="${l.href}" class="menu-item${last}"${isCurrent ? ' aria-current="page"' : ''}>${l.label}</a></li>`;
  }).join('');

  document.body.insertAdjacentHTML('beforeend', `
    <nav class="menu-overlay" id="menu-overlay" aria-label="Menu principale" hidden>
      <ul class="menu-overlay__list">${items}</ul>
      <div class="menu-overlay__footer">
        <a href="profilo-personale.html" class="btn-box">PROFILE</a>
        <button type="button" class="btn-box" id="lang-toggle"><span>Language : <span class="lang-code">EN</span></span></button>
      </div>
    </nav>
    <button type="button" class="menu-btn" id="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="menu-overlay">
      <span class="menu-btn__bar menu-btn__bar--top"><img src="${SPRITE}" alt="" /></span>
      <span class="menu-btn__bar menu-btn__bar--mid"><img src="${SPRITE}" alt="" /></span>
      <span class="menu-btn__bar menu-btn__bar--bot"><img src="${SPRITE}" alt="" /></span>
    </button>`);

  const menuBtn = document.getElementById('menu-btn');
  const overlay = document.getElementById('menu-overlay');

  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    overlay.hidden = !open;
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Toggle lingua (solo etichetta, come nel prototipo)
  document.getElementById('lang-toggle').addEventListener('click', (e) => {
    const code = e.currentTarget.querySelector('.lang-code');
    code.textContent = code.textContent === 'EN' ? 'IT' : 'EN';
  });

  // ---------- Comportamenti generici ----------
  // [data-toggle="#id"] → mostra/nasconde l'elemento indicato
  document.querySelectorAll('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.toggle);
      if (!target) return;
      const open = target.hidden;
      target.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // [data-close="#id"] → nasconde l'elemento indicato
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.close);
      if (target) target.hidden = true;
    });
  });

  // [data-expand] → aggiunge/rimuove la classe is-open sul contenitore indicato
  document.querySelectorAll('[data-expand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.querySelector(btn.dataset.expand);
      if (!target) return;
      const open = target.classList.toggle('is-open');
      // aggiorna tutti i pulsanti che controllano lo stesso elemento (es. "Filtri" e "Close")
      document.querySelectorAll(`[data-expand="${btn.dataset.expand}"]`).forEach((b) => {
        b.setAttribute('aria-expanded', String(open));
        if (b.dataset.labelOpen) {
          const label = b.querySelector('[data-label]') || b;
          label.textContent = open ? b.dataset.labelOpen : b.dataset.labelClosed;
        }
      });
    });
  });

  // Gruppi di opzioni a scelta singola (es. radio visivi)
  document.querySelectorAll('[data-choice-group]').forEach((group) => {
    group.querySelectorAll('[data-choice]').forEach((opt) => {
      opt.addEventListener('click', () => {
        group.querySelectorAll('[data-choice]').forEach((o) => o.setAttribute('aria-pressed', 'false'));
        opt.setAttribute('aria-pressed', 'true');
      });
    });
  });

  // Filtri (es. Esplorare): più voci selezionabili; "All" esclude le altre e torna attivo se non resta niente
  document.querySelectorAll('[data-chip-group]').forEach((group) => {
    const chips = [...group.querySelectorAll('.chip')];
    const all = group.querySelector('[data-chip="all"]');
    const notify = () => group.dispatchEvent(new CustomEvent('chipchange', { bubbles: true }));
    chips.forEach((chip) => chip.addEventListener('click', () => {
      if (chip === all) {
        chips.forEach((c) => c.setAttribute('aria-pressed', String(c === all)));
        notify();
        return;
      }
      chip.setAttribute('aria-pressed', String(chip.getAttribute('aria-pressed') !== 'true'));
      const any = chips.some((c) => c !== all && c.getAttribute('aria-pressed') === 'true');
      if (all) all.setAttribute('aria-pressed', String(!any));
      notify();
    }));
  });

  // Checkbox visivi
  document.querySelectorAll('[data-check]').forEach((opt) => {
    opt.addEventListener('click', () => {
      opt.setAttribute('aria-pressed', String(opt.getAttribute('aria-pressed') !== 'true'));
    });
  });

})();

// ---------- Popup di accesso (riutilizzabile) ----------
// Qualsiasi elemento con [data-login] apre il popup "Ciao! Per poter ... è necessario autenticarsi".
(function () {
  const triggers = document.querySelectorAll('[data-login]');
  if (!triggers.length && !document.querySelector('[data-login-open]')) return;

  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-backdrop" id="login-modal" hidden>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button type="button" class="close-x" aria-label="Chiudi" data-close="#login-modal"></button>
        <div class="modal__head">
          <p class="modal__title" id="login-title">ARTIFEX</p>
          <p class="t-body t-loose" id="login-text"></p>
        </div>
        <img class="modal__icon" src="assets/img/figma/8e824525f923b5c70afb2e8b5cf83022ff5b2597.svg" alt="" />
        <div class="modal__actions">
          <a href="autenticazione.html" class="btn btn--block">Accedi</a>
          <a href="autenticazione.html" class="btn btn--primary btn--block">Registrati</a>
        </div>
      </div>
    </div>`);

  const modal = document.getElementById('login-modal');
  const text = document.getElementById('login-text');
  const DEFAULT = 'Ciao! Per poter salvare i contenuti è necessario autenticarsi';

  function open(msg) {
    text.textContent = msg || DEFAULT;
    modal.hidden = false;
  }
  modal.querySelector('[data-close]').addEventListener('click', () => { modal.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });

  // Delega: funziona anche per gli elementi aggiunti dopo (es. scheda dettaglio)
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-login]');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    open(t.dataset.login);
  }, true);

  // Pagine che mostrano il popup già all'apertura
  const auto = document.querySelector('[data-login-open]');
  if (auto) open(auto.dataset.loginOpen);
})();
