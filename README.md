# CodeAcademy

Piattaforma web gamificata per imparare Python.

Team: Angelo Di Leo, Marco De Vincenzo, Giovanni Messere.

## Parte di Angelo Di Leo

- **Frontend lezioni e quiz**: elenco lezioni, lezione a blocchi, quiz con feedback immediato, layout responsive.
- **Gamification**: punti esperienza (XP), livelli, streak giornaliera, badge, pagina profilo.

## Struttura delle cartelle

```
index.html            pagina iniziale con il percorso delle lezioni
lezione.html          lezione divisa in blocchi
quiz.html             quiz di fine lezione
profilo.html          XP, livello, streak e badge dell'utente
css/style.css         tutti gli stili (con regole responsive)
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

## Punti di contatto con le altre parti

- **Backend (Marco)**: sostituire `caricaProgressi()` e `salvaProgressi()` in `js/storage.js` con chiamate alle API; i contenuti di `js/dati-lezioni.js` arriveranno dal database con la stessa struttura.
- **Editor Python (Giovanni)**: si può aggiungere un nuovo tipo di blocco (es. `"esercizio"`) in `js/lezione.js` che mostra l'editor.

## Come avviarlo

Basta aprire `index.html` nel browser (oppure usare l'estensione *Live Server* di Visual Studio Code).
I progressi vengono salvati nel browser (localStorage) finché non sarà pronto il backend.
