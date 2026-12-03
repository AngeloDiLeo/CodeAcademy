// =====================================================
// Report del test per il docente: statistiche generali,
// risultati per ogni domanda e risposte di ogni studente.
// =====================================================

const codiceReport = new URLSearchParams(window.location.search).get("codice");
const testReport = trovaTest(codiceReport);
const LETTERE_RISPOSTE = ["A", "B", "C", "D"];

function nuovoElemento(tag, classe, testo) {
  const el = document.createElement(tag);
  if (classe) {
    el.className = classe;
  }
  if (testo !== undefined) {
    el.textContent = testo;
  }
  return el;
}

function percentuale(parte, totale) {
  return totale === 0 ? 0 : Math.round((parte / totale) * 100);
}

// ----- Numeri principali -----
function mostraStatistiche(invii) {
  document.getElementById("stat-invii").textContent = invii.length;
  if (invii.length === 0) {
    return;
  }
  const totaleDomande = testReport.domande.length;
  const somma = invii.reduce(function (s, invio) { return s + invio.punteggio; }, 0);
  const migliore = Math.max.apply(null, invii.map(function (invio) { return invio.punteggio; }));
  const media = somma / invii.length;

  document.getElementById("stat-media").textContent =
    media.toFixed(1).replace(".", ",") + " / " + totaleDomande;
  document.getElementById("stat-percentuale").textContent =
    percentuale(somma, invii.length * totaleDomande) + "%";
  document.getElementById("stat-migliore").textContent = migliore + " / " + totaleDomande;
}

// ----- Per ogni domanda: quanti hanno scelto ogni risposta -----
function mostraRisultatiDomande(invii) {
  const contenitore = document.getElementById("report-domande");
  contenitore.innerHTML = "";

  testReport.domande.forEach(function (domanda, n) {
    const riquadro = nuovoElemento("article", "blocco report-domanda");
    const giuste = invii.filter(function (invio) { return invio.risposte[n] === domanda.corretta; }).length;

    const titolo = nuovoElemento("h3", null, (n + 1) + ". " + domanda.testo);
    riquadro.appendChild(titolo);
    riquadro.appendChild(nuovoElemento("p", "percentuale-giuste",
      percentuale(giuste, invii.length) + "% di risposte giuste (" + giuste + " su " + invii.length + ")"));

    domanda.opzioni.forEach(function (opzione, i) {
      const scelte = invii.filter(function (invio) { return invio.risposte[n] === i; }).length;
      const riga = nuovoElemento("div", "barra-risposta" + (i === domanda.corretta ? " corretta" : ""));
      const etichetta = nuovoElemento("span", "etichetta-risposta",
        LETTERE_RISPOSTE[i] + ") " + opzione + (i === domanda.corretta ? "  ✓" : ""));
      const barra = nuovoElemento("div", "barra-fondo");
      const riempimento = nuovoElemento("div", "barra-riempimento");
      riempimento.style.width = percentuale(scelte, invii.length) + "%";
      barra.appendChild(riempimento);
      riga.appendChild(etichetta);
      riga.appendChild(barra);
      riga.appendChild(nuovoElemento("span", "conteggio", String(scelte)));
      riquadro.appendChild(riga);
    });

    contenitore.appendChild(riquadro);
  });
}

// ----- Elenco degli invii -----
function mostraElencoInvii(invii) {
  const corpo = document.getElementById("righe-invii");
  corpo.innerHTML = "";
  document.getElementById("nessun-invio").hidden = invii.length > 0;
  document.querySelector(".tabella-scorrevole").hidden = invii.length === 0;

  invii
    .slice()
    .sort(function (a, b) { return a.studente.localeCompare(b.studente); })
    .forEach(function (invio) {
      const riga = document.createElement("tr");
      riga.appendChild(nuovoElemento("td", null, invio.studente));
      riga.appendChild(nuovoElemento("td", null, invio.punteggio + " / " + invio.totale));
      riga.appendChild(nuovoElemento("td", null, formattaData(invio.inviatoIl)));
      riga.appendChild(nuovoElemento("td", invio.feedback ? "stato-feedback inviato" : "stato-feedback",
        invio.feedback ? "Inviato" : "Da inviare"));
      const cella = document.createElement("td");
      const bottone = nuovoElemento("button", "bottone secondario piccolo", "Vedi risposte");
      bottone.addEventListener("click", function () { mostraDettaglio(invio); });
      cella.appendChild(bottone);
      riga.appendChild(cella);
      corpo.appendChild(riga);
    });
}

// ----- Risposte di un singolo studente -----
function mostraDettaglio(invio) {
  const dettaglio = document.getElementById("dettaglio-invio");
  dettaglio.innerHTML = "";
  dettaglio.hidden = false;

  dettaglio.appendChild(nuovoElemento("h2", null, "Risposte di " + invio.studente));
  dettaglio.appendChild(nuovoElemento("p", "punteggio",
    invio.punteggio + " / " + invio.totale + " risposte corrette"));

  testReport.domande.forEach(function (domanda, n) {
    const scelta = invio.risposte[n];
    const giusta = scelta === domanda.corretta;
    const riga = nuovoElemento("div", "risposta-studente " + (giusta ? "giusta" : "sbagliata"));
    riga.appendChild(nuovoElemento("strong", null, (giusta ? "✓ " : "✗ ") + (n + 1) + ". " + domanda.testo));
    riga.appendChild(nuovoElemento("p", null, "Risposta data: " + (domanda.opzioni[scelta] || "nessuna")));
    if (!giusta) {
      riga.appendChild(nuovoElemento("p", null, "Risposta corretta: " + domanda.opzioni[domanda.corretta]));
    }
    dettaglio.appendChild(riga);
  });

  dettaglio.appendChild(creaModuloFeedback(invio));
  dettaglio.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ----- Feedback del docente allo studente -----
function creaModuloFeedback(invio) {
  const modulo = nuovoElemento("form", "modulo modulo-feedback");
  const etichetta = nuovoElemento("label", null, "Feedback per " + invio.studente);
  etichetta.htmlFor = "testo-feedback";
  const area = document.createElement("textarea");
  area.id = "testo-feedback";
  area.rows = 4;
  area.maxLength = 1000;
  area.placeholder = "Es. Ottimo lavoro! Ripassa però la differenza tra liste e tuple.";
  area.value = invio.feedback ? invio.feedback.testo : "";
  const errore = nuovoElemento("p", "messaggio-errore");
  errore.hidden = true;
  const conferma = nuovoElemento("p", "conferma-feedback");
  conferma.hidden = !invio.feedback;
  if (invio.feedback) {
    conferma.textContent = "Feedback inviato il " + formattaData(invio.feedback.data) +
      (invio.feedback.letto ? " · letto dallo studente" : " · non ancora letto");
  }
  const bottone = nuovoElemento("button", "bottone", invio.feedback ? "Aggiorna feedback" : "Invia feedback");
  bottone.type = "submit";

  modulo.appendChild(etichetta);
  modulo.appendChild(area);
  modulo.appendChild(errore);
  modulo.appendChild(conferma);
  modulo.appendChild(bottone);

  modulo.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const testo = area.value.trim();
    if (testo.length < 3) {
      errore.textContent = "Scrivi un feedback di almeno 3 caratteri.";
      errore.hidden = false;
      return;
    }
    errore.hidden = true;
    const aggiornato = salvaFeedback(invio.id, testo);
    mostraElencoInvii(inviiDelTest(testReport.codice));
    mostraDettaglio(aggiornato);
  });
  return modulo;
}

function mostraReport() {
  const invii = inviiDelTest(testReport.codice);
  mostraStatistiche(invii);
  mostraRisultatiDomande(invii);
  mostraElencoInvii(invii);
}

// Avvio: solo il docente che ha creato il test può vedere il report
if (soloDocenti()) {
  if (!testReport || testReport.docente.toLowerCase() !== utenteCorrente().toLowerCase()) {
    document.querySelector("main").innerHTML =
      '<section class="blocco"><h1>Report non disponibile</h1>' +
      '<p>Il test non esiste oppure non è stato creato da te. <a href="docente.html">Torna all\'area docente</a>.</p></section>';
  } else {
    document.title = "Report: " + testReport.titolo + " - CodeAcademy";
    document.getElementById("titolo-report").textContent = "Report: " + testReport.titolo;
    mostraReport();
  }
}
