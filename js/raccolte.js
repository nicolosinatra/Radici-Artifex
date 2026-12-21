// ARTIFEX — utente e raccolte (bacheche).
// L'autenticazione è simulata come nel prototipo Figma: nessun dato viene chiesto né inviato.
// Raccolte e artefatti salvati funzionano davvero, ma tutto (accesso compreso) dura una visita: sta in sessionStorage,
// quindi resta passando da una pagina all'altra e si azzera chiudendo la scheda del browser, come nel prototipo.
//   [data-login="messaggio"]  → senza accesso, il clic apre il popup "Ciao! Per poter ... è necessario autenticarsi"
//   [data-login-open]         → il popup si apre da solo al caricamento
//   [data-nuova]              → apre il popup "Nuova Raccolta"
//   [data-salva="immagine"]   → salva l'artefatto (identificato dal nome del file immagine in js/opere.js); con più raccolte chiede in quale;
//                               se è già salvato apre un popup per toglierlo o aggiungerlo ad altre raccolte
// A ogni modifica parte l'evento "raccoltecambiate" su document.
(function () {
  const IMG = 'assets/img/figma/';
  const MARCHIO = `<img class="modal__marchio" src="${IMG}579b729f0687e335e1b27424a4e8da256642081f.svg" alt="" />`;
  const OPERE = window.OPERE || [];
  const opera = (key) => OPERE.find((o) => o.img === key);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plain = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // ---------- Memoria del browser ----------
  const mem = {};                                          // di riserva, se il browser la blocca
  function leggi(key) {
    try { const v = sessionStorage.getItem(key); return v === null && key in mem ? mem[key] : v; } catch { return key in mem ? mem[key] : null; }
  }
  function scrivi(key, value) {
    try {
      if (value === null) sessionStorage.removeItem(key); else sessionStorage.setItem(key, value);
      delete mem[key];
      return true;
    } catch { mem[key] = value; return false; }
  }

  try { localStorage.removeItem('artifex.raccolte'); } catch { /* bloccata */ } // prima le raccolte restavano qui

  // ---------- Accesso ----------
  const dentro = () => leggi('artifex.accesso') === '1';
  const accedi = () => { scrivi('artifex.accesso', '1'); };

  // ---------- Raccolte: { attuale: id, raccolte: [{ id, titolo, privacy, opere: [immagini] }] } ----------
  function dati() {
    let d = null;
    try { d = JSON.parse(leggi('artifex.raccolte')); } catch { /* dati illeggibili: si riparte da zero */ }
    d = d && typeof d === 'object' ? d : {};
    return { attuale: d.attuale || null, raccolte: Array.isArray(d.raccolte) ? d.raccolte : [] };
  }
  function cambia(fn) {
    const d = dati();
    const r = fn(d);
    const ok = scrivi('artifex.raccolte', JSON.stringify(d));
    document.dispatchEvent(new CustomEvent('raccoltecambiate'));
    if (!ok) avvisa('Il browser non permette di conservare le raccolte: andranno perse cambiando pagina');
    return r;
  }
  const elenco = () => (dentro() ? dati().raccolte : []);
  const trova = (id) => elenco().find((r) => r.id === id);
  const attuale = () => trova(dati().attuale) || elenco()[elenco().length - 1];
  const attiva = (id) => cambia((d) => { d.attuale = id; });

  const crea = (titolo, privacy, key) => cambia((d) => {
    const r = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, titolo, privacy, opere: key ? [key] : [] };
    d.raccolte.push(r);
    d.attuale = r.id;
    return r;
  });
  const modifica = (id, patch) => cambia((d) => { Object.assign(d.raccolte.find((r) => r.id === id) || {}, patch); });
  const elimina = (id) => cambia((d) => { d.raccolte = d.raccolte.filter((r) => r.id !== id); });
  // at: posizione; senza, in fondo
  const aggiungi = (id, key, at) => cambia((d) => {
    const r = d.raccolte.find((x) => x.id === id);
    if (!r) return;
    if (!r.opere.includes(key)) r.opere.splice(at === undefined ? r.opere.length : at, 0, key);
    d.attuale = id;
  });
  const togli = (id, key) => cambia((d) => {
    const r = d.raccolte.find((x) => x.id === id);
    if (r) r.opere = r.opere.filter((k) => k !== key);
  });
  const sposta = (id, key, to) => cambia((d) => {
    const r = d.raccolte.find((x) => x.id === id);
    if (!r || !r.opere.includes(key)) return;
    r.opere = r.opere.filter((k) => k !== key);
    r.opere.splice(to, 0, key);
  });

  const conta = (r) => `${String(r.opere.length).padStart(2, '0')} ${r.opere.length === 1 ? 'Elemento' : 'Elementi'}`;

  // Raccolta a cui si riferisce il segnalibro di un artefatto: quella della pagina, poi quella in uso,
  // a meno che l'artefatto non stia già in un'altra
  function raccoltaDi(key, el) {
    const page = el && el.closest('[data-raccolta]');
    if (page) return trova(page.dataset.raccolta);
    const now = attuale();
    if (now && now.opere.includes(key)) return now;
    return [...elenco()].reverse().find((r) => r.opere.includes(key)) || now;
  }

  // Miniatura che riempie un riquadro di proporzioni "box" (larghezza / altezza), con lo stesso ritaglio di Figma
  function miniatura(key, box) {
    const o = opera(key);
    if (!o || !o.crop) return `<img class="mini" src="${IMG}${esc(key)}" alt="" />`;
    const [w, h] = o.crop.ratio.split('/').map(Number);
    return `<span class="mini-ritaglio" style="aspect-ratio:${o.crop.ratio};${w / h < box ? 'width' : 'height'}:100%"><img src="${IMG}${esc(key)}" alt="" style="${o.crop.style}" /></span>`;
  }

  // ---------- Avviso ----------
  const toast = document.createElement('div');
  toast.className = 'avviso';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  let timer;
  function avvisa(text, action, fn) {
    clearTimeout(timer);
    toast.innerHTML = `<span>${esc(text)}</span>${action ? `<button type="button" data-en="Undo">${esc(action)}</button>` : ''}`;
    if (action) toast.querySelector('button').addEventListener('click', () => { toast.textContent = ''; fn(); });
    timer = setTimeout(() => { toast.textContent = ''; }, action ? 7000 : 3500);
  }

  function salva(r, key) {
    aggiungi(r.id, key);
    avvisa(`Salvato in “${r.titolo}”`);
  }
  function rimuovi(r, key) {
    const at = r.opere.indexOf(key);
    togli(r.id, key);
    avvisa(`Tolto da “${r.titolo}”`, 'Annulla', () => aggiungi(r.id, key, at));
  }

  // ---------- Popup: apertura, chiusura, focus ----------
  let aperto = null;                                       // { el, prima }
  function apri(el) {
    const prima = aperto ? aperto.prima : document.activeElement;
    if (aperto) aperto.el.hidden = true;
    aperto = { el, prima };
    el.hidden = false;
  }
  function chiudi() {
    if (!aperto) return;
    const { el, prima } = aperto;
    aperto = null;
    el.hidden = true;
    if (prima && prima.isConnected) prima.focus({ preventScroll: true });
  }
  // In cattura su window: con un popup aperto, Esc chiude solo quello e Tab resta al suo interno
  window.addEventListener('keydown', (e) => {
    if (!aperto) return;
    if (e.key === 'Escape') { e.stopPropagation(); chiudi(); return; }
    if (e.key !== 'Tab') return;
    const f = [...aperto.el.querySelectorAll('button, a[href], input')].filter((x) => x.getClientRects().length);
    const edge = e.shiftKey ? f[0] : f[f.length - 1];
    if (aperto.el.contains(document.activeElement) && document.activeElement !== edge) return;
    e.preventDefault();
    (e.shiftKey ? f[f.length - 1] : f[0]).focus();
  }, true);

  // Il menu si apre al posto del popup, non dietro
  document.addEventListener('click', (e) => { if (aperto && e.target.closest('#menu-btn')) chiudi(); }, true);

  // ---------- Popup di accesso (tre passi, come nel prototipo) ----------
  const campo = (label, value) => `
    <button type="button" class="field campo-auto" data-campo aria-pressed="false">
      <span class="campo-auto__etichetta">${label}</span><span class="campo-auto__valore">${value}</span>
    </button>`;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="modal-backdrop" id="login-modal" hidden>
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="login-title"></div>
    </div>
    <div class="modal-backdrop modal-backdrop--chiaro" id="raccolta-modal" hidden></div>`);
  const login = document.getElementById('login-modal');
  const box = login.querySelector('.modal');
  // la X usa le linee del menu, inserite da js/main.js
  const X = () => `<button type="button" class="close-x" aria-label="Chiudi" data-chiudi><span class="x-disegnata">${document.getElementById('menu-btn').innerHTML}</span></button>`;

  const PASSI = {
    ciao: (msg) => `${X()}
      <div class="modal__head">
        <p class="modal__title" id="login-title">ARTIFEX</p>
        <p class="t-body t-loose" id="login-text">${esc(msg)}</p>
      </div>
      <img class="modal__icon" src="${IMG}8e824525f923b5c70afb2e8b5cf83022ff5b2597.svg" alt="" />
      <div class="modal__actions">
        <button type="button" class="btn btn--block" data-passo="accedi">Accedi</button>
        <a href="autenticazione.html" class="btn btn--primary btn--block" data-registrati>Registrati</a>
      </div>`,
    accedi: () => `${X()}
      <div class="modal__head modal__head--icona">${MARCHIO}
        <p class="modal__title" id="login-title">Bentornat* in ARTIFEX</p>
        <p class="t-body t-loose">Inserisci le tue credenziali</p>
      </div>
      <div class="modal__campi">${campo('Email', 'mario.rossi@gmail.com')}${campo('Password', '**********')}</div>
      <button type="button" class="btn btn--primary" data-continua>Continua &gt;</button>`,
    dispiace: () => `${X()}
      <div class="modal__head modal__head--icona">${MARCHIO}
        <p class="modal__title" id="login-title">Ci Dispiace!</p>
        <p class="t-body t-loose">Non risulta nessun account con queste credenziali, per poter accedere è necessario prima registrarsi</p>
      </div>
      <a href="autenticazione.html" class="btn btn--primary" data-registrati>Registrati &gt;</a>`,
  };
  function passo(nome, msg) {
    box.innerHTML = PASSI[nome](msg);
    box.classList.toggle('modal--stretto', nome === 'dispiace');
    apri(login);
    box.querySelector('.close-x').focus({ preventScroll: true });
  }
  const chiediAccesso = (msg) => passo('ciao', msg || 'Ciao! Per poter salvare i contenuti è necessario autenticarsi');

  login.addEventListener('click', (e) => {
    if (e.target.closest('[data-chiudi]')) chiudi();
    else if (e.target.closest('[data-passo]')) passo('accedi');
    else if (e.target.closest('[data-continua]')) {
      passo('dispiace');                                   // come in Figma: prima bisogna registrarsi
    } else if (e.target.closest('[data-registrati]')) {    // finita la registrazione si torna qui
      scrivi('artifex.da', location.href);
      chiudi();
    }
  });
  // Campi simulati: il clic li compila, un altro clic li svuota
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-campo]');
    if (c) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
  });

  // Senza accesso: in cattura, così l'azione vera del pulsante non parte. Vale anche per gli elementi aggiunti dopo.
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-login]');
    if (!t || dentro()) return;
    e.preventDefault();
    e.stopPropagation();
    chiediAccesso(t.dataset.login);
  }, true);

  // ---------- Registrazione (autenticazione.html) ----------
  const auth = document.querySelector('.auth-card');
  if (auth) {
    const passi = [...auth.querySelectorAll('[data-passo-reg]')];
    auth.addEventListener('submit', (e) => {
      e.preventDefault();
      const i = passi.findIndex((p) => !p.hidden);
      if (i < passi.length - 1) {
        passi[i].hidden = true;
        passi[i + 1].hidden = false;
        passi[i + 1].querySelector('h1').focus({ preventScroll: true });
        window.scrollTo(0, 0);
        return;
      }
      accedi();
      // "Chiudi" riporta alla pagina di partenza (tornando indietro restano filtri e posizione)
      const da = leggi('artifex.da');
      scrivi('artifex.da', null);
      const vai = () => location.replace(da || 'sperimentare.html');
      if (!da || history.length < 2) { vai(); return; }
      const attesa = setTimeout(vai, 1000);
      window.addEventListener('pagehide', () => clearTimeout(attesa));
      history.back();
    });
  }

  // ---------- Popup "Nuova Raccolta" / modifica / eliminazione ----------
  const svg = (d) => `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">${d}</svg>`;
  const PRIVACY = {
    pubblico: { nome: 'Pubblico', testo: 'Pubblico, chiunque può modificare', icona: svg('<circle cx="10" cy="10" r="8.5"/><ellipse cx="10" cy="10" rx="4" ry="8.5"/><path d="M1.5 10h17M10 1.5v17"/>') },
    visibile: { nome: 'Visibilità pubblica', testo: 'Visibilità pubblica, solo i collaboratori possono modificare', icona: svg('<path d="M1 10s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6z"/><circle cx="10" cy="10" r="2.8"/>') },
    privato: { nome: 'Privato', testo: 'Visibilità privata e solo i collaboratori possono modificare', icona: svg('<rect x="3.5" y="9" width="13" height="9.5"/><path d="M6 9V6a4 4 0 0 1 8 0v3"/>') },
  };
  const privacyDi = (r) => PRIVACY[r.privacy] || PRIVACY.pubblico;
  const nr = document.getElementById('raccolta-modal');
  let invio = null;                                        // cosa fare alla conferma

  // raccolta: da modificare (senza, se ne crea una); key: artefatto da salvare subito nella nuova
  function apriRaccolta({ raccolta, key } = {}) {
    let privacy = raccolta && PRIVACY[raccolta.privacy] ? raccolta.privacy : 'pubblico';
    nr.innerHTML = `
      <form class="nr" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="nr-titolo">
        ${X()}<div class="nr__testa"><h2 class="nr__titolo" id="nr-titolo">${raccolta ? 'Modifica Raccolta' : 'Nuova Raccolta'}</h2><p>Collezione di Artefatti</p></div>
        <div class="nr__campi">
          <div class="nr__gruppo"><label for="nr-nome">Titolo</label>
            <div class="nr__campo"><input id="nr-nome" type="text" maxlength="80" autocomplete="off" placeholder="Ex. “Underground”" value="${raccolta ? esc(raccolta.titolo) : ''}" /><span class="nr__mini" aria-hidden="true">Nome Raccolta</span></div></div>
          <div class="nr__gruppo"><span id="nr-privacy">Privacy</span>
            <button type="button" class="nr__scelta" aria-expanded="false" aria-describedby="nr-privacy"></button>
            <div class="nr__opzioni" role="radiogroup" aria-labelledby="nr-privacy" hidden>${Object.entries(PRIVACY).map(([k, p]) => `<button type="button" class="nr__opzione" role="radio" data-privacy="${k}">${p.icona}<span>${p.testo}</span></button>`).join('')}</div></div>
        </div>
        <div class="nr__azioni"><button type="submit" class="btn btn--primary">${raccolta ? 'Salva modifiche' : 'Crea Raccolta'}</button></div>
      </form>`;
    const nome = nr.querySelector('#nr-nome');
    const scelta = nr.querySelector('.nr__scelta');
    const opzioni = nr.querySelector('.nr__opzioni');
    const mostra = (open) => { scelta.hidden = open; opzioni.hidden = !open; };
    const segna = () => {
      scelta.innerHTML = `${PRIVACY[privacy].icona}<span>${PRIVACY[privacy].nome}</span>`;
      opzioni.querySelectorAll('[data-privacy]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.privacy === privacy)));
    };
    segna();
    scelta.addEventListener('click', () => { mostra(true); opzioni.querySelector('[aria-checked="true"]').focus(); });
    opzioni.addEventListener('click', (e) => {
      const b = e.target.closest('[data-privacy]');
      if (!b) return;
      privacy = b.dataset.privacy;
      segna();
      mostra(false);
      scelta.focus();
    });
    nome.addEventListener('input', () => nome.setCustomValidity(''));
    invio = () => {
      const titolo = nome.value.trim();
      if (!titolo) {
        nome.setCustomValidity(window.LINGUA.traduci('Dai un titolo alla raccolta'));
        nome.reportValidity();
        return;
      }
      chiudi();
      if (raccolta) { modifica(raccolta.id, { titolo, privacy }); return; }
      crea(titolo, privacy, key);
      avvisa(key ? `Salvato in “${titolo}”` : `Raccolta “${titolo}” creata`);
    };
    apri(nr);
    // su telefono, modificando, la tastiera si apre solo toccando il titolo
    (raccolta && telefono.matches ? nr.querySelector('.nr') : nome).focus({ preventScroll: true });
  }

  function confermaElimina(r, fatto) {
    nr.innerHTML = `
      <form class="nr" role="alertdialog" aria-modal="true" aria-labelledby="nr-titolo" aria-describedby="nr-testo">
        <div class="nr__testa"><h2 class="nr__titolo" id="nr-titolo">Elimina Raccolta</h2></div>
        <p class="nr__avviso" id="nr-testo">Vuoi eliminare “${esc(r.titolo)}”? Gli artefatti restano disponibili in Esplorare.</p>
        <div class="nr__azioni"><button type="button" class="btn" data-annulla>Annulla</button><button type="submit" class="btn btn--primary">Elimina</button></div>
      </form>`;
    invio = () => { chiudi(); fatto(); elimina(r.id); };
    apri(nr);
    nr.querySelector('[data-annulla]').focus({ preventScroll: true });
  }
  nr.addEventListener('submit', (e) => { e.preventDefault(); invio(); });
  nr.addEventListener('click', (e) => { if (e.target === nr || e.target.closest('[data-annulla], [data-chiudi]')) chiudi(); });

  // ---------- Menu "Connetti" sopra le immagini ----------
  const menu = (key) => `
    <div class="raccolta-sel" data-opera="${esc(key)}">
      <button type="button" class="raccolta-sel__btn" aria-expanded="false"><span class="raccolta-sel__label">Design e Arc..</span><span class="raccolta-sel__chev" aria-hidden="true">&gt;</span></button>
      <div class="raccolta-sel__menu" hidden></div>
    </div>`;
  const CREA = 'data-nuova data-login="Ciao! Per poter creare una raccolta è necessario autenticarsi"';

  function riempi(sel) {
    const key = sel.dataset.opera;
    sel.querySelector('.raccolta-sel__menu').innerHTML = `
      <div class="raccolta-sel__testa"><p class="raccolta-sel__title">Connetti</p>
        <button type="button" class="plus-circle plus-circle--40" aria-label="Crea una nuova raccolta" ${CREA}></button></div>
      <label class="search raccolta-sel__search">
        <img src="${IMG}b25da22bbdff0636e3595fa09b24c905bc2370a0.svg" alt="" class="search__icon" />
        <span class="sr-only">Cerca raccolta</span>
        <input type="search" placeholder="Search" />
      </label>
      <div class="raccolta-sel__lista">${elenco().map((r) => `
        <button type="button" class="raccolta-sel__voce" data-connetti="${r.id}" aria-pressed="${r.opere.includes(key)}">
          <span class="raccolta-sel__mini">${r.opere.length ? miniatura(r.opere[0], 1) : ''}</span>
          <span class="raccolta-sel__nome" translate="no">${esc(r.titolo)}</span>
          <span class="save-btn" aria-hidden="true"></span>
        </button>`).join('')}</div>
      <button type="button" class="raccolta-sel__new" ${CREA}><span class="plus-circle" aria-hidden="true"></span>Crea una nuova raccolta</button>`;
  }
  function chiudiMenu(except) {
    let any = false;
    document.querySelectorAll('.raccolta-sel.is-open').forEach((s) => {
      if (s === except) return;
      any = true;
      s.classList.remove('is-open');
      s.querySelector('.raccolta-sel__menu').hidden = true;
      s.querySelector('.raccolta-sel__btn').setAttribute('aria-expanded', 'false');
    });
    return any;
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.raccolta-sel__btn');
    if (btn) {
      const sel = btn.closest('.raccolta-sel');
      const m = sel.querySelector('.raccolta-sel__menu');
      chiudiMenu(sel);
      const open = m.hidden;
      if (open) riempi(sel);
      m.hidden = !open;
      sel.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      m.style.left = '';
      if (open) m.style.left = `${Math.min(0, document.documentElement.clientWidth - 10 - m.getBoundingClientRect().right)}px`; // non esce dallo schermo
      return;
    }
    const voce = e.target.closest('.raccolta-sel [data-connetti]');
    if (voce) {
      const key = voce.closest('.raccolta-sel').dataset.opera;
      const r = trova(voce.dataset.connetti);
      if (!r) return;
      if (r.opere.includes(key)) rimuovi(r, key); else salva(r, key);
      return;
    }
    const nuova = e.target.closest('[data-nuova]');
    if (nuova) {
      const sel = nuova.closest('[data-opera]');
      chiudiMenu();
      chiudiSalvati();
      apriRaccolta({ key: sel ? sel.dataset.opera : undefined });
      return;
    }
    const save = e.target.closest('[data-salva]');
    if (save) {
      const key = save.dataset.salva;
      const r = raccoltaDi(key, save);
      const giaAperto = salvati.btn === save;
      chiudiMenu();
      chiudiSalvati();
      if (!r) apriRaccolta({ key });
      else if (!r.opere.includes(key) && elenco().length === 1) salva(r, key);
      else if (!giaAperto) apriSalvati(save, key);
      return;
    }
    if (!e.target.closest('.raccolta-sel')) chiudiMenu();
  });
  document.addEventListener('input', (e) => {
    const m = e.target.closest('.raccolta-sel__menu');
    if (!m) return;
    m.querySelectorAll('.raccolta-sel__voce').forEach((v) => { v.hidden = !plain(v.textContent).includes(plain(e.target.value.trim())); });
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') chiudiMenu(); });

  // ---------- Popup del segnalibro. Artefatto nuovo e più raccolte: "Dove vuoi salvarlo?". Già salvato: dove sta (con "Rimuovi") e altre raccolte a cui aggiungerlo ----------
  const pop = document.createElement('div');
  pop.className = 'raccolta-sel__menu salva-menu';
  pop.hidden = true;
  pop.tabIndex = -1;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Raccolte di questo artefatto');
  // Su telefono è un pannello in basso, con un velo che copre la pagina: un tocco sul velo lo chiude
  const velo = document.createElement('div');
  velo.className = 'salva-velo';
  document.body.append(velo, pop);
  const telefono = window.matchMedia('(max-width: 799.98px)');
  const salvati = { btn: null };

  function riempiSalvati() {
    const key = pop.dataset.opera;
    const qui = raccoltaDi(key, salvati.btn);              // la raccolta attuale per prima
    const tutte = elenco();
    const dove = tutte.filter((r) => r.opere.includes(key)).sort((a, b) => (b.id === qui.id) - (a.id === qui.id));
    const altre = tutte.filter((r) => !r.opere.includes(key)).sort((a, b) => (b.id === qui.id) - (a.id === qui.id));
    const mini = (r) => `<span class="raccolta-sel__mini">${r.opere.length ? miniatura(r.opere[0], 1) : ''}</span><span class="raccolta-sel__nome" translate="no">${esc(r.titolo)}</span>`;
    // Solo su telefono: l'artefatto scelto e, dentro la sua bacheca, il posto che occupa
    const o = opera(key);
    const n = qui && salvati.btn.closest('.tile--viva') ? qui.opere.indexOf(key) : -1;
    const freccia = (d, label, off) => `<button type="button" data-ordina="${d}"${off ? ' disabled' : ''}>${label}</button>`;
    pop.innerHTML = `
      <div class="salva-menu__testa">${X()}<span class="raccolta-sel__mini">${miniatura(key, 1)}</span><p>${o ? esc(o.title) : ''}</p></div>
      ${dove.length ? `<div class="salva-menu__gruppo"><p class="salva-menu__titolo">Salvato in</p>
        ${dove.map((r) => `<div class="salva-menu__voce">${mini(r)}<button type="button" class="salva-menu__togli" data-togli="${r.id}" aria-label="Rimuovi da ${esc(r.titolo)}">Rimuovi</button></div>`).join('')}</div>` : ''}
      <div class="salva-menu__gruppo"><p class="salva-menu__titolo">${dove.length ? 'Aggiungi a un’altra raccolta' : 'Dove vuoi salvarlo?'}</p>
        ${altre.length ? `<label class="search raccolta-sel__search">
          <img src="${IMG}b25da22bbdff0636e3595fa09b24c905bc2370a0.svg" alt="" class="search__icon" />
          <span class="sr-only">Cerca raccolta</span>
          <input type="search" placeholder="Search" />
        </label>
        <div class="raccolta-sel__lista">${altre.map((r) => `<button type="button" class="raccolta-sel__voce" data-aggiungi="${r.id}">${mini(r)}<span class="save-btn" aria-hidden="true"></span></button>`).join('')}</div>` : ''}
        <button type="button" class="raccolta-sel__new" ${CREA}><span class="plus-circle" aria-hidden="true"></span>Crea una nuova raccolta</button></div>
      ${n >= 0 && qui.opere.length > 1 ? `<div class="salva-menu__gruppo salva-menu__ordine"><p class="salva-menu__titolo">Posizione nella raccolta</p>
        <div>${freccia(-1, '&lt; Prima', n === 0)}<span>${n + 1} / ${qui.opere.length}</span>${freccia(1, 'Dopo &gt;', n === qui.opere.length - 1)}</div></div>` : ''}`;
    return dove.length;
  }
  // Accanto al segnalibro, sempre dentro lo schermo
  function posizionaSalvati() {
    if (telefono.matches) {                                // in basso, sopra la tastiera quando è aperta
      const v = window.visualViewport;
      const tastiera = v && v.scale < 1.01 ? Math.max(0, window.innerHeight - v.height - v.offsetTop) : 0;
      pop.style.transform = '';
      pop.style.setProperty('--tastiera', `${Math.round(tastiera)}px`);
      return;
    }
    const b = salvati.btn.getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = pop;
    const W = document.documentElement.clientWidth;
    const left = Math.max(10, Math.min(b.right - w, W - 10 - w));
    const sotto = b.bottom + 10 + h <= window.innerHeight - 10;
    const top = sotto ? b.bottom + 10 : Math.max(10, b.top - 10 - h >= 10 ? b.top - 10 - h : window.innerHeight - 10 - h);
    pop.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }
  // Telefono: l'immagine della bacheca resta visibile sopra il pannello
  function mostraOpera() {
    const t = telefono.matches && salvati.btn.closest('.tile--viva');
    if (!t) return;
    const b = t.getBoundingClientRect();
    const spazio = pop.getBoundingClientRect().top - 115;
    window.scrollBy({ top: b.top - 115 - Math.max(10, (spazio - b.height) / 2), behavior: 'instant' });
  }
  function apriSalvati(btn, key) {
    salvati.btn = btn;
    pop.dataset.opera = key;
    riempiSalvati();
    pop.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    posizionaSalvati();
    pop.scrollTop = 0;
    mostraOpera();
    pop.focus({ preventScroll: true });
  }
  function chiudiSalvati() {
    if (!salvati.btn) return;
    const { btn } = salvati;
    salvati.btn = null;
    const dentroPop = pop.contains(document.activeElement);
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (dentroPop && btn.isConnected) btn.focus({ preventScroll: true });
  }
  pop.addEventListener('click', (e) => {
    if (e.target.closest('[data-chiudi]')) { chiudiSalvati(); return; }
    const m = e.target.closest('[data-ordina]');
    if (m) {
      e.stopPropagation();
      const key = pop.dataset.opera;
      const r = raccoltaDi(key, salvati.btn);
      sposta(r.id, key, r.opere.indexOf(key) + Number(m.dataset.ordina));
      const b = pop.querySelector(`[data-ordina="${m.dataset.ordina}"]:not([disabled])`) || pop.querySelector('[data-ordina]:not([disabled])');
      if (b) b.focus({ preventScroll: true });
      return;
    }
    const t = e.target.closest('[data-togli], [data-aggiungi]');
    if (!t) return;
    e.stopPropagation();                                   // il contenuto viene riscritto: per gli altri sarebbe un clic fuori
    const r = trova(t.dataset.togli || t.dataset.aggiungi);
    if (!pop.querySelector('[data-togli]')) chiudiSalvati(); // scelto dove salvarlo: basta l'avviso
    if (r) (t.dataset.togli ? rimuovi : salva)(r, pop.dataset.opera);
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.salva-menu, [data-salva], .avviso')) chiudiSalvati(); });
  document.addEventListener('scroll', (e) => { if (!telefono.matches && !pop.contains(e.target)) chiudiSalvati(); }, true);
  // su telefono la finestra cambia misura anche quando si apre la tastiera: il pannello resta
  window.addEventListener('resize', () => { if (salvati.btn && telefono.matches) posizionaSalvati(); else chiudiSalvati(); });
  telefono.addEventListener('change', chiudiSalvati);
  if (window.visualViewport) ['resize', 'scroll'].forEach((t) => window.visualViewport.addEventListener(t, () => { if (salvati.btn && telefono.matches) posizionaSalvati(); }));
  window.addEventListener('keydown', (e) => {              // Esc chiude solo questo, non la scheda sotto
    if (e.key !== 'Escape' || !salvati.btn || aperto) return;
    e.stopPropagation();
    chiudiSalvati();
  }, true);

  // ---------- Aggiorna segnalibri, etichette e nome utente ----------
  const corto = (s) => (s.length > 13 ? `${s.slice(0, 12).trim()}..` : s);
  function aggiorna() {
    document.querySelectorAll('[data-salva]').forEach((b) => {
      const r = raccoltaDi(b.dataset.salva, b);
      const on = !!r && r.opere.includes(b.dataset.salva);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? `Salvato in ${r.titolo}: rimuovi o aggiungi ad altre raccolte` : 'Salva');
    });
    document.querySelectorAll('.raccolta-sel').forEach((s) => {
      const r = raccoltaDi(s.dataset.opera, s);
      s.querySelector('.raccolta-sel__label').translate = !r;     // il titolo di una raccolta non si traduce
      s.querySelector('.raccolta-sel__label').textContent = r ? corto(r.titolo) : dentro() ? 'Connetti' : 'Design e Arc..';
      s.querySelectorAll('[data-connetti]').forEach((v) => {
        const x = trova(v.dataset.connetti);
        if (x) v.setAttribute('aria-pressed', String(x.opere.includes(s.dataset.opera))); else v.remove();
      });
    });
    const logo = document.querySelector('.site-logo[data-utente]');
    const chi = document.querySelector('.utente');
    if (logo && dentro() && !chi) {
      logo.insertAdjacentHTML('afterend', `<a href="profilo-personale.html" class="utente" aria-label="Profilo di Mario.rossi">
        <span class="utente__nome">/ Mario.rossi</span>
        <img class="utente__icona" src="assets/img/icona-profilo.png" width="30" height="32" alt="" />
        <span class="utente__breve" translate="no">Mario R.</span></a>`);
    } else if (chi && !dentro()) chi.remove();
  }

  // Dopo che la bacheca è stata ridisegnata: su telefono il pannello segue l'artefatto, se è ancora lì
  function controllaPopup() {
    if (!salvati.btn || salvati.btn.isConnected) return;
    const b = telefono.matches && [...document.querySelectorAll('.tile--viva [data-salva]')].find((x) => x.dataset.salva === pop.dataset.opera);
    if (!b) { chiudiSalvati(); return; }
    salvati.btn = b;
    b.setAttribute('aria-expanded', 'true');
    riempiSalvati();
    mostraOpera();
  }

  window.RACCOLTE = { controllaPopup, dentro, elenco, trova, attiva, sposta, elimina, conta, miniatura, privacyDi, menu, aggiorna, chiudiMenu, chiediAccesso, apriRaccolta, confermaElimina, esc };

  document.addEventListener('raccoltecambiate', () => {
    aggiorna();
    if (!salvati.btn) return;                              // popup aperto: si aggiorna, o si chiude se non è più salvato
    const f = pop.contains(document.activeElement);
    if (!riempiSalvati()) { chiudiSalvati(); return; }
    posizionaSalvati();
    if (f) pop.focus({ preventScroll: true });
  });
  window.addEventListener('pageshow', (e) => {             // tornando indietro
    if (e.persisted) document.dispatchEvent(new CustomEvent('raccoltecambiate'));
  });
  document.addEventListener('DOMContentLoaded', () => {
    aggiorna();
    const auto = document.querySelector('[data-login-open]');
    if (auto && !dentro()) chiediAccesso(auto.dataset.loginOpen);
  });
})();
