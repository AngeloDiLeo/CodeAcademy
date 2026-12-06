// =====================================================
// Tutor AI: chat per chiedere aiuto mentre si programma.
// Il tutor riceve insieme alla domanda anche il codice,
// l'ultimo output o errore e la consegna dell'esercizio,
// così può rispondere sul codice dello studente.
//
// Per ora il tutor dà le risposte di base, che funzionano
// anche senza Internet. Il collegamento all'intelligenza
// artificiale arriverà con il server del tutor.
// =====================================================

const elMessaggiTutor = document.getElementById("messaggi-tutor");
const moduloTutor = document.getElementById("modulo-tutor");
const elDomandaTutor = document.getElementById("domanda-tutor");
const bottoneInviaTutor = document.getElementById("bottone-invia-tutor");
const bottoniDomandeRapide = document.querySelectorAll(".domande-rapide button");

const LUNGHEZZA_MASSIMA_DOMANDA = 1000;
const LUNGHEZZA_MASSIMA_CODICE = 8000;

let cronologiaTutor = [];        // { ruolo: "user" | "assistant", testo }
let tutorOccupato = false;       // true mentre si aspetta una risposta
const suggerimentiDati = {};     // id esercizio -> quanti suggerimenti già dati

// ----- Messaggi della chat -----

// Trasforma il testo in HTML sicuro: prima si "neutralizzano"
// i caratteri speciali, poi si aggiungono solo i tag permessi.
function proteggiHtml(testo) {
  return testo
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Formattazione semplice in stile Markdown:
// ```blocchi di codice```, `codice`, **grassetto**, paragrafi
function formattaMessaggio(testo) {
  const blocchi = [];
  let html = proteggiHtml(testo).replace(/```[a-zA-Z]*\n?([\s\S]*?)```/g, function (tutto, codice) {
    blocchi.push("<pre><code>" + codice.replace(/\n$/, "") + "</code></pre>");
    return "\u0000" + (blocchi.length - 1) + "\u0000"; // segnaposto
  });
  html = html
    .replace(/`([^`\n]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  html = html.split(/\n{2,}/).map(function (paragrafo) {
    // un paragrafo fatto solo da un blocco di codice non va dentro <p>
    if (/^\u0000\d+\u0000$/.test(paragrafo.trim())) {
      return paragrafo.trim();
    }
    return "<p>" + paragrafo.trim().replace(/\n/g, "<br>") + "</p>";
  }).join("");
  return html.replace(/\u0000(\d+)\u0000/g, function (tutto, indice) {
    return blocchi[Number(indice)];
  });
}

// ruolo: "studente" o "tutor-ai". Restituisce l'elemento creato.
function aggiungiMessaggio(ruolo, testo, nota) {
  const messaggio = document.createElement("div");
  messaggio.className = "messaggio " + ruolo;
  messaggio.innerHTML = formattaMessaggio(testo);
  if (nota) {
    const elNota = document.createElement("span");
    elNota.className = "nota-tutor";
    elNota.textContent = nota;
    messaggio.appendChild(elNota);
  }
  elMessaggiTutor.appendChild(messaggio);
  elMessaggiTutor.scrollTop = elMessaggiTutor.scrollHeight;
  return messaggio;
}

function messaggioDiBenvenuto() {
  let testo = "Ciao! Sono il tutor di CodeAcademy. Posso spiegarti gli errori, darti un suggerimento o aiutarti a migliorare il codice.";
  if (esercizioCorrente) {
    testo += "\n\nStai lavorando su **" + esercizioCorrente.titolo + "**. Provaci da solo e, se ti blocchi, chiedimi un suggerimento: non ti darò subito la soluzione!";
  }
  aggiungiMessaggio("tutor-ai", testo);
}

// Chiamata da esercizi.js quando si apre un altro esercizio:
// la chat ricomincia da capo
function quandoCambiaEsercizio() {
  cronologiaTutor = [];
  elMessaggiTutor.innerHTML = "";
  messaggioDiBenvenuto();
}

// ----- Contesto da mandare al tutor -----

function taglia(testo, lunghezza) {
  if (!testo) {
    return "";
  }
  return testo.length > lunghezza ? testo.slice(0, lunghezza) + "\n[...]" : testo;
}

function raccogliContesto(domanda) {
  return {
    domanda: domanda,
    codice: taglia(leggiCodice(), LUNGHEZZA_MASSIMA_CODICE),
    eseguito: ultimoRisultato !== null,
    output: ultimoRisultato ? taglia(ultimoRisultato.output, 3000) : "",
    errori: ultimoRisultato ? taglia(ultimoRisultato.errori, 3000) : "",
    esercizio: esercizioCorrente
      ? { titolo: esercizioCorrente.titolo, consegna: esercizioCorrente.consegna }
      : null,
    cronologia: cronologiaTutor.slice(-10)
  };
}

// ----- Risposte di base -----

function prossimoSuggerimento() {
  if (!esercizioCorrente) {
    return "Nell'editor libero non ci sono suggerimenti pronti. Prova a scrivere un pezzo alla volta e a eseguirlo spesso: così trovi subito dove nasce un problema.";
  }
  const id = esercizioCorrente.id;
  const elenco = esercizioCorrente.suggerimenti || [];
  const giaDati = suggerimentiDati[id] || 0;
  if (giaDati >= elenco.length) {
    return "Ti ho già dato tutti i suggerimenti che ho per questo esercizio. Rileggi la consegna con calma e confronta l'output del tuo programma con quello richiesto, riga per riga.";
  }
  suggerimentiDati[id] = giaDati + 1;
  return "**Suggerimento " + (giaDati + 1) + " di " + elenco.length + ":** " + elenco[giaDati];
}

function rispostaSullErrore(contesto) {
  if (!contesto.eseguito) {
    return "Non hai ancora eseguito il programma. Premi **Esegui**: se compare un errore, chiedimi di nuovo e te lo spiego.";
  }
  const errore = spiegaErrore(contesto.errori);
  if (!errore) {
    let testo = "L'ultima volta il programma è andato fino in fondo senza errori.";
    if (esercizioCorrente) {
      testo += " Se il risultato non è quello giusto, premi **Verifica soluzione**: ti mostro l'output atteso accanto al tuo.";
    }
    return testo;
  }
  let testo = "Python dice: `" + errore.tipo + "`";
  if (errore.riga) {
    testo += " alla **riga " + errore.riga + "**";
  }
  return testo + ".\n\n" + errore.spiegazione;
}

// Piccoli controlli sullo stile del codice
function consigliSulCodice(codice) {
  const righe = codice.split("\n");
  const consigli = [];

  if (!codice.trim()) {
    return "L'editor è vuoto: scrivi un po' di codice e poi ti dico cosa ne penso.";
  }
  if (righe.some(function (r) { return r.length > 79; })) {
    consigli.push("Alcune righe sono molto lunghe: in Python si consiglia di non superare i 79 caratteri, così il codice si legge meglio.");
  }
  if (/==\s*(True|False)\b/.test(codice)) {
    consigli.push("Non serve scrivere `== True`: `if condizione:` è già sufficiente (e `if not condizione:` al posto di `== False`).");
  }
  if (/range\(\s*0\s*,/.test(codice)) {
    consigli.push("`range(0, n)` si può scrivere più semplicemente `range(n)`: parte già da 0.");
  }
  if (righe.some(function (r) { return /;\s*$/.test(r); })) {
    consigli.push("In Python il punto e virgola a fine riga non serve: puoi toglierlo.");
  }
  const nomiCorti = (codice.match(/^\s*([a-zA-Z])\s*=[^=]/gm) || []).map(function (r) {
    return r.trim()[0];
  }).filter(function (nome) {
    return !"ijkxyn".includes(nome);
  });
  if (nomiCorti.length > 0) {
    consigli.push("Usa nomi di variabile che spiegano cosa contengono (es. `totale` invece di `" + nomiCorti[0] + "`).");
  }
  if (righe.length > 8 && !/#/.test(codice)) {
    consigli.push("Aggiungi qualche commento con # per spiegare le parti principali del programma.");
  }

  if (consigli.length === 0) {
    return "Il codice è ordinato e leggibile, bravo! Continua così!";
  }
  return "Ecco qualche consiglio:\n\n" + consigli.map(function (c) { return "- " + c; }).join("\n");
}

function rispostaOffline(contesto) {
  const domanda = contesto.domanda.toLowerCase();
  if (/suggeriment|aiut|indizi|bloccat|non so|come (si fa|faccio)/.test(domanda)) {
    return prossimoSuggerimento();
  }
  if (/miglior|consigl|stile|ottimizz|pulit/.test(domanda)) {
    return consigliSulCodice(contesto.codice);
  }
  if (/error|sbagli|non funziona|perch|non va/.test(domanda) || contesto.errori) {
    return rispostaSullErrore(contesto);
  }
  return "Per ora posso aiutarti così:\n\n" +
    "- **Spiegami l'errore**: ti spiego in italiano l'ultimo errore di Python\n" +
    "- **Un suggerimento**: ti do un aiuto alla volta sull'esercizio\n" +
    "- **Migliora il codice**: qualche consiglio sullo stile";
}

// ----- Invio di una domanda -----

function bloccaTutor(occupato) {
  tutorOccupato = occupato;
  bottoneInviaTutor.disabled = occupato;
  bottoniDomandeRapide.forEach(function (bottone) {
    bottone.disabled = occupato;
  });
}

async function inviaDomanda(domanda) {
  domanda = domanda.trim().slice(0, LUNGHEZZA_MASSIMA_DOMANDA);
  if (!domanda || tutorOccupato) {
    return;
  }
  bloccaTutor(true);
  aggiungiMessaggio("studente", domanda);
  const contesto = raccogliContesto(domanda);
  const inAttesa = aggiungiMessaggio("tutor-ai in-attesa", "Il tutor sta pensando...");

  const risposta = rispostaOffline(contesto);
  inAttesa.remove();
  aggiungiMessaggio("tutor-ai", risposta);
  cronologiaTutor.push({ ruolo: "user", testo: domanda });
  cronologiaTutor.push({ ruolo: "assistant", testo: risposta });
  bloccaTutor(false);
}

moduloTutor.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const domanda = elDomandaTutor.value;
  elDomandaTutor.value = "";
  inviaDomanda(domanda);
});

// Invio = manda la domanda, Shift+Invio = va a capo
elDomandaTutor.addEventListener("keydown", function (evento) {
  if (evento.key === "Enter" && !evento.shiftKey) {
    evento.preventDefault();
    moduloTutor.requestSubmit();
  }
});

bottoniDomandeRapide.forEach(function (bottone) {
  bottone.addEventListener("click", function () {
    inviaDomanda(bottone.dataset.domanda);
  });
});

// ----- Avvio -----
messaggioDiBenvenuto();
