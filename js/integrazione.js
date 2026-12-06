// =====================================================
// Collegamento con la parte di Angelo (login, progressi, XP).
// L'editor usa queste funzioni solo se i file di Angelo
// sono caricati nella pagina: altrimenti funziona da solo
// con un utente "ospite" e senza punti esperienza.
// =====================================================

const XP_ESERCIZIO_PREDEFINITI = 10; // se l'esercizio non indica i suoi XP

// Nome dell'utente collegato (oppure "ospite")
function nomeUtenteEditor() {
  if (typeof utenteCorrente === "function" && utenteCorrente()) {
    return utenteCorrente();
  }
  return "ospite";
}

// Assegna gli XP per un esercizio risolto per la prima volta.
// Usa le regole di gamification.js, così XP, livelli, streak
// e badge restano gestiti in un solo posto.
function premiaEsercizio(esercizio) {
  const gamificationPresente =
    typeof caricaProgressi === "function" &&
    typeof salvaProgressi === "function" &&
    typeof aggiungiXp === "function";
  if (!gamificationPresente) {
    return;
  }

  const progressi = caricaProgressi();
  if (!Array.isArray(progressi.eserciziRisolti)) {
    progressi.eserciziRisolti = []; // campo nuovo, aggiunto dall'editor
  }
  if (progressi.eserciziRisolti.includes(esercizio.id)) {
    return; // gli XP si prendono una volta sola
  }
  progressi.eserciziRisolti.push(esercizio.id);

  const premi = [aggiungiXp(progressi, esercizio.xp || XP_ESERCIZIO_PREDEFINITI, "Esercizio risolto")];
  if (typeof registraAttivita === "function") {
    const premioStreak = registraAttivita(progressi);
    if (premioStreak) {
      premi.push(premioStreak);
    }
  }
  const nuoviBadge = typeof controllaBadge === "function" ? controllaBadge(progressi) : [];
  salvaProgressi(progressi);

  if (typeof notificaRicompense === "function") {
    notificaRicompense(premi, nuoviBadge);
  }
  if (typeof aggiornaContatori === "function") {
    aggiornaContatori();
  }
}

// Senza il login di Angelo il bottone "Esci" non serve
if (typeof esci !== "function") {
  const bottoneEsciEditor = document.getElementById("bottone-esci");
  if (bottoneEsciEditor) {
    bottoneEsciEditor.hidden = true;
  }
}
