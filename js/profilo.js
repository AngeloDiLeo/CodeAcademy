// =====================================================
// Profilo: mostra livello, XP, streak e badge.
// =====================================================

function mostraProfilo() {
  const progressi = caricaProgressi();
  const info = avanzamentoLivello(progressi.xp);

  document.getElementById("nome-profilo").textContent = utenteCorrente();
  document.getElementById("ruolo-profilo").textContent = isDocente()
    ? "Account docente: puoi seguire le lezioni e in più creare test per i tuoi studenti."
    : "Account studente";

  // Livello
  document.getElementById("livello-numero").textContent = info.attuale.numero;
  document.getElementById("livello-nome").textContent = info.attuale.nome;
  document.getElementById("livello-riempimento").style.width = info.percentuale + "%";
  document.getElementById("livello-testo").textContent = info.prossimo
    ? "Ancora " + info.mancanti + " XP per diventare " + info.prossimo.nome
    : "Hai raggiunto il livello massimo!";

  // Statistiche
  const quizFatti = Object.keys(progressi.quizSuperati).length;
  document.getElementById("stat-xp").textContent = progressi.xp;
  document.getElementById("stat-streak").textContent = streakAttuale(progressi);
  document.getElementById("stat-record").textContent = progressi.recordStreak;
  document.getElementById("stat-lezioni").textContent = quizFatti + " / " + LEZIONI.length;

  // Badge: quelli non ancora conquistati appaiono in grigio
  const griglia = document.getElementById("elenco-badge");
  griglia.innerHTML = "";
  BADGE.forEach(function (badge) {
    const preso = progressi.badge.includes(badge.id);
    const scheda = document.createElement("div");
    scheda.className = "badge" + (preso ? " preso" : "");
    scheda.innerHTML =
      '<div class="badge-icona">' + badge.icona + "</div>" +
      "<strong>" + badge.nome + "</strong>" +
      "<span>" + badge.descrizione + "</span>";
    griglia.appendChild(scheda);
  });
}

// Utile durante i test: cancella tutti i progressi
document.getElementById("bottone-azzera").addEventListener("click", function () {
  if (confirm("Vuoi davvero cancellare tutti i progressi?")) {
    salvaProgressi(progressiIniziali());
    mostraProfilo();
    aggiornaContatori();
  }
});

mostraProfilo();
