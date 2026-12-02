#  **18/11/2026**


### 1. Riepilogo delle attività svolte

* **Modello dati e programma dinamico (`dati/SCHEMA.md`, `programma.js`):**
* Redazione della scheda dati `dati/SCHEMA.md` (entità, campi, chiavi primarie/esterne e diagramma Mermaid) allineata alla struttura di `eventi.json` e `sedi.json`.


* Rimozione delle schede statiche da `programma.html` e creazione dello script esterno `programma.js` per popolare la griglia tramite `fetch`, gestendo stati di caricamento, elenchi vuoti, errori di rete e sedi mancanti («Sede da definire»).


* **Integrazione API Meteo (`info.html`, `info.js`):**
* Aggiunta della sezione *Meteo a Torino adesso* con chiamata `fetch` a **Open-Meteo** per mostrare temperatura, vento e ora di rilevazione, separando la logica JavaScript nel file esterno `info.js`.



---

### 2. Problemi riscontrati e soluzioni adottate

* **Errore di sintassi nel CSS iniziale (`-` invece di `*`):**
* *Problema:* Il foglio di stile di partenza conteneva un trattino `-` al posto del selettore universale per il `box-sizing`.
* *Soluzione:* Sostituito con `* { box-sizing: border-box; }` per garantire il corretto calcolo delle larghezze su tutti i breakpoint.


* **Disallineamento dei dati e dei campi JSON:**
* *Problema:* Inizialmente erano stati generati testi alternativi per gli eventi e nomi di campi JSON (`giorno`, `alt`) diversi da quelli del progetto originale (`data` in formato ISO, `immagine_alt`).


* *Soluzione:* Ripristinati i 6 eventi con i contenuti esatti del file originale e allineati sia `dati/SCHEMA.md` sia `programma.js` ai campi reali di `eventi.json` e `sedi.json`.




* **JavaScript inline nei file HTML:**
* *Problema:* Gli script per il caricamento del programma e l'inizializzazione di Swiper/meteo erano inizialmente inclusi direttamente nei file HTML.
* *Soluzione:* Estratto tutto il codice JavaScript nei file dedicati `programma.js` e `info.js`, collegandoli nell'`<head>` tramite l'attributo `defer`.


* **Errore `400 (Bad Request)` nella chiamata API Open-Meteo:**
* *Problema:* Durante il copia-incolla dell'URL di Open-Meteo in `info.js`, la sequenza `¤t=` è stata interpretata come l'entità HTML del simbolo `¤` (`%C2%A4`), causando il rifiuto della richiesta da parte del server.
* *Soluzione:* Sostituita la concatenazione manuale dell'URL con l'oggetto `URLSearchParams` per codificare i parametri in modo sicuro.



# **25/11/2026**

* **Struttura, stile e responsive (`style.css`):** Corretto il selettore universale `*`, personalizzati colori e spaziature, integrato il font web **Redaction 35** per titoli e logo, reso il menu di navigazione responsive (in colonna sotto 600 px, in riga da 600 px in su), ancorata l'intestazione in modalità `sticky` e configurata la griglia eventi a 1, 2 e 3 colonne.

* **Pagina *Info e luoghi* (`info.html`, `info.js`):** Creata la nuova pagina con la galleria fotografica Swiper 14.4.0, la mappa interattiva uMap, l'elenco delle tre sedi torinesi con rimandi a Google Maps e il riquadro *Meteo a Torino adesso* alimentato dall'API pubblica Open-Meteo.

* **Modello dati e programma dinamico (`dati/SCHEMA.md`, `programma.html`, `programma.js`):** Redatta la scheda tecnica dei dati, convertiti i file JSON nei formati CSV `eventi.csv` e `sedi.csv` (6 eventi e 3 sedi) e sostituito l'HTML statico del programma con il caricamento dinamico via `fetch` e Papa Parse dai fogli Google pubblicati, includendo messaggi di stato e il fallback «Sede da definire».

* **Notizie nella Home (`index.html`, `index.js`):** Aggiunta la sezione *Notizie da Torino* che legge il feed CSV pubblicato su Google Sheets tramite Papa Parse, mostrando fino a cinque articoli con data formattata in italiano, collegamento all'articolo originale e attribuzione ad ANSA Piemonte.



# **02/12/2026**

### Obiettivo della sessione
Migrare i dati del progetto **Segnale** su **Supabase**, aggiornare `programma.html` e `info.html` per leggere le tabelle `eventi` e `sedi` tramite `supabase-js`, sostituire la mappa uMap con **Leaflet** e aggiornare la documentazione tecnica in `schema_dei_dati_segnale.md`.

### Attività svolte e modifiche ai file
- **`programma.html` e `programma.js`:** sostituita la lettura dei CSV con `supabase-js` da CDN; lo script interroga le tabelle `eventi` e `sedi` con l’indirizzo del progetto e la *publishable key*, gestendo `id` e `sede_id` come numeri e mantenendo stati di caricamento, elenco vuoto, errore e fallback «Sede da definire».
- **`info.html`, `info.js` e `style.css`:**
  - Rimossi i contenuti statici di galleria e sedi; ora `info.js` legge le tabelle `sedi` ed `eventi` da Supabase.
  - **Galleria Swiper:** generata dinamicamente con fotografia, `alt` e didascalia per ogni sede, avviando `new Swiper(...)` solo dopo il caricamento dei dati.
  - **Mappa Leaflet:** sostituita la mappa uMap con Leaflet da CDN, impostata l’altezza del contenitore `#mappa-sedi` nel CSS, inizializzata la mappa dopo l’arrivo dei dati con indicatori `[latitudine, longitudine]` e citazione di OpenStreetMap.
  - **Schede delle sedi:** generate in griglia responsiva con luogo, nome nel festival, indirizzo, link a Google Maps ed elenco degli eventi ospitati in ciascuna sede (o messaggio dedicato se assenti).
- **`schema_dei_dati_segnale.md`:** aggiornata la scheda dati con i tipi PostgreSQL delle tabelle `eventi` e `sedi`, i nuovi campi di `sedi` (`immagine`, `immagine_alt`, `latitudine`, `longitudine`), la chiave esterna `sede_id`, la regola di sola lettura (RLS) e l’aggiornamento diretto dal pannello Supabase senza commit.

### Problemi riscontrati e soluzioni
- **Ordine di inizializzazione di Swiper e Leaflet:** avviare le due librerie prima che i dati asincroni popolino il DOM (o mentre i contenitori hanno attributo `hidden`) impedisce il corretto calcolo delle dimensioni. I contenitori vengono resi visibili subito dopo l’inserimento degli elementi e prima di chiamare `new Swiper(...)` e `L.map(...)`.
- **Tipi numerici e coordinate:** adeguato il confronto degli ID da stringhe (CSV) a numeri (`bigint` su Supabase) e verificato l’ordine `[latitudine, longitudine]` richiesto da Leaflet.