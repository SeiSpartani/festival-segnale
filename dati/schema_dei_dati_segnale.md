# Schema dei dati — Segnale

Questa scheda documenta la struttura dei dati del festival immaginario **Segnale**, ospitati nelle tabelle PostgreSQL di **Supabase** all’indirizzo di progetto `https://kcquxzodfgxszyfrwwhz.supabase.co`.

I file locali presenti nella cartella `dati/` (`eventi.json`, `sedi.json`, `eventi.csv`, `sedi.csv`) rimangono nella repository esclusivamente come copia storica e di riferimento: il sito legge i dati in tempo reale da Supabase tramite la libreria `supabase-js`.

---

## 1. Entità e tabelle

Il modello dati è composto da due tabelle pubbliche su Supabase:

* **`eventi`**: descrive i singoli appuntamenti del festival (incontri, laboratori e mostre).
* **`sedi`**: descrive i luoghi di Torino che ospitano gli appuntamenti, con fotografie e coordinate geografiche per la mappa.

---

## 2. Campi delle tabelle

### Tabella: `eventi`

| Campo | Tipo PostgreSQL | Vincoli | Descrizione | Esempio |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `bigint` (`int8`) | `PRIMARY KEY` | Identificativo numerico univoco dell'evento | `1` |
| `titolo` | `text` | `NOT NULL` | Titolo dell'appuntamento | `"Lettere in movimento"` |
| `data` | `date` | `NOT NULL` | Data dell'evento in formato ISO (`AAAA-MM-GG`) | `"2026-06-12"` |
| `orario` | `time` | `NOT NULL` | Ora di inizio dell'appuntamento (`HH:MM`) | `"10:00"` |
| `categoria` | `text` | `NOT NULL` | Tipologia di attività (`Incontro`, `Laboratorio`, `Mostra`) | `"Incontro"` |
| `descrizione` | `text` | `NOT NULL` | Breve testo descrittivo dell'evento | `"Come cambia un messaggio quando cambiano le lettere? Un incontro su tipografia, ritmo e comunicazione visiva."` |
| `immagine` | `text` | `NOT NULL` | Percorso relativo dell'illustrazione associata | `"assets/lettere-in-movimento.svg"` |
| `immagine_alt` | `text` | `NOT NULL` | Testo alternativo accessibile per l'immagine | `"Lettere geometriche disposte su una griglia"` |
| `sede_id` | `bigint` (`int8`) | `FOREIGN KEY` | Chiave esterna numerica che collega l'evento alla sede ospitante (`sedi.id`) | `1` |

### Tabella: `sedi`

| Campo | Tipo PostgreSQL | Vincoli | Descrizione | Esempio |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `bigint` (`int8`) | `PRIMARY KEY` | Identificativo numerico univoco della sede | `1` |
| `nome` | `text` | `NOT NULL` | Nome della sede nel festival e luogo reale di riferimento | `"Officina Nord — Sede centrale"` |
| `indirizzo` | `text` | `NOT NULL` | Indirizzo completo della sede a Torino | `"Corso Duca degli Abruzzi 24, Torino"` |
| `immagine` | `text` | `NOT NULL` | Percorso relativo della fotografia della sede per la galleria | `"assets/luoghi/sede-centrale.jpg"` |
| `immagine_alt` | `text` | `NOT NULL` | Testo alternativo accessibile della fotografia | `"Ingresso principale e facciata della Sede centrale del Politecnico di Torino in Corso Duca degli Abruzzi"` |
| `latitudine` | `double precision` (`float8`) | `NOT NULL` | Coordinata di latitudine decimale per la mappa Leaflet | `45.0624` |
| `longitudine` | `double precision` (`float8`) | `NOT NULL` | Coordinata di longitudine decimale per la mappa Leaflet | `7.6623` |

---

## 3. Chiavi primarie

* **`eventi.id`**: valore numerico intero (`bigint` / `int8`), univoco nella tabella `eventi` e stabile.
* **`sedi.id`**: valore numerico intero (`bigint` / `int8`), univoco nella tabella `sedi` e stabile.

---

## 4. Relazione e chiave esterna

Tra `sedi` ed `eventi` esiste una relazione **uno-a-molti (`1:N`)**:

* Una **sede** può ospitare zero, uno o più **eventi** (nel programma completo sono previsti due eventi per ogni sede).
* Ogni **evento** si svolge al massimo in una **sede**.
* Il collegamento avviene tramite la chiave esterna **`eventi.sede_id`** (`FOREIGN KEY`), che fa riferimento a **`sedi.id`**. Se `sede_id` è nullo (`NULL`) o non trova corrispondenza, l'evento viene comunque mostrato con il testo di riserva «Sede da definire».

---

## 5. Quantità

* **Eventi**: `6` appuntamenti complessivi (3 per venerdì 12 giugno 2026 e 3 per sabato 13 giugno 2026).
* **Sedi**: `3` luoghi a Torino (`Officina Nord — Sede centrale`, `Spazio Forma — Politecnico al Valentino`, `Cortile Comune — Sede di Mirafiori`).

---

## 6. Regola di sola lettura, aggiornamento e sicurezza

* **Regola di sola lettura (Row Level Security):** su entrambe le tabelle (`eventi` e `sedi`) è attiva la **RLS** con una policy di sola lettura pubblica (`SELECT` consentita al ruolo `anon`). Dal sito non è possibile inserire, modificare o cancellare record (`INSERT`, `UPDATE`, `DELETE` disabilitati).
* **Chi aggiorna i dati e come:** lo studente o il gruppo che cura il progetto aggiorna i record direttamente dal **pannello web di Supabase** (*Table Editor*), **senza modificare i file nella repository né effettuare commit o push su Git**. Le variazioni sono immediatamente visibili sulle pagine del sito.
* **Gestione delle chiavi:** il codice client (`programma.js` e `info.js`) usa esclusivamente l’indirizzo del progetto (`https://kcquxzodfgxszyfrwwhz.supabase.co`) e la **publishable key** (`sb_publishable_LtXdya4qgotEgw2kZvsvsw_jDhCweTi`). La *secret key* non viene mai inserita né condivisa nei file del progetto.

---

## 7. Che cosa mostrano le pagine

* **`programma.html` (`programma.js`):** legge le tabelle `eventi` e `sedi`, risolve `eventi.sede_id` con `sedi.id` e genera le schede degli appuntamenti con illustrazione, testo alternativo, data formattata, orario, categoria, titolo, descrizione e nome della sede ospitante.
* **`info.html` (`info.js`):** legge le tabelle `sedi` ed `eventi` per generare:
  * la **galleria fotografica Swiper** con una fotografia per sede, testo alternativo e didascalia con luogo e indirizzo;
  * la **mappa interattiva Leaflet** (con base OpenStreetMap) e un indicatore per ciascuna sede posizionato tramite `[latitudine, longitudine]`;
  * le **schede delle sedi** con luogo, nome nel festival, indirizzo, link alle indicazioni stradali ed elenco degli eventi ospitati in ciascuna sede.

---

## Schema Evento–Sede

```mermaid
erDiagram
    SEDI ||--o{ EVENTI : "ospita (1:N)"

    SEDI {
        bigint id PK "Chiave primaria"
        text nome "Nome sede festival e luogo reale"
        text indirizzo "Indirizzo a Torino"
        text immagine "Percorso fotografia luogo"
        text immagine_alt "Testo alternativo fotografia"
        float8 latitudine "Coordinata latitudine"
        float8 longitudine "Coordinata longitudine"
    }

    EVENTI {
        bigint id PK "Chiave primaria"
        text titolo "Titolo appuntamento"
        date data "Formato YYYY-MM-DD"
        time orario "Formato HH:MM"
        text categoria "Tipologia attività"
        text descrizione "Descrizione evento"
        text immagine "Percorso relativo SVG"
        text immagine_alt "Testo alternativo"
        bigint sede_id FK "Riferimento a SEDI.id"
    }