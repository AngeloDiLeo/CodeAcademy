// =====================================================
// Collegamento con la parte di Angelo (login).
// Se il login di Angelo è caricato nella pagina, il codice
// salvato dall'editor è separato per ogni utente;
// altrimenti si usa un utente "ospite".
// =====================================================

// Nome dell'utente collegato (oppure "ospite")
function nomeUtenteEditor() {
  if (typeof utenteCorrente === "function" && utenteCorrente()) {
    return utenteCorrente();
  }
  return "ospite";
}
