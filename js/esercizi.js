// =====================================================
// Esercizi: scelta dell'esercizio, esecuzione, verifica
// automatica della soluzione e salvataggio del codice.
// =====================================================

const ID_EDITOR_LIBERO = "libero"; // editor senza esercizio, per fare prove

const elSceltaEsercizio = document.getElementById("scelta-esercizio");
const elTitoloEsercizio = document.getElementById("titolo-esercizio");
const elConsegna = document.getElementById("consegna-esercizio");
const elStatoEsercizio = document.getElementById("stato-esercizio");
const elDatiIngresso = document.getElementById("dati-ingresso");
const bottoneVerificaSoluzione = document.getElementById("bottone-verifica");
const bottoneRipristina = document.getElementById("bottone-ripristina");
const bottonePulisci = document.getElementById("bottone-pulisci");

let esercizioCorrente = null;  // null = editor libero

// Ultimo risultato dell'esecuzione: il tutor lo usa per capire gli errori
let ultimoRisultato = null;

// ----- Salvataggio (localStorage) -----
// Per ogni utente: il codice scritto in ogni esercizio,
// gli esercizi risolti e l'ultimo esercizio aperto.

function chiaveEditor() {
  return "codeacademy_editor_" + nomeUtenteEditor().toLowerCase();
}

function caricaDatiEditor() {
  const iniziali = { bozze: {}, risolti: [], ultimoEsercizio: null };
  try {
    const testo = localStorage.getItem(chiaveEditor());
    if (testo) {
      return Object.assign(iniziali, JSON.parse(testo));
    }
  } catch (errore) {
    console.warn("Impossibile leggere i dati dell'editor:", errore);
  }
  return iniziali;
}

function salvaDatiEditor(dati) {
  try {
    localStorage.setItem(chiaveEditor(), JSON.stringify(dati));
  } catch (errore) {
    console.warn("Impossibile salvare i dati dell'editor:", errore);
  }
}

function idCorrente() {
  return esercizioCorrente ? esercizioCorrente.id : ID_EDITOR_LIBERO;
}

// Il codice viene salvato mentre si scrive (al massimo ogni mezzo secondo)
let timerSalvataggio = null;
function salvaBozza() {
  clearTimeout(timerSalvataggio);
  timerSalvataggio = setTimeout(function () {
    const dati = caricaDatiEditor();
    dati.bozze[idCorrente()] = leggiCodice();
    salvaDatiEditor(dati);
  }, 500);
}

areaCodice.addEventListener("input", salvaBozza);

// ----- Elenco degli esercizi -----

// Menu a tendina con gli esercizi raggruppati per lezione
function disegnaElencoEsercizi() {
  const risolti = caricaDatiEditor().risolti;
  elSceltaEsercizio.innerHTML = "";

  const libero = document.createElement("option");
  libero.value = ID_EDITOR_LIBERO;
  libero.textContent = "Editor libero (nessun esercizio)";
  elSceltaEsercizio.appendChild(libero);

  let gruppo = null;
  ESERCIZI.forEach(function (esercizio) {
    if (!gruppo || gruppo.dataset.idLezione !== String(esercizio.idLezione)) {
      gruppo = document.createElement("optgroup");
      gruppo.dataset.idLezione = esercizio.idLezione;
      gruppo.label = "Lezione " + esercizio.idLezione + " - " + esercizio.lezione;
      elSceltaEsercizio.appendChild(gruppo);
    }
    const opzione = document.createElement("option");
    opzione.value = esercizio.id;
    opzione.textContent = (risolti.includes(esercizio.id) ? "✔ " : "") + esercizio.titolo;
    gruppo.appendChild(opzione);
  });
}

function aggiornaStatoEsercizio() {
  if (!esercizioCorrente) {
    elStatoEsercizio.hidden = true;
    return;
  }
  const risolto = caricaDatiEditor().risolti.includes(esercizioCorrente.id);
  elStatoEsercizio.hidden = false;
  elStatoEsercizio.className = "stato-esercizio" + (risolto ? " risolto" : "");
  elStatoEsercizio.textContent = risolto ? "✔ Risolto" : (esercizioCorrente.xp || XP_ESERCIZIO_PREDEFINITI) + " XP";
}

// Apre un esercizio (o l'editor libero) e carica il codice salvato
function apriEsercizio(id) {
  esercizioCorrente = trovaEsercizio(id) || null;
  const dati = caricaDatiEditor();
  dati.ultimoEsercizio = idCorrente();
  salvaDatiEditor(dati);

  elSceltaEsercizio.value = idCorrente();
  ultimoRisultato = null;
  pulisciConsole();

  if (esercizioCorrente) {
    elTitoloEsercizio.textContent = esercizioCorrente.titolo;
    elConsegna.textContent = esercizioCorrente.consegna;
    document.title = esercizioCorrente.titolo + " - Editor - CodeAcademy";
    // Gli esercizi con input() hanno già dei dati di prova pronti
    const primaProva = esercizioCorrente.prove[0];
    elDatiIngresso.value = primaProva.ingresso ? primaProva.ingresso.join("\n") : "";
    if (primaProva.ingresso) {
      elDatiIngresso.closest("details").open = true;
    }
  } else {
    elTitoloEsercizio.textContent = "Editor Python";
    elConsegna.textContent = "Scrivi e prova liberamente il tuo codice Python. Se hai dubbi chiedi al tutor.";
    document.title = "Editor - CodeAcademy";
  }
  bottoneVerificaSoluzione.hidden = !esercizioCorrente;
  aggiornaStatoEsercizio();

  const bozza = dati.bozze[idCorrente()];
  scriviCodice(bozza !== undefined ? bozza : codiceIniziale());

  if (typeof quandoCambiaEsercizio === "function") {
    quandoCambiaEsercizio(); // avvisa il tutor (tutor.js)
  }
}

function codiceIniziale() {
  if (esercizioCorrente) {
    return esercizioCorrente.codiceIniziale;
  }
  return "# Scrivi qui il tuo codice Python\nprint(\"Ciao!\")\n";
}

elSceltaEsercizio.addEventListener("change", function () {
  apriEsercizio(elSceltaEsercizio.value);
  // L'indirizzo cambia, così si può tornare all'esercizio con un link
  history.replaceState(null, "", "?esercizio=" + encodeURIComponent(idCorrente()));
});

// ----- Esecuzione -----

// Righe del riquadro "Dati per input()" (le righe vuote finali non contano)
function leggiDatiIngresso() {
  const testo = elDatiIngresso.value.replace(/\s+$/, "");
  return testo === "" ? [] : testo.split("\n");
}

bottoneEsegui.addEventListener("click", async function () {
  pulisciConsole();
  const risultato = await eseguiCodice(leggiCodice(), { ingresso: leggiDatiIngresso() });
  ultimoRisultato = risultato;
  if (risultato.ok && risultato.output === "") {
    scriviInConsole("Il programma è terminato senza stampare nulla.\n", "sistema");
  }
});

bottonePulisci.addEventListener("click", pulisciConsole);

bottoneRipristina.addEventListener("click", function () {
  if (confirm("Vuoi davvero cancellare il tuo codice e tornare a quello iniziale?")) {
    scriviCodice(codiceIniziale());
    salvaBozza();
  }
});

// ----- Verifica della soluzione -----

// Toglie gli spazi in fondo alle righe e le righe vuote finali,
// così una differenza invisibile non fa sbagliare l'esercizio
function normalizzaOutput(testo) {
  return testo.replace(/\r/g, "").split("\n").map(function (riga) {
    return riga.replace(/\s+$/, "");
  }).join("\n").replace(/\n+$/, "");
}

// Controlla che nel codice ci siano le parole richieste (es. "for").
// I commenti non contano.
function paroleMancanti(codice, parole) {
  const senzaCommenti = codice.split("\n").map(function (riga) {
    return riga.replace(/#.*$/, "");
  }).join("\n");
  return (parole || []).filter(function (parola) {
    return !new RegExp("\\b" + parola + "\\b").test(senzaCommenti);
  });
}

bottoneVerificaSoluzione.addEventListener("click", async function () {
  if (!esercizioCorrente || !pythonPronto || esecuzioneInCorso) {
    return;
  }
  const esercizio = esercizioCorrente; // l'utente potrebbe cambiare esercizio intanto
  const codice = leggiCodice();
  pulisciConsole();
  bottoneVerificaSoluzione.disabled = true;
  scriviInConsole("Verifica in corso...\n", "sistema");

  const mancanti = paroleMancanti(codice, esercizio.deveContenere);
  let tutteGiuste = mancanti.length === 0;
  if (!tutteGiuste) {
    scriviInConsole("Nel codice devi usare: " + mancanti.join(", ") + "\n", "errore");
  }

  for (let i = 0; i < esercizio.prove.length && tutteGiuste; i++) {
    const prova = esercizio.prove[i];
    const risultato = await eseguiCodice(codice, { ingresso: prova.ingresso, mostra: false });
    ultimoRisultato = risultato;
    const titoloProva = "Prova " + (i + 1) + (prova.ingresso ? " (dati: " + prova.ingresso.join(", ") + ")" : "");

    if (!risultato.ok) {
      tutteGiuste = false;
      scriviInConsole("✘ " + titoloProva + ": il programma si è fermato con un errore.\n", "errore");
      scriviInConsole(risultato.errori, "errore");
    } else if (normalizzaOutput(risultato.output) !== normalizzaOutput(prova.output)) {
      tutteGiuste = false;
      scriviInConsole("✘ " + titoloProva + ": l'output non è quello atteso.\n", "errore");
      scriviInConsole("Atteso:\n" + prova.output + "\n", "sistema");
      scriviInConsole("Ottenuto:\n" + (risultato.output || "(niente)\n"), "");
    } else {
      scriviInConsole("✔ " + titoloProva + "\n", "successo");
    }
  }

  bottoneVerificaSoluzione.disabled = false;
  if (tutteGiuste) {
    scriviInConsole("\nOttimo lavoro! Esercizio risolto.\n", "successo");
    segnaEsercizioRisolto(esercizio);
  } else {
    scriviInConsole("\nNon ancora: correggi il codice e riprova. Se sei bloccato chiedi un suggerimento al tutor.\n", "sistema");
  }
});

function segnaEsercizioRisolto(esercizio) {
  const dati = caricaDatiEditor();
  if (!dati.risolti.includes(esercizio.id)) {
    dati.risolti.push(esercizio.id);
    salvaDatiEditor(dati);
  }
  premiaEsercizio(esercizio); // XP, solo la prima volta (integrazione.js)
  disegnaElencoEsercizi();
  elSceltaEsercizio.value = idCorrente();
  aggiornaStatoEsercizio();
}

// ----- Avvio della pagina -----
// editor.html?esercizio=3-voto apre quell'esercizio,
// editor.html?lezione=2 apre il primo esercizio della lezione 2.

function esercizioIniziale() {
  const parametriEditor = new URLSearchParams(window.location.search);
  const daIndirizzo = parametriEditor.get("esercizio");
  if (daIndirizzo) {
    return daIndirizzo;
  }
  const idLezioneEditor = Number(parametriEditor.get("lezione"));
  if (idLezioneEditor) {
    const primo = ESERCIZI.find(function (e) { return e.idLezione === idLezioneEditor; });
    if (primo) {
      return primo.id;
    }
  }
  return caricaDatiEditor().ultimoEsercizio || ESERCIZI[0].id;
}

disegnaElencoEsercizi();
apriEsercizio(esercizioIniziale());
