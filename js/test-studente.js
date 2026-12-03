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

  if (eAutore) {
    elDescrizioneTest.insertAdjacentHTML("afterend",
      '<p class="anteprima-test">Anteprima: questo è il tuo test, così lo vedranno gli studenti.</p>');
  }
  mostraDomande();
}
