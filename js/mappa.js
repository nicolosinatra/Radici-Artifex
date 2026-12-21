// ARTIFEX — Esplorare (mappa): gli artefatti sulla mappa Mapbox, ognuno con l'icona del suo ambito,
// nel luogo in cui è collocato (coord in js/opere.js). Filtri, ricerca e scheda sono in js/esplorare.js.
(function () {
  const STYLE = 'mapbox://styles/nicolosinatra/cmcbr6s4603vw01s5ermhfew8';
  const STYLE_ICONS = 'coordenadas-emilia-romagna-9klxwz'; // icone già disegnate nello stile: si confonderebbero con gli artefatti
  const START = [[-4, 30.6], [29, 52.5]];                  // inquadratura iniziale: Italia al centro (12.5, 42.5), fino all'Inghilterra
  const REGIONS = ['admin-1-boundary-bg', 'admin-1-boundary']; // confini regionali dello stile
  const REGIONS_FROM = 7;                                  // si vedono solo da questo zoom in su, non nella vista iniziale
  const SPLIT = 9;                                         // sotto questo zoom gli artefatti dello stesso tipo si raggruppano
  const STEP = 42;                                         // distanza in px tra icone vicine

  const OPERE = window.OPERE;
  const box = document.getElementById('mappa');
  const others = document.getElementById('mappa-altri');
  const bar = document.querySelector('.explore-bar');

  if (!window.mapboxgl || !window.MAPBOX_TOKEN) {
    console.warn(window.mapboxgl ? 'Mappa: manca MAPBOX_TOKEN in js/config.local.js' : 'Mappa: Mapbox GL non caricato');
    box.innerHTML = '<p class="mappa__errore">La mappa non è disponibile al momento.</p>';
    return;
  }

  // Sotto la barra dei filtri, con spazio ai lati per i gruppi di icone
  const padding = () => {
    const side = Math.min(120, box.clientWidth * 0.3);
    const free = Math.max(0, box.clientHeight - bar.offsetHeight);
    return { top: bar.offsetHeight + Math.min(150, free * 0.35), bottom: Math.min(160, free * 0.3), left: side, right: side };
  };

  // Bordo superiore della parte visibile: la barra non ha sfondo, copre la mappa solo con i filtri aperti
  const coveredTop = () => (document.getElementById('filters').classList.contains('is-open') ? bar.offsetHeight : 0);

  mapboxgl.accessToken = window.MAPBOX_TOKEN;
  const map = new mapboxgl.Map({
    container: box,
    style: STYLE,
    bounds: START,
    fitBoundsOptions: { padding: { top: bar.offsetHeight, bottom: 0, left: 0, right: 0 } },
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: false,                             // di Mapbox resta visibile solo il logo; i crediti sono nella "i"
  });

  // Crediti richiesti da Mapbox e OpenStreetMap: una "i" accanto al logo, che li mostra al clic
  document.body.insertAdjacentHTML('beforeend', `
    <details class="crediti">
      <summary aria-label="Crediti della mappa">i</summary>
      <p class="crediti__testo">
        <a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener" translate="no">© Mapbox</a>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" translate="no">© OpenStreetMap</a>
        <a href="https://apps.mapbox.com/feedback/" target="_blank" rel="noopener">Migliora questa mappa</a>
      </p>
    </details>`);
  const crediti = document.querySelector('.crediti');
  document.addEventListener('pointerdown', (e) => { if (!crediti.contains(e.target)) crediti.open = false; });
  crediti.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !crediti.open) return;
    e.stopPropagation();
    crediti.open = false;
    crediti.querySelector('summary').focus();
  });
  map.touchZoomRotate.disableRotation();
  map.on('style.load', () => {
    if (map.getLayer(STYLE_ICONS)) map.setLayoutProperty(STYLE_ICONS, 'visibility', 'none');
    REGIONS.forEach((id) => { if (map.getLayer(id)) map.setLayerZoomRange(id, REGIONS_FROM, 24); });
  });

  // ---------- Segnaposto ----------
  // L'icona è quella del filtro "Ambiti Creativi"; con più ambiti vale l'ultimo, il più specifico (Casabella → Editoria)
  const icons = {};
  document.querySelectorAll('[data-filter="ambiti"] .chip__icon').forEach((img) => {
    icons[window.LINGUA.originale(img.parentElement)] = img.getAttribute('src');
  });
  const type = (i) => OPERE[i].ambiti[OPERE[i].ambiti.length - 1];
  const pins = OPERE.map((o, i) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pin';
    el.dataset.index = i;
    el.innerHTML = `<span class="pin__num"></span><img class="pin__icon" src="${icons[type(i)]}" alt="" /><span class="pin__label"></span>`;
    const pin = { el, items: [i], marker: new mapboxgl.Marker({ element: el }).setLngLat(o.coord).addTo(map) };
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pin.items.length > 1) zoomTo(pin.items); else togglePreview(i);
    });
    return pin;
  });

  // Un segnaposto vale per un artefatto o per un gruppo: "8 [icona]"
  function setPin(pin, items) {
    const n = items.length;
    const i = items[0];
    pin.items = items;
    pin.el.querySelector('.pin__num').textContent = n > 1 ? n : '';
    pin.el.querySelector('.pin__label').textContent = n > 1 ? `${type(i)}: ${n} artefatti` : OPERE[i].title;
    pin.el.setAttribute('aria-label', n > 1 ? `${type(i)}, ${n} artefatti — ingrandisci` : `${OPERE[i].title} — anteprima`);
  }

  // Posizioni a nido d'ape attorno a un punto: il centro, poi anelli da 6, 12, ...
  const SLOTS = [[0, 0]];
  for (let r = 1; r <= 3; r++) {
    for (let side = 0; side < 6; side++) {
      const [a, b] = [side, side + 1].map((k) => [Math.cos(k * Math.PI / 3) * r, Math.sin(k * Math.PI / 3) * r]);
      for (let k = 0; k < r; k++) SLOTS.push([a[0] + (b[0] - a[0]) * k / r, a[1] + (b[1] - a[1]) * k / r]);
    }
  }

  // Dispone le opere di un punto. Da lontano: un segnaposto per tipo, in fila. Da vicino: uno per opera, a nido d'ape.
  // Restituisce i segnaposto con lo spostamento in px e l'ingombro (metà larghezza e metà altezza).
  function layout(items, far) {
    if (far) {
      const types = new Map();
      items.forEach((i) => types.set(type(i), [...(types.get(type(i)) || []), i]));
      const units = [...types.values()].sort((a, b) => b.length - a.length);
      const width = (u) => (u.length > 9 ? 76 : u.length > 1 ? 64 : STEP);
      const total = units.reduce((sum, u) => sum + width(u), 0);
      let x = -total / 2;
      return { w: total / 2, h: STEP / 2, units: units.map((u) => { x += width(u); return { items: u, at: [x - width(u) / 2, 0] }; }) };
    }
    const slots = SLOTS.slice(0, items.length);
    const mid = [0, 1].map((k) => slots.reduce((sum, p) => sum + p[k], 0) / slots.length);
    const r = STEP * (0.5 + (items.length > 7 ? 2 : items.length > 1 ? 1 : 0));
    return { w: r, h: r, units: items.map((i, k) => ({ items: [i], at: [(slots[k][0] - mid[0]) * STEP, (slots[k][1] - mid[1]) * STEP] })) };
  }

  // I luoghi i cui segnaposto si toccherebbero si uniscono (sul luogo con più opere) e si separano ingrandendo.
  let drawn = '';
  function arrange() {
    const far = map.getZoom() < SPLIT;
    const places = new Map();
    window.ESPLORARE.visibili().forEach((i) => {
      const key = OPERE[i].coord.join();
      if (!places.has(key)) places.set(key, { coord: OPERE[i].coord, items: [] });
      places.get(key).items.push(i);
    });
    const groups = [...places.values()].sort((a, b) => b.items.length - a.items.length)
      .map((g) => ({ ...g, at: map.project(g.coord), box: layout(g.items, far) }));
    for (let a = 0; a < groups.length; a++) {
      for (let b = a + 1; b < groups.length; b++) {
        const [p, q] = [groups[a], groups[b]];
        if (Math.abs(p.at.x - q.at.x) >= p.box.w + q.box.w || Math.abs(p.at.y - q.at.y) >= p.box.h + q.box.h) continue;
        p.items = p.items.concat(q.items);
        p.box = layout(p.items, far);
        groups.splice(b, 1);
        a = -1;                                            // il gruppo è cresciuto: ricontrolla tutti
        break;
      }
    }
    const key = JSON.stringify([far, groups.map((g) => [g.coord, g.items])]);
    if (key === drawn) return;
    drawn = key;
    const used = new Set();
    groups.forEach((g) => g.box.units.forEach((u) => {
      const pin = pins[u.items[0]];
      used.add(pin);
      setPin(pin, u.items);
      pin.marker.setLngLat(g.coord).setOffset(u.at);
    }));
    pins.forEach((p) => { p.el.style.display = used.has(p) ? '' : 'none'; });
  }

  function boundsOf(list) {
    const bounds = new mapboxgl.LngLatBounds();
    list.forEach((i) => bounds.extend(OPERE[i].coord));
    return bounds;
  }
  // Clic su un gruppo: ingrandisce finché si divide
  function zoomTo(list) {
    const cam = map.cameraForBounds(boundsOf(list), { padding: padding(), maxZoom: 11 });
    if (cam && cam.zoom > map.getZoom() + 1) map.fitBounds(boundsOf(list), { padding: padding(), maxZoom: 11, duration: 1500 });
    else map.easeTo({ center: OPERE[list[0]].coord, zoom: map.getZoom() + 2, duration: 1000 });
  }

  // ---------- Card di anteprima ----------
  // Come in Figma: immagine, titolo, freccia per la descrizione, "Espandi" per la scheda completa. Sta a destra dell'icona.
  const GAP = 6;                                           // tra icona e card
  const EDGE = 10;                                         // distanza minima dai bordi
  const card = document.createElement('div');
  card.className = 'anteprima';
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-labelledby', 'anteprima-titolo');
  document.body.appendChild(card);
  let current = null;                                      // opera mostrata
  let home = null;                                         // centro della mappa prima di spostarla per far posto alla card

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IMG = 'assets/img/figma/';

  // Centro dell'icona sullo schermo
  function pinAt(i) {
    const p = map.project(pins[i].marker.getLngLat());
    const o = pins[i].marker.getOffset();
    return { x: p.x + o.x, y: p.y + o.y };
  }
  const cardLeft = (at) => at.x + 20 + GAP;

  function placeCard() {
    if (current === null) return;
    const at = pinAt(current);
    const alone = pins[current].el.style.display !== 'none' && pins[current].items.length === 1;
    const inside = at.x > 0 && at.x < box.clientWidth && at.y > coveredTop() && at.y < box.clientHeight;
    if (!alone || !inside) { closePreview(); return; }     // icona filtrata, raggruppata o fuori dalla vista
    const top = bar.offsetHeight + EDGE;
    card.style.maxHeight = `${Math.max(120, box.clientHeight - top - EDGE)}px`;
    const y = Math.max(top, Math.min(at.y - card.offsetHeight / 2, box.clientHeight - EDGE - card.offsetHeight));
    card.style.transform = `translate(${Math.round(cardLeft(at))}px, ${Math.round(y)}px)`;
  }

  function togglePreview(i) {
    if (current === i) { closePreview(true); return; }
    const before = home;
    closePreview();
    home = before;                                         // passando da un'icona all'altra si torna al punto iniziale
    const o = OPERE[i];
    card.innerHTML = `
      <button type="button" class="anteprima__chiudi" aria-label="Chiudi"><span class="x-disegnata">${document.getElementById('menu-btn').innerHTML}</span></button>
      <div class="anteprima__img media-hover" style="--r:${o.ratio}"><img src="${IMG}${o.img}" alt="${esc(o.title)}"${o.crop ? ` class="anteprima__ritaglio" style="${o.crop.style}"` : ''} /><button type="button" class="save-btn" aria-label="Salva" data-salva="${o.img}" data-login></button></div>
      <button type="button" class="anteprima__testa" aria-expanded="false" aria-controls="anteprima-testo">
        <span class="anteprima__titolo" id="anteprima-titolo">${esc(o.title)}</span>
        <img src="${IMG}08318cec96128db335977957ec87a1e30aa67abd.svg" alt="" class="filters-toggle__chevron" />
      </button>
      <p class="anteprima__testo" id="anteprima-testo" hidden>${esc(o.hover)}</p>
      <button type="button" class="btn anteprima__espandi">Espandi</button>`;
    window.RACCOLTE.aggiorna();                            // segnalibro già salvato o no
    current = i;
    card.hidden = false;
    card.scrollTop = 0;
    pins[i].el.classList.add('is-active');
    placeCard();
    card.focus({ preventScroll: true });
    makeRoom(4);
  }

  // Se a destra non c'è posto, o l'icona è all'altezza della barra, la mappa si sposta quanto basta (da lontano è un globo: può servire più di un passo)
  function makeRoom(steps) {
    const i = current;
    if (i === null || !steps) return;
    const at = pinAt(i);
    const over = Math.max(0, cardLeft(at) + card.offsetWidth + EDGE - box.clientWidth);
    const up = Math.min(0, at.y - 20 - bar.offsetHeight - EDGE);
    if (over < 1 && up > -1) return;
    home = home || map.getCenter();
    map.panBy([over, up], { duration: steps === 4 ? 400 : 150 });
    map.once('moveend', () => { if (current === i && home) makeRoom(steps - 1); });
  }

  // back: rimette la mappa dov'era, se nel frattempo non l'ha spostata chi guarda
  function closePreview(back) {
    if (current === null) return;
    if (back === true && home) map.easeTo({ center: home, duration: 400 });
    home = null;
    const el = pins[current].el;
    const hadFocus = card.contains(document.activeElement);
    current = null;
    card.hidden = true;
    el.classList.remove('is-active');
    if (hadFocus) el.focus({ preventScroll: true });
  }

  card.addEventListener('click', (e) => {
    if (e.target.closest('.anteprima__chiudi')) closePreview(true);
    else if (e.target.closest('.anteprima__espandi')) window.ESPLORARE.apri(current);
    else {
      const head = e.target.closest('.anteprima__testa');
      if (!head) return;
      const text = card.querySelector('.anteprima__testo');
      text.hidden = !text.hidden;
      head.setAttribute('aria-expanded', String(!text.hidden));
      placeCard();
    }
  });
  map.on('click', () => closePreview(true));
  map.on('movestart', (e) => { if (e.originalEvent) home = null; });
  map.on('move', placeCard);
  map.on('resize', placeCard);
  // Esc chiude prima la scheda, il menu o il popup di accesso, poi l'anteprima
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || current === null) return;
    const above = ['scheda', 'login-modal', 'menu-overlay'].some((id) => { const el = document.getElementById(id); return el && !el.hidden; });
    if (!above) closePreview(true);
  }, true);

  // ---------- Opere fuori dall'inquadratura ----------
  const inView = (i) => {
    const p = map.project(OPERE[i].coord);
    const back = map.unproject(p);                         // dietro il globo il punto non torna su se stesso
    return p.x >= 0 && p.x <= box.clientWidth && p.y >= coveredTop() && p.y <= box.clientHeight
      && Math.abs(back.lat - OPERE[i].coord[1]) < 1;
  };
  function updateOthers() {
    const n = window.ESPLORARE.visibili().filter((i) => !inView(i)).length;
    others.hidden = !n;
    others.textContent = n === 1 ? '1 artefatto fuori dalla vista >' : `${n} artefatti fuori dalla vista >`;
  }
  function showAll() {
    const list = window.ESPLORARE.visibili();
    if (list.length) map.fitBounds(boundsOf(list), { padding: padding(), maxZoom: 12, duration: 1500 });
  }
  others.addEventListener('click', showAll);

  map.on('zoom', arrange);
  map.on('resize', arrange);
  map.on('move', updateOthers);
  new ResizeObserver(() => { updateOthers(); placeCard(); }).observe(bar);
  document.addEventListener('operefiltrate', () => {
    arrange();
    updateOthers();
    placeCard();
    const list = window.ESPLORARE.visibili();
    if (list.length && !list.some(inView)) showAll();      // nessun risultato in vista: la mappa ci va da sola
  });
  arrange();
  updateOthers();
})();
