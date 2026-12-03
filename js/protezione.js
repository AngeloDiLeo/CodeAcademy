// =====================================================
// Protezione delle pagine: chi non ha fatto l'accesso
// viene mandato alla pagina di login.
// Va caricato subito dopo auth.js in ogni pagina riservata.
// =====================================================

if (!utenteCorrente()) {
  // replace: così il tasto "Indietro" non riporta alla pagina protetta
  window.location.replace("login.html");
}
