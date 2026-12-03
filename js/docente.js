// =====================================================
// Area docente: elenco dei test e creazione di un nuovo
// test con domande a scelta multipla (RF-05).
// =====================================================

const LETTERE = ["A", "B", "C", "D"];
const MAX_OPZIONI = 4;

const elElencoTest = document.getElementById("elenco-test");
const elSezioneCrea = document.getElementById("sezione-crea");
const elModulo = document.getElementById("modulo-test");
const elDomande = document.getElementById("elenco-domande");
const elErroreTest = document.getElementById("errore-test");

let contatoreDomande = 0; // serve a dare un nome diverso ai radio di ogni domanda

// ----- Elenco dei test -----

function creaElemento(tag, classe, testo) {
  const el = document.createElement(tag);
  if (classe) {
    el.className = classe;
  }
  if (testo !== undefined) {
    el.textContent = testo; // textContent: il testo scritto dal docente non diventa HTML
  }
  return el;
}

function mostraElencoTest() {
  const elenco = testDelDocente(utenteCorrente());
  elElencoTest.innerHTML = "";

  if (elenco.length === 0) {
    elElencoTest.appendChild(creaElemento("p", "vuoto",
      "Non hai ancora creato nessun test. Premi \"Nuovo test\" per iniziare."));
    return;
  }

  elenco.forEach(function (test) {
    const scheda = creaElemento("article", "scheda-test");

    const info = creaElemento("div", "info");
    info.appendChild(creaElemento("h3", null, test.titolo));
    if (test.descrizione) {
      info.appendChild(creaElemento("p", null, test.descrizione));
    }
    const dettagli = creaElemento("p", "dettagli",
      test.domande.length + (test.domande.length === 1 ? " domanda" : " domande") +
      " · creato il " + formattaData(test.creatoIl) + " · codice " + test.codice);
    info.appendChild(dettagli);

    const azioni = creaElemento("div", "azioni-test");
    const bottoneElimina = creaElemento("button", "bottone secondario piccolo", "Elimina");
    bottoneElimina.addEventListener("click", function () {
      if (confirm("Eliminare il test \"" + test.titolo + "\"?")) {
        eliminaTest(test.codice);
        mostraElencoTest();
      }
    });
    azioni.appendChild(bottoneElimina);

    scheda.appendChild(info);
    scheda.appendChild(azioni);
    elElencoTest.appendChild(scheda);
  });
}

// ----- Modulo di creazione -----

// Aggiunge al modulo il riquadro di una nuova domanda
function aggiungiDomanda() {
  contatoreDomande++;
  const nomeRadio = "corretta-" + contatoreDomande;

  const riquadro = creaElemento("div", "domanda-modulo");

  const testata = creaElemento("div", "domanda-testata");
  testata.appendChild(creaElemento("strong", "numero-domanda"));
  const rimuovi = creaElemento("button", "rimuovi-domanda", "Rimuovi");
  rimuovi.type = "button";
  rimuovi.addEventListener("click", function () {
    riquadro.remove();
    rinumeraDomande();
  });
  testata.appendChild(rimuovi);
  riquadro.appendChild(testata);

  const testo = creaElemento("input", "testo-domanda");
  testo.type = "text";
  testo.placeholder = "Testo della domanda";
  testo.maxLength = 200;
  riquadro.appendChild(testo);

  for (let i = 0; i < MAX_OPZIONI; i++) {
    const riga = creaElemento("label", "riga-opzione");
    const radio = creaElemento("input");
    radio.type = "radio";
    radio.name = nomeRadio;
    radio.value = i;
    radio.title = "Risposta corretta";
    const campo = creaElemento("input", "testo-opzione");
    campo.type = "text";
    campo.placeholder = "Risposta " + LETTERE[i] + (i >= 2 ? " (facoltativa)" : "");
    campo.maxLength = 120;
    riga.appendChild(radio);
    riga.appendChild(campo);
    riquadro.appendChild(riga);
  }

  elDomande.appendChild(riquadro);
  rinumeraDomande();
  testo.focus();
}

function rinumeraDomande() {
  elDomande.querySelectorAll(".numero-domanda").forEach(function (el, i) {
    el.textContent = "Domanda " + (i + 1);
  });
}

// Legge il modulo e controlla che sia completo.
// Restituisce { domande } oppure { errore }.
function leggiDomandeDalModulo() {
  const riquadri = elDomande.querySelectorAll(".domanda-modulo");
  if (riquadri.length === 0) {
    return { errore: "Aggiungi almeno una domanda." };
  }

  const domande = [];
  for (let n = 0; n < riquadri.length; n++) {
    const riquadro = riquadri[n];
    const testo = riquadro.querySelector(".testo-domanda").value.trim();
    if (!testo) {
      return { errore: "Scrivi il testo della domanda " + (n + 1) + "." };
    }

    const opzioni = [];
    let corretta = -1;
    riquadro.querySelectorAll(".riga-opzione").forEach(function (riga) {
      const valore = riga.querySelector(".testo-opzione").value.trim();
      if (!valore) {
        return; // le risposte vuote vengono ignorate
      }
      if (riga.querySelector("input[type=radio]").checked) {
        corretta = opzioni.length;
      }
      opzioni.push(valore);
    });

    if (opzioni.length < 2) {
      return { errore: "La domanda " + (n + 1) + " deve avere almeno 2 risposte." };
    }
    if (corretta === -1) {
      return { errore: "Seleziona la risposta corretta della domanda " + (n + 1) + "." };
    }
    domande.push({ testo: testo, opzioni: opzioni, corretta: corretta });
  }
  return { domande: domande };
}

function apriModulo() {
  elModulo.reset();
  elDomande.innerHTML = "";
  elErroreTest.hidden = true;
  elSezioneCrea.hidden = false;
  aggiungiDomanda();
  document.getElementById("test-titolo").focus();
}

function chiudiModulo() {
  elSezioneCrea.hidden = true;
}

elModulo.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const titolo = document.getElementById("test-titolo").value.trim();
  const descrizione = document.getElementById("test-descrizione").value.trim();
  const risultato = leggiDomandeDalModulo();

  let errore = null;
  if (!titolo) {
    errore = "Scrivi il titolo del test.";
  } else if (risultato.errore) {
    errore = risultato.errore;
  }
  if (errore) {
    elErroreTest.textContent = errore;
    elErroreTest.hidden = false;
    return;
  }

  creaTest(titolo, descrizione, risultato.domande);
  chiudiModulo();
  mostraElencoTest();
});

document.getElementById("bottone-nuovo-test").addEventListener("click", apriModulo);
document.getElementById("bottone-aggiungi-domanda").addEventListener("click", aggiungiDomanda);
document.getElementById("bottone-annulla").addEventListener("click", chiudiModulo);

// Avvio: solo i docenti possono usare questa pagina
if (soloDocenti()) {
  mostraElencoTest();
}
