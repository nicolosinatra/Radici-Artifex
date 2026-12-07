// ARTIFEX — Questionario di Documentarsi (2.3 Digitalizzazione).
// Flusso ricavato dal prototipo Figma (componente "Bot - Upload materiali", 27 varianti).
// Ogni passo: titolo, domanda del bot, eventuali campi da compilare, risposte (next = passo successivo).
(function () {
  const STEPS = {
    "start": {
      "title": "Prima di iniziare:",
      "q": "Avete mai intrapreso campagne di digitalizzazione del vostro patrimonio culturale?",
      "answers": [
        {
          "label": "Si, ho esperienza al riguardo",
          "next": "p2"
        },
        {
          "label": "No, non ho mai avuto occasione",
          "next": "p15"
        }
      ]
    },
    "p2": {
      "title": "Molto bene, possiamo iniziare",
      "q": "La documentazione che avete digitalizzato è già pubblicamente accessibile su qualche piattaforma digitale, in toto o in parte?",
      "answers": [
        {
          "label": "Si, è visibile online",
          "next": "p3"
        },
        {
          "label": "Non al momento",
          "next": "p10"
        }
      ]
    },
    "p3": {
      "title": "Puoi darci qualche informazione?",
      "q": "Indicate il nome e l’indirizzo web della piattaforma",
      "fields": [
        "Nome piattaforma",
        "Indirizzo web"
      ],
      "procedi": "p4"
    },
    "p4": {
      "title": "Come siete organizzati?",
      "q": "Gestite la vostra documentazione digitale in autonomia o con il supporto di società esterne?",
      "answers": [
        {
          "label": "In autonomia",
          "next": "p6"
        },
        {
          "label": "Collaboriamo con società esterne",
          "next": "p5"
        }
      ]
    },
    "p5": {
      "title": "Ottimo, puoi dirci di più?",
      "q": "Di quali società si tratta?",
      "fields": [
        "Nome società"
      ],
      "procedi": "p7"
    },
    "p6": {
      "title": "Puoi darci qualche informazione?",
      "q": "Quali strumenti digitali utilizzate per la gestione della vostra documentazione digitale?",
      "fields": [
        "Strumenti utilizzati"
      ],
      "procedi": "p7"
    },
    "p7": {
      "title": "Grazie per le risposte!",
      "q": "Desiderate intraprendere un percorso per  proseguire e rafforzare il percorso di digitalizzazione e valorizzazione digitale del vostro patrimonio?",
      "answers": [
        {
          "label": "Sì",
          "next": "p8"
        },
        {
          "label": "No",
          "next": "p9"
        }
      ]
    },
    "p8": {
      "title": "Molto bene!",
      "q": "Contattate i nostri esperti",
      "answers": [
        {
          "label": "Contatti",
          "href": "about.html"
        },
        {
          "label": "Magari più tardi",
          "next": "start"
        }
      ]
    },
    "p9": {
      "title": "Nessun problema!",
      "q": "Grazie per l’attenzione",
      "answers": [
        {
          "label": "Chiudi",
          "next": "start"
        }
      ]
    },
    "p10": {
      "title": "Nessun problema",
      "q": "Dove sono conservate attualmente le immagini del vostro patrimonio digitalizzato?",
      "fields": [
        "Spazio di conservazione"
      ],
      "procedi": "p11"
    },
    "p11": {
      "title": "Puoi darci qualche informazione?",
      "q": "Di quante immagini si tratta e a quanto ammonta indicativamente lo spazio che occupano nei vostri server?",
      "fields": [
        "Quantità Immagini, Spazio occupato"
      ],
      "procedi": "p12"
    },
    "p12": {
      "title": "Puoi darci qualche informazione?",
      "q": "In che formato/i sono conservate le immagini?",
      "fields": [
        "jpg, tif, raw, pdf…"
      ],
      "procedi": "p13"
    },
    "p13": {
      "title": "Puoi darci qualche informazione?",
      "q": "Quale risoluzione hanno le immagini?",
      "fields": [
        "risoluzione in ppi o dpi"
      ],
      "procedi": "p14"
    },
    "p14": {
      "title": "Grazie per le risposte!",
      "q": "Desiderate intraprendere un percorso per rendere accessibile online il vostro patrimonio digitalizzato?",
      "answers": [
        {
          "label": "Si",
          "next": "p8"
        },
        {
          "label": "No",
          "next": "p9"
        }
      ]
    },
    "p15": {
      "title": "Nessun problema",
      "q": "Siete interessati a intraprendere un percorso di digitalizzazione e valorizzazione digitale del vostro patrimonio culturale?",
      "answers": [
        {
          "label": "Si",
          "next": "p16"
        },
        {
          "label": "No",
          "next": "p9"
        }
      ]
    },
    "p16": {
      "title": "Molto bene, possiamo iniziare",
      "q": "Quale parte del vostro patrimonio culturale vorreste digitalizzare?",
      "fields": [
        "Descrizione del patrimonio"
      ],
      "procedi": "p17"
    },
    "p17": {
      "title": "Di che collezione si tratta?",
      "q": "Qual è indicativamente la consistenza quantitativa di questa documentazione?",
      "fields": [
        "Carte, oggetti, volumi, ..."
      ],
      "procedi": "p18"
    },
    "p18": {
      "title": "Puoi darci qualche informazione?",
      "q": "Qual è lo stato di conservazione di questa documentazione?",
      "fields": [
        "Stato conservazione"
      ],
      "procedi": "p19"
    },
    "p19": {
      "title": "Com’è lo stato di conservazione?",
      "q": "Ritenete siano necessari interventi di restauro o consolidamento della documentazione prima di procedere alla sua digitalizzazione?",
      "answers": [
        {
          "label": "si",
          "next": "p20"
        },
        {
          "label": "No",
          "next": "p20"
        }
      ]
    },
    "p20": {
      "title": "È reperibile online?",
      "q": "La documentazione è attualmente descritta in qualche catalogo o inventario digitale di pubblico accesso (OPAC, inventari archivistici digitali, piattaforme regionali e/o ministeriali…)?",
      "answers": [
        {
          "label": "si",
          "next": "p21"
        },
        {
          "label": "No",
          "next": "p22"
        }
      ]
    },
    "p21": {
      "title": "Puoi fornirci l’inidirizzo web?",
      "q": "Indicate il nome e l’indirizzo web del catalogo/inventario in questione",
      "fields": [
        "Indirizzo web"
      ],
      "procedi": "p22"
    },
    "p22": {
      "title": "Come valorizzate il vostro patrimonio?",
      "q": "Partecipate a bandi o progetti regionali, nazionali o internazionali finalizzati alla valorizzazione digitale dei patrimoni culturali?",
      "answers": [
        {
          "label": "si",
          "next": "p23"
        },
        {
          "label": "No",
          "next": "p24"
        }
      ]
    },
    "p23": {
      "title": "Puoi dirci di più?",
      "q": "Di quali bandi o progetti si tratta?",
      "fields": [
        "Bandi o progetti"
      ],
      "procedi": "p24"
    },
    "p24": {
      "title": "Come gestite il vostro patrimonio?",
      "q": "Utilizzate strumenti digitali per la gestione del vostro patrimonio culturale?",
      "answers": [
        {
          "label": "Si",
          "next": "p25"
        },
        {
          "label": "No",
          "next": "p26"
        }
      ]
    },
    "p25": {
      "title": "Puoi dirci di più?",
      "q": "Di quali strumenti si tratta?",
      "fields": [
        "Strumenti utilizzati"
      ],
      "procedi": "p26"
    },
    "p26": {
      "title": "Come siete organizzati?",
      "q": "Disponete di attrezzature, spazi e personale formato per digitalizzare in autonomia la vostra documentazione?",
      "answers": [
        {
          "label": "Si",
          "next": "p27"
        },
        {
          "label": "No",
          "next": "p27"
        }
      ]
    },
    "p27": {
      "title": "Grazie per le risposte!",
      "q": "Desiderate intraprendere un percorso per rendere proseguire e rafforzare il percorso di digitalizzazione e valorizzazione digitale del vostro patrimonio?",
      "answers": [
        {
          "label": "Si",
          "next": "p8"
        },
        {
          "label": "No",
          "next": "p9"
        }
      ]
    }
  };

  const root = document.getElementById('quiz');
  if (!root) return;
  const ICON = 'assets/img/figma/2a2e57ac8905d0a0c7f8313de4df8e7e68c8109f.svg';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let uid = 0;

  function render(id, focus) {
    const s = STEPS[id];
    const fields = (s.fields || []).map((label) => {
      const fid = `quiz-f${++uid}`;
      return `<div class="quiz__field">
          <input id="${fid}" type="text" placeholder=" " autocomplete="off" />
          <label for="${fid}">${esc(label)}</label>
        </div>`;
    }).join('');
    const answers = s.procedi
      ? `<button type="button" class="quiz__answer" data-next="${s.procedi}">Procedi</button>`
      : s.answers.map((a) => a.href
        ? `<a class="quiz__answer" href="${a.href}">${esc(a.label)}</a>`
        : `<button type="button" class="quiz__answer" data-next="${a.next}">${esc(a.label)}</button>`).join('');

    root.innerHTML = `
      <div class="quiz__step">
        <h3 class="quiz__title" tabindex="-1">${esc(s.title)}</h3>
        <div class="quiz__bubble">
          <img src="${ICON}" alt="" class="quiz__icon" />
          <p>${esc(s.q)}</p>
        </div>
        ${fields ? `<div class="quiz__fields">${fields}</div>` : ''}
        <div class="quiz__answers">${answers}</div>
      </div>`;
    if (focus) root.querySelector('.quiz__title').focus({ preventScroll: true });
  }

  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-next]');
    if (!btn || root.classList.contains('is-busy')) return;
    btn.setAttribute('aria-pressed', 'true');           // la risposta scelta resta arancione un istante
    root.classList.add('is-busy');
    setTimeout(() => {
      root.classList.remove('is-busy');
      render(btn.dataset.next, true);
    }, 220);
  });

  render('start', false);
})();
