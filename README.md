# Radici-Artifex

Prototipo del sito ARTIFEX, ricostruito in HTML/CSS/JS a partire dal prototipo Figma Sites (artifex.figma.site).
Nessun framework né build: basta aprire `index.html`, oppure usare un server locale (es. Live Server di VS Code — necessario perché il video YouTube in About funzioni).

## Pagine

| File | Pagina |
| --- | --- |
| `index.html` | Home |
| `ambiti.html` | Ambiti creativi (dopo "INIZIA") |
| `esplorare-griglia.html` | 1. Esplorare — griglia delle opere |
| `esplorare-mappa.html` | 1. Esplorare — mappa (Mapbox) |
| `bacheca1-espansa.html?id=…` | Bacheca: contenuto di una raccolta |
| `documentarsi.html` | 2. Documentarsi |
| `sperimentare.html` | 3. Sperimentare |
| `about.html` | 4. About |
| `profilo-personale.html` | Profilo (con popup di accesso, se non si è autenticati) |
| `autenticazione.html` | Registrazione simulata, in quattro passi |

## Struttura

- `css/base.css` — font, colori, scala tipografica, logo, menu, pulsanti, popup: tutto ciò che è condiviso.
- `css/pages/*.css` — stili specifici di ogni pagina.
- `js/main.js` — inserisce il menu in ogni pagina (si modifica in un solo punto) e gestisce le interazioni comuni
  (`data-expand`, `data-toggle`, `data-choice-group`, `data-check`).
- `js/lingua.js` e `js/testi-en.js` — italiano/inglese dal pulsante "Lingua" del menu. I testi si scrivono in italiano; la traduzione
  si aggiunge in `testi-en.js` con lo stesso identico testo come chiave. Vanno caricati nel `<head>` di ogni pagina.
- `js/opere.js` — dati dei 16 artefatti della griglia (descrizione all'hover, scheda dettaglio, opere correlate),
  nello stesso ordine delle schede in `esplorare-griglia.html`.
- `js/raccolte.js` (stili in `css/raccolte.css`) — popup di accesso e registrazione simulati come in Figma, salvataggio degli artefatti,
  creazione/modifica/eliminazione delle raccolte, menu "Connetti", popup degli artefatti già salvati. Accesso e raccolte durano
  una visita (`sessionStorage`): chiusa la scheda del browser si riparte da zero, come nel prototipo. Va caricato dopo `js/opere.js` e prima degli script di pagina.
- `js/sperimentare.js` — elenco delle raccolte. `js/bacheca.js` — contenuto di una raccolta: ordine, spostamenti, artefatti simili.
- `js/esplorare.js` — griglia e mappa: ricerca e filtri (ambito, periodo, fondo, etichette sotto le immagini), descrizione all'hover, scheda dettaglio a destra al clic ("Espandi" mostra le opere correlate nella griglia).
- `js/mappa.js` — mappa Mapbox: un segnaposto per artefatto, con l'icona dell'ambito, con la card di anteprima al clic, nel luogo di collocazione (`coord` in `js/opere.js`, `[longitudine, latitudine]`).
- `assets/` — font (Martian Mono, Xanh Mono, Inter), logo, GIF e immagini esportate da Figma (`assets/img/figma/`).

Breakpoint come in Figma: mobile < 800px, tablet 800–1279px, desktop ≥ 1280px.
