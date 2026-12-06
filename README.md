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
