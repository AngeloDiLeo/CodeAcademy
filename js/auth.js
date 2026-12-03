// =====================================================
// Autenticazione: registrazione, accesso e uscita.
// Per ora gli utenti sono salvati nel browser (localStorage).
// Quando ci sarà il backend di Marco basterà sostituire
// registraUtente() e accedi() con chiamate al server.
//
// La password NON viene mai salvata in chiaro (RNF-03):
// si salva solo il suo "hash" SHA-256 calcolato insieme a
// un "sale" casuale diverso per ogni utente.
// =====================================================

const CHIAVE_UTENTI = "codeacademy_utenti";
const CHIAVE_SESSIONE = "codeacademy_sessione";

// ----- Lettura e scrittura dell'elenco utenti -----

function leggiUtenti() {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE_UTENTI)) || {};
  } catch (errore) {
    return {};
  }
}

function salvaUtenti(utenti) {
  localStorage.setItem(CHIAVE_UTENTI, JSON.stringify(utenti));
}

// ----- Cifratura della password -----

// Trasforma una sequenza di byte in testo esadecimale
function inEsadecimale(byte) {
  return Array.from(new Uint8Array(byte))
    .map(function (b) { return b.toString(16).padStart(2, "0"); })
    .join("");
}

// Sale casuale: rende diverso l'hash anche di due password uguali
function generaSale() {
  return inEsadecimale(crypto.getRandomValues(new Uint8Array(16)));
}

// Calcola l'hash SHA-256 di sale + password.
// È "async" perché il browser lo calcola in modo asincrono.
async function calcolaHash(password, sale) {
  const dati = new TextEncoder().encode(sale + password);
  const risultato = await crypto.subtle.digest("SHA-256", dati);
  return inEsadecimale(risultato);
}

// ----- Controlli sui dati inseriti -----

function controllaNomeUtente(nome) {
  if (!/^[A-Za-z0-9_]{3,20}$/.test(nome)) {
    return "Il nome utente deve avere da 3 a 20 caratteri: lettere, numeri o trattino basso.";
  }
  return null;
}

function controllaPassword(password) {
  if (password.length < 6) {
    return "La password deve avere almeno 6 caratteri.";
  }
  return null;
}

// ----- Registrazione e accesso -----
// Entrambe restituiscono { ok: true } oppure { ok: false, errore: "..." }

// I due tipi di utente (RF-02): il docente può fare tutto quello che fa
// lo studente e in più creare test e vedere le risposte dei ragazzi.
const RUOLI = ["studente", "docente"];

async function registraUtente(nome, password, ruolo) {
  const erroreNome = controllaNomeUtente(nome);
  if (erroreNome) {
    return { ok: false, errore: erroreNome };
  }
  const errorePassword = controllaPassword(password);
  if (errorePassword) {
    return { ok: false, errore: errorePassword };
  }
  if (!RUOLI.includes(ruolo)) {
    return { ok: false, errore: "Scegli se sei uno studente o un docente." };
  }

  const utenti = leggiUtenti();
  const chiave = nome.toLowerCase(); // "Mario" e "mario" sono lo stesso utente
  if (utenti[chiave]) {
    return { ok: false, errore: "Questo nome utente è già in uso." };
  }

  const sale = generaSale();
  utenti[chiave] = {
    nome: nome,
    sale: sale,
    hashPassword: await calcolaHash(password, sale),
    ruolo: ruolo,
    registratoIl: new Date().toISOString()
  };
  salvaUtenti(utenti);
  iniziaSessione(nome);
  return { ok: true };
}

async function accedi(nome, password) {
  const utente = leggiUtenti()[nome.toLowerCase()];
  // Messaggio uguale nei due casi, così non si scopre quali nomi esistono
  const erroreGenerico = { ok: false, errore: "Nome utente o password non corretti." };

  if (!utente) {
    return erroreGenerico;
  }
  const hash = await calcolaHash(password, utente.sale);
  if (hash !== utente.hashPassword) {
    return erroreGenerico;
  }
  iniziaSessione(utente.nome);
  return { ok: true };
}

// ----- Sessione: chi è collegato in questo momento -----

function iniziaSessione(nome) {
  localStorage.setItem(CHIAVE_SESSIONE, nome);
}

function utenteCorrente() {
  return localStorage.getItem(CHIAVE_SESSIONE);
}

// Ruolo dell'utente collegato: "studente" oppure "docente"
function ruoloCorrente() {
  const nome = utenteCorrente();
  const utente = nome ? leggiUtenti()[nome.toLowerCase()] : null;
  return utente && utente.ruolo === "docente" ? "docente" : "studente";
}

function isDocente() {
  return ruoloCorrente() === "docente";
}

function esci() {
  localStorage.removeItem(CHIAVE_SESSIONE);
  window.location.href = "login.html";
}
