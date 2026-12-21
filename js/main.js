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

  // Voci del menu e "Inizia" nella home: prima finisce la transizione del pulsante, poi si cambia pagina
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.menu-overlay a[href], .btn-inizia');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (document.querySelector('.is-scelta')) return;       // una scelta è già in corso
    a.classList.add('is-scelta');
    const fine = Promise.allSettled(a.getAnimations().map((t) => t.finished));
    const limite = new Promise((ok) => setTimeout(ok, 500));
    Promise.race([fine, limite]).then(() => { location.href = a.href; });
  });
  // tornando indietro la pagina può riapparire com'era: il pulsante non deve restare acceso
  window.addEventListener('pageshow', () => document.querySelectorAll('.is-scelta').forEach((a) => a.classList.remove('is-scelta')));

  // Lingua: il pulsante mostra quella a cui si passa (EN → inglese, IT → italiano)
  const code = document.querySelector('#lang-toggle .lang-code');
  const mostraLingua = () => { code.textContent = window.LINGUA.attuale() === 'it' ? 'EN' : 'IT'; };
  document.getElementById('lang-toggle').addEventListener('click', () => window.LINGUA.cambia(code.textContent.toLowerCase()));
  document.addEventListener('linguacambiata', mostraLingua);
  mostraLingua();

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
