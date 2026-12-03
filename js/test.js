// =====================================================
// Test dei docenti: salvataggio e lettura.
// Per ora i test restano nel browser (localStorage).
// Quando ci sarà il backend di Marco basterà cambiare
// queste funzioni con chiamate al server: le pagine
// che le usano non dovranno cambiare.
//
// Struttura di un test:
//   { codice, titolo, descrizione, docente, creatoIl,
//     domande: [ { testo, opzioni: ["...", "..."], corretta: 0 } ] }
//
// Struttura di un invio (le risposte di uno studente):
//   { id, codice, studente, risposte: [indici scelti],
//     punteggio, totale, inviatoIl }
// =====================================================

const CHIAVE_TEST = "codeacademy_test";
const CHIAVE_INVII = "codeacademy_invii";

// Lettere e numeri usati per il codice del test (senza 0/O e 1/I per non confondersi)
const CARATTERI_CODICE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function leggiDatiSalvati(chiave, valoreVuoto) {
  try {
    return JSON.parse(localStorage.getItem(chiave)) || valoreVuoto;
  } catch (errore) {
    return valoreVuoto;
  }
}

function leggiTuttiITest() {
  return leggiDatiSalvati(CHIAVE_TEST, {});
}

function salvaTuttiITest(elenco) {
  localStorage.setItem(CHIAVE_TEST, JSON.stringify(elenco));
}

function trovaTest(codice) {
  return leggiTuttiITest()[String(codice || "").toUpperCase()] || null;
}

// Test creati da un docente, dal più recente
function testDelDocente(nome) {
  const tutti = leggiTuttiITest();
  return Object.keys(tutti)
    .map(function (codice) { return tutti[codice]; })
    .filter(function (test) { return test.docente.toLowerCase() === nome.toLowerCase(); })
    .sort(function (a, b) { return b.creatoIl.localeCompare(a.creatoIl); });
}

// Codice casuale di 6 caratteri, diverso da quelli già usati (es. "K7PX2M")
function generaCodiceTest() {
  const esistenti = leggiTuttiITest();
  let codice;
  do {
    codice = "";
    const casuali = crypto.getRandomValues(new Uint8Array(6));
    casuali.forEach(function (n) {
      codice += CARATTERI_CODICE[n % CARATTERI_CODICE.length];
    });
  } while (esistenti[codice]);
  return codice;
}

function creaTest(titolo, descrizione, domande) {
  const test = {
    codice: generaCodiceTest(),
    titolo: titolo,
    descrizione: descrizione,
    docente: utenteCorrente(),
    creatoIl: new Date().toISOString(),
    domande: domande
  };
  const tutti = leggiTuttiITest();
  tutti[test.codice] = test;
  salvaTuttiITest(tutti);
  return test;
}

// Elimina il test e anche le risposte che gli studenti avevano inviato
function eliminaTest(codice) {
  const tutti = leggiTuttiITest();
  delete tutti[codice];
  salvaTuttiITest(tutti);
  salvaInvii(leggiInvii().filter(function (invio) { return invio.codice !== codice; }));
}

// ----- Invii degli studenti -----

function leggiInvii() {
  return leggiDatiSalvati(CHIAVE_INVII, []);
}

function salvaInvii(invii) {
  localStorage.setItem(CHIAVE_INVII, JSON.stringify(invii));
}

function inviiDelTest(codice) {
  return leggiInvii().filter(function (invio) { return invio.codice === codice; });
}

// L'invio di uno studente per un certo test (o null se non l'ha ancora fatto)
function invioDelloStudente(codice, nome) {
  return leggiInvii().find(function (invio) {
    return invio.codice === codice && invio.studente.toLowerCase() === nome.toLowerCase();
  }) || null;
}

// Corregge le risposte e salva l'invio
function registraInvio(test, risposte) {
  let punteggio = 0;
  test.domande.forEach(function (domanda, n) {
    if (risposte[n] === domanda.corretta) {
      punteggio++;
    }
  });

  const invio = {
    id: test.codice + "-" + Date.now(),
    codice: test.codice,
    studente: utenteCorrente(),
    risposte: risposte,
    punteggio: punteggio,
    totale: test.domande.length,
    inviatoIl: new Date().toISOString()
  };
  const invii = leggiInvii();
  invii.push(invio);
  salvaInvii(invii);
  return invio;
}

// Tutti gli invii di uno studente, dal più recente
function inviiDelloStudente(nome) {
  return leggiInvii()
    .filter(function (invio) { return invio.studente.toLowerCase() === nome.toLowerCase(); })
    .sort(function (a, b) { return b.inviatoIl.localeCompare(a.inviatoIl); });
}

// Modifica un invio già salvato (usato per il feedback)
function aggiornaInvio(id, modifica) {
  const invii = leggiInvii();
  const invio = invii.find(function (i) { return i.id === id; });
  if (!invio) {
    return null;
  }
  modifica(invio);
  salvaInvii(invii);
  return invio;
}

// Il docente scrive (o modifica) il feedback per uno studente
function salvaFeedback(id, testo) {
  return aggiornaInvio(id, function (invio) {
    invio.feedback = { testo: testo, data: new Date().toISOString(), letto: false };
  });
}

// Lo studente ha letto il feedback
function segnaFeedbackLetto(id) {
  return aggiornaInvio(id, function (invio) {
    if (invio.feedback) {
      invio.feedback.letto = true;
    }
  });
}

// Quanti feedback lo studente non ha ancora letto
function feedbackDaLeggere(nome) {
  return inviiDelloStudente(nome).filter(function (invio) {
    return invio.feedback && !invio.feedback.letto;
  }).length;
}

// Data leggibile in italiano, es. "17/12/2026 10:30"
function formattaData(testoIso) {
  const data = new Date(testoIso);
  return data.toLocaleDateString("it-IT") + " " +
    data.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}
