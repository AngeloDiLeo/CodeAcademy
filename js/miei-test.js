// =====================================================
// "I miei test": lo studente vede i test inviati,
// il punteggio e il feedback del docente.
// =====================================================

function elementoTesto(tag, classe, testo) {
  const el = document.createElement(tag);
  if (classe) {
    el.className = classe;
  }
  el.textContent = testo;
  return el;
}

function mostraMieiTest() {
  const elenco = document.getElementById("elenco-miei-test");
  const invii = inviiDelloStudente(utenteCorrente());
  document.getElementById("nessun-test").hidden = invii.length > 0;
  elenco.innerHTML = "";

  invii.forEach(function (invio) {
    const test = trovaTest(invio.codice);
    const scheda = document.createElement("article");
    scheda.className = "blocco scheda-mio-test";

    scheda.appendChild(elementoTesto("h3", null, test ? test.titolo : "Test eliminato dal docente"));
    scheda.appendChild(elementoTesto("p", "dettagli",
      (test ? "Docente: " + test.docente + " · " : "") + "Inviato il " + formattaData(invio.inviatoIl)));
    scheda.appendChild(elementoTesto("p", "punteggio",
      invio.punteggio + " / " + invio.totale + " risposte corrette"));

    if (invio.feedback) {
      const box = document.createElement("div");
      box.className = "box-feedback" + (invio.feedback.letto ? "" : " nuovo");
      box.appendChild(elementoTesto("strong", null,
        (invio.feedback.letto ? "" : "Nuovo! ") + "Feedback del docente (" + formattaData(invio.feedback.data) + ")"));
      box.appendChild(elementoTesto("p", null, invio.feedback.testo));
      scheda.appendChild(box);
    } else {
      scheda.appendChild(elementoTesto("p", "vuoto", "Il docente non ha ancora lasciato un feedback."));
    }
    elenco.appendChild(scheda);
  });

  // Dopo averli mostrati, i feedback risultano letti
  invii.forEach(function (invio) {
    if (invio.feedback && !invio.feedback.letto) {
      segnaFeedbackLetto(invio.id);
    }
  });
}

// I docenti non inviano test: li mandiamo alla loro area
if (utenteCorrente()) {
  if (isDocente()) {
    window.location.replace("docente.html");
  } else {
    mostraMieiTest();
  }
}
