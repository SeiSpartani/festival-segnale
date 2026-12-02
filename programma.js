const SUPABASE_URL = 'https://kcquxzodfgxszyfrwwhz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LtXdya4qgotEgw2kZvsvsw_jDhCweTi';

// Formatta la data ISO ("2026-06-12") nel formato leggibile del sito ("Venerdì 12 giugno")
function formattaData(dataIso) {
  if (!dataIso) return '';
  const parti = String(dataIso).trim().split('-');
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
    const clientSupabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    // Lettura parallela delle due tabelle su Supabase
    const [rispostaEventi, rispostaSedi] = await Promise.all([
      clientSupabase
        .from('eventi')
        .select('*')
        .order('id', { ascending: true }),
      clientSupabase
        .from('sedi')
        .select('*')
    ]);

    if (rispostaEventi.error || rispostaSedi.error) {
      throw rispostaEventi.error || rispostaSedi.error;
    }

    const eventi = rispostaEventi.data;
    const sedi = rispostaSedi.data;

    // Gestione elenco vuoto
    if (!Array.isArray(eventi) || eventi.length === 0) {
      statoEl.textContent = 'Nessun evento in programma al momento.';
      return;
    }

    // Mappa rapida id (numerico) -> nome sede
    const mappaSedi = new Map();
    if (Array.isArray(sedi)) {
      sedi.forEach((sede) => {
        if (typeof sede.id === 'number' && sede.nome) {
          mappaSedi.set(sede.id, sede.nome.trim());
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

      const orarioFormattato = (evento.orario || '').trim().slice(0, 5);
      const meta = document.createElement('p');
      meta.className = 'event-meta';
      meta.textContent = `${formattaData(evento.data)} · ${orarioFormattato} · ${(evento.categoria || '').trim()}`;

      const titolo = document.createElement('h3');
      titolo.textContent = (evento.titolo || '').trim();

      const descrizione = document.createElement('p');
      descrizione.textContent = (evento.descrizione || '').trim();

      const luogo = document.createElement('p');
      luogo.className = 'event-place';
      const strongSede = document.createElement('strong');
      strongSede.textContent = 'Sede: ';

      // Confronto numerico su sede_id; fallback se nullo o non corrispondente
      const nomeSede = typeof evento.sede_id === 'number'
        ? (mappaSedi.get(evento.sede_id) || 'Sede da definire')
        : 'Sede da definire';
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