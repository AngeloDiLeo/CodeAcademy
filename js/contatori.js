// =====================================================
// Contatori nella barra in alto: streak e XP sempre visibili.
// Basta mettere <div id="contatori"></div> nella pagina.
// =====================================================

function aggiornaContatori() {
  const contenitore = document.getElementById("contatori");
  if (!contenitore) {
    return;
  }
  const progressi = caricaProgressi();
  const livello = calcolaLivello(progressi.xp);

  contenitore.innerHTML =
    '<span class="contatore" title="Giorni di studio consecutivi">&#128293; ' + streakAttuale(progressi) + "</span>" +
    '<span class="contatore" title="Livello ' + livello.numero + ": " + livello.nome + '">&#11088; ' + progressi.xp + " XP</span>";
}

aggiornaContatori();
