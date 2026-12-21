// ARTIFEX — Sperimentare: le raccolte create, con le prime tre immagini e il numero di elementi.
(function () {
  const R = window.RACCOLTE;
  const grid = document.getElementById('raccolte');

  function disegna() {
    grid.innerHTML = R.elenco().map((r) => {
      const [a, b, c] = r.opere;
      const img = (key, cls, box) => (key ? `<span class="raccolta__img ${cls}">${R.miniatura(key, box)}</span>` : '');
      return `<article class="raccolta">
        <a class="raccolta__link" href="bacheca1-espansa.html?id=${r.id}">
          <span class="raccolta__box">${r.opere.length
            ? img(a, 'raccolta__img--1', 1) + img(b, 'raccolta__img--2', 1) + img(c, 'raccolta__img--3', 1)
            : '<span class="raccolta__vuota">Non sono ancora stati salvati contenuti in questa bacheca, puoi salvare artefatti dalla sezione esplorare</span>'}</span>
          <span class="raccolta__titolo" translate="no">${R.esc(r.titolo)}</span>
          <span class="raccolta__conta">${R.conta(r)}</span>
        </a>
        <a class="plus-circle raccolta__piu" href="esplorare-griglia.html" data-attiva="${r.id}" aria-label="Aggiungi artefatti a ${R.esc(r.titolo)}"></a>
      </article>`;
    }).join('');
  }
  // "+": si va in Esplorare e gli artefatti si salvano in questa raccolta
  grid.addEventListener('click', (e) => {
    const p = e.target.closest('[data-attiva]');
    if (p) R.attiva(p.dataset.attiva);
  });
  document.addEventListener('raccoltecambiate', disegna);
  disegna();
})();
