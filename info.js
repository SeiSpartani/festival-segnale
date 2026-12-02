const SUPABASE_URL = 'https://kcquxzodfgxszyfrwwhz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_LtXdya4qgotEgw2kZvsvsw_jDhCweTi';

// Formatta la data ISO ("2026-06-12") nel formato leggibile ("Venerdì 12 giugno")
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

// Ricava luogo, nome nel festival e coordinate della sede
function estraiDatiSede(sede) {
  const partiNome = (sede.nome || '').split('—').map((s) => s.trim());
  const nomeFestival = (sede.nome_festival || partiNome[0] || '').trim();
  const luogo = (sede.luogo || partiNome[1] || nomeFestival).trim();
  const indirizzo = (sede.indirizzo || '').trim();
  const immagine = (sede.immagine || '').trim();
  const immagineAlt = (sede.immagine_alt || sede.alt || '').trim();

  const latRaw = sede.latitudine ?? sede.lat;
  const lngRaw = sede.longitudine ?? sede.lng;
  const latitudine = latRaw !== null && latRaw !== undefined && String(latRaw).trim() !== ''
    ? Number(latRaw)
    : NaN;
  const longitudine = lngRaw !== null && lngRaw !== undefined && String(lngRaw).trim() !== ''
    ? Number(lngRaw)
    : NaN;

  return { nomeFestival, luogo, indirizzo, immagine, immagineAlt, latitudine, longitudine };
}

// Costruisce la mappa Leaflet solo dopo l'arrivo dei dati delle sedi
function inizializzaMappaSedi(sedi, statoMappaEl, mappaEl) {
  const sediConCoordinate = sedi
    .map((sede) => estraiDatiSede(sede))
    .filter((dati) => Number.isFinite(dati.latitudine) && Number.isFinite(dati.longitudine));

  if (sediConCoordinate.length === 0) {
    mappaEl.hidden = true;
    statoMappaEl.hidden = false;
    statoMappaEl.textContent = 'Coordinate delle sedi non disponibili per la mappa.';
    return;
  }

  // Rende visibile il contenitore PRIMA di creare la mappa, così Leaflet rileva la sua altezza CSS
  statoMappaEl.hidden = true;
  mappaEl.hidden = false;

  // Coordinate di fallback centrate su Torino [latitudine, longitudine]
  const mappa = L.map('mappa-sedi').setView([45.062, 7.662], 13);

  // Layer cartografico OpenStreetMap con attribuzione obbligatoria
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
  }).addTo(mappa);

  const punti = [];

  sediConCoordinate.forEach((dati) => {
    // Ordine tassativo Leaflet: [latitudine, longitudine]
    const posizione = [dati.latitudine, dati.longitudine];
    punti.push(posizione);

    const popupContenuto = document.createElement('div');
    const titoloPopup = document.createElement('strong');
    titoloPopup.textContent = dati.nomeFestival && dati.nomeFestival !== dati.luogo
      ? `${dati.nomeFestival} — ${dati.luogo}`
      : dati.luogo;
    popupContenuto.appendChild(titoloPopup);

    if (dati.indirizzo) {
      popupContenuto.appendChild(document.createElement('br'));
      popupContenuto.appendChild(document.createTextNode(dati.indirizzo));
    }

    L.marker(posizione)
      .addTo(mappa)
      .bindPopup(popupContenuto);
  });

  // Adatta lo zoom in modo da mostrare tutti gli indicatori
  if (punti.length === 1) {
    mappa.setView(punti[0], 15);
  } else {
    mappa.fitBounds(punti, { padding: [40, 40], maxZoom: 15 });
  }

  mappa.invalidateSize();
}

// Carica sedi ed eventi da Supabase e costruisce galleria, mappa e schede sedi
async function caricaSediEGalleria() {
  const statoGalleriaEl = document.getElementById('stato-galleria');
  const galleriaEl = document.getElementById('galleria-luoghi');
  const wrapperGalleriaEl = document.getElementById('wrapper-galleria');

  const statoMappaEl = document.getElementById('stato-mappa');
  const mappaEl = document.getElementById('mappa-sedi');

  const statoSediEl = document.getElementById('stato-sedi');
  const grigliaSediEl = document.getElementById('griglia-sedi');

  try {
    const clientSupabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const [rispostaSedi, rispostaEventi] = await Promise.all([
      clientSupabase
        .from('sedi')
        .select('*')
        .order('id', { ascending: true }),
      clientSupabase
        .from('eventi')
        .select('*')
        .order('id', { ascending: true })
    ]);

    if (rispostaSedi.error || rispostaEventi.error) {
      throw rispostaSedi.error || rispostaEventi.error;
    }

    const sedi = Array.isArray(rispostaSedi.data) ? rispostaSedi.data : [];
    const eventi = Array.isArray(rispostaEventi.data) ? rispostaEventi.data : [];

    // Gestione tabella sedi vuota
    if (sedi.length === 0) {
      statoGalleriaEl.textContent = 'Nessuna sede disponibile al momento.';
      statoMappaEl.textContent = 'Nessuna sede da mostrare sulla mappa.';
      statoSediEl.textContent = 'Nessuna sede disponibile al momento.';
      return;
    }

    // Raggruppa gli eventi per sede_id (numerico)
    const eventiPerSede = new Map();
    eventi.forEach((evento) => {
      if (typeof evento.sede_id === 'number') {
        if (!eventiPerSede.has(evento.sede_id)) {
          eventiPerSede.set(evento.sede_id, []);
        }
        eventiPerSede.get(evento.sede_id).push(evento);
      }
    });

    // 1. Costruzione delle slide della galleria
    wrapperGalleriaEl.innerHTML = '';

    sedi.forEach((sede) => {
      const { luogo, indirizzo, immagine, immagineAlt } = estraiDatiSede(sede);

      const slide = document.createElement('div');
      slide.className = 'swiper-slide';

      const figure = document.createElement('figure');
      figure.className = 'slide-card';

      const img = document.createElement('img');
      img.src = immagine;
      img.alt = immagineAlt;
      img.width = 1200;
      img.height = 800;

      const figcaption = document.createElement('figcaption');
      const strongLuogo = document.createElement('strong');
      strongLuogo.textContent = luogo;
      figcaption.appendChild(strongLuogo);

      if (indirizzo) {
        figcaption.appendChild(document.createTextNode(` — ${indirizzo}`));
      }

      figure.append(img, figcaption);
      slide.appendChild(figure);
      wrapperGalleriaEl.appendChild(slide);
    });

    // Mostra la galleria e avvia Swiper SOLO dopo aver popolato le slide
    statoGalleriaEl.hidden = true;
    galleriaEl.hidden = false;

    new Swiper('.galleria-luoghi', {
      loop: false,
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
    });

    // 2. Creazione della mappa Leaflet SOLO dopo l'arrivo dei dati
    inizializzaMappaSedi(sedi, statoMappaEl, mappaEl);

    // 3. Costruzione delle schede delle sedi
    grigliaSediEl.innerHTML = '';

    sedi.forEach((sede) => {
      const { nomeFestival, luogo, indirizzo } = estraiDatiSede(sede);

      const card = document.createElement('article');
      card.className = 'venue-card';

      const titoloLuogo = document.createElement('h4');
      titoloLuogo.textContent = luogo;
      card.appendChild(titoloLuogo);

      if (nomeFestival) {
        const pFestival = document.createElement('p');
        pFestival.className = 'venue-festival';
        const strongFestival = document.createElement('strong');
        strongFestival.textContent = 'Nome nel festival: ';
        pFestival.append(strongFestival, document.createTextNode(nomeFestival));
        card.appendChild(pFestival);
      }

      if (indirizzo) {
        const pIndirizzo = document.createElement('p');
        pIndirizzo.className = 'venue-address';
        const strongIndirizzo = document.createElement('strong');
        strongIndirizzo.textContent = 'Indirizzo: ';
        pIndirizzo.append(strongIndirizzo, document.createTextNode(indirizzo));
        card.appendChild(pIndirizzo);

        const pMappa = document.createElement('p');
        pMappa.className = 'venue-directions';
        const linkMappa = document.createElement('a');
        linkMappa.href = `https://maps.google.com/?q=${encodeURIComponent(indirizzo)}`;
        linkMappa.target = '_blank';
        linkMappa.rel = 'noopener noreferrer';
        linkMappa.textContent = 'Indicazioni stradali su Google Maps';
        pMappa.appendChild(linkMappa);
        card.appendChild(pMappa);
      }

      // Elenco degli eventi ospitati dalla sede
      const bloccoEventi = document.createElement('div');
      bloccoEventi.className = 'venue-events';

      const titoloEventi = document.createElement('p');
      titoloEventi.className = 'venue-events-title';
      const strongEventi = document.createElement('strong');
      strongEventi.textContent = 'Eventi in questa sede:';
      titoloEventi.appendChild(strongEventi);
      bloccoEventi.appendChild(titoloEventi);

      const eventiOspitati = typeof sede.id === 'number'
        ? (eventiPerSede.get(sede.id) || [])
        : [];

      if (eventiOspitati.length === 0) {
        const pNessunEvento = document.createElement('p');
        pNessunEvento.className = 'venue-no-events';
        pNessunEvento.textContent = 'Nessun evento in programma in questa sede.';
        bloccoEventi.appendChild(pNessunEvento);
      } else {
        const listaEventi = document.createElement('ul');
        listaEventi.className = 'venue-events-list';

        eventiOspitati.forEach((evento) => {
          const li = document.createElement('li');
          const orario = (evento.orario || '').trim().slice(0, 5);
          const dataLeggibile = formattaData(evento.data);
          const dettagliTempo = [dataLeggibile, orario].filter(Boolean).join(' · ');

          const strongTitolo = document.createElement('strong');
          strongTitolo.textContent = (evento.titolo || '').trim();
          li.appendChild(strongTitolo);

          if (dettagliTempo) {
            li.appendChild(document.createTextNode(` (${dettagliTempo})`));
          }

          listaEventi.appendChild(li);
        });

        bloccoEventi.appendChild(listaEventi);
      }

      card.appendChild(bloccoEventi);
      grigliaSediEl.appendChild(card);
    });

    statoSediEl.hidden = true;
    grigliaSediEl.hidden = false;
  } catch (errore) {
    console.error(errore);
    galleriaEl.hidden = true;
    statoGalleriaEl.hidden = false;
    statoGalleriaEl.textContent = 'Impossibile caricare le fotografie dei luoghi.';

    mappaEl.hidden = true;
    statoMappaEl.hidden = false;
    statoMappaEl.textContent = 'Impossibile caricare la mappa delle sedi.';

    grigliaSediEl.hidden = true;
    statoSediEl.hidden = false;
    statoSediEl.textContent = 'Impossibile caricare le sedi in questo momento. Riprova più tardi.';
  }
}

// Caricamento meteo attuale a Torino tramite API Open-Meteo (indipendente da Supabase)
async function caricaMeteoTorino() {
  const parametri = new URLSearchParams({
    latitude: '45.0703',
    longitude: '7.6869',
    current: 'temperature_2m,wind_speed_10m',
    timezone: 'Europe/Rome',
  });
  const urlMeteo = `https://api.open-meteo.com/v1/forecast?${parametri.toString()}`;

  const statoEl = document.getElementById('stato-meteo');
  const listaEl = document.getElementById('dati-meteo');
  const tempEl = document.getElementById('meteo-temperatura');
  const ventoEl = document.getElementById('meteo-vento');
  const oraEl = document.getElementById('meteo-ora');

  try {
    const risposta = await fetch(urlMeteo);
    if (!risposta.ok) {
      throw new Error('Risposta non valida dal servizio meteo.');
    }

    const dati = await risposta.json();
    const attuale = dati.current;
    const unita = dati.current_units || {};

    if (!attuale) {
      throw new Error('Dati correnti mancanti.');
    }

    const unitaTemp = unita.temperature_2m || '°C';
    const unitaVento = unita.wind_speed_10m || 'km/h';

    let oraLeggibile = attuale.time;
    if (typeof attuale.time === 'string' && attuale.time.includes('T')) {
      const [dataPart, oraPart] = attuale.time.split('T');
      const [anno, mese, giorno] = dataPart.split('-');
      oraLeggibile = `${giorno}/${mese}/${anno}, ore ${oraPart}`;
    }

    tempEl.textContent = `${attuale.temperature_2m} ${unitaTemp}`;
    ventoEl.textContent = `${attuale.wind_speed_10m} ${unitaVento}`;
    oraEl.textContent = oraLeggibile;

    statoEl.hidden = true;
    listaEl.hidden = false;
  } catch (errore) {
    console.error(errore);
    listaEl.hidden = true;
    statoEl.hidden = false;
    statoEl.textContent = 'Impossibile caricare i dati meteo in questo momento.';
  }
}

caricaSediEGalleria();
caricaMeteoTorino();