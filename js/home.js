// =====================================================
// Home: crea le schede del percorso delle lezioni.
// =====================================================

function mostraElencoLezioni() {
  const contenitore = document.getElementById("elenco-lezioni");
  const progressi = caricaProgressi();

  contenitore.innerHTML = "";

  LEZIONI.forEach(function (lezione, indice) {
    const sbloccata = isLezioneSbloccata(progressi, indice);
    const completata = isQuizSuperato(progressi, lezione.id);

    // Stato della lezione: bloccata, da fare oppure completata
    let stato = "bloccata";
    let etichetta = "Bloccata";
    if (completata) {
      stato = "completata";
      etichetta = "Completata";
    } else if (sbloccata) {
      stato = "da-fare";
      etichetta = "Da fare";
    }

    const scheda = document.createElement("article");
    scheda.className = "scheda-lezione " + stato;

    scheda.innerHTML =
      '<div class="numero">' + (indice + 1) + "</div>" +
      '<div class="info">' +
      "  <h3>" + lezione.titolo + "</h3>" +
      "  <p>" + lezione.descrizione + "</p>" +
      '  <span class="stato">' + etichetta + "</span>" +
      '  <span class="xp">+' + lezione.xp + " XP</span>" +
      "</div>";

    // Solo le lezioni sbloccate hanno il bottone per entrare
    if (sbloccata) {
      const link = document.createElement("a");
      link.className = "bottone";
      link.href = "lezione.html?id=" + lezione.id;
      link.textContent = completata ? "Ripassa" : "Inizia";
      scheda.appendChild(link);
    }

    contenitore.appendChild(scheda);
  });
}

document.getElementById("nome-benvenuto").textContent = utenteCorrente();
mostraElencoLezioni();
