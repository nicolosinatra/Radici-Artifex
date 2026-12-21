// ARTIFEX — lingua del sito. Le pagine e gli script sono scritti in italiano: qui ogni testo che compare,
// anche se aggiunto dopo (popup, schede, avvisi), viene sostituito con la sua traduzione (js/testi-en.js).
// Va caricato nel <head>, così la pagina si apre già nella lingua scelta. La scelta dura una visita, come l'accesso.
//   translate="no"  → testo da non toccare (es. i titoli scritti da chi usa il sito)
//   data-en="..."   → traduzione valida solo per quell'elemento
// Al cambio parte l'evento "linguacambiata" su document.
(function () {
  const EN = window.TESTI_EN || {};
  // Voci scritte in inglese nelle pagine, da tradurre in italiano ("Map" e "Grid" restano sempre in inglese)
  const IT = { All: 'Tutti', Close: 'Chiudi', Search: 'Cerca', PROFILE: 'PROFILO', 'Language :': 'Lingua :' };
  const GIORNI = { lunedì: 'Monday', martedì: 'Tuesday', mercoledì: 'Wednesday', giovedì: 'Thursday', venerdì: 'Friday', sabato: 'Saturday', domenica: 'Sunday' };
  const MESI = { gennaio: 'January', febbraio: 'February', marzo: 'March', aprile: 'April', maggio: 'May', giugno: 'June', luglio: 'July', agosto: 'August', settembre: 'September', ottobre: 'October', novembre: 'November', dicembre: 'December' };
  const artefatti = (n) => `${n} artefact${n === '1' ? '' : 's'}`;

  // Testi con una parte variabile. I titoli delle raccolte restano come sono stati scritti.
  const REGOLE = [
    [/^(\d+) artefatt[oi] trovat[oi]$/, (n) => `${artefatti(n)} found`],
    [/^(\d+) artefatt[oi] fuori dalla vista >$/, (n) => `${artefatti(n)} out of view >`],
    [/^(.+): (\d+) artefatti$/, (t, n) => `${en(t)}: ${artefatti(n)}`],
    [/^(.+), (\d+) artefatti — ingrandisci$/, (t, n) => `${en(t)}, ${artefatti(n)} — zoom in`],
    [/^(.+) — anteprima$/, (t) => `${en(t)} — preview`],
    [/^(.+) — apri la scheda$/, (t) => `${en(t)} — open details`],
    [/^Togli il filtro (.+)$/, (t) => `Remove filter ${en(t)}`],
    [/^Simili a: (.+)$/, (t) => `Similar to: ${en(t)}`],
    [/^Stesso archivio di: (.+)$/, (t) => `Same archive as: ${en(t)}`],
    [/^Espandi: (.+)$/, (t) => `Expand: ${en(t)}`],
    [/^Sposta prima: (.+)$/, (t) => `Move earlier: ${en(t)}`],
    [/^Sposta dopo: (.+)$/, (t) => `Move later: ${en(t)}`],
    [/^(\d+) Element[oi]$/, (n) => `${n} Item${n === '01' ? '' : 's'}`],
    [/^Salvato in “(.+)”$/, (t) => `Saved to “${t}”`],
    [/^Tolto da “(.+)”$/, (t) => `Removed from “${t}”`],
    [/^Raccolta “(.+)” creata$/, (t) => `Collection “${t}” created`],
    [/^Salvato in (.+): rimuovi o aggiungi ad altre raccolte$/, (t) => `Saved to ${t}: remove or add to other collections`],
    [/^Rimuovi da (.+)$/, (t) => `Remove from ${t}`],
    [/^Aggiungi artefatti a (.+)$/, (t) => `Add artefacts to ${t}`],
    [/^Vuoi eliminare “(.+)”\? Gli artefatti restano disponibili in Esplorare\.$/, (t) => `Do you want to delete “${t}”? The artefacts will still be available in Explore.`],
    [/^Profilo di (.+)$/, (t) => `Profile of ${t}`],
    [/^Apri (.+)$/, (t) => `Open ${en(t)}`],
    [/^, entro il (\d+)\/(\d+)$/, (g, m) => `, by ${Number(g)} ${Object.values(MESI)[m - 1]}`],
    [/^(\S+dì|Sabato|Domenica) (\d+) (\S+)$/, (d, g, m) => (GIORNI[d.toLowerCase()] && MESI[m] ? `${GIORNI[d.toLowerCase()]} ${Number(g)} ${MESI[m]}` : null)],
    [/^(.+) >$/, (t) => `${en(t)} >`],
  ];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function en(s) {
    if (has(EN, s)) return EN[s];
    for (const [re, fn] of REGOLE) {
      const m = s.match(re);
      if (m) return fn(...m.slice(1)) || s;
    }
    return s;
  }

  let lingua = 'it';
  try { if (sessionStorage.getItem('artifex.lingua') === 'en') lingua = 'en'; } catch { /* memoria bloccata: italiano */ }

  // Traduce mantenendo gli spazi ai bordi, che separano il testo dai link vicini
  function traduci(s, l = lingua) {
    const key = s.replace(/\s+/g, ' ').trim();
    if (!key) return s;
    const t = l === 'en' ? en(key) : has(IT, key) ? IT[key] : key;
    if (t === key) return s;
    return s.match(/^\s*/)[0] + t + s.match(/\s*$/)[0];
  }

  // ---------- Testi della pagina: di ognuno si ricorda l'originale ----------
  const ATTR = ['placeholder', 'aria-label', 'alt', 'title'];
  const testi = new WeakMap();                             // nodo → { orig, out }
  const attributi = new WeakMap();                         // elemento → { nome: { orig, out } }
  const escluso = (el) => !el || el.closest('script, style, [translate="no"]');

  function testo(node) {
    const el = node.parentElement;
    if (escluso(el) || !node.data.trim()) return;
    const m = testi.get(node);
    const orig = m && m.out === node.data ? m.orig : node.data;
    const out = lingua === 'en' && el.dataset.en ? el.dataset.en : traduci(orig);
    testi.set(node, { orig, out });
    if (node.data !== out) node.data = out;
  }
  function attributo(el, nome) {
    const v = el.getAttribute(nome);
    if (!v || escluso(el)) return;
    const m = attributi.get(el) || {};
    const orig = m[nome] && m[nome].out === v ? m[nome].orig : v;
    const out = traduci(orig);
    m[nome] = { orig, out };
    attributi.set(el, m);
    if (v !== out) el.setAttribute(nome, out);
  }
  function tutto(root) {
    if (root.nodeType === Node.TEXT_NODE) { testo(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) testo(w.currentNode);
    [root, ...root.querySelectorAll(ATTR.map((a) => `[${a}]`).join())].forEach((el) => ATTR.forEach((a) => attributo(el, a)));
  }

  const html = document.documentElement;
  function applica() {
    html.lang = lingua;
    tutto(html);
  }
  applica();
  new MutationObserver((list) => list.forEach((r) => {
    if (r.type === 'childList') r.addedNodes.forEach(tutto);
    else if (r.type === 'attributes') attributo(r.target, r.attributeName);
    else testo(r.target);
  })).observe(html, { childList: true, characterData: true, attributes: true, attributeFilter: ATTR, subtree: true });

  window.LINGUA = {
    attuale: () => lingua,
    traduci,
    // Testo originale (italiano) di un elemento, qualunque sia la lingua mostrata: per filtri e confronti
    originale(el) {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let s = '';
      while (w.nextNode()) {
        const m = testi.get(w.currentNode);
        s += m && m.out === w.currentNode.data ? m.orig : w.currentNode.data;
      }
      return s.trim();
    },
    cambia(l) {
      lingua = l;
      try { sessionStorage.setItem('artifex.lingua', l); } catch { /* vale solo per questa pagina */ }
      applica();
      document.dispatchEvent(new CustomEvent('linguacambiata'));
    },
  };
  // Tornando indietro a una pagina rimasta in memoria, la lingua potrebbe essere cambiata nel frattempo
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    let l = lingua;
    try { l = sessionStorage.getItem('artifex.lingua') || 'it'; } catch { /* resta com'è */ }
    if (l !== lingua) window.LINGUA.cambia(l);
  });
})();
