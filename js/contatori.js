// =====================================================
// Contatori nella barra in alto: utente, streak e XP sempre visibili.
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
    '<span class="contatore utente" title="Utente collegato">&#128100; ' + utenteCorrente() +
    (isDocente() ? " &middot; Docente" : "") + "</span>" +
    '<span class="contatore" title="Giorni di studio consecutivi">&#128293; ' + streakAttuale(progressi) + "</span>" +
    '<span class="contatore" title="Livello ' + livello.numero + ": " + livello.nome + '">&#11088; ' + progressi.xp + " XP</span>";
}

aggiornaContatori();

// Bottone "Esci" nel menu
const bottoneEsci = document.getElementById("bottone-esci");
if (bottoneEsci) {
  bottoneEsci.addEventListener("click", function (evento) {
    evento.preventDefault();
    esci();
  });
}
