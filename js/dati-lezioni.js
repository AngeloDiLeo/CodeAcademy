// =====================================================
// Dati delle lezioni di esempio.
// Quando il backend di Marco sarà pronto, questi dati
// arriveranno dal database con la stessa struttura.
//
// Ogni lezione ha:
//  - id, titolo, descrizione, xp (punti per completarla)
//  - blocchi: le parti della lezione, mostrate una alla volta
//      tipo "testo"         -> paragrafo di spiegazione
//      tipo "codice"        -> esempio di codice Python
//      tipo "suggerimento"  -> riquadro con un consiglio
//  - quiz: domande a risposta multipla
//      corretta = posizione della risposta giusta (si parte da 0)
// =====================================================

const LEZIONI = [
  {
    id: 1,
    titolo: "Il primo programma",
    descrizione: "Scopri la funzione print() e scrivi il tuo primo programma.",
    xp: 20,
    blocchi: [
      {
        tipo: "testo",
        titolo: "Cos'è Python?",
        contenuto: "Python è un linguaggio di programmazione semplice da leggere, molto vicino all'inglese parlato. Per questo è perfetto per chi inizia."
      },
      {
        tipo: "codice",
        titolo: "La funzione print()",
        contenuto: "La funzione print() mostra un messaggio sullo schermo. Il testo va scritto tra virgolette.",
        codice: 'print("Ciao, mondo!")'
      },
      {
        tipo: "suggerimento",
        titolo: "Attenzione alle virgolette",
        contenuto: "Puoi usare sia le virgolette doppie \" \" che quelle singole ' ', ma devi aprire e chiudere con lo stesso tipo."
      }
    ],
    quiz: [
      {
        domanda: "Quale istruzione stampa la parola Ciao?",
        opzioni: ['print(Ciao)', 'print("Ciao")', 'stampa("Ciao")', 'echo "Ciao"'],
        corretta: 1,
        spiegazione: "Il testo deve stare tra virgolette dentro le parentesi di print()."
      },
      {
        domanda: "A cosa serve la funzione print()?",
        opzioni: ["A stampare su carta", "A leggere un file", "A mostrare un messaggio sullo schermo", "A chiudere il programma"],
        corretta: 2,
        spiegazione: "print() scrive un messaggio nella console."
      }
    ]
  },
  {
    id: 2,
    titolo: "Variabili",
    descrizione: "Impara a salvare valori dentro le variabili.",
    xp: 30,
    blocchi: [
      {
        tipo: "testo",
        titolo: "Cos'è una variabile?",
        contenuto: "Una variabile è come una scatola con un nome: dentro ci metti un valore e puoi riusarlo quando vuoi."
      },
      {
        tipo: "codice",
        titolo: "Creare una variabile",
        contenuto: "Per creare una variabile si scrive il nome, il simbolo = e il valore.",
        codice: 'nome = "Anna"\neta = 20\nprint(nome)\nprint(eta)'
      },
      {
        tipo: "suggerimento",
        titolo: "Nomi delle variabili",
        contenuto: "Il nome non può iniziare con un numero e non può contenere spazi. Usa il trattino basso: numero_studenti."
      }
    ],
    quiz: [
      {
        domanda: "Quale riga crea correttamente una variabile?",
        opzioni: ["2anni = 5", "anni = 5", "anni == 5", "anni: 5"],
        corretta: 1,
        spiegazione: "Si usa un solo =. Il nome non può iniziare con un numero."
      },
      {
        domanda: "Cosa stampa questo codice?  x = 3  poi  print(x)",
        opzioni: ["x", "3", "print", "Errore"],
        corretta: 1,
        spiegazione: "print(x) stampa il valore contenuto nella variabile x, cioè 3."
      },
      {
        domanda: "Quale nome di variabile è valido?",
        opzioni: ["numero studenti", "1numero", "numero_studenti", "numero-studenti"],
        corretta: 2,
        spiegazione: "Niente spazi né trattini: si usa il trattino basso."
      }
    ]
  },
  {
    id: 3,
    titolo: "Condizioni if",
    descrizione: "Fai prendere decisioni al tuo programma.",
    xp: 40,
    blocchi: [
      {
        tipo: "testo",
        titolo: "Prendere decisioni",
        contenuto: "Con l'istruzione if il programma esegue un pezzo di codice solo se una condizione è vera."
      },
      {
        tipo: "codice",
        titolo: "if ed else",
        contenuto: "Dopo la condizione si mettono i due punti. Il codice dentro l'if va spostato a destra (indentazione).",
        codice: 'voto = 7\nif voto >= 6:\n    print("Promosso")\nelse:\n    print("Bocciato")'
      },
      {
        tipo: "suggerimento",
        titolo: "L'indentazione è obbligatoria",
        contenuto: "In Python gli spazi a inizio riga non sono decorazione: indicano quali istruzioni fanno parte dell'if."
      }
    ],
    quiz: [
      {
        domanda: "Cosa manca in questa riga?  if x > 5",
        opzioni: ["Una parentesi", "I due punti alla fine", "Un punto e virgola", "Niente"],
        corretta: 1,
        spiegazione: "Dopo la condizione dell'if servono i due punti :"
      },
      {
        domanda: "Se voto = 4, cosa stampa l'esempio della lezione?",
        opzioni: ["Promosso", "Bocciato", "Niente", "Errore"],
        corretta: 1,
        spiegazione: "4 non è maggiore o uguale a 6, quindi viene eseguito l'else."
      }
    ]
  },
  {
    id: 4,
    titolo: "Cicli for",
    descrizione: "Ripeti le istruzioni senza riscriverle.",
    xp: 50,
    blocchi: [
      {
        tipo: "testo",
        titolo: "Ripetere le istruzioni",
        contenuto: "Il ciclo for ripete un blocco di codice per ogni elemento di una sequenza."
      },
      {
        tipo: "codice",
        titolo: "for con range()",
        contenuto: "range(5) genera i numeri da 0 a 4. Il ciclo li scorre uno alla volta.",
        codice: 'for i in range(5):\n    print(i)'
      },
      {
        tipo: "codice",
        titolo: "for su una lista",
        contenuto: "Si può scorrere anche una lista di valori.",
        codice: 'frutti = ["mela", "pera", "kiwi"]\nfor frutto in frutti:\n    print(frutto)'
      },
      {
        tipo: "suggerimento",
        titolo: "range parte da zero",
        contenuto: "range(3) produce 0, 1, 2: il numero finale non è compreso."
      }
    ],
    quiz: [
      {
        domanda: "Quanti numeri stampa  for i in range(3): print(i) ?",
        opzioni: ["2", "3", "4", "Nessuno"],
        corretta: 1,
        spiegazione: "range(3) produce 0, 1 e 2: tre numeri."
      },
      {
        domanda: "Qual è il primo numero prodotto da range(5)?",
        opzioni: ["0", "1", "5", "-1"],
        corretta: 0,
        spiegazione: "range parte sempre da 0 se non si indica un inizio."
      },
      {
        domanda: "Cosa fa il ciclo for?",
        opzioni: ["Ferma il programma", "Ripete un blocco di codice", "Crea una variabile", "Stampa un errore"],
        corretta: 1,
        spiegazione: "Il for ripete le istruzioni per ogni elemento della sequenza."
      }
    ]
  }
];

// Restituisce la lezione con l'id indicato (oppure undefined se non esiste)
function trovaLezione(id) {
  return LEZIONI.find(function (lezione) {
    return lezione.id === id;
  });
}
