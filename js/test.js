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
// =====================================================

const CHIAVE_TEST = "codeacademy_test";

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

function eliminaTest(codice) {
  const tutti = leggiTuttiITest();
  delete tutti[codice];
  salvaTuttiITest(tutti);
}

// Data leggibile in italiano, es. "17/12/2026 10:30"
function formattaData(testoIso) {
  const data = new Date(testoIso);
  return data.toLocaleDateString("it-IT") + " " +
    data.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}
