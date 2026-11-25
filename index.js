const URL_NOTIZIE_CSV =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vQkiIwiBx_QT64HvE7XhFOMpHp3AR5s37qYciIyHlnb0OddmOK7OWt8BoLZneq4Hdh7Di_SzeJplZ_4/pub?gid=0&single=true&output=csv';

// Recupera il valore di una colonna cercando tra possibili nomi (senza distinzione tra maiuscole e minuscole)
function leggiCampo(riga, candidati) {
  const chiavi = Object.keys(riga);
  for (const candidato of candidati) {
    const trovata = chiavi.find((k) => k.trim().toLowerCase() === candidato);
    if (trovata && riga[trovata] != null && String(riga[trovata]).trim() !== '') {
      return String(riga[trovata]).trim();
    }
  }
  return '';
}

// Converte la data del feed (ISO, GG/MM/AAAA o formato RSS) in data estesa in italiano
function formattaDataNotizia(valoreData) {
  if (!valoreData) return '';
  const testo = valoreData.trim();
  let dataObj = null;

  // Caso 1: formato ISO YYYY-MM-DD (con eventuale orario)
  const matchIso = testo.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (matchIso) {
    dataObj = new Date(Number(matchIso[1]), Number(matchIso[2]) - 1, Number(matchIso[3]));
  } else {
    // Caso 2: formato GG/MM/AAAA (con eventuale orario)
    const matchIt = testo.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (matchIt) {
      dataObj = new Date(Number(matchIt[3]), Number(matchIt[2]) - 1, Number(matchIt[1]));
    } else {
      // Caso 3: formato standard RSS (es. "Wed, 25 Nov 2026 14:30:00 +0100")
      const parsed = new Date(testo);
      if (!Number.isNaN(parsed.getTime())) {
        dataObj = parsed;
      }
    }
  }

  if (!dataObj || Number.isNaN(dataObj.getTime())) {
    return testo;
  }

  return dataObj.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

async function caricaNotizieTorino() {
  const statoEl = document.getElementById('stato-notizie');
  const listaEl = document.getElementById('lista-notizie');

  try {
    const risposta = await fetch(URL_NOTIZIE_CSV);
    if (!risposta.ok) {
      throw new Error('Errore nel caricamento del CSV delle notizie.');
    }

    const testoCsv = await risposta.text();
    const risultato = Papa.parse(testoCsv, {
      header: true,
      skipEmptyLines: true
    });

    const righe = Array.isArray(risultato.data) ? risultato.data : [];

    // Estrae titolo, link e data e mantiene al massimo 5 notizie valide
    const notizie = righe
      .map((riga) => ({
        titolo: leggiCampo(riga, ['titolo', 'title']),
        link: leggiCampo(riga, ['link', 'url', 'collegamento']),
        data: leggiCampo(riga, ['data', 'date', 'pubdate', 'data_pubblicazione'])
      }))
      .filter((item) => item.titolo !== '' && /^https?:\/\//i.test(item.link))
      .slice(0, 5);

    if (notizie.length === 0) {
      listaEl.hidden = true;
      statoEl.hidden = false;
      statoEl.textContent = 'Nessuna notizia disponibile al momento.';
      return;
    }

    listaEl.innerHTML = '';

    notizie.forEach((notizia) => {
      const li = document.createElement('li');

      if (notizia.data) {
        const spanData = document.createElement('span');
        spanData.className = 'news-date';
        spanData.textContent = formattaDataNotizia(notizia.data);
        li.appendChild(spanData);
      }

      const linkEl = document.createElement('a');
      linkEl.className = 'news-link';
      linkEl.href = notizia.link;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.textContent = notizia.titolo;

      li.appendChild(linkEl);
      listaEl.appendChild(li);
    });

    statoEl.hidden = true;
    listaEl.hidden = false;
  } catch (errore) {
    console.error(errore);
    listaEl.hidden = true;
    statoEl.hidden = false;
    statoEl.textContent = 'Impossibile caricare le notizie da Torino in questo momento.';
  }
}

caricaNotizieTorino();