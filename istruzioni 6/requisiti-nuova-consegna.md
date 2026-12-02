# Segnale — I dati su Supabase

Il foglio Google lascia il posto a un **database**: eventi e sedi diventano due tabelle collegate su Supabase. Il Programma le legge dal database e anche **Info e luoghi** genera dai dati la galleria delle sedi e le loro schede, con gli eventi di ciascuna. I dati si cambiano dal pannello di Supabase, senza toccare il codice e senza commit.

## Da dove partire

**Se hai svolto la consegna precedente, continua dal tuo sito**, conservando le tue personalizzazioni. Se non l’hai svolta, usa come base di recupero il sito dello ZIP.

Ti servono due file CSV:

- `dati/eventi.csv`: i tuoi eventi. Se li hai nel foglio Google, scaricali con **File > Scarica > Valori separati da virgola (.csv)** dalla scheda `eventi`; altrimenti usa quello dello ZIP.
- `dati/sedi.csv`: usa quello dello ZIP. Rispetto al foglio ha cinque campi in più: `luogo`, `immagine` e `immagine_alt` servono a Info e luoghi; `latitudine` e `longitudine` servono solo per la mappa facoltativa con Leaflet (punto 6), ma importale comunque. Se nel tuo sito hai cambiato le sedi, correggi le righe.

Ti serve anche un account Supabase: puoi entrare con il tuo account GitHub. Le notizie facoltative della consegna precedente, se le hai fatte, possono restare sul foglio.

## 1. Crea il progetto

Su [supabase.com](https://supabase.com) entra con GitHub e crea un progetto (**New project**): scegli un nome, una password del database da conservare e una regione europea. Basta il piano gratuito. Un progetto senza attività per una settimana va in pausa: prima di ogni consegna apri il pannello e controlla che sia attivo.

## 2. Crea le tabelle

Nel **Table Editor** crea prima la tabella `sedi`, poi `eventi`, importando i due CSV (**New table**, poi importa i dati dal file). Prima di salvare controlla:

- `id`: numero intero (`int8`) e chiave primaria, in tutte e due le tabelle: spunta **Primary**, finché compare l’avviso «No primary keys selected» la chiave manca;
- `latitudine` e `longitudine`: numeri con la virgola (`float8`);
- `data`, `orario` e gli altri campi: testo (`text`);
- `sede_id` in `eventi`: numero intero (`int8`);
- **Row Level Security** attiva, come propone Supabase.

**La chiave esterna.** `sede_id` deve essere una chiave esterna verso `sedi.id`: è lei che fa rifiutare a Supabase una sede che non esiste. Puoi aggiungerla nella finestra della nuova tabella, sezione **Foreign keys**, ma dopo il salvataggio controlla che ci sia: in Table Editor la colonna `sede_id` di `eventi` deve mostrare il collegamento verso `sedi`. Se manca, apri **SQL Editor**, poi **New query**, incolla questa riga e premi **Run**:

```sql
alter table eventi add constraint eventi_sede_id_fkey foreign key (sede_id) references sedi (id);
```

Se risponde con un errore, in `eventi` c’è un `sede_id` che non corrisponde a nessuna sede: correggilo e riprova.

Lo schema è lo stesso della scheda dati: due entità, una sede con zero o più eventi.

## 3. Le regole di accesso

Perché il sito possa leggere una tabella servono due cose: una **regola** di Row Level Security e il **permesso** di lettura.

- **La regola.** Con Row Level Security attiva e nessuna regola, nessuno può leggere le tabelle: il sito riceve un elenco vuoto, non un errore. Per ciascuna tabella aggiungi una regola che permette a chiunque **soltanto di leggere**: **Add RLS policy**, poi **Create policy** e il modello **Enable read access for all users** (operazione `SELECT`, per tutti, condizione `true`). Nessuna regola per inserire, modificare o cancellare: i dati si cambiano solo dal pannello.
- **Il permesso.** Nei progetti nuovi Supabase non rende leggibili le tabelle da sole: senza permesso il sito riceve l’errore «permission denied for table». Apri **SQL Editor**, poi **New query**, incolla queste due righe e premi **Run**:

```sql
grant select on sedi to anon;
grant select on eventi to anon;
```

`anon` è chi visita il sito senza accedere; `select` vuol dire soltanto leggere.

## 4. L’indirizzo e la chiave

In **Project Settings > API Keys** trovi l’indirizzo del progetto e la **publishable key** (comincia con `sb_publishable_`). Queste due vanno nel codice del sito: i dati li proteggono le regole del punto 3. La **secret key** non va mai nel sito né nella repository.

## 5. Il Programma legge Supabase

Fai in modo che `programma.html` legga eventi e sedi dalle due tabelle invece che dal foglio, con la libreria `supabase-js` da CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/dist/umd/supabase.js"></script>
```

Tutto il resto resta come prima: schede, stile, nome della sede, messaggi di caricamento, di nessun evento e d’errore, «Sede da definire». Da Supabase `id` e `sede_id` arrivano come numeri.

## 6. Info e luoghi dai dati

In `info.html` la galleria e le schede delle sedi non sono più scritte a mano: le genera il codice leggendo la tabella `sedi`, ed `eventi` per sapere che cosa ospita ogni sede.

- **Galleria:** una fotografia per sede, con il testo alternativo e una didascalia con luogo e indirizzo. Swiper si avvia solo dopo che le fotografie sono arrivate: se parte prima, la galleria resta vuota.
- **Schede delle sedi:** per ogni sede il luogo, il nome nel festival, l’indirizzo, il collegamento alle indicazioni e l’elenco degli eventi che ospita, oppure un messaggio se non ne ospita.
- **Stati:** messaggio di caricamento, di nessuna sede e d’errore, senza bloccare il resto della pagina.
- La **mappa** uMap resta com’è.

### Facoltativo: una mappa dai dati con Leaflet

Al posto della mappa uMap puoi usare la libreria Leaflet da CDN e mettere un indicatore per ogni sede, preso da `latitudine` e `longitudine`. Attenzione: il contenitore della mappa deve avere un’altezza nel CSS, altrimenti non si vede; la mappa va creata dopo l’arrivo dei dati; latitudine e longitudine non vanno invertite; la mappa deve citare OpenStreetMap.

## 7. Verifica

Apri il sito con Live Preview. Fai queste prove una alla volta, ripristinando ogni volta dati, regole e file:

- Nel pannello cambia il nome di una sede: ricaricando, cambia nel Programma e in Info e luoghi, senza commit.
- In `eventi` prova a scrivere un `sede_id` che non esiste: Supabase lo rifiuta, perché c’è la chiave esterna.
- Elimina la regola di lettura di `eventi`: il Programma mostra il messaggio di nessun evento, perché Supabase restituisce un elenco vuoto. Poi ricreala.
- Nel codice cambia una lettera della publishable key: compaiono i messaggi d’errore del Programma e delle sedi.
- In Info e luoghi la galleria mostra tutte le sedi e i pulsanti funzionano.

Controlla anche, a larghezza di telefono e di computer, che il resto del sito funzioni come prima, meteo compreso.

## 8. Scheda dati, AI e pubblicazione

In `dati/SCHEMA.md` aggiorna la scheda: i dati stanno nelle tabelle di Supabase, con i tipi dei campi, la chiave esterna e la regola di sola lettura; chi li aggiorna lo fa dal pannello, senza commit. Aggiungi i nuovi campi di `sedi`.

Puoi usare un chatbot o lavorare sul codice. Fornisci scheda dati, file, indirizzo del progetto e publishable key, mai la secret key; chiedi una modifica alla volta e verifica il risultato. Aggiungi al resoconto `progettazione/resoconto-ai.md` una sezione `## Sessione N` per ogni sessione di lavoro.

Aggiorna la stessa repository e le stesse GitHub Pages. Prima di terminare apri la versione pubblica: Programma e Info e luoghi devono mostrare i dati di Supabase anche lì.

La scadenza e la modalità di raccolta saranno comunicate dal docente.
