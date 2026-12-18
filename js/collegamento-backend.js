// =====================================================
// Collegamento del sito al backend.
//
// Il frontend salva i dati nel browser (localStorage). Questo file
// lo collega al server SENZA cambiare il codice delle altre pagine:
//   1. accesso e registrazione passano dal server, che restituisce
//      un token (le password restano solo nel database, cifrate);
//   2. a ogni pagina i dati dell'utente vengono scaricati dal server
//      e copiati nel localStorage, dove le pagine li leggono;
//   3. ogni volta che una pagina salva qualcosa nel localStorage
//      (progressi, test, feedback...) la modifica viene mandata al server.
//
// Se il server è spento il sito continua a funzionare come prima,
// con i dati solo nel browser.
//
// Va caricato in ogni pagina subito dopo js/auth.js e js/api.js.
// =====================================================

(function () {
  // Chiavi del localStorage usate dal frontend (js/storage.js e js/test.js)
  const CHIAVE_TEST_LOCALE = "codeacademy_test";
  const CHIAVE_INVII_LOCALE = "codeacademy_invii";
  const PREFISSO_PROGRESSI = "codeacademy_progressi_";
  const CHIAVE_RICARICATA = "codeacademy_pagina_ricaricata";

  // Funzioni originali di js/auth.js (usate se il server è spento)
  const accediNelBrowser = accedi;
  const registraNelBrowser = registraUtente;
  const esciNelBrowser = esci;

  const setItemOriginale = Storage.prototype.setItem;
  let scritturaDalServer = false; // true mentre copiamo i dati del server

  function collegatoAlServer() {
    return Boolean(tokenSalvato() && utenteCorrente());
  }

  function chiaveProgressiDi(nome) {
    return PREFISSO_PROGRESSI + nome.toLowerCase();
  }

  function leggiJson(chiave, vuoto) {
    try {
      return JSON.parse(localStorage.getItem(chiave)) || vuoto;
    } catch (errore) {
      return vuoto;
    }
  }

  // Scrive nel localStorage senza rimandare il dato al server.
  // Restituisce true se il valore è cambiato.
  function scriviCopia(chiave, valore) {
    const testo = JSON.stringify(valore);
    if (localStorage.getItem(chiave) === testo) {
      return false;
    }
    scritturaDalServer = true;
    try {
      localStorage.setItem(chiave, testo);
    } finally {
      scritturaDalServer = false;
    }
    return true;
  }

  // ----- 1. Copia dei dati del server nel browser -----

  function salvaDatiDelServer(dati) {
    let cambiati = false;
    const nome = dati.utente.nome;

    // Il frontend legge il ruolo da codeacademy_utenti (js/auth.js)
    const utenti = leggiUtenti();
    utenti[nome.toLowerCase()] = { nome: nome, ruolo: dati.utente.ruolo };
    cambiati = scriviCopia(CHIAVE_UTENTI, utenti) || cambiati;

    cambiati = scriviCopia(chiaveProgressiDi(nome), dati.progressi) || cambiati;
    cambiati = scriviCopia(CHIAVE_TEST_LOCALE, dati.test) || cambiati;
    cambiati = scriviCopia(CHIAVE_INVII_LOCALE, dati.invii) || cambiati;
    return cambiati;
  }

  async function scaricaDati() {
    // Prima mandiamo i progressi del browser: il server li unisce ai suoi,
    // così non si perde niente di quello fatto mentre era spento.
    const progressiLocali = localStorage.getItem(chiaveProgressiDi(utenteCorrente()));
    if (progressiLocali) {
      await chiamaApi("PUT", "/progressi", { progressi: JSON.parse(progressiLocali) });
    }
    const codice = new URLSearchParams(window.location.search).get("codice");
    return chiamaApi("GET", "/sincronizza" + (codice ? "?codice=" + encodeURIComponent(codice) : ""));
  }

  // ----- 2. Accesso, registrazione e uscita -----

  async function dopoAccesso(risposta) {
    if (!risposta.ok) {
      return { ok: false, errore: risposta.errore };
    }
    salvaToken(risposta.token);
    iniziaSessione(risposta.utente.nome);
    const dati = await chiamaApi("GET", "/sincronizza");
    if (dati.ok) {
      salvaDatiDelServer(dati);
    }
    return { ok: true };
  }

  accedi = async function (nome, password) {
    try {
      return await dopoAccesso(await chiamaApi("POST", "/accesso", { nome: nome, password: password }));
    } catch (errore) {
      if (!(errore instanceof ServerNonRaggiungibile)) {
        throw errore;
      }
      console.warn("Server non raggiungibile: accesso con i dati del browser.");
      return accediNelBrowser(nome, password);
    }
  };

  registraUtente = async function (nome, password, ruolo) {
    // Stessi controlli del frontend, con gli stessi messaggi
    const errore = controllaNomeUtente(nome) || controllaPassword(password);
    if (errore) {
      return { ok: false, errore: errore };
    }
    try {
      return await dopoAccesso(await chiamaApi("POST", "/registrazione",
        { nome: nome, password: password, ruolo: ruolo }));
    } catch (erroreRete) {
      if (!(erroreRete instanceof ServerNonRaggiungibile)) {
        throw erroreRete;
      }
      console.warn("Server non raggiungibile: registrazione nel browser.");
      return registraNelBrowser(nome, password, ruolo);
    }
  };

  esci = function () {
    if (tokenSalvato()) {
      chiamaApi("POST", "/uscita", undefined, { mantieni: true }).catch(function () {});
      salvaToken(null);
      // Test e risposte degli altri non restano nel browser
      localStorage.removeItem(CHIAVE_TEST_LOCALE);
      localStorage.removeItem(CHIAVE_INVII_LOCALE);
    }
    esciNelBrowser();
  };

  // ----- 3. Invio al server di quello che le pagine salvano -----

  function invia(metodo, percorso, dati, dopo) {
    chiamaApi(metodo, percorso, dati, { mantieni: true })
      .then(function (risposta) {
        if (!risposta.ok) {
          console.warn("Il server non ha salvato:", risposta.errore);
        } else if (dopo) {
          dopo(risposta);
        }
      })
      .catch(function () {
        console.warn("Server non raggiungibile: dato salvato solo nel browser.");
      });
  }

  // Aggiorna nella copia locale un invio arrivato dal server
  function aggiornaInvioLocale(invio, idProvvisorio) {
    const invii = leggiJson(CHIAVE_INVII_LOCALE, []).filter(function (i) {
      return i.id !== invio.id && i.id !== idProvvisorio;
    });
    invii.push(invio);
    scriviCopia(CHIAVE_INVII_LOCALE, invii);
  }

  function progressiCambiati(valore) {
    invia("PUT", "/progressi", { progressi: JSON.parse(valore) }, function (risposta) {
      scriviCopia(chiaveProgressiDi(utenteCorrente()), risposta.progressi);
    });
  }

  function testCambiati(prima, dopo) {
    const io = utenteCorrente().toLowerCase();
    Object.keys(dopo).forEach(function (codice) {
      const test = dopo[codice];
      if (!prima[codice] && test.docente.toLowerCase() === io) {
        invia("POST", "/test", test, function (risposta) {
          const elenco = leggiJson(CHIAVE_TEST_LOCALE, {});
          delete elenco[codice];
          elenco[risposta.test.codice] = risposta.test;
          scriviCopia(CHIAVE_TEST_LOCALE, elenco);
          if (risposta.test.codice !== codice) {
            // Codice già usato sul server: ne è stato scelto un altro
            window.location.reload();
          }
        });
      }
    });
    Object.keys(prima).forEach(function (codice) {
      if (!dopo[codice] && prima[codice].docente.toLowerCase() === io) {
        invia("DELETE", "/test/" + encodeURIComponent(codice));
      }
    });
  }

  function inviiCambiati(prima, dopo) {
    const io = utenteCorrente().toLowerCase();
    const precedenti = {};
    prima.forEach(function (invio) { precedenti[invio.id] = invio; });

    dopo.forEach(function (invio) {
      const vecchio = precedenti[invio.id];
      if (!vecchio || !invio.feedback || !/^\d+$/.test(invio.id)) {
        return;
      }
      const vecchioFeedback = vecchio.feedback || {};
      if (invio.feedback.testo !== vecchioFeedback.testo || invio.feedback.data !== vecchioFeedback.data) {
        // Il docente ha scritto o modificato il feedback
        invia("PUT", "/invii/" + invio.id + "/feedback", { testo: invio.feedback.testo },
          function (risposta) { aggiornaInvioLocale(risposta.invio); });
      } else if (invio.feedback.letto && !vecchioFeedback.letto && invio.studente.toLowerCase() === io) {
        // Lo studente ha letto il feedback
        invia("POST", "/invii/" + invio.id + "/letto", undefined,
          function (risposta) { aggiornaInvioLocale(risposta.invio); });
      }
    });
  }

  // Ogni scrittura nel localStorage passa da qui
  Storage.prototype.setItem = function (chiave, valore) {
    const daInviare = this === localStorage && !scritturaDalServer && collegatoAlServer();
    const prima = daInviare ? this.getItem(chiave) : null;
    setItemOriginale.call(this, chiave, valore);
    if (!daInviare || prima === valore) {
      return;
    }
    try {
      if (chiave === chiaveProgressiDi(utenteCorrente())) {
        progressiCambiati(valore);
      } else if (chiave === CHIAVE_TEST_LOCALE) {
        testCambiati(JSON.parse(prima) || {}, JSON.parse(valore) || {});
      } else if (chiave === CHIAVE_INVII_LOCALE) {
        inviiCambiati(JSON.parse(prima) || [], JSON.parse(valore) || []);
      }
    } catch (errore) {
      console.warn("Errore nel collegamento con il server:", errore);
    }
  };

  // Le risposte di un test le corregge il server (gli studenti non
  // ricevono le soluzioni): sostituiamo registraInvio() di js/test.js.
  document.addEventListener("DOMContentLoaded", function () {
    if (!collegatoAlServer() || typeof registraInvio !== "function") {
      return;
    }
    registraInvio = function (test, risposte) {
      const provvisorio = {
        id: "in-invio-" + Date.now(), codice: test.codice, studente: utenteCorrente(),
        risposte: risposte, punteggio: "…", totale: test.domande.length,
        inviatoIl: new Date().toISOString()
      };
      chiamaApi("POST", "/test/" + encodeURIComponent(test.codice) + "/invii", { risposte: risposte })
        .then(function (risposta) {
          if (!risposta.ok) {
            alert(risposta.errore);
            window.location.reload();
            return;
          }
          aggiornaInvioLocale(risposta.invio, provvisorio.id);
          if (typeof mostraEsito === "function") {
            mostraEsito(risposta.invio); // punteggio calcolato dal server
          }
        })
        .catch(function () {
          alert("Il server non risponde: le risposte non sono state inviate. Riprova tra poco.");
          window.location.reload();
        });
      return provvisorio;
    };
  });

  // ----- 4. All'apertura di ogni pagina: dati aggiornati dal server -----

  if (!collegatoAlServer() || window.location.pathname.endsWith("login.html")) {
    return;
  }

  // La pagina resta nascosta finché non arrivano i dati (al massimo 2 secondi)
  const radice = document.documentElement;
  radice.style.visibility = "hidden";
  const mostra = function () { radice.style.visibility = ""; };
  const sicurezza = setTimeout(mostra, 2000);

  scaricaDati()
    .then(function (dati) {
      if (dati.stato === 401) {
        // Sessione scaduta: si rifà il login
        salvaToken(null);
        esciNelBrowser();
        return;
      }
      if (!dati.ok) {
        mostra();
        return;
      }
      const cambiati = salvaDatiDelServer(dati);
      // Se i dati erano diversi ricarichiamo la pagina una volta,
      // così le pagine mostrano quelli aggiornati
      if (cambiati && sessionStorage.getItem(CHIAVE_RICARICATA) !== window.location.href) {
        sessionStorage.setItem(CHIAVE_RICARICATA, window.location.href);
        window.location.reload();
        return;
      }
      sessionStorage.removeItem(CHIAVE_RICARICATA);
      clearTimeout(sicurezza);
      mostra();
    })
    .catch(function () {
      console.warn("Server non raggiungibile: uso i dati salvati nel browser.");
      clearTimeout(sicurezza);
      mostra();
    });
})();
