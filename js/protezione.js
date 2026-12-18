// =====================================================
// Protezione delle pagine: chi non ha fatto l'accesso
// viene mandato alla pagina di login.
// Va caricato subito dopo auth.js in ogni pagina riservata.
// =====================================================

if (!utenteCorrente()) {
  // Dopo l'accesso si torna alla pagina richiesta (es. il link di un test).
  // replace: così il tasto "Indietro" non riporta alla pagina protetta.
  const paginaRichiesta = window.location.pathname.split("/").pop() + window.location.search;
  window.location.replace("login.html?ritorno=" + encodeURIComponent(paginaRichiesta));
} else {
  // Classe "ruolo-studente" o "ruolo-docente" sulla pagina: il CSS la usa
  // per mostrare solo i link e i bottoni adatti a quel tipo di utente
  document.documentElement.classList.add("ruolo-" + ruoloCorrente());
}

// Da chiamare all'inizio delle pagine riservate ai docenti.
// Se l'utente è uno studente mostra un messaggio e restituisce false.
function soloDocenti() {
  if (isDocente()) {
    return true;
  }
  document.querySelector("main").innerHTML =
    '<section class="blocco">' +
    "  <h1>Area riservata ai docenti</h1>" +
    '  <p>Questa pagina è disponibile solo per gli account docente. <a href="index.html">Torna alle lezioni</a>.</p>' +
    "</section>";
  return false;
}
