# CodeAcademy

Piattaforma web gamificata per imparare Python.

Team: Angelo Di Leo, Marco De Vincenzo, Giovanni Messere.

## Parte di Angelo Di Leo

- **Frontend lezioni e quiz**: elenco lezioni, lezione a blocchi, quiz con feedback immediato, layout responsive.
- **Gamification**: punti esperienza (XP), livelli, streak giornaliera, badge, pagina profilo.
- **Login e registrazione** (provvisori, in attesa del backend): nome utente e password, progressi separati per ogni utente.

## Struttura delle cartelle

```
login.html            accesso e registrazione
index.html            pagina iniziale con il percorso delle lezioni
lezione.html          lezione divisa in blocchi
quiz.html             quiz di fine lezione
profilo.html          XP, livello, streak e badge dell'utente
css/style.css         tutti gli stili (con regole responsive)
js/auth.js            registrazione, accesso, uscita (password cifrata)
js/protezione.js      manda al login chi non ha fatto l'accesso
js/login.js           moduli della pagina di login
js/dati-lezioni.js    contenuti di esempio di lezioni e quiz
js/storage.js         salvataggio dei progressi (localStorage)
js/gamification.js    regole di XP, livelli, streak e badge
js/notifiche.js       notifiche a comparsa
js/contatori.js       XP e streak nella barra in alto
js/home.js            elenco delle lezioni
js/lezione.js         navigazione tra i blocchi
js/quiz.js            domande, feedback e risultato
js/profilo.js         pagina profilo
```

## Regole della gamification

| Azione | XP |
| --- | --- |
| Leggere una lezione fino all'ultimo blocco (prima volta) | +10 |
| Superare il quiz (almeno 60% di risposte giuste, prima volta) | XP della lezione (20-50) |
| Quiz senza errori (prima volta) | +15 |
| Primo giorno di studio della giornata (streak) | +5 |

Livelli: Principiante (0), Apprendista (40), Programmatore (100), Esperto (170), Maestro Python (240).

## Come avviarlo

Basta aprire `login.html` (o `index.html`, che porta comunque al login) nel browser (oppure usare l'estensione *Live Server* di Visual Studio Code).
I progressi vengono salvati nel browser (localStorage) finché non sarà pronto il backend.

## Parte di Giovanni Messere

- **Editor Python nel browser**: numeri di riga, indentazione automatica, esecuzione del codice con Pyodide (anche con `input()`), blocco dei cicli infiniti dopo 10 secondi.
- **Esercizi**: esercizi collegati alle lezioni, verifica automatica della soluzione, salvataggio del codice per ogni utente, XP per ogni esercizio risolto.
- **Tutor AI**: chat accanto all'editor che spiega gli errori in italiano, dà suggerimenti senza svelare la soluzione e risponde alle domande sul codice.

## Struttura delle cartelle (editor e tutor)

```
editor.html               editor, esercizi e tutor
css/editor.css            stili dell'editor e del tutor
js/config.js              impostazioni (Pyodide, tempo massimo, indirizzo del tutor)
js/integrazione.js        collegamento con login, progressi e XP
js/dati-esercizi.js       esercizi di esempio con le prove per la verifica
js/editor.js              numeri di riga, Tab e indentazione automatica
js/python-worker.js       Python (Pyodide) eseguito in un processo separato
js/esecuzione.js          esecuzione dei programmi e console dell'output
js/esercizi.js            scelta dell'esercizio, verifica e salvataggio
js/spiegazioni-errori.js  spiegazione degli errori Python in italiano
js/tutor.js               chat del tutor AI
tutor-server/             server Node.js che collega il tutor a Claude
```

## Come usare l'editor e il tutor

Basta aprire `editor.html` (serve Internet per scaricare Pyodide la prima volta).
Senza server il tutor dà le risposte di base: spiega gli errori e dà i suggerimenti degli esercizi.
Per attivare le risposte dell'AI: nella cartella `tutor-server` eseguire `npm install` e `npm start` (serve una chiave API di Anthropic, vedi `tutor-server/README.md`).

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
