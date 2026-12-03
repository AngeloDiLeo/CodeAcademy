// =====================================================
// Pagina lezione: mostra un blocco alla volta e
// permette di andare avanti e indietro.
// =====================================================

// Legge l'id della lezione dall'indirizzo (es. lezione.html?id=2)
const parametri = new URLSearchParams(window.location.search);
const idLezione = Number(parametri.get("id"));
const lezione = trovaLezione(idLezione);

let bloccoCorrente = 0;
let lezioneAperta = false; // diventa true solo se la lezione si può mostrare

const elTitolo = document.getElementById("titolo-lezione");
const elBlocco = document.getElementById("blocco");
const elPallini = document.getElementById("pallini");
const elRiempimento = document.getElementById("avanzamento-riempimento");
const elAvanzamentoTesto = document.getElementById("avanzamento-testo");
const bottoneIndietro = document.getElementById("bottone-indietro");
const bottoneAvanti = document.getElementById("bottone-avanti");

// Crea l'HTML di un singolo blocco
function disegnaBlocco(blocco) {
  elBlocco.innerHTML = "";
  elBlocco.className = "blocco blocco-" + blocco.tipo;

  const titolo = document.createElement("h2");
  titolo.textContent = blocco.titolo;
  elBlocco.appendChild(titolo);

  const testo = document.createElement("p");
  testo.textContent = blocco.contenuto;
  elBlocco.appendChild(testo);

  // I blocchi di tipo "codice" hanno anche un esempio
  if (blocco.tipo === "codice") {
    const pre = document.createElement("pre");
    const code = document.createElement("code");
    code.textContent = blocco.codice; // textContent evita problemi con < > e virgolette
    pre.appendChild(code);
    elBlocco.appendChild(pre);
  }
}

// Crea i pallini, uno per blocco
function disegnaPallini() {
  elPallini.innerHTML = "";
  lezione.blocchi.forEach(function (blocco, indice) {
    const pallino = document.createElement("button");
    pallino.className = "pallino";
    pallino.title = "Blocco " + (indice + 1) + ": " + blocco.titolo;
    if (indice === bloccoCorrente) {
      pallino.classList.add("attivo");
    } else if (indice < bloccoCorrente) {
      pallino.classList.add("visto");
    }
    pallino.addEventListener("click", function () {
      vaiAlBlocco(indice);
    });
    elPallini.appendChild(pallino);
  });
}

function aggiornaAvanzamento() {
  const totale = lezione.blocchi.length;
  const percentuale = ((bloccoCorrente + 1) / totale) * 100;
  elRiempimento.style.width = percentuale + "%";
  elAvanzamentoTesto.textContent = "Blocco " + (bloccoCorrente + 1) + " di " + totale;
}

function aggiornaBottoni() {
  const ultimo = bloccoCorrente === lezione.blocchi.length - 1;
  bottoneIndietro.disabled = bloccoCorrente === 0;
  bottoneAvanti.textContent = ultimo ? "Vai al quiz" : "Avanti";
}

// Quando l'utente arriva all'ultimo blocco la lezione risulta letta
function segnaLezioneLetta() {
  const progressi = caricaProgressi();
  const premi = [];
  if (!isLezioneLetta(progressi, lezione.id)) {
    progressi.lezioniLette.push(lezione.id);
    premi.push(aggiungiXp(progressi, XP_LETTURA_LEZIONE, "Lezione letta"));
  }
  const premioStreak = registraAttivita(progressi); // conta per la streak di oggi
  if (premioStreak) {
    premi.push(premioStreak);
  }
  const nuoviBadge = controllaBadge(progressi);
  salvaProgressi(progressi);
  notificaRicompense(premi, nuoviBadge);
  aggiornaContatori();
}

function vaiAlBlocco(indice) {
  bloccoCorrente = indice;
  disegnaBlocco(lezione.blocchi[bloccoCorrente]);
  disegnaPallini();
  aggiornaAvanzamento();
  aggiornaBottoni();
  if (bloccoCorrente === lezione.blocchi.length - 1) {
    segnaLezioneLetta();
  }
}

bottoneIndietro.addEventListener("click", function () {
  if (bloccoCorrente > 0) {
    vaiAlBlocco(bloccoCorrente - 1);
  }
});

bottoneAvanti.addEventListener("click", function () {
  if (bloccoCorrente < lezione.blocchi.length - 1) {
    vaiAlBlocco(bloccoCorrente + 1);
  } else {
    window.location.href = "quiz.html?id=" + lezione.id;
  }
});

// Frecce della tastiera per spostarsi tra i blocchi
document.addEventListener("keydown", function (evento) {
  if (!lezioneAperta) {
    return; // pagina di errore: niente da sfogliare
  }
  if (evento.key === "ArrowRight" && bloccoCorrente < lezione.blocchi.length - 1) {
    vaiAlBlocco(bloccoCorrente + 1);
  } else if (evento.key === "ArrowLeft" && bloccoCorrente > 0) {
    vaiAlBlocco(bloccoCorrente - 1);
  }
});

// Mostra un messaggio al posto della lezione
function mostraErrore(titolo, messaggio) {
  elTitolo.textContent = titolo;
  elBlocco.innerHTML = "<p>" + messaggio + ' <a href="index.html">Torna al percorso</a>.</p>';
  document.querySelector(".navigazione").hidden = true;
  document.querySelector(".avanzamento").hidden = true;
}

// Avvio della pagina
if (!lezione) {
  mostraErrore("Lezione non trovata", "Questa lezione non esiste.");
} else if (!isLezioneSbloccata(caricaProgressi(), LEZIONI.indexOf(lezione))) {
  mostraErrore("Lezione bloccata", "Supera il quiz della lezione precedente per sbloccarla.");
} else {
  elTitolo.textContent = lezione.titolo;
  document.title = lezione.titolo + " - CodeAcademy";
  lezioneAperta = true;
  vaiAlBlocco(0);
}
