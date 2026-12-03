// =====================================================
// Pagina di login: gestisce i due moduli
// "Accedi" e "Registrati".
// =====================================================

// Se l'utente è già collegato va direttamente alle lezioni
if (utenteCorrente()) {
  window.location.replace("index.html");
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
    window.location.href = "index.html";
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
    window.location.href = "index.html";
  } else {
    mostraErrore("errore-registrazione", risultato.errore);
  }
});
