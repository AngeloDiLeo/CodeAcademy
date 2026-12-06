// =====================================================
// Impostazioni dell'editor e del tutor AI.
// Si cambiano qui senza toccare il resto del codice.
// =====================================================

const CONFIG = {
  // Pyodide: Python compilato per il browser, scaricato da Internet
  indirizzoPyodide: "https://cdn.jsdelivr.net/pyodide/v0.29.3/full/",

  // Dopo quanti millisecondi un programma viene fermato
  // (serve per i cicli infiniti, es. "while True:")
  tempoMassimoEsecuzione: 10000,

  // Indirizzo del server del tutor AI (cartella tutor-server).
  // Se è vuoto, o il server è spento, il tutor usa solo
  // le risposte di base che funzionano senza Internet.
  indirizzoTutor: "http://localhost:3001/api/tutor",

  // Dopo quanti millisecondi si smette di aspettare il server
  tempoMassimoTutor: 60000,

  // Quanti messaggi precedenti della chat mandare al server,
  // così il tutor ricorda di cosa si stava parlando
  messaggiDaRicordare: 10
};
