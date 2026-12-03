// =====================================================
// Quiz: una domanda alla volta con feedback immediato.
// =====================================================

const parametriQuiz = new URLSearchParams(window.location.search);
const lezioneQuiz = trovaLezione(Number(parametriQuiz.get("id")));

let domandaCorrente = 0;
let rispostaScelta = null;   // indice dell'opzione selezionata
let risposteGiuste = 0;
let verificata = false;      // true dopo aver premuto "Verifica"

const elTitoloQuiz = document.getElementById("titolo-quiz");
const elTestoDomanda = document.getElementById("testo-domanda");
const elOpzioni = document.getElementById("opzioni");
const elFeedback = document.getElementById("feedback");
const elSchedaDomanda = document.getElementById("scheda-domanda");
const elSchedaRisultato = document.getElementById("scheda-risultato");
const elRiempimentoQuiz = document.getElementById("avanzamento-riempimento");
const elAvanzamentoQuiz = document.getElementById("avanzamento-testo");
const bottoneVerifica = document.getElementById("bottone-verifica");

function mostraDomanda() {
  const domanda = lezioneQuiz.quiz[domandaCorrente];
  const totale = lezioneQuiz.quiz.length;

  rispostaScelta = null;
  verificata = false;

  elTestoDomanda.textContent = domanda.domanda;
  elFeedback.hidden = true;
  bottoneVerifica.disabled = true;
  bottoneVerifica.textContent = "Verifica";

  elRiempimentoQuiz.style.width = (domandaCorrente / totale) * 100 + "%";
  elAvanzamentoQuiz.textContent = "Domanda " + (domandaCorrente + 1) + " di " + totale;

  // Un bottone per ogni opzione di risposta
  elOpzioni.innerHTML = "";
  domanda.opzioni.forEach(function (opzione, indice) {
    const bottone = document.createElement("button");
    bottone.className = "opzione";
    bottone.textContent = opzione;
    bottone.addEventListener("click", function () {
      scegliOpzione(indice);
    });
    elOpzioni.appendChild(bottone);
  });
}

function scegliOpzione(indice) {
  if (verificata) {
    return; // dopo la verifica non si può più cambiare risposta
  }
  rispostaScelta = indice;
  const bottoni = elOpzioni.querySelectorAll(".opzione");
  bottoni.forEach(function (bottone, i) {
    bottone.classList.toggle("selezionata", i === indice);
  });
  bottoneVerifica.disabled = false;
}

function verificaRisposta() {
  const domanda = lezioneQuiz.quiz[domandaCorrente];
  const giusta = rispostaScelta === domanda.corretta;
  verificata = true;

  if (giusta) {
    risposteGiuste++;
  }

  // Colora la risposta giusta in verde e quella sbagliata in rosso
  const bottoni = elOpzioni.querySelectorAll(".opzione");
  bottoni.forEach(function (bottone, i) {
    bottone.disabled = true;
    if (i === domanda.corretta) {
      bottone.classList.add("giusta");
    } else if (i === rispostaScelta) {
      bottone.classList.add("sbagliata");
    }
  });

  elFeedback.hidden = false;
  elFeedback.className = "feedback " + (giusta ? "positivo" : "negativo");
  elFeedback.textContent = (giusta ? "Esatto! " : "Sbagliato. ") + domanda.spiegazione;

  const ultima = domandaCorrente === lezioneQuiz.quiz.length - 1;
  bottoneVerifica.textContent = ultima ? "Vedi risultato" : "Prossima domanda";
}

bottoneVerifica.addEventListener("click", function () {
  if (!verificata) {
    verificaRisposta();
  } else if (domandaCorrente < lezioneQuiz.quiz.length - 1) {
    domandaCorrente++;
    mostraDomanda();
  } else {
    mostraRisultato();
  }
});

// Percentuale minima di risposte giuste per superare il quiz
const SOGLIA_SUPERAMENTO = 0.6;

// Salva il punteggio se è il migliore ottenuto finora e assegna gli XP.
// Gli XP si prendono una volta sola: la prima volta che si supera il quiz
// e la prima volta che lo si completa senza errori.
// Restituisce gli XP ottenuti (premi) e i badge appena sbloccati.
function salvaRisultatoQuiz(punteggio) {
  const progressi = caricaProgressi();
  const totale = lezioneQuiz.quiz.length;
  const migliorePrima = progressi.quizSuperati[lezioneQuiz.id];
  const premi = [];

  if (migliorePrima === undefined) {
    premi.push(aggiungiXp(progressi, lezioneQuiz.xp, "Quiz superato"));
  }
  if (punteggio === totale && migliorePrima !== totale) {
    premi.push(aggiungiXp(progressi, XP_QUIZ_PERFETTO, "Quiz perfetto"));
  }

  const premioStreak = registraAttivita(progressi);
  if (premioStreak) {
    premi.push(premioStreak);
  }

  progressi.quizSuperati[lezioneQuiz.id] = Math.max(migliorePrima || 0, punteggio);
  const nuoviBadge = controllaBadge(progressi);
  salvaProgressi(progressi);
  return { premi: premi, badge: nuoviBadge };
}

function mostraRisultato() {
  const totale = lezioneQuiz.quiz.length;
  const superato = risposteGiuste / totale >= SOGLIA_SUPERAMENTO;

  elSchedaDomanda.hidden = true;
  elSchedaRisultato.hidden = false;
  elRiempimentoQuiz.style.width = "100%";
  elAvanzamentoQuiz.textContent = "Quiz terminato";

  let ricompense = { premi: [], badge: [] };
  if (superato) {
    ricompense = salvaRisultatoQuiz(risposteGiuste);
  }

  // Cerca la lezione successiva per il bottone "Prossima lezione"
  const indice = LEZIONI.indexOf(lezioneQuiz);
  const prossima = LEZIONI[indice + 1];

  let html =
    '<div class="icona-risultato">' + (superato ? "&#127881;" : "&#128170;") + "</div>" +
    "<h2>" + (superato ? "Quiz superato!" : "Quiz non superato") + "</h2>" +
    '<p class="punteggio">' + risposteGiuste + " / " + totale + " risposte corrette</p>";

  // Riepilogo degli XP guadagnati con questo quiz
  ricompense.premi.forEach(function (premio) {
    html += '<p class="premio">+' + premio.xp + " XP &middot; " + premio.motivo + "</p>";
    if (premio.nuovoLivello) {
      html += '<p class="premio livello">Nuovo livello: ' + premio.nuovoLivello.nome + "!</p>";
    }
  });

  // Badge sbloccati con questo quiz
  ricompense.badge.forEach(function (badge) {
    html += '<p class="premio badge-nuovo">' + badge.icona + " Nuovo badge: " + badge.nome + "</p>";
  });

  if (!superato) {
    html += "<p>Ti servono almeno " + Math.ceil(totale * SOGLIA_SUPERAMENTO) +
      " risposte giuste. Ripassa la lezione e riprova!</p>";
  }

  html += '<div class="azioni-risultato">';
  html += '<a class="bottone secondario" href="quiz.html?id=' + lezioneQuiz.id + '">Riprova</a>';
  if (superato && prossima) {
    html += '<a class="bottone" href="lezione.html?id=' + prossima.id + '">Prossima lezione</a>';
  } else if (!superato) {
    html += '<a class="bottone" href="lezione.html?id=' + lezioneQuiz.id + '">Ripassa la lezione</a>';
  }
  html += '<a class="bottone secondario" href="index.html">Torna al percorso</a>';
  html += "</div>";

  elSchedaRisultato.innerHTML = html;
  aggiornaContatori();
}

// Avvio della pagina
function mostraErroreQuiz(titolo, messaggio) {
  elTitoloQuiz.textContent = titolo;
  elSchedaDomanda.innerHTML = "<p>" + messaggio + ' <a href="index.html">Torna al percorso</a>.</p>';
  document.querySelector(".avanzamento").hidden = true;
}

if (!lezioneQuiz) {
  mostraErroreQuiz("Quiz non trovato", "Questo quiz non esiste.");
} else if (!isLezioneSbloccata(caricaProgressi(), LEZIONI.indexOf(lezioneQuiz))) {
  mostraErroreQuiz("Quiz bloccato", "Supera prima il quiz della lezione precedente.");
} else {
  elTitoloQuiz.textContent = "Quiz: " + lezioneQuiz.titolo;
  document.title = "Quiz " + lezioneQuiz.titolo + " - CodeAcademy";
  document.getElementById("link-lezione").href = "lezione.html?id=" + lezioneQuiz.id;
  mostraDomanda();
}
