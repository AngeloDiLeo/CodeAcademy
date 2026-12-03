// =====================================================
// Pagina di login: gestisce i due moduli
// "Accedi" e "Registrati".
// =====================================================

// Pagina da aprire dopo l'accesso: quella indicata in ?ritorno=
// (es. il link di un test) oppure le lezioni.
// Si accettano solo pagine del sito, mai indirizzi esterni.
function paginaDopoAccesso() {
  const ritorno = new URLSearchParams(window.location.search).get("ritorno");
  if (ritorno && /^[a-z-]+\.html(\?[A-Za-z0-9=&_-]*)?$/.test(ritorno)) {
    return ritorno;
  }
  return "index.html";
}

// Se l'utente è già collegato va direttamente alla pagina giusta
if (utenteCorrente()) {
  window.location.replace(paginaDopoAccesso());
}

// Chi arriva dal link di un test vede un messaggio di spiegazione
if (paginaDopoAccesso().startsWith("test.html")) {
  const avviso = document.getElementById("avviso-accesso");
  avviso.textContent = "Accedi o registrati per svolgere il test che ti è stato inviato.";
  avviso.hidden = false;
}

const schedaLogin = document.getElementById("scheda-login");
const schedaRegistrazione = document.getElementById("scheda-registrazione");
const moduloLogin = document.getElementById("modulo-login");
const moduloRegistrazione = document.getElementById("modulo-registrazione");

// Mostra uno dei due moduli e nasconde l'altro
function mostraModulo(qualeModulo) {
  const login = qualeModulo === "login";
  moduloLogin.hidden = !login;
  moduloRegistrazione.hidden = login;
  schedaLogin.classList.toggle("attiva", login);
  schedaRegistrazione.classList.toggle("attiva", !login);
}

schedaLogin.addEventListener("click", function () { mostraModulo("login"); });
schedaRegistrazione.addEventListener("click", function () { mostraModulo("registrazione"); });

function mostraErrore(idElemento, testo) {
  const elemento = document.getElementById(idElemento);
  elemento.textContent = testo;
  elemento.hidden = false;
}

// ----- Accesso -----
moduloLogin.addEventListener("submit", async function (evento) {
  evento.preventDefault(); // evita che la pagina si ricarichi
  const nome = document.getElementById("login-utente").value.trim();
  const password = document.getElementById("login-password").value;

  const risultato = await accedi(nome, password);
  if (risultato.ok) {
    window.location.href = paginaDopoAccesso();
  } else {
    mostraErrore("errore-login", risultato.errore);
  }
});

// ----- Registrazione -----
moduloRegistrazione.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const nome = document.getElementById("reg-utente").value.trim();
  const password = document.getElementById("reg-password").value;
  const conferma = document.getElementById("reg-conferma").value;

  if (password !== conferma) {
    mostraErrore("errore-registrazione", "Le due password non coincidono.");
    return;
  }

  const ruolo = document.querySelector('input[name="ruolo"]:checked').value;
  const risultato = await registraUtente(nome, password, ruolo);
  if (risultato.ok) {
    window.location.href = paginaDopoAccesso();
  } else {
    mostraErrore("errore-registrazione", risultato.errore);
  }
});
