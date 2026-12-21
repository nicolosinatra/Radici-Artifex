// ARTIFEX — Bacheca: gli artefatti di una raccolta (?id=...), da riordinare, spostare in altre raccolte o togliere.
// Il cassetto in basso propone artefatti simili non ancora salvati qui.
(function () {
  const R = window.RACCOLTE;
  const OPERE = window.OPERE;
  const IMG = 'assets/img/figma/';
  const id = new URLSearchParams(location.search).get('id');
  const testa = document.getElementById('bacheca-testa');
  const grid = document.getElementById('bacheca-griglia');
  const stato = document.getElementById('bacheca-stato');
  const drawer = document.getElementById('drawer');
  const simili = document.getElementById('bacheca-simili');
  const wide = window.matchMedia('(min-width: 800px)');
  const byKey = (key) => OPERE.find((o) => o.img === key);
  const MAX_SIMILI = 8;

  let chiesto = false;                                     // il popup di accesso si apre da solo una volta
  let eliminata = false;
  let attivata = false;
  let disegnata = '';                                      // stato mostrato, per non ridisegnare senza motivo

  function immagine(o) {
    const img = o.crop
      ? `<img src="${IMG}${o.img}" alt="${R.esc(o.title)}" class="tile__crop" style="${o.crop.style}" draggable="false" />`
      : `<img src="${IMG}${o.img}" alt="${R.esc(o.title)}" draggable="false" />`;
    return `<a class="tile__link" href="esplorare-griglia.html?opera=${encodeURIComponent(o.img)}" aria-label="${R.esc(o.title)} — apri la scheda" draggable="false">${img}</a>`;
  }
  const salva = (o) => `<button type="button" class="save-btn" aria-label="Salva" data-salva="${o.img}" data-login></button>`;

  // Distribuisce le immagini nell'ordine dato, sempre nella colonna più corta
  function colonne(list, n, html) {
    const cols = Array.from({ length: n }, () => ({ h: 0, html: '' }));
    list.forEach((o, i) => {
      const [w, h] = o.ratio.split('/').map(Number);
      const col = cols.reduce((a, b) => (b.h < a.h - 0.001 ? b : a));
      col.html += html(o, i);
      col.h += h / w + 0.05;
    });
    return cols.map((c) => `<div class="bacheca__col">${c.html}</div>`).join('');
  }

  function disegna() {
    if (eliminata) return;
    const r = id ? R.trova(id) : undefined;
    if (r && !attivata) { attivata = true; R.attiva(id); } // da qui in poi si salva in questa raccolta
    disegnata = JSON.stringify([R.dentro(), r]);
    drawer.hidden = !r;
    if (!r) {
      const fuori = !R.dentro();
      testa.innerHTML = '<h1 class="t-h2">Bacheca</h1>';
      grid.innerHTML = '';
      stato.innerHTML = fuori
        ? '<p>Per vedere le tue raccolte è necessario autenticarsi.</p><button type="button" class="btn btn--primary" data-login="Ciao! Per poter vedere le raccolte è necessario autenticarsi">Accedi</button>'
        : '<p>Questa raccolta non esiste più.</p><a class="btn btn--primary" href="sperimentare.html">Vai alle tue raccolte</a>';
      if (fuori && !chiesto) R.chiediAccesso('Ciao! Per poter vedere le raccolte è necessario autenticarsi');
      chiesto = true;
      return;
    }
    document.title = `${r.titolo} — ARTIFEX`;
    [grid, simili].forEach((el) => { el.dataset.raccolta = r.id; });
    const p = R.privacyDi(r);
    testa.innerHTML = `
      <div class="bacheca__nome"><h1 class="t-h2" translate="no">${R.esc(r.titolo)}</h1>
        <p class="bacheca__info"><span>${R.conta(r)}</span><span class="bacheca__privacy">${p.icona}${p.nome}</span></p></div>
      <div class="bacheca__azioni">
        <button type="button" class="btn" data-modifica>Modifica</button>
        <button type="button" class="btn" data-elimina>Elimina</button>
      </div>`;

    const opere = r.opere.map(byKey).filter(Boolean);
    grid.innerHTML = opere.length ? colonne(opere, wide.matches ? 4 : 2, (o, i) => `
      <figure class="tile tile--viva media-hover" draggable="true" data-key="${o.img}" style="aspect-ratio:${o.ratio}">
        <div class="tile__clip">${immagine(o)}</div>
        ${R.menu(o.img)}
        <div class="tile__ordine">
          <button type="button" data-sposta="-1" aria-label="Sposta prima: ${R.esc(o.title)}"${i ? '' : ' disabled'}>&lt;</button>
          <button type="button" data-sposta="1" aria-label="Sposta dopo: ${R.esc(o.title)}"${i < opere.length - 1 ? '' : ' disabled'}>&gt;</button>
        </div>
        ${salva(o)}
      </figure>`) : '';
    stato.innerHTML = opere.length ? '' : `
      <p>Non sono ancora stati salvati contenuti in questa bacheca, puoi salvare artefatti dalla sezione esplorare</p>
      <a class="plus-circle" href="esplorare-griglia.html" aria-label="Vai a Esplorare"></a>`;

    // Simili: più etichette e ambiti in comune con ciò che c'è già
    const conta = (list) => list.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
    const tags = conta(opere.flatMap((o) => o.tags));
    const ambiti = conta(opere.flatMap((o) => o.ambiti));
    const punti = (o) => o.tags.reduce((s, t) => s + 2 * (tags.get(t) || 0), 0) + o.ambiti.reduce((s, a) => s + (ambiti.get(a) || 0), 0);
    const altre = OPERE.filter((o) => !r.opere.includes(o.img)).sort((a, b) => punti(b) - punti(a)).slice(0, MAX_SIMILI);
    simili.innerHTML = altre.length
      ? colonne(altre, wide.matches ? 4 : 2, (o) => `<figure class="tile media-hover" style="aspect-ratio:${o.ratio}">${immagine(o)}${salva(o)}</figure>`)
      : '<p>Hai già salvato tutti gli artefatti.</p>';
    R.aggiorna();
    R.controllaPopup();
  }

  function ridisegna(force) {
    // cambiata un'altra raccolta: qui non serve ridisegnare (e il menu "Connetti" resta aperto)
    if (force !== true && JSON.stringify([R.dentro(), id ? R.trova(id) : undefined]) === disegnata) return;
    // dopo il ridisegno il focus torna sullo stesso pulsante dello stesso artefatto
    const f = document.activeElement;
    const key = f && f.closest('.tile--viva') && f.closest('.tile--viva').dataset.key;
    const which = key && (f.dataset.sposta ? `[data-sposta="${f.dataset.sposta}"]` : '.raccolta-sel__btn');
    disegna();
    const tile = key && grid.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (!tile) return;
    const b = tile.querySelector(which);
    (b.disabled ? tile.querySelector('[data-sposta]:not([disabled])') || b : b).focus({ preventScroll: true });
  }
  const ordine = () => R.trova(id).opere;

  testa.addEventListener('click', (e) => {
    const r = R.trova(id);
    if (e.target.closest('[data-modifica]')) R.apriRaccolta({ raccolta: r });
    if (e.target.closest('[data-elimina]')) {
      R.confermaElimina(r, () => { eliminata = true; setTimeout(() => location.replace('sperimentare.html')); });
    }
  });
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sposta]');
    if (!b) return;
    const key = b.closest('.tile').dataset.key;
    R.sposta(id, key, ordine().indexOf(key) + Number(b.dataset.sposta));
  });

  // Trascinamento con il mouse: l'immagine prende il posto di quella su cui viene lasciata
  let presa = null;
  const sopra = (el) => grid.querySelectorAll('.is-sopra').forEach((t) => t !== el && t.classList.remove('is-sopra'));
  grid.addEventListener('dragstart', (e) => {
    const t = e.target.closest('.tile--viva');
    if (!t || document.activeElement.closest('.raccolta-sel__menu')) { e.preventDefault(); return; }
    R.chiudiMenu();
    presa = t.dataset.key;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', presa);
    t.classList.add('is-presa');
  });
  grid.addEventListener('dragover', (e) => {
    if (!presa) return;
    e.preventDefault();
    const t = e.target.closest('.tile--viva');
    sopra(t);
    if (t && t.dataset.key !== presa) t.classList.add('is-sopra');
  });
  grid.addEventListener('drop', (e) => {
    if (!presa) return;
    e.preventDefault();
    const t = e.target.closest('.tile--viva');
    if (t && t.dataset.key !== presa) R.sposta(id, presa, ordine().indexOf(t.dataset.key));
  });
  grid.addEventListener('dragend', () => {
    presa = null;
    sopra();
    grid.querySelectorAll('.is-presa').forEach((t) => t.classList.remove('is-presa'));
  });

  document.addEventListener('raccoltecambiate', ridisegna);
  wide.addEventListener('change', () => ridisegna(true));
  disegna();
})();
