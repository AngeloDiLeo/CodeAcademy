// =====================================================
// Spiegazione degli errori di Python in italiano.
// Il tutor usa queste spiegazioni quando il server AI
// non è disponibile (risposte "offline"), così anche
// senza Internet lo studente capisce cosa non va.
// =====================================================

// Ogni regola riconosce un tipo di errore dal messaggio di Python.
// "spiega" riceve i pezzi trovati dall'espressione regolare.
const REGOLE_ERRORI = [
  {
    tipo: /IndentationError: expected an indented block/,
    spiega: function () {
      return "Dopo una riga che finisce con i due punti (if, for, while, def...) le righe del blocco vanno spostate a destra di 4 spazi. Premi Tab all'inizio della riga.";
    }
  },
  {
    tipo: /IndentationError: unexpected indent/,
    spiega: function () {
      return "Questa riga è spostata a destra ma non dovrebbe: in Python gli spazi a inizio riga contano. Toglili (Shift+Tab) se la riga non fa parte di un blocco.";
    }
  },
  {
    tipo: /IndentationError: unindent does not match/,
    spiega: function () {
      return "Le righe dello stesso blocco devono avere esattamente gli stessi spazi all'inizio. Controlla di aver usato sempre multipli di 4 spazi.";
    }
  },
  {
    tipo: /TabError/,
    spiega: function () {
      return "Nel codice ci sono sia tab sia spazi per indentare. Usa solo spazi: l'editor ne mette 4 quando premi Tab.";
    }
  },
  {
    tipo: /SyntaxError: expected ':'/,
    spiega: function () {
      return "Mancano i due punti : alla fine della riga. Servono dopo if, elif, else, for, while e def.";
    }
  },
  {
    tipo: /SyntaxError: unterminated string literal|SyntaxError: EOL while scanning string literal/,
    spiega: function () {
      return "Una stringa è stata aperta con le virgolette ma non è stata chiusa. Controlla di avere le virgolette sia all'inizio che alla fine del testo, dello stesso tipo (\" \" oppure ' ').";
    }
  },
  {
    tipo: /SyntaxError: '(.)' was never closed/,
    spiega: function (pezzi) {
      return "Hai aperto una parentesi " + pezzi[1] + " ma non l'hai chiusa. Ogni parentesi aperta deve avere la sua parentesi chiusa.";
    }
  },
  {
    tipo: /SyntaxError: unmatched '(.)'/,
    spiega: function (pezzi) {
      return "C'è una parentesi " + pezzi[1] + " chiusa in più, che non era mai stata aperta.";
    }
  },
  {
    tipo: /SyntaxError: invalid syntax\. Maybe you meant '==' or ':=' instead of '='\?|SyntaxError: cannot assign to/,
    spiega: function () {
      return "Nelle condizioni (if, while) per confrontare due valori si usa ==. Il simbolo = singolo serve solo per dare un valore a una variabile.";
    }
  },
  {
    tipo: /SyntaxError: Missing parentheses in call to 'print'/,
    spiega: function () {
      return "In Python 3 print è una funzione: il testo va messo tra parentesi, così: print(\"Ciao\").";
    }
  },
  {
    tipo: /SyntaxError: invalid decimal literal/,
    spiega: function () {
      return "Un nome non può iniziare con un numero (es. 2anni). Se volevi scrivere un testo, mettilo tra virgolette.";
    }
  },
  {
    tipo: /SyntaxError/,
    spiega: function () {
      return "Python non riesce a capire questa riga: c'è un errore di scrittura. Controlla parentesi, virgolette, due punti e operatori.";
    }
  },
  {
    tipo: /NameError: name '(\w+)' is not defined/,
    spiega: function (pezzi) {
      const nome = pezzi[1];
      const conosciuti = ["print", "input", "int", "float", "str", "len", "range", "True", "False", "None"];
      const simile = conosciuti.find(function (parola) {
        return parola.toLowerCase() === nome.toLowerCase() && parola !== nome;
      });
      if (simile) {
        return "Python distingue maiuscole e minuscole: hai scritto " + nome + " ma si scrive " + simile + ".";
      }
      return "Il nome " + nome + " non esiste. Forse hai sbagliato a scriverlo, oppure usi la variabile prima di averle dato un valore. " +
        "Se invece era un testo, va scritto tra virgolette: \"" + nome + "\".";
    }
  },
  {
    tipo: /TypeError: can only concatenate str \(not "(\w+)"\) to str/,
    spiega: function (pezzi) {
      return "Stai unendo con + un testo e un valore di tipo " + pezzi[1] + ". Trasforma il numero in testo con str(...), oppure usa le virgole nel print: print(\"Anni:\", eta).";
    }
  },
  {
    tipo: /TypeError: unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'/,
    spiega: function (pezzi) {
      return "Non si può usare " + pezzi[1] + " tra un valore " + pezzi[2] + " e uno " + pezzi[3] + ". Se uno dei due viene da input(), ricorda che input() restituisce testo: usa int(input()) per avere un numero.";
    }
  },
  {
    tipo: /TypeError: '(\w+)' object is not callable/,
    spiega: function (pezzi) {
      return "Stai usando un valore di tipo " + pezzi[1] + " come se fosse una funzione (con le parentesi dopo). Forse hai chiamato una variabile come una funzione, ad esempio print = 5.";
    }
  },
  {
    tipo: /TypeError/,
    spiega: function () {
      return "Stai usando un valore del tipo sbagliato per questa operazione (ad esempio un testo dove serve un numero).";
    }
  },
  {
    tipo: /ValueError: invalid literal for int\(\) with base 10: '(.*)'/,
    spiega: function (pezzi) {
      return "int() non riesce a trasformare '" + pezzi[1] + "' in un numero intero. Controlla i dati che dai a input(): devono essere numeri interi, senza spazi o virgole.";
    }
  },
  {
    tipo: /ValueError/,
    spiega: function () {
      return "Il valore ha il tipo giusto ma non va bene per questa operazione (ad esempio un testo che non è un numero dentro int()).";
    }
  },
  {
    tipo: /ZeroDivisionError/,
    spiega: function () {
      return "Stai dividendo per zero, cosa impossibile anche in matematica. Controlla con un if che il divisore non sia 0.";
    }
  },
  {
    tipo: /IndexError: list index out of range/,
    spiega: function () {
      return "Stai leggendo una posizione della lista che non esiste. Le posizioni partono da 0: una lista di 3 elementi ha le posizioni 0, 1 e 2.";
    }
  },
  {
    tipo: /KeyError: (.+)/,
    spiega: function (pezzi) {
      return "Il dizionario non contiene la chiave " + pezzi[1] + ". Controlla di averla scritta uguale (maiuscole comprese).";
    }
  },
  {
    tipo: /AttributeError: '(\w+)' object has no attribute '(\w+)'/,
    spiega: function (pezzi) {
      return "I valori di tipo " + pezzi[1] + " non hanno " + pezzi[2] + ". Controlla di averlo scritto bene o che la variabile contenga il tipo di valore che pensi.";
    }
  },
  {
    tipo: /EOFError/,
    spiega: function () {
      return "Il programma ha chiesto un input() ma non ci sono più dati. Scrivi i valori nel riquadro \"Dati per input()\" sotto l'editor, uno per riga.";
    }
  },
  {
    tipo: /RecursionError/,
    spiega: function () {
      return "Una funzione chiama sé stessa all'infinito. Serve un caso in cui la funzione si ferma senza richiamarsi.";
    }
  },
  {
    tipo: /ModuleNotFoundError: No module named '(\w+)'/,
    spiega: function (pezzi) {
      return "Il modulo " + pezzi[1] + " non esiste o non è disponibile nell'editor. Controlla di averlo scritto bene.";
    }
  },
  {
    tipo: /Programma fermato: è durato più di/,
    spiega: function () {
      return "Il programma non finiva più: probabilmente c'è un ciclo while la cui condizione resta sempre vera. Controlla che dentro il ciclo la variabile della condizione cambi.";
    }
  }
];

// Analizza il testo dell'errore e restituisce
// { tipo, riga, spiegazione } oppure null se non c'è errore.
function spiegaErrore(testoErrore) {
  if (!testoErrore || !testoErrore.trim()) {
    return null;
  }

  // Numero di riga: l'ultima occorrenza di 'File "main.py", line N'
  let riga = null;
  const righeTrovate = testoErrore.match(/File "main\.py", line (\d+)/g);
  if (righeTrovate) {
    riga = Number(righeTrovate[righeTrovate.length - 1].match(/\d+/)[0]);
  }

  // Ultima riga non vuota: es. "NameError: name 'x' is not defined"
  const righe = testoErrore.trim().split("\n");
  const ultimaRiga = righe[righe.length - 1].trim();

  for (let i = 0; i < REGOLE_ERRORI.length; i++) {
    const pezzi = testoErrore.match(REGOLE_ERRORI[i].tipo);
    if (pezzi) {
      return { tipo: ultimaRiga, riga: riga, spiegazione: REGOLE_ERRORI[i].spiega(pezzi) };
    }
  }
  return {
    tipo: ultimaRiga,
    riga: riga,
    spiegazione: "Leggi l'ultima riga del messaggio: dice il tipo di errore. Le righe sopra indicano dove si trova nel codice."
  };
}
