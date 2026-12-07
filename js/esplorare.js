// ARTIFEX — Esplorare (griglia): descrizione e raccolta all'hover, scheda dettaglio al clic.
// I dati delle opere sono in js/opere.js (window.OPERE), nello stesso ordine delle schede.
(function () {
  const OPERE = window.OPERE || [];
  const IMG = 'assets/img/figma/';
  const cards = [...document.querySelectorAll('.griglia .opera')];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pills = (tags) => tags.map((t) => `<li class="pill">${esc(t)}</li>`).join('');

  // ---------- Hover: descrizione + finta raccolta ----------
  cards.forEach((card, i) => {
    const o = OPERE[i];
    if (!o) return;
    card.dataset.index = i;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${o.title} — apri la scheda`);

    card.insertAdjacentHTML('beforeend', `<p class="opera__desc">${esc(o.hover || '')}</p>`);
    const media = card.querySelector('.opera__media');
    const clip = document.createElement('div');            // ritaglia l'immagine
    clip.className = 'opera__clip';
    media.querySelectorAll('.opera__img').forEach((img) => clip.appendChild(img));
    media.prepend(clip);
    media.insertAdjacentHTML('beforeend', `
      <div class="raccolta-sel">
        <button type="button" class="raccolta-sel__btn" aria-expanded="false">Design e Arc..<span class="raccolta-sel__chev" aria-hidden="true">&gt;</span></button>
        <div class="raccolta-sel__menu" hidden>
          <p class="raccolta-sel__title">Connetti</p>
          <label class="search raccolta-sel__search">
            <img src="${IMG}b25da22bbdff0636e3595fa09b24c905bc2370a0.svg" alt="" class="search__icon" />
            <span class="sr-only">Cerca raccolta</span>
            <input type="search" placeholder="Search" />
          </label>
          <button type="button" class="raccolta-sel__new" data-login="Ciao! Per poter creare una raccolta è necessario autenticarsi">
            <span class="raccolta-sel__plus" aria-hidden="true"></span>Crea una nuova raccolta
          </button>
        </div>
      </div>`);
  });

  // Apri/chiudi il menu della raccolta (senza aprire la scheda)
  function closeMenus(except) {
    document.querySelectorAll('.raccolta-sel__menu').forEach((m) => {
      if (m === except) return;
      m.hidden = true;
      m.closest('.raccolta-sel').classList.remove('is-open');
      m.previousElementSibling.setAttribute('aria-expanded', 'false');
    });
  }
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.raccolta-sel__btn');
    if (btn) {
      const menu = btn.nextElementSibling;
      closeMenus(menu);
      menu.hidden = !menu.hidden;
      btn.closest('.raccolta-sel').classList.toggle('is-open', !menu.hidden);
      btn.setAttribute('aria-expanded', String(!menu.hidden));
      return;
    }
    if (!e.target.closest('.raccolta-sel')) closeMenus();
  });

  // ---------- Scheda dettaglio ----------
  document.body.insertAdjacentHTML('beforeend', `
    <div class="scheda-backdrop" id="scheda-backdrop" hidden></div>
    <aside class="scheda" id="scheda" role="dialog" aria-modal="true" aria-labelledby="scheda-title" hidden></aside>`);
  const backdrop = document.getElementById('scheda-backdrop');
  const panel = document.getElementById('scheda');
  let lastFocus = null;

  // Immagine: se è la stessa della scheda in griglia, riusa il suo ritaglio (alcune immagini sono croppate)
  function media(img, ref, alt) {
    const card = cards[ref];
    const gridImg = card && card.querySelector('.opera__img');
    if (gridImg && gridImg.getAttribute('src').endsWith(img)) {
      const ratio = card.querySelector('.opera__media').style.aspectRatio;
      return `<div class="scheda__crop" style="aspect-ratio:${ratio}" role="img" aria-label="${esc(alt)}">${card.querySelector('.opera__clip').outerHTML}</div>`;
    }
    return `<img src="${IMG}${img}" alt="${esc(alt)}" loading="lazy" />`;
  }

  const related = (list) => list.map((r) => {
    const tag = r.ref != null ? 'button type="button"' : 'div';
    const end = r.ref != null ? 'button' : 'div';
    return `<${tag} class="scheda__rel"${r.ref != null ? ` data-open="${r.ref}" aria-label="Apri ${esc(OPERE[r.ref].title)}"` : ''}>
        ${media(r.img, r.ref, '')}
        <ul class="opera__tags">${pills(r.tags)}</ul>
      </${end}>`;
  }).join('');

  function render(o, i) {
    const row = (label, value) => `<div class="scheda__row"><dt>${label}</dt><dd>${value}</dd></div>`;
    panel.innerHTML = `
      <button type="button" class="scheda__back" data-close-scheda>Torna indietro &gt;</button>
      <div class="scheda__media">
        ${media(o.img, i, o.title)}
        <button type="button" class="save-btn" aria-label="Salva" data-login></button>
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
      <section class="scheda__group scheda__group--simili">
        <h3 class="scheda__group-title">Risultati simili - <a href="#" class="u">Espandi &gt;</a></h3>
        <div class="scheda__rels">${related(o.simili)}</div>
      </section>
      <section class="scheda__group">
        <h3 class="scheda__group-title">Appartenenti allo stesso archivio - <a href="#" class="u">Espandi &gt;</a></h3>
        <div class="scheda__rels">${related(o.stessoArchivio)}</div>
      </section>`;
  }

  function openScheda(i) {
    const o = OPERE[i];
    if (!o) return;
    if (panel.hidden) lastFocus = document.activeElement;
    render(o, i);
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

  // Clic su una scheda della griglia (non su salva / raccolta)
  cards.forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.raccolta-sel, .save-btn, a')) return;
      openScheda(+card.dataset.index);
    });
    card.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openScheda(+card.dataset.index); }
    });
  });

  panel.addEventListener('click', (e) => {
    if (e.target.closest('[data-close-scheda]')) return closeScheda();
    const rel = e.target.closest('[data-open]');
    if (rel) return openScheda(+rel.dataset.open);
    if (e.target.closest('a[href="#"]')) e.preventDefault();
  });
  backdrop.addEventListener('click', closeScheda);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const login = document.getElementById('login-modal');
    if (login && !login.hidden) return; // prima si chiude il popup di accesso
    closeMenus();
    closeScheda();
  });
})();
