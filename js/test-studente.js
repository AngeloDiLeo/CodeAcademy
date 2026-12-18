// =====================================================
// Pagina del test: si apre dal link che il docente invia
// agli studenti (test.html?codice=XXXXXX).
// =====================================================

const codiceTest = new URLSearchParams(window.location.search).get("codice");
const testAperto = trovaTest(codiceTest);

const elTitoloTest = document.getElementById("titolo-test");
const elInfoTest = document.getElementById("info-test");
const elDescrizioneTest = document.getElementById("descrizione-test");
const elDomandeTest = document.getElementById("domande-test");
const elModuloRisposte = document.getElementById("modulo-risposte");
const elEsitoTest = document.getElementById("esito-test");
const elErroreInvio = document.getElementById("errore-invio");

// Il docente che apre il proprio test vede solo l'anteprima
const eAutore = testAperto !== null &&
  testAperto.docente.toLowerCase() === (utenteCorrente() || "").toLowerCase();

// Crea le domande con le risposte da scegliere
function mostraDomande() {
  elDomandeTest.innerHTML = "";
  testAperto.domande.forEach(function (domanda, n) {
    const riquadro = document.createElement("fieldset");
    riquadro.className = "blocco domanda-test";

    const titolo = document.createElement("h2");
    const numero = document.createElement("span");
    numero.className = "numero";
    numero.textContent = (n + 1) + ". ";
    titolo.appendChild(numero);
    titolo.appendChild(document.createTextNode(domanda.testo));
    riquadro.appendChild(titolo);

    domanda.opzioni.forEach(function (opzione, i) {
      const etichetta = document.createElement("label");
      etichetta.className = "risposta-test";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "domanda-" + n;
      radio.value = i;
      radio.disabled = eAutore;
      const testo = document.createElement("span");
      testo.textContent = opzione;
      etichetta.appendChild(radio);
      etichetta.appendChild(testo);
      riquadro.appendChild(etichetta);
    });

    elDomandeTest.appendChild(riquadro);
  });
}

// Mostra il punteggio al posto delle domande
function mostraEsito(invio) {
  elModuloRisposte.hidden = true;
  elEsitoTest.hidden = false;
  elEsitoTest.innerHTML =
    '<div class="icona-risultato">&#128232;</div>' +
    "<h2>Risposte inviate!</h2>" +
    '<p class="punteggio">' + invio.punteggio + " / " + invio.totale + " risposte corrette</p>" +
    "<p>Inviato il " + formattaData(invio.inviatoIl) + ". Il docente vedrà le tue risposte e il suo feedback comparirà in \"I miei test\".</p>" +
    '<div class="azioni-risultato"><a class="bottone" href="miei-test.html">I miei test</a>' +
    '<a class="bottone secondario" href="index.html">Torna alle lezioni</a></div>';
}

// Legge le risposte scelte: un indice per domanda (null se manca)
function leggiRisposte() {
  return testAperto.domande.map(function (domanda, n) {
    const scelta = elModuloRisposte.querySelector('input[name="domanda-' + n + '"]:checked');
    return scelta ? Number(scelta.value) : null;
  });
}

elModuloRisposte.addEventListener("submit", function (evento) {
  evento.preventDefault();
  if (eAutore) {
    return;
  }
  const risposte = leggiRisposte();
  const mancanti = risposte.filter(function (r) { return r === null; }).length;
  if (mancanti > 0) {
    elErroreInvio.textContent = "Rispondi a tutte le domande prima di inviare (" +
      (mancanti === 1 ? "ne manca 1" : "ne mancano " + mancanti) + ").";
    elErroreInvio.hidden = false;
    return;
  }
  if (!confirm("Inviare le risposte? Dopo l'invio non potrai più modificarle.")) {
    return;
  }
  mostraEsito(registraInvio(testAperto, risposte));
  window.scrollTo(0, 0);
});

// Avvio della pagina
if (!testAperto) {
  elTitoloTest.textContent = "Test non trovato";
  elInfoTest.innerHTML = 'Il link non è valido oppure il test è stato eliminato. <a href="index.html">Torna alle lezioni</a>.';
  elModuloRisposte.hidden = true;
} else {
  document.title = testAperto.titolo + " - CodeAcademy";
  elTitoloTest.textContent = testAperto.titolo;
  elInfoTest.textContent = "Test del docente " + testAperto.docente + " · " +
    testAperto.domande.length + (testAperto.domande.length === 1 ? " domanda" : " domande");
  elDescrizioneTest.textContent = testAperto.descrizione;

  const giaInviato = invioDelloStudente(testAperto.codice, utenteCorrente());
  if (eAutore) {
    elDescrizioneTest.insertAdjacentHTML("afterend",
      '<p class="anteprima-test">Anteprima: questo è il tuo test, così lo vedranno gli studenti.</p>');
    document.getElementById("azioni-invio").hidden = true;
    mostraDomande();
  } else if (giaInviato) {
    // Ogni studente può inviare il test una sola volta
    mostraEsito(giaInviato);
  } else {
    mostraDomande();
  }
}
