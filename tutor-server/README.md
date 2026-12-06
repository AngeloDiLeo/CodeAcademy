# Server del tutor AI

Piccolo server Node.js che collega l'editor di CodeAcademy a Claude (API di Anthropic).
L'editor (`js/tutor.js`) gli manda la domanda dello studente insieme al codice, all'output e alla consegna dell'esercizio; il server aggiunge le istruzioni per il tutor e restituisce la risposta.

Il server serve per tenere segreta la chiave API: se fosse nel JavaScript del sito, chiunque potrebbe leggerla dal browser.

## Avvio

Serve Node.js 20 o successivo.

```bash
cd tutor-server
npm install
```

Credenziali, in uno di questi due modi:

- `ant auth login` (accesso dal browser con l'account della Claude Console, senza creare una chiave);
- oppure una chiave API: copia `.env.example` in `.env` e scrivi la chiave in `ANTHROPIC_API_KEY`.

```bash
npm start
```

Il server ascolta su `http://localhost:3001/api/tutor`, che è l'indirizzo già impostato in `js/config.js`.
Se il server è spento, il tutor nell'editor continua a funzionare con le risposte di base (spiegazione degli errori e suggerimenti degli esercizi).

## Impostazioni (`.env`)

| Variabile | Predefinito | Significato |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | | chiave API (non serve se si usa `ant auth login`) |
| `PORTA` | `3001` | porta del server |
| `MODELLO_TUTOR` | `claude-opus-5-5` | modello di Claude usato dal tutor |
| `ORIGINE_PERMESSA` | `*` | sito che può usare il tutor (in produzione mettere l'indirizzo del sito) |
| `RICHIESTE_AL_MINUTO` | `15` | domande massime al minuto per ogni utente |

## Richiesta e risposta

`POST /api/tutor` con un JSON così:

```json
{
  "domanda": "Perché il mio codice dà errore?",
  "codice": "for i in range(3)\n    print(i)",
  "eseguito": true,
  "output": "",
  "errori": "SyntaxError: expected ':'",
  "esercizio": { "titolo": "Conta fino a 5", "consegna": "..." },
  "cronologia": [
    { "ruolo": "user", "testo": "..." },
    { "ruolo": "assistant", "testo": "..." }
  ]
}
```

Risposta: `{ "risposta": "..." }` oppure, in caso di problemi, `{ "errore": "..." }` con un codice HTTP di errore.

Quando il backend di Marco sarà pronto, questo indirizzo si può spostare lì mantenendo lo stesso formato: basterà cambiare `indirizzoTutor` in `js/config.js`.
