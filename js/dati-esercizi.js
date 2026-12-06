// =====================================================
// Esercizi di programmazione da fare nell'editor.
// Sono collegati alle lezioni del percorso (idLezione),
// così dalla lezione si può aprire l'esercizio giusto.
// Quando il backend sarà pronto arriveranno dal database
// con la stessa struttura.
//
// Ogni esercizio ha:
//  - id, idLezione, lezione (titolo della lezione), titolo
//  - consegna: cosa deve fare il programma
//  - codiceIniziale: il codice già scritto nell'editor
//  - prove: una o più prove per la verifica automatica
//      ingresso -> righe lette da input() (può mancare)
//      output   -> cosa deve stampare esattamente il programma
//  - deveContenere: parole che devono comparire nel codice
//      (es. "for" se l'esercizio chiede di usare un ciclo)
//  - suggerimenti: aiuti dati uno alla volta dal tutor
//  - xp: punti esperienza per la prima soluzione corretta
// =====================================================

// Tabellina di un numero, usata come risultato atteso
function righeTabellina(numero) {
  const righe = [];
  for (let i = 1; i <= 10; i++) {
    righe.push(numero + " x " + i + " = " + numero * i);
  }
  return righe.join("\n");
}

const ESERCIZI = [
  {
    id: "1-saluto",
    idLezione: 1,
    lezione: "Il primo programma",
    titolo: "Ciao, mondo!",
    consegna: "Scrivi un programma che stampi esattamente:\nCiao, mondo!",
    codiceIniziale: "# Scrivi qui sotto il tuo primo programma\n",
    prove: [
      { output: "Ciao, mondo!" }
    ],
    deveContenere: ["print"],
    suggerimenti: [
      "Per mostrare un messaggio sullo schermo si usa la funzione print().",
      "Il testo va scritto tra virgolette, dentro le parentesi: print(\"...\").",
      "Controlla maiuscole, virgola e punto esclamativo: devono essere uguali alla consegna."
    ],
    xp: 10
  },
  {
    id: "1-tre-righe",
    idLezione: 1,
    lezione: "Il primo programma",
    titolo: "Tre righe",
    consegna: "Stampa queste tre parole, una per riga:\nPython\nè\ndivertente",
    codiceIniziale: "",
    prove: [
      { output: "Python\nè\ndivertente" }
    ],
    deveContenere: ["print"],
    suggerimenti: [
      "Ogni print() stampa su una riga nuova.",
      "Ti servono tre istruzioni print(), una per parola."
    ],
    xp: 10
  },
  {
    id: "2-presentazione",
    idLezione: 2,
    lezione: "Variabili",
    titolo: "Presentati",
    consegna: "Usa le variabili nome ed eta già create e stampa:\nMi chiamo Luca e ho 16 anni\nNon scrivere Luca e 16 dentro il print: usa le variabili.",
    codiceIniziale: "nome = \"Luca\"\neta = 16\n\n# Stampa la frase usando le due variabili\n",
    prove: [
      { output: "Mi chiamo Luca e ho 16 anni" }
    ],
    deveContenere: ["nome", "eta", "print"],
    suggerimenti: [
      "print() può stampare più valori separati da virgole: li unisce con uno spazio.",
      "Prova con: print(\"Mi chiamo\", nome, ...) e continua tu.",
      "Le parole fisse vanno tra virgolette, le variabili no."
    ],
    xp: 15
  },
  {
    id: "2-somma",
    idLezione: 2,
    lezione: "Variabili",
    titolo: "Somma di due numeri",
    consegna: "Leggi due numeri interi con input() e stampa la loro somma.\nUsa input() senza scrivere messaggi tra le parentesi.\nPer provarlo scrivi i due numeri nel riquadro \"Dati per input()\".",
    codiceIniziale: "primo = int(input())\n# Leggi il secondo numero e stampa la somma\n",
    prove: [
      { ingresso: ["7", "5"], output: "12" },
      { ingresso: ["-3", "10"], output: "7" }
    ],
    deveContenere: ["input"],
    suggerimenti: [
      "input() restituisce sempre del testo: per fare i conti serve int(...).",
      "Leggi il secondo numero come hai fatto con il primo, in una nuova variabile.",
      "Alla fine stampa la somma delle due variabili con print(... + ...)."
    ],
    xp: 15
  },
  {
    id: "3-pari-dispari",
    idLezione: 3,
    lezione: "Condizioni if",
    titolo: "Pari o dispari",
    consegna: "Leggi un numero intero con input() e stampa pari se è pari, altrimenti dispari.",
    codiceIniziale: "numero = int(input())\n",
    prove: [
      { ingresso: ["10"], output: "pari" },
      { ingresso: ["7"], output: "dispari" },
      { ingresso: ["0"], output: "pari" }
    ],
    deveContenere: ["if"],
    suggerimenti: [
      "Un numero è pari se diviso per 2 non dà resto.",
      "L'operatore % calcola il resto della divisione: 7 % 2 vale 1.",
      "Scrivi if numero % 2 == 0: e ricordati l'else per il caso dispari."
    ],
    xp: 20
  },
  {
    id: "3-voto",
    idLezione: 3,
    lezione: "Condizioni if",
    titolo: "Giudizio del voto",
    consegna: "Leggi un voto (numero intero da 1 a 10) e stampa:\nInsufficiente se è minore di 6\nSufficiente se è da 6 a 8\nOttimo se è 9 o 10",
    codiceIniziale: "voto = int(input())\n",
    prove: [
      { ingresso: ["4"], output: "Insufficiente" },
      { ingresso: ["6"], output: "Sufficiente" },
      { ingresso: ["8"], output: "Sufficiente" },
      { ingresso: ["10"], output: "Ottimo" }
    ],
    deveContenere: ["if", "elif"],
    suggerimenti: [
      "Ci sono tre casi: ti servono if, elif ed else.",
      "Python controlla le condizioni nell'ordine: appena una è vera salta le altre.",
      "Parti dal caso voto < 6, poi voto <= 8, e nell'else metti Ottimo."
    ],
    xp: 20
  },
  {
    id: "4-conta",
    idLezione: 4,
    lezione: "Cicli for",
    titolo: "Conta fino a 5",
    consegna: "Usando un ciclo for stampa i numeri da 1 a 5, uno per riga.",
    codiceIniziale: "",
    prove: [
      { output: "1\n2\n3\n4\n5" }
    ],
    deveContenere: ["for"],
    suggerimenti: [
      "range(inizio, fine) produce i numeri da inizio a fine - 1.",
      "Per avere 1, 2, 3, 4, 5 ti serve range(1, 6).",
      "Dentro il ciclo basta un print() della variabile, spostato a destra di 4 spazi."
    ],
    xp: 20
  },
  {
    id: "4-tabellina",
    idLezione: 4,
    lezione: "Cicli for",
    titolo: "La tabellina",
    consegna: "Leggi un numero con input() e stampa la sua tabellina da 1 a 10 in questo formato:\n3 x 1 = 3\n3 x 2 = 6\n...\n3 x 10 = 30",
    codiceIniziale: "numero = int(input())\n",
    prove: [
      { ingresso: ["3"], output: righeTabellina(3) },
      { ingresso: ["7"], output: righeTabellina(7) }
    ],
    deveContenere: ["for"],
    suggerimenti: [
      "Ti serve un ciclo for con range(1, 11).",
      "A ogni giro stampa il numero, la x, il contatore, = e il risultato.",
      "print(numero, \"x\", i, \"=\", numero * i) stampa una riga nel formato giusto."
    ],
    xp: 25
  }
];

// Restituisce l'esercizio con l'id indicato (oppure undefined)
function trovaEsercizio(id) {
  return ESERCIZI.find(function (esercizio) {
    return esercizio.id === id;
  });
}
