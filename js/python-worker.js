// =====================================================
// Python dentro il browser.
// Il codice viene eseguito da Pyodide (Python compilato
// in WebAssembly) dentro un "Web Worker": un processo
// separato dalla pagina. Così:
//  - la pagina non si blocca mentre il programma gira
//  - un ciclo infinito si può fermare chiudendo il worker
//
// La funzione qui sotto NON viene eseguita nella pagina:
// esecuzione.js la trasforma in testo e la avvia come
// worker. Si fa così (invece di un file separato) perché
// i worker caricati da file non funzionano quando la
// pagina viene aperta con doppio clic (indirizzo file://).
// =====================================================

function lavoratorePython() {
  let pyodide = null;
  let righeIngresso = [];   // valori da dare a input(), uno per riga
  let rigaLetta = 0;
  const decodificatore = new TextDecoder();

  // Funzione Python che esegue il programma dello studente.
  // Mostra gli errori come il vero Python, ma senza le righe
  // che riguardano questo codice "nascosto".
  const CODICE_ESECUZIONE = [
    "import sys, traceback",
    "",
    "def _esegui_programma(codice):",
    "    spazio = {'__name__': '__main__'}",
    "    try:",
    "        exec(compile(codice, 'main.py', 'exec'), spazio)",
    "        return True",
    "    except SystemExit as uscita:",
    "        return uscita.code in (None, 0)",
    "    except BaseException as errore:",
    "        tb = errore.__traceback__",
    "        while tb is not None and tb.tb_frame.f_code.co_filename != 'main.py':",
    "            tb = tb.tb_next",
    "        traceback.print_exception(type(errore), errore, tb)",
    "        return False",
    "    finally:",
    "        sys.stdout.flush()",
    "        sys.stderr.flush()"
  ].join("\n");

  function invia(tipo, testo) {
    self.postMessage({ tipo: tipo, testo: testo });
  }

  // Scarica Pyodide e prepara input/output
  async function caricaPython(indirizzo) {
    try {
      importScripts(indirizzo + "pyodide.js");
      pyodide = await loadPyodide({ indexURL: indirizzo });

      // Tutto quello che il programma stampa viene mandato alla pagina
      pyodide.setStdout({
        write: function (byte) {
          invia("output", decodificatore.decode(byte, { stream: true }));
          return byte.length;
        }
      });
      pyodide.setStderr({
        write: function (byte) {
          invia("errore", decodificatore.decode(byte, { stream: true }));
          return byte.length;
        }
      });

      // Ogni input() legge la riga successiva dei dati di ingresso.
      // Finite le righe, input() dà errore (EOFError) come nel vero Python.
      pyodide.setStdin({
        stdin: function () {
          if (rigaLetta >= righeIngresso.length) {
            return undefined;
          }
          const riga = righeIngresso[rigaLetta++];
          invia("ingresso", riga + "\n"); // lo mostriamo come in un terminale
          return riga + "\n";
        }
      });

      pyodide.runPython(CODICE_ESECUZIONE);
      invia("pronto");
    } catch (errore) {
      invia("errore-caricamento", String(errore));
    }
  }

  function eseguiProgramma(codice, ingresso) {
    righeIngresso = ingresso || [];
    rigaLetta = 0;
    let ok = false;
    try {
      ok = pyodide.globals.get("_esegui_programma")(codice);
    } catch (errore) {
      invia("errore", String(errore) + "\n");
    }
    self.postMessage({ tipo: "fine", ok: ok });
  }

  self.onmessage = function (evento) {
    const messaggio = evento.data;
    if (messaggio.tipo === "carica") {
      caricaPython(messaggio.indirizzo);
    } else if (messaggio.tipo === "esegui") {
      eseguiProgramma(messaggio.codice, messaggio.ingresso);
    }
  };
}
