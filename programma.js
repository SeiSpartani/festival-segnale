const URL_EVENTI_CSV =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkiIwiBx_QT64HvE7XhFOMpHp3AR5s37qYciIyHlnb0OddmOK7OWt8BoLZneq4Hdh7Di_SzeJplZ_4/pub?gid=1582312036&single=true&output=csv';

const URL_SEDI_CSV =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkiIwiBx_QT64HvE7XhFOMpHp3AR5s37qYciIyHlnb0OddmOK7OWt8BoLZneq4Hdh7Di_SzeJplZ_4/pub?gid=1807996058&single=true&output=csv';

// Formatta la data ISO ("2026-06-12") nel formato leggibile del sito ("Venerdì 12 giugno")
function formattaData(dataIso) {
  if (!dataIso) return '';
  const parti = dataIso.trim().split('-');
  if (parti.length !== 3) return dataIso;

  const dataObj = new Date(Number(parti[0]), Number(parti[1]) - 1, Number(parti[2]));
  const formattata = dataObj.toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });

  return formattata.charAt(0).toUpperCase() + formattata.slice(1);
}

async function caricaProgramma() {
  const statoEl = document.getElementById('stato-programma');
  const grigliaEl = document.getElementById('griglia-eventi');

  try {
    // Scarica in parallelo i due CSV pubblicati da Google Sheets
    const [rispostaEventi, rispostaSedi] = await Promise.all([
      fetch(URL_EVENTI_CSV),
      fetch(URL_SEDI_CSV)
    ]);

    if (!rispostaEventi.ok || !rispostaSedi.ok) {
      throw new Error('Errore nel caricamento dei file CSV.');
    }

    const [testoEventi, testoSedi] = await Promise.all([
      rispostaEventi.text(),
      rispostaSedi.text()
    ]);

    // Analizza il testo CSV con Papa Parse (prima riga = nomi dei campi)
    const eventiGrezzi = Papa.parse(testoEventi, {
      header: true,
      skipEmptyLines: true
    }).data;

    const sediGrezze = Papa.parse(testoSedi, {
      header: true,
      skipEmptyLines: true
    }).data;

    // Filtra eventuali righe vuote prive di titolo
    const eventi = Array.isArray(eventiGrezzi)
      ? eventiGrezzi.filter((ev) => ev.titolo && ev.titolo.trim() !== '')
      : [];

    // Gestione elenco vuoto
    if (eventi.length === 0) {
      statoEl.textContent = 'Nessun evento in programma al momento.';
      return;
    }

    // Mappa rapida id (stringa) -> nome sede (es. "1" -> "Officina Nord — Sede centrale")
    const mappaSedi = new Map();
    if (Array.isArray(sediGrezze)) {
      sediGrezze.forEach((sede) => {
        if (sede.id && sede.nome) {
          mappaSedi.set(String(sede.id).trim(), sede.nome.trim());
        }
      });
    }

    // Nasconde il messaggio di caricamento e svuota la griglia
    statoEl.hidden = true;
    grigliaEl.innerHTML = '';

    // Costruzione sicura delle schede tramite DOM API
    eventi.forEach((evento) => {
      const article = document.createElement('article');
      article.className = 'event-card';

      const img = document.createElement('img');
      img.src = (evento.immagine || '').trim();
      img.alt = (evento.immagine_alt || '').trim();
      img.width = 900;
      img.height = 600;

      const body = document.createElement('div');
      body.className = 'event-body';

      const meta = document.createElement('p');
      meta.className = 'event-meta';
      meta.textContent = `${formattaData(evento.data)} · ${(evento.orario || '').trim()} · ${(evento.categoria || '').trim()}`;

      const titolo = document.createElement('h3');
      titolo.textContent = evento.titolo.trim();

      const descrizione = document.createElement('p');
      descrizione.textContent = (evento.descrizione || '').trim();

      const luogo = document.createElement('p');
      luogo.className = 'event-place';
      const strongSede = document.createElement('strong');
      strongSede.textContent = 'Sede: ';

      // Confronto testuale su sede_id; fallback se mancante o non corrispondente
      const idSede = evento.sede_id ? String(evento.sede_id).trim() : '';
      const nomeSede = mappaSedi.get(idSede) || 'Sede da definire';
      luogo.append(strongSede, document.createTextNode(nomeSede));

      body.append(meta, titolo, descrizione, luogo);
      article.append(img, body);
      grigliaEl.appendChild(article);
    });
  } catch (errore) {
    console.error(errore);
    statoEl.hidden = false;
    statoEl.textContent = 'Impossibile caricare il programma. Riprova più tardi.';
  }
}

caricaProgramma();