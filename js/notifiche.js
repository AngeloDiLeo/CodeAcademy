// =====================================================
// Notifiche a comparsa (in basso a destra) che spariscono
// da sole dopo qualche secondo.
// =====================================================

function mostraNotifica(testoHtml, tipo) {
  // Il contenitore viene creato la prima volta che serve
  let contenitore = document.getElementById("notifiche");
  if (!contenitore) {
    contenitore = document.createElement("div");
    contenitore.id = "notifiche";
    contenitore.className = "notifiche";
    document.body.appendChild(contenitore);
  }

  const notifica = document.createElement("div");
  notifica.className = "notifica " + (tipo || "");
  notifica.innerHTML = testoHtml;
  contenitore.appendChild(notifica);

  // Dopo 3,5 secondi parte la dissolvenza, poi viene rimossa
  setTimeout(function () {
    notifica.classList.add("in-uscita");
    setTimeout(function () {
      notifica.remove();
    }, 400);
  }, 3500);
}

// Mostra una notifica per ogni XP, livello e badge ottenuto
function notificaRicompense(premi, badge) {
  premi.forEach(function (premio) {
    mostraNotifica("+" + premio.xp + " XP &middot; " + premio.motivo, "xp");
    if (premio.nuovoLivello) {
      mostraNotifica("Nuovo livello: <strong>" + premio.nuovoLivello.nome + "</strong>", "livello");
    }
  });
  badge.forEach(function (b) {
    mostraNotifica(b.icona + " Nuovo badge: <strong>" + b.nome + "</strong>", "badge");
  });
}
