# Backend di CodeAcademy

Parte di **Marco De Vincenzo**: database, autenticazione degli utenti,
logica di progressione e salvataggio dei progressi, banca domande di Python.

- **Linguaggio:** Python 3.10 o successivo
- **Server:** Flask (API REST in JSON)
- **Database:** SQLite, un unico file `codeacademy.db` creato al primo avvio

## Avvio

Dalla cartella `backend`, nel terminale di VS Code:

```bash
python -m venv .venv
```

```bash
.venv\Scripts\activate
```

(su Mac/Linux: `source .venv/bin/activate`)

```bash
pip install -r requirements.txt
```

```bash
python inizializza_db.py
```

```bash
python app.py
```

Il sito si apre su **http://localhost:8000**. Va bene anche Live Server di
VS Code: le pagine chiamano comunque il server sulla porta 8000.

Il file `codeacademy.db` non va su GitHub (è in `.gitignore`): ognuno ha il suo.

Per i test automatici:

```bash
python -m unittest -v
```

## File

```
app.py                        avvio del server, errori, pagine del sito
database.py                   connessione a SQLite
schema.sql                    tabelle del database
inizializza_db.py             crea il database e carica la banca domande
utilita.py                    funzioni comuni (lettura dati, errori)
autenticazione.py             registrazione, accesso, uscita, sessioni
progressi.py                  XP, streak, badge, lezioni, quiz, esercizi
test_docenti.py               test a scelta multipla dei docenti
invii.py                      risposte degli studenti, report e feedback
sincronizzazione.py           tutti i dati dell'utente in una richiesta
banca_domande.py              controllo e API delle domande di domande.json
domande.json                  30 domande di Python (facile, medio, difficile)
test_api.py                   test automatici
../js/api.js                  client delle API usato dal sito
../js/collegamento-backend.js collega il frontend al server
```

## Database

| Tabella | Contenuto |
| --- | --- |
| `utenti` | nome utente, hash della password, ruolo (studente/docente) |
| `sessioni` | hash dei token di accesso, con scadenza (7 giorni) |
| `progressi` | XP, streak, record della streak, ultimo giorno di attività |
| `lezioni_lette`, `quiz_superati`, `badge_utenti`, `esercizi_risolti` | progressi dettagliati di ogni utente |
| `test`, `domande_test`, `opzioni_domanda` | test a scelta multipla dei docenti |
| `invii`, `risposte_invio`, `feedback` | risposte degli studenti, punteggio e feedback del docente |
| `banca_domande` | domande di allenamento caricate da `domande.json` |

## Sicurezza

- Le password sono salvate solo come hash **scrypt** con sale casuale.
- Dopo l'accesso il client riceve un **token**; nel database c'è solo il suo hash.
- Il punteggio dei test lo calcola il **server**: agli studenti le domande
  arrivano senza la risposta giusta.
- Ogni API controlla i permessi: solo i docenti creano test, solo l'autore
  vede il report e scrive i feedback, ognuno vede solo i propri invii.
- Il server non mostra mai i file della cartella `backend` né i file nascosti.

## Logica di progressione

I progressi inviati dal sito vengono **uniti** a quelli salvati: si tengono
gli XP più alti, tutte le lezioni lette, tutti i badge e il miglior punteggio
di ogni quiz. Così non si perde niente usando più computer o lavorando
per un po' con il server spento.

## API

Le richieste con 🔒 vogliono l'intestazione `Authorization: Bearer <token>`.
Le risposte sono `{ "ok": true, ... }` oppure `{ "ok": false, "errore": "..." }`.

| Metodo | Indirizzo | Cosa fa |
| --- | --- | --- |
| POST | `/api/registrazione` | `{nome, password, ruolo}` → token |
| POST | `/api/accesso` | `{nome, password}` → token |
| POST | `/api/uscita` | chiude la sessione |
| GET 🔒 | `/api/io` | utente collegato |
| GET 🔒 | `/api/progressi` | progressi dell'utente |
| PUT 🔒 | `/api/progressi` | `{progressi}` → salva e unisce |
| GET 🔒 | `/api/test` | test del docente collegato |
| POST 🔒 | `/api/test` | crea un test (solo docenti) |
| GET 🔒 | `/api/test/<codice>` | un test (le soluzioni solo per l'autore) |
| DELETE 🔒 | `/api/test/<codice>` | elimina un test (solo l'autore) |
| POST 🔒 | `/api/test/<codice>/invii` | `{risposte}` → invio corretto dal server |
| GET 🔒 | `/api/test/<codice>/invii` | report del test (solo l'autore) |
| GET 🔒 | `/api/invii/miei` | invii dello studente con i feedback |
| PUT 🔒 | `/api/invii/<id>/feedback` | `{testo}` → feedback del docente |
| POST 🔒 | `/api/invii/<id>/letto` | lo studente ha letto il feedback |
| GET 🔒 | `/api/sincronizza` | tutti i dati per il sito (`?codice=` per un test) |
| GET 🔒 | `/api/domande` | domande casuali (`?difficolta=facile&numero=5`) |
| POST 🔒 | `/api/domande/<id>/verifica` | `{risposta}` → giusta o sbagliata |

## Collegamento con il frontend

Il frontend (parte di Angelo) e l'editor (parte di Giovanni) salvano i dati
nel `localStorage` del browser. `js/collegamento-backend.js` li collega al
server **senza modificare il loro codice**: scarica i dati dal server
all'apertura di ogni pagina e manda al server ogni modifica.
Se il server è spento, il sito continua a funzionare solo nel browser.

Dopo il merge dei tre rami, in ogni pagina `.html` vanno aggiunte due righe
subito dopo `js/auth.js`:

```html
<script src="js/auth.js"></script>
<script src="js/api.js"></script>
<script src="js/collegamento-backend.js"></script>
```
