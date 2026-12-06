// =====================================================
// Editor del codice: una <textarea> con qualche aiuto
// in più per scrivere Python:
//  - numeri di riga
//  - Tab e Shift+Tab per indentare (4 spazi)
// =====================================================

const INDENTAZIONE = "    "; // in Python si usano 4 spazi

const areaCodice = document.getElementById("codice");
const elNumeriRiga = document.getElementById("numeri-riga");

// ----- Lettura e scrittura del codice -----

function leggiCodice() {
  return areaCodice.value;
}

function scriviCodice(testo) {
  areaCodice.value = testo;
  areaCodice.setSelectionRange(0, 0);
  areaCodice.scrollTop = 0;
  aggiornaNumeriRiga();
}

// Inserisce del testo al posto della selezione.
// execCommand mantiene funzionante Ctrl+Z (annulla);
// se il browser non lo supporta si usa setRangeText.
function inserisciTesto(testo) {
  const comando = testo === "" ? "delete" : "insertText"; // testo vuoto = cancella la selezione
  const riuscito = document.execCommand && document.execCommand(comando, false, testo);
  if (!riuscito) {
    areaCodice.setRangeText(testo, areaCodice.selectionStart, areaCodice.selectionEnd, "end");
    aggiornaNumeriRiga();
  }
}

// ----- Numeri di riga -----

function aggiornaNumeriRiga() {
  const totaleRighe = areaCodice.value.split("\n").length;
  let numeri = "";
  for (let i = 1; i <= totaleRighe; i++) {
    numeri += i + "\n";
  }
  elNumeriRiga.textContent = numeri;
  elNumeriRiga.scrollTop = areaCodice.scrollTop;
}

// I numeri scorrono insieme al codice
areaCodice.addEventListener("scroll", function () {
  elNumeriRiga.scrollTop = areaCodice.scrollTop;
});

areaCodice.addEventListener("input", aggiornaNumeriRiga);

// ----- Funzioni sulle righe selezionate -----

// Posizione del primo carattere della riga che contiene "posizione"
function inizioRiga(testo, posizione) {
  return testo.lastIndexOf("\n", posizione - 1) + 1;
}

// Seleziona le righe intere toccate dalla selezione attuale
// e restituisce dove iniziano e dove finiscono
function selezionaRigheIntere() {
  const testo = areaCodice.value;
  const inizio = inizioRiga(testo, areaCodice.selectionStart);
  let fine = areaCodice.selectionEnd;
  // Se la selezione finisce proprio all'inizio di una riga, quella riga non conta
  if (fine > inizio && testo[fine - 1] === "\n") {
    fine--;
  }
  const fineRiga = testo.indexOf("\n", fine);
  const fineSelezione = fineRiga === -1 ? testo.length : fineRiga;
  areaCodice.setSelectionRange(inizio, fineSelezione);
  return { inizio: inizio, fine: fineSelezione };
}

function indentaRighe() {
  const righe = selezionaRigheIntere();
  const blocco = areaCodice.value.slice(righe.inizio, righe.fine);
  const nuovo = blocco.split("\n").map(function (riga) {
    return INDENTAZIONE + riga;
  }).join("\n");
  inserisciTesto(nuovo);
  areaCodice.setSelectionRange(righe.inizio, righe.inizio + nuovo.length);
}

function togliIndentazione() {
  const righe = selezionaRigheIntere();
  const blocco = areaCodice.value.slice(righe.inizio, righe.fine);
  const nuovo = blocco.split("\n").map(function (riga) {
    return riga.replace(/^ {1,4}|^\t/, ""); // toglie fino a 4 spazi (o un tab)
  }).join("\n");
  if (nuovo !== blocco) {
    inserisciTesto(nuovo);
  }
  areaCodice.setSelectionRange(righe.inizio, righe.inizio + nuovo.length);
}

// ----- Tasti speciali -----

areaCodice.addEventListener("keydown", function (evento) {
  const nienteSelezionato = areaCodice.selectionStart === areaCodice.selectionEnd;

  // Tab e Shift+Tab: indentazione
  if (evento.key === "Tab") {
    evento.preventDefault();
    if (evento.shiftKey) {
      togliIndentazione();
    } else if (nienteSelezionato) {
      inserisciTesto(INDENTAZIONE);
    } else {
      indentaRighe();
    }
  }
});

aggiornaNumeriRiga();
