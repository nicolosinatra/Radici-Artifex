// ARTIFEX — Esplorare: filtri, ricerca e scheda dettaglio (griglia e mappa); nella griglia anche descrizione e raccolta all'hover.
// I dati delle opere sono in js/opere.js (window.OPERE), nello stesso ordine delle schede.
(function () {
  const OPERE = window.OPERE || [];
  const IMG = 'assets/img/figma/';
  const cards = [...document.querySelectorAll('.griglia .opera')];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pills = (tags) => tags.map((t) => `<li><button type="button" class="pill" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}</button></li>`).join('');

  // ---------- Hover: descrizione e raccolta in cui salvare (js/raccolte.js) ----------
  cards.forEach((card, i) => {
    const o = OPERE[i];
    if (!o) return;
    card.dataset.index = i;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${o.title} — apri la scheda`);

    const tags = card.querySelector('.opera__tags');        // etichette cliccabili (filtri)
    tags.innerHTML = pills([...tags.children].map((li) => window.LINGUA.originale(li)));
    card.insertAdjacentHTML('beforeend', `<p class="opera__desc">${esc(o.hover || '')}</p>`);
    const media = card.querySelector('.opera__media');
    const clip = document.createElement('div');            // ritaglia l'immagine
    clip.className = 'opera__clip';
    media.querySelectorAll('.opera__img').forEach((img) => clip.appendChild(img));
    media.prepend(clip);
    media.insertAdjacentHTML('beforeend', window.RACCOLTE.menu(o.img));
    card.querySelector('.save-btn').dataset.salva = o.img;
  });

  // ---------- Filtri ----------
  // Dentro un gruppo basta una voce (Architettura o Design); tra gruppi diversi devono valere tutti.
  const cols = [...document.querySelectorAll('.griglia__col')];
  const homeCol = cards.map((c) => c.parentElement);
  const empty = document.getElementById('griglia-vuota');
  const status = document.getElementById('griglia-stato');
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

  const MATCH = {
    ambiti: (o, v) => o.ambiti.includes(v),
    fondo: (o, v) => norm(o.archivio) === norm(v),
    // "1957 - 1965" vale per ogni periodo che tocca; l'anno finale è escluso (1960 sta in 1960-1980)
    periodo: (o, v) => {
      const [from, to] = v.match(/\d{4}/g).map(Number);
      const years = o.data.match(/\d{4}/g).map(Number);
      return years[0] < to && years[years.length - 1] >= from;
    },
  };

  // Ricerca: ogni parola scritta deve essere l'inizio di una parola della scheda (senza badare a maiuscole e accenti)
  const search = document.querySelector('.explore-bar .search input');
  const words = (s) => String(s)
    .replace(/([a-zà-ù])([A-Z])/g, '$1 $2')              // "EnzoMari" → "Enzo Mari"
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  // In inglese si trovano sia le parole tradotte sia quelle originali
  const inLingua = (list) => (window.LINGUA.attuale() === 'en' ? [...list, ...list.map((s) => window.LINGUA.traduci(s, 'en'))] : list);
  const indice = () => OPERE.map((o) => {
    const names = inLingua([o.title, o.autore, o.archivio, ...o.tags, ...o.ambiti]);
    const all = [...names, ...inLingua([o.hover, o.desc, o.data, o.ente, o.collocazione])];
    return [...all.flatMap(words), ...names.map(norm)];  // i nomi anche tutti attaccati ("enzomari")
  });
  let INDEX = indice();
  const found = (i, query) => query.every((q) => INDEX[i].some((w) => w.startsWith(q)));

  // Etichette sotto le immagini: ogni etichetta scelta deve essere presente nella scheda
  const tagBar = document.getElementById('griglia-etichette');
  let activeTags = [];
  let shown = OPERE.map((o, i) => i);                     // opere visibili ora
  let relatedSet = null;                                  // opere collegate, da "Espandi" nella scheda
  const sameTag = (a, b) => norm(a) === norm(b);          // "EnzoMari" = "Enzo Mari"
  const hasTag = (list, t) => list.some((x) => sameTag(x, t));
  function toggleTag(t) {
    activeTags = hasTag(activeTags, t) ? activeTags.filter((x) => !sameTag(x, t)) : [...activeTags, t];
    applyFilters();
  }
  function clearFilters() {
    document.querySelectorAll('[data-filter] .chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.chip === 'all')));
    search.value = '';
    activeTags = [];
    relatedSet = null;
  }

  function applyFilters() {
    const focused = document.activeElement;                // spostare una scheda fa perdere il focus
    // la query non va divisa sulle maiuscole: "ArchiNervi" e "archinervi" devono dare lo stesso risultato
    const query = words(search.value.toLowerCase());
    const active = [...document.querySelectorAll('[data-filter]')].map((g) => ({
      test: MATCH[g.dataset.filter],
      values: [...g.querySelectorAll('.chip[aria-pressed="true"]:not([data-chip="all"])')].map((c) => window.LINGUA.originale(c)),
    })).filter((f) => f.values.length);

    const visible = OPERE.map((o, i) => i).filter((i) => {
      const show = found(i, query)
        && (!relatedSet || relatedSet.refs.includes(i))
        && activeTags.every((t) => hasTag(OPERE[i].tags, t))
        && active.every((f) => f.values.some((v) => f.test(OPERE[i], v)));
      if (cards[i]) cards[i].hidden = !show;
      return show;
    });

    // Senza filtri ogni scheda torna nella sua colonna; altrimenti si riempie sempre la colonna più corta
    const heights = cols.map(() => 0);
    const order = relatedSet ? relatedSet.refs : cards.map((c, i) => i); // le collegate dalla più vicina
    if (cards.length) order.forEach((i) => {
      const card = cards[i];
      if (!active.length && !query.length && !activeTags.length && !relatedSet) { homeCol[i].appendChild(card); return; }
      if (card.hidden) return;
      const [w, h] = card.querySelector('.opera__media').style.aspectRatio.split('/').map(Number);
      const k = heights.indexOf(Math.min(...heights));
      cols[k].appendChild(card);
      heights[k] += h / w + 0.45; // immagine + titolo ed etichette (stima)
    });

    tagBar.hidden = !activeTags.length && !relatedSet;
    tagBar.innerHTML = (relatedSet ? `<li><button type="button" class="pill" data-collegate aria-pressed="true" aria-label="Togli il filtro ${esc(relatedSet.label)}">${esc(relatedSet.label)}<span class="pill__x" aria-hidden="true"></span></button></li>` : '')
      + activeTags.map((t) => `<li><button type="button" class="pill" data-tag="${esc(t)}" aria-pressed="true" aria-label="Togli il filtro ${esc(t)}">${esc(t)}<span class="pill__x" aria-hidden="true"></span></button></li>`).join('');
    document.querySelectorAll('.griglia .opera [data-tag]').forEach((b) => b.setAttribute('aria-pressed', String(hasTag(activeTags, b.dataset.tag))));
    if (focused !== document.activeElement && focused.isConnected) focused.focus({ preventScroll: true });

    shown = visible;
    document.dispatchEvent(new CustomEvent('operefiltrate')); // la mappa aggiorna i segnaposto

    empty.hidden = visible.length > 0;
    status.textContent = visible.length === 1 ? '1 artefatto trovato' : `${visible.length} artefatti trovati`;
    window.scrollTo(0, 0);
  }
  document.addEventListener('chipchange', applyFilters);
  document.addEventListener('linguacambiata', () => { INDEX = indice(); if (search.value) applyFilters(); });
  search.addEventListener('input', applyFilters);
  // Su telefono la ricerca è un'icona: toccandola si allarga, senza aprire i filtri. Con Invio o toccando fuori torna un'icona
  // (arancione se c'è una ricerca attiva). Con i filtri aperti è già larga, e Invio li chiude per mostrare i risultati.
  const phone = window.matchMedia('(max-width: 799.98px)');
  const toggle = document.querySelector('.filters-toggle');
  const barra = document.querySelector('.explore-bar');
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  const cerca = () => barra.classList.contains('is-cerca');
  search.addEventListener('focus', () => { if (phone.matches && !isOpen()) barra.classList.add('is-cerca'); });
  search.addEventListener('blur', () => barra.classList.remove('is-cerca'));
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || !phone.matches) return;
    search.blur();
    if (isOpen()) toggle.click();
  });
  // Il tocco fuori serve solo a chiudere la ricerca: non apre l'artefatto che sta sotto il dito (navbar e "Map" invece funzionano)
  let soloChiudi = false;
  document.addEventListener('pointerdown', (e) => {
    const fuori = cerca() && !e.target.closest('.search');
    soloChiudi = fuori && !e.target.closest('.site-logo, .utente, .menu-btn, .view-switch');
    if (fuori) search.blur();                              // su iPhone il tocco su un'immagine non toglie il focus da solo
  }, true);
  document.addEventListener('click', (e) => {
    if (!soloChiudi) return;
    soloChiudi = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  document.getElementById('griglia-azzera').addEventListener('click', () => {
    clearFilters();
    applyFilters();
  });
  (document.querySelector('.griglia') || tagBar).addEventListener('click', (e) => {
    const tag = e.target.closest('[data-tag]');
    if (tag) toggleTag(tag.dataset.tag);
    if (e.target.closest('[data-collegate]')) { relatedSet = null; applyFilters(); }
  });

  // Ricerca nell'indirizzo (?q=...)
  const q = new URLSearchParams(location.search).get('q');
  if (q) { search.value = q; applyFilters(); }

  // Con il pannello aperto la griglia parte sotto i filtri, così i risultati si vedono
  const bar = document.querySelector('.explore-bar');
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--bar-h', `${bar.offsetHeight}px`);
  }).observe(bar);

  // ---------- Scheda dettaglio ----------
  document.body.insertAdjacentHTML('beforeend', `
    <div class="scheda-backdrop" id="scheda-backdrop" hidden></div>
    <aside class="scheda" id="scheda" role="dialog" aria-modal="true" aria-labelledby="scheda-title" hidden></aside>`);
  const backdrop = document.getElementById('scheda-backdrop');
  const panel = document.getElementById('scheda');
  let lastFocus = null;

  // Immagine: se è quella dell'opera e in Figma è ritagliata, usa lo stesso ritaglio
  function media(img, ref, alt) {
    const o = OPERE[ref];
    if (o && o.crop && o.img === img) {
      return `<div class="scheda__crop" style="aspect-ratio:${o.crop.ratio}" role="img" aria-label="${esc(alt)}"><div class="opera__clip"><img class="opera__img opera__img--crop" src="${IMG}${img}" alt="" style="${o.crop.style}" loading="lazy" /></div></div>`;
    }
    return `<img src="${IMG}${img}" alt="${esc(alt)}" loading="lazy" />`;
  }

  const related = (list) => list.map((r) => {
    const img = media(r.img, r.ref, '');
    return `<div class="scheda__rel">
        ${r.ref != null ? `<button type="button" class="scheda__rel-img" data-open="${r.ref}" aria-label="Apri ${esc(OPERE[r.ref].title)}">${img}</button>` : img}
        <ul class="opera__tags">${pills(r.tags)}</ul>
      </div>`;
  }).join('');

  // Altre opere della griglia oltre a quelle già elencate, dalle più vicine
  const MAX_SIMILI = 6;
  function more(i, list, score) {
    const shown = new Set([i, ...list.map((r) => r.ref)]);
    return OPERE.map((o, j) => ({ ref: j, img: o.img, tags: o.tags, score: shown.has(j) ? 0 : score(o) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }
  // simili: etichette in comune (esclusa quella dell'ente, l'ultima), poi stesso ambito
  const moreSimili = (o, i) => more(i, o.simili, (p) =>
    2 * p.tags.slice(0, -1).filter((t) => hasTag(o.tags, t)).length + p.ambiti.filter((a) => o.ambiti.includes(a)).length).slice(0, MAX_SIMILI);
  // stesso archivio: prima lo stesso fondo, poi lo stesso ente (ultima etichetta, es. CSAC: il campo "ente"
  // non è scritto in modo uniforme). A parità, vengono prima le opere indicate in stessoArchivio.
  const sameArchive = (o, i) => more(i, [], (p) => {
    const base = (norm(p.archivio) === norm(o.archivio) ? 2 : 0) + (sameTag(p.tags[p.tags.length - 1], o.tags[o.tags.length - 1]) ? 1 : 0);
    return base && base + (o.stessoArchivio.some((r) => r.ref === OPERE.indexOf(p)) ? 0.5 : 0);
  });

  // "Espandi": chiude la scheda e mostra in griglia le opere elencate più le altre collegate
  const GROUPS = {
    simili: { label: 'Simili a', list: (o) => o.simili, more: moreSimili },
    archivio: { label: 'Stesso archivio di', list: () => [], more: sameArchive },
  };
  function showRelated(i, kind) {
    const g = GROUPS[kind];
    const o = OPERE[i];
    const refs = [...g.list(o), ...g.more(o, i)].map((r) => r.ref).filter((r) => r != null);
    relatedSet = { label: `${g.label}: ${o.title}`, refs };
    applyFilters();
  }

  function group(title, kind, list, i, cls = '') {
    if (!list.length) return '';                           // nessun'altra opera: il gruppo non compare
    return `<section class="scheda__group${cls}">
        <h3 class="scheda__group-title">${title} - <button type="button" class="u" data-espandi="${kind}" data-opera="${i}" aria-label="Espandi: ${title}">Espandi &gt;</button></h3>
        <div class="scheda__rels">${related(list)}</div>
      </section>`;
  }

  function render(o, i) {
    const row = (label, value) => `<div class="scheda__row"><dt>${label}</dt><dd>${value}</dd></div>`;
    panel.innerHTML = `
      <button type="button" class="scheda__back" data-close-scheda>Torna indietro &gt;</button>
      <div class="scheda__media">
        ${media(o.img, i, o.title)}
        <button type="button" class="save-btn" aria-label="Salva" data-salva="${o.img}" data-login></button>
      </div>
      <ul class="opera__tags">${pills(o.tags)}</ul>
      <div class="scheda__info">
        <div class="scheda__text">
          <h2 class="scheda__title" id="scheda-title">${esc(o.title)}</h2>
          <p class="scheda__desc">${esc(o.desc)}</p>
        </div>
        <dl class="scheda__meta">
          ${row('Autore:', esc(o.autore))}
          ${row('Data:', esc(o.data))}
          ${row('Archivio:', `<a href="#" class="u">${esc(o.archivio)} &gt;</a>`)}
          ${row('Ente:', `<a href="https://www.csacparma.it" target="_blank" rel="noopener" class="u">${esc(o.ente)} &gt;</a>`)}
          ${row('Collocazione:', esc(o.collocazione))}
        </dl>
      </div>
      ${group('Risultati simili', 'simili', o.simili, i, ' scheda__group--simili')}
      ${group('Appartenenti allo stesso archivio', 'archivio', sameArchive(o, i).slice(0, 3), i)}`;
  }

  function openScheda(i) {
    const o = OPERE[i];
    if (!o) return;
    if (panel.hidden) lastFocus = document.activeElement;
    render(o, i);
    window.RACCOLTE.aggiorna();                            // segnalibro già salvato o no
    backdrop.hidden = false;
    panel.hidden = false;
    panel.scrollTop = 0;
    document.documentElement.classList.add('scheda-aperta');
    panel.querySelector('.scheda__back').focus({ preventScroll: true });
  }
  function closeScheda() {
    if (panel.hidden) return;
    backdrop.hidden = true;
    panel.hidden = true;
    document.documentElement.classList.remove('scheda-aperta');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  // Clic su una scheda della griglia (non su salva / raccolta / etichette)
  cards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.raccolta-sel, .save-btn, .opera__tags, a')) return;
      openScheda(+card.dataset.index);
    });
    card.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openScheda(+card.dataset.index); }
    });
  });

  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-scheda]')) return closeScheda();
    const exp = e.target.closest('[data-espandi]');
    if (exp) {                                             // i risultati si vedono nella griglia
      closeScheda();
      clearFilters();
      showRelated(+exp.dataset.opera, exp.dataset.espandi);
      return;
    }
    const tag = e.target.closest('[data-tag]');
    if (tag) {                                             // dalla scheda si riparte solo da questa etichetta
      closeScheda();
      clearFilters();
      return toggleTag(tag.dataset.tag);
    }
    const rel = e.target.closest('[data-open]');
    if (rel) return openScheda(+rel.dataset.open);
    if (e.target.closest('a[href="#"]')) e.preventDefault();
  });
  backdrop.addEventListener('click', closeScheda);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeScheda();
  });

  // Dalla bacheca: ?opera=<immagine> apre la scheda
  const opera = OPERE.findIndex((o) => o.img === new URLSearchParams(location.search).get('opera'));
  if (opera >= 0) openScheda(opera);

  window.ESPLORARE = { apri: openScheda, visibili: () => shown }; // usato da js/mappa.js

  // ---------- Presentazione della sezione ----------
  // Come in Figma, si apre ogni volta che si entra in Esplorare (griglia o mappa). Con "Non avvisarmi più" spuntato non torna
  // per il resto della visita; riaprendo il sito ricompare.
  // Non compare a chi arriva da un link a un artefatto o a una ricerca, che coprirebbe.
  const VISTA = 'artifex.presentazione';
  let vista = false;
  try { vista = sessionStorage.getItem(VISTA) === '1'; } catch { /* memoria bloccata: si mostra */ }
  const params = new URLSearchParams(location.search);
  if (!vista && !params.has('opera') && !params.has('q')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="intro" id="intro">
        <section class="intro__box" role="dialog" aria-labelledby="intro-titolo">
          <button type="button" class="close-x" aria-label="Chiudi"><span class="x-disegnata"></span></button>
          <p class="intro__num" aria-hidden="true">[1]</p>
          <div class="intro__testo">
            <h2 class="t-h1" id="intro-titolo">Esplorare</h2>
            <p class="t-body">In questa sezione puoi cercare ispirazione consultando gli artefatti digitalizzati dei patrimoni culturali creativi contenuti in Artifex, raggruppati per ambito e tipologia.</p>
            <label class="intro__basta"><input type="checkbox" /><span>Non avvisarmi più</span></label>
          </div>
        </section>
      </div>`);
    const intro = document.getElementById('intro');
    // la X usa le linee del menu, inserite da js/main.js
    document.addEventListener('DOMContentLoaded', () => { intro.querySelector('.x-disegnata').innerHTML = document.getElementById('menu-btn').innerHTML; });
    const chiudi = () => {
      document.removeEventListener('click', fuori, true);
      document.removeEventListener('keydown', esc27, true);
      intro.classList.add('is-chiusa');
      setTimeout(() => intro.remove(), 250);
    };
    intro.querySelector('.intro__basta input').addEventListener('change', (e) => {
      try { if (e.target.checked) sessionStorage.setItem(VISTA, '1'); else sessionStorage.removeItem(VISTA); } catch { /* memoria bloccata: tornerà */ }
    });
    const fuori = (e) => { if (!e.target.closest('.intro__box') || e.target.closest('.close-x')) chiudi(); }; // il clic fuori fa anche ciò che deve
    const esc27 = (e) => { if (e.key === 'Escape') chiudi(); };
    document.addEventListener('click', fuori, true);
    document.addEventListener('keydown', esc27, true);
  }
})();
