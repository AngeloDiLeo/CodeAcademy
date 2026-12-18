// =====================================================
// Salvataggio dei progressi dell'utente.
// Per ora i dati restano nel browser (localStorage).
// Quando ci sarà il backend basterà cambiare solo
// queste due funzioni: caricaProgressi() e salvaProgressi().
// =====================================================

// Ogni utente ha i suoi progressi, salvati con una chiave diversa
// (es. "codeacademy_progressi_mario").
function chiaveProgressi() {
  const nome = utenteCorrente() || "ospite";
  return "codeacademy_progressi_" + nome.toLowerCase();
}

// Progressi di un utente nuovo
function progressiIniziali() {
  return {
    lezioniLette: [],   // id delle lezioni lette fino all'ultimo blocco
    quizSuperati: {},   // id lezione -> miglior punteggio (es. { 1: 2 })
    xp: 0,              // punti esperienza totali
    streak: 0,          // giorni consecutivi di studio
    recordStreak: 0,    // streak più lunga di sempre
    ultimoGiornoAttivo: null, // data "AAAA-MM-GG" dell'ultima attività
    badge: []           // id dei badge conquistati
  };
}

function caricaProgressi() {
  const iniziali = progressiIniziali();
  try {
    const testo = localStorage.getItem(chiaveProgressi());
    if (testo) {
      // Uniamo i dati salvati con quelli iniziali, così
      // se in futuro aggiungiamo un campo nuovo non manca mai.
      return Object.assign(iniziali, JSON.parse(testo));
    }
  } catch (errore) {
    console.warn("Impossibile leggere i progressi:", errore);
  }
  return iniziali;
}

function salvaProgressi(progressi) {
  try {
    localStorage.setItem(chiaveProgressi(), JSON.stringify(progressi));
  } catch (errore) {
    console.warn("Impossibile salvare i progressi:", errore);
  }
}

// ----- Funzioni di comodo sullo stato delle lezioni -----

function isLezioneLetta(progressi, idLezione) {
  return progressi.lezioniLette.includes(idLezione);
}

function isQuizSuperato(progressi, idLezione) {
  return progressi.quizSuperati[idLezione] !== undefined;
}

// Una lezione è sbloccata se è la prima oppure se il quiz
// della lezione precedente è stato superato.
function isLezioneSbloccata(progressi, indice) {
  if (indice === 0) {
    return true;
  }
  const precedente = LEZIONI[indice - 1];
  return isQuizSuperato(progressi, precedente.id);
}
