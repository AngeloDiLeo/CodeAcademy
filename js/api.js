// =====================================================
// Client delle API del backend (cartella backend/).
// Tutte le richieste al server passano da chiamaApi().
// =====================================================

// Indirizzo del server. Se il sito è aperto proprio dal server
// (http://localhost:8000) si usa lo stesso indirizzo; altrimenti
// (es. Live Server di VS Code) si chiama il server sulla porta 8000.
// Per la consegna finale basta cambiare questa riga.
const INDIRIZZO_API = window.location.port === "8000" ? "/api" : "http://localhost:8000/api";

const CHIAVE_TOKEN = "codeacademy_token";

function tokenSalvato() {
  return localStorage.getItem(CHIAVE_TOKEN);
}

function salvaToken(token) {
  if (token) {
    localStorage.setItem(CHIAVE_TOKEN, token);
  } else {
    localStorage.removeItem(CHIAVE_TOKEN);
  }
}

// Errore di rete: il server è spento o non raggiungibile
class ServerNonRaggiungibile extends Error {}

// Fa una richiesta al server e restituisce la risposta JSON, sempre
// nella forma { ok: true, ... } oppure { ok: false, errore: "...", stato: 401 }.
// Se il server non risponde lancia ServerNonRaggiungibile.
// opzioni.mantieni: la richiesta continua anche se si cambia pagina.
async function chiamaApi(metodo, percorso, dati, opzioni) {
  const intestazioni = { "Content-Type": "application/json" };
  const token = tokenSalvato();
  if (token) {
    intestazioni.Authorization = "Bearer " + token;
  }

  let risposta;
  try {
    risposta = await fetch(INDIRIZZO_API + percorso, {
      method: metodo,
      headers: intestazioni,
      body: dati === undefined ? undefined : JSON.stringify(dati),
      keepalive: Boolean(opzioni && opzioni.mantieni)
    });
  } catch (errore) {
    throw new ServerNonRaggiungibile("Server non raggiungibile");
  }

  let corpo;
  try {
    corpo = await risposta.json();
  } catch (errore) {
    corpo = { ok: false, errore: "Risposta del server non valida." };
  }
  corpo.stato = risposta.status;
  return corpo;
}
