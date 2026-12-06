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
  } else if (messaggio.tipo === "fine") {
    concludiEsecuzione({ ok: messaggio.ok, tempoScaduto: false });
  }
}

function concludiEsecuzione(esito) {
  const esecuzione = esecuzioneInCorso;
  esecuzioneInCorso = null;
  aggiornaBottoneEsegui();
  esecuzione.risolvi({
    ok: esito.ok,
    tempoScaduto: esito.tempoScaduto,
    output: esecuzione.output,
    errori: esecuzione.errori
  });
}

// Esegue il codice e restituisce una Promise con il risultato:
// { ok, tempoScaduto, output, errori }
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
      risolvi: risolvi
    };
    aggiornaBottoneEsegui();
    workerPython.postMessage({ tipo: "esegui", codice: codice });
  });
}

// Bottone Esegui
bottoneEsegui.addEventListener("click", function () {
  pulisciConsole();
  eseguiCodice(leggiCodice(), {});
});

avviaPython();
