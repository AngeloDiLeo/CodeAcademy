// =====================================================
// Esecuzione dei programmi e console dell'output.
// Avvia il worker di Python (python-worker.js), gli manda
// il codice da eseguire e mostra nella console quello che
// il programma stampa.
// =====================================================

const elConsole = document.getElementById("console");
const bottoneEsegui = document.getElementById("bottone-esegui");

let workerPython = null;
let pythonPronto = false;
let esecuzioneInCorso = null; // dati del programma che sta girando (o null)

// ----- Console -----

// tipo: "" (output normale), "errore", "ingresso", "sistema", "successo"
function scriviInConsole(testo, tipo) {
  const pezzo = document.createElement("span");
  if (tipo) {
    pezzo.className = tipo;
  }
  pezzo.textContent = testo; // textContent: il testo non viene mai letto come HTML
  elConsole.appendChild(pezzo);
  elConsole.scrollTop = elConsole.scrollHeight;
}

function pulisciConsole() {
  elConsole.textContent = "";
}

// ----- Bottone Esegui -----

function aggiornaBottoneEsegui() {
  if (!pythonPronto) {
    bottoneEsegui.disabled = true;
    bottoneEsegui.textContent = "Caricamento di Python...";
  } else if (esecuzioneInCorso) {
    bottoneEsegui.disabled = true;
    bottoneEsegui.textContent = "In esecuzione...";
  } else {
    bottoneEsegui.disabled = false;
    bottoneEsegui.textContent = "▶ Esegui";
  }
}

// ----- Worker di Python -----

function avviaPython() {
  pythonPronto = false;
  aggiornaBottoneEsegui();

  // Il codice del worker viene trasformato in un file "virtuale" (Blob)
  const codiceWorker = "(" + lavoratorePython.toString() + ")();";
  const file = new Blob([codiceWorker], { type: "text/javascript" });
  workerPython = new Worker(URL.createObjectURL(file));
  workerPython.onmessage = gestisciMessaggioPython;
  workerPython.postMessage({ tipo: "carica", indirizzo: CONFIG.indirizzoPyodide });
}

function gestisciMessaggioPython(evento) {
  const messaggio = evento.data;

  if (messaggio.tipo === "pronto") {
    pythonPronto = true;
    aggiornaBottoneEsegui();
    return;
  }
  if (messaggio.tipo === "errore-caricamento") {
    bottoneEsegui.textContent = "Python non disponibile";
    scriviInConsole("Impossibile caricare Python. Controlla la connessione a Internet e ricarica la pagina.\n", "errore");
    console.warn("Errore nel caricamento di Pyodide:", messaggio.testo);
    return;
  }
  if (!esecuzioneInCorso) {
    return; // messaggio arrivato dopo la fine (es. programma fermato)
  }

  if (messaggio.tipo === "output") {
    esecuzioneInCorso.output += messaggio.testo;
    if (esecuzioneInCorso.mostra) {
      scriviInConsole(messaggio.testo, "");
    }
  } else if (messaggio.tipo === "errore") {
    esecuzioneInCorso.errori += messaggio.testo;
    if (esecuzioneInCorso.mostra) {
      scriviInConsole(messaggio.testo, "errore");
    }
  } else if (messaggio.tipo === "ingresso") {
    if (esecuzioneInCorso.mostra) {
      scriviInConsole(messaggio.testo, "ingresso");
    }
  } else if (messaggio.tipo === "fine") {
    concludiEsecuzione({ ok: messaggio.ok, tempoScaduto: false });
  }
}

function concludiEsecuzione(esito) {
  const esecuzione = esecuzioneInCorso;
  clearTimeout(esecuzione.timer);
  esecuzioneInCorso = null;
  aggiornaBottoneEsegui();
  esecuzione.risolvi({
    ok: esito.ok,
    tempoScaduto: esito.tempoScaduto,
    output: esecuzione.output,
    errori: esecuzione.errori
  });
}

// Se il programma dura troppo (es. ciclo infinito) il worker
// viene chiuso e ne parte uno nuovo.
function fermaProgrammaTroppoLungo() {
  const secondi = CONFIG.tempoMassimoEsecuzione / 1000;
  const messaggio = "Programma fermato: è durato più di " + secondi + " secondi. " +
    "Forse c'è un ciclo che non finisce mai?\n";
  workerPython.terminate();
  esecuzioneInCorso.errori += messaggio;
  if (esecuzioneInCorso.mostra) {
    scriviInConsole("\n" + messaggio, "errore");
  }
  concludiEsecuzione({ ok: false, tempoScaduto: true });
  avviaPython();
}

// Esegue il codice e restituisce una Promise con il risultato:
// { ok, tempoScaduto, output, errori }
// opzioni.ingresso -> righe per input()
// opzioni.mostra   -> false per non scrivere nella console (verifica)
function eseguiCodice(codice, opzioni) {
  return new Promise(function (risolvi) {
    if (!pythonPronto || esecuzioneInCorso) {
      risolvi({ ok: false, tempoScaduto: false, output: "", errori: "Python non è pronto.\n" });
      return;
    }
    esecuzioneInCorso = {
      output: "",
      errori: "",
      mostra: opzioni.mostra !== false,
      risolvi: risolvi,
      timer: setTimeout(fermaProgrammaTroppoLungo, CONFIG.tempoMassimoEsecuzione)
    };
    aggiornaBottoneEsegui();
    workerPython.postMessage({ tipo: "esegui", codice: codice, ingresso: opzioni.ingresso || [] });
  });
}

// Righe del riquadro "Dati per input()" (le righe vuote finali non contano)
function leggiDatiIngresso() {
  const testo = document.getElementById("dati-ingresso").value.replace(/\s+$/, "");
  return testo === "" ? [] : testo.split("\n");
}

// Bottone Esegui
bottoneEsegui.addEventListener("click", function () {
  pulisciConsole();
  eseguiCodice(leggiCodice(), { ingresso: leggiDatiIngresso() });
});

avviaPython();
