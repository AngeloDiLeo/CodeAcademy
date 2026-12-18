"""Test a scelta multipla creati dai docenti.

Formato di un test (uguale al frontend, js/test.js):
    { codice, titolo, descrizione, docente, creatoIl,
      domande: [ { testo, opzioni: ["...", "..."], corretta: 0 } ] }

Agli studenti il test viene mandato SENZA il campo "corretta":
la correzione la fa il server, così le soluzioni non si possono
leggere dal browser.
"""

import re
import secrets

from flask import Blueprint, g, jsonify

from autenticazione import richiede_accesso, richiede_docente
from database import adesso
from utilita import ErroreApi, dati_json, db, testo

bp = Blueprint("test_docenti", __name__)

# Stessi caratteri del frontend: niente 0/O e 1/I per non confondersi
CARATTERI_CODICE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
MASSIMO_DOMANDE = 50


def normalizza_codice(codice):
    return str(codice or "").strip().upper()


def codice_valido(codice):
    return re.fullmatch(f"[{CARATTERI_CODICE}]{{6}}", codice) is not None


def genera_codice():
    while True:
        codice = "".join(secrets.choice(CARATTERI_CODICE) for _ in range(6))
        if not db().execute("SELECT 1 FROM test WHERE codice = ?", (codice,)).fetchone():
            return codice


# ----- Lettura -----

def leggi_test(codice, con_soluzioni):
    """Il test nel formato del frontend, oppure None se non esiste."""
    connessione = db()
    riga = connessione.execute(
        """SELECT test.*, utenti.username AS docente FROM test
           JOIN utenti ON utenti.id = test.docente_id WHERE codice = ?""",
        (normalizza_codice(codice),),
    ).fetchone()
    if riga is None:
        return None

    domande = []
    for domanda in connessione.execute(
            "SELECT id, testo, corretta FROM domande_test WHERE test_codice = ? ORDER BY posizione",
            (riga["codice"],)):
        opzioni = [r[0] for r in connessione.execute(
            "SELECT testo FROM opzioni_domanda WHERE domanda_id = ? ORDER BY posizione", (domanda["id"],))]
        elemento = {"testo": domanda["testo"], "opzioni": opzioni}
        if con_soluzioni:
            elemento["corretta"] = domanda["corretta"]
        domande.append(elemento)

    return {"codice": riga["codice"], "titolo": riga["titolo"], "descrizione": riga["descrizione"],
            "docente": riga["docente"], "creatoIl": riga["creato_il"], "domande": domande}


def autore_del_test(codice):
    riga = db().execute("SELECT docente_id FROM test WHERE codice = ?",
                        (normalizza_codice(codice),)).fetchone()
    if riga is None:
        raise ErroreApi("Test non trovato.", 404)
    return riga["docente_id"]


def test_per_utente(codice):
    """Il test come lo deve vedere l'utente collegato:
    con le soluzioni solo per il docente che l'ha creato."""
    e_autore = autore_del_test(codice) == g.utente["id"]
    return leggi_test(codice, con_soluzioni=e_autore)


# ----- Controllo dei dati del nuovo test -----

def controlla_domande(domande):
    if not isinstance(domande, list) or not domande:
        raise ErroreApi("Aggiungi almeno una domanda.")
    if len(domande) > MASSIMO_DOMANDE:
        raise ErroreApi(f"Un test può avere al massimo {MASSIMO_DOMANDE} domande.")
    pulite = []
    for numero, domanda in enumerate(domande, start=1):
        if not isinstance(domanda, dict):
            raise ErroreApi(f"Domanda {numero} non valida.")
        testo_domanda = testo(domanda, "testo", 300)
        opzioni = domanda.get("opzioni")
        if not isinstance(opzioni, list) or not 2 <= len(opzioni) <= 4:
            raise ErroreApi(f"La domanda {numero} deve avere da 2 a 4 risposte.")
        opzioni = [testo({"opzione": o}, "opzione", 200) for o in opzioni]
        corretta = domanda.get("corretta")
        if isinstance(corretta, bool) or not isinstance(corretta, int) or not 0 <= corretta < len(opzioni):
            raise ErroreApi(f"Indica la risposta giusta della domanda {numero}.")
        pulite.append({"testo": testo_domanda, "opzioni": opzioni, "corretta": corretta})
    return pulite


# ----- API -----

@bp.get("/test")
@richiede_docente
def miei_test():
    """I test creati dal docente collegato, dal più recente."""
    codici = [r[0] for r in db().execute(
        "SELECT codice FROM test WHERE docente_id = ? ORDER BY creato_il DESC", (g.utente["id"],))]
    return jsonify({"ok": True, "test": [leggi_test(c, con_soluzioni=True) for c in codici]})


@bp.post("/test")
@richiede_docente
def crea_test():
    dati = dati_json()
    titolo = testo(dati, "titolo", 100)
    descrizione = testo(dati, "descrizione", 500, obbligatorio=False)
    domande = controlla_domande(dati.get("domande"))

    # Il frontend propone già un codice: lo teniamo se è libero
    codice = normalizza_codice(dati.get("codice"))
    connessione = db()
    if not codice_valido(codice) or connessione.execute(
            "SELECT 1 FROM test WHERE codice = ?", (codice,)).fetchone():
        codice = genera_codice()

    connessione.execute(
        "INSERT INTO test (codice, docente_id, titolo, descrizione, creato_il) VALUES (?, ?, ?, ?, ?)",
        (codice, g.utente["id"], titolo, descrizione, adesso()),
    )
    for posizione, domanda in enumerate(domande):
        cursore = connessione.execute(
            "INSERT INTO domande_test (test_codice, posizione, testo, corretta) VALUES (?, ?, ?, ?)",
            (codice, posizione, domanda["testo"], domanda["corretta"]),
        )
        connessione.executemany(
            "INSERT INTO opzioni_domanda (domanda_id, posizione, testo) VALUES (?, ?, ?)",
            [(cursore.lastrowid, n, opzione) for n, opzione in enumerate(domanda["opzioni"])],
        )
    connessione.commit()
    return jsonify({"ok": True, "test": leggi_test(codice, con_soluzioni=True)}), 201


@bp.get("/test/<codice>")
@richiede_accesso
def dammi_test(codice):
    return jsonify({"ok": True, "test": test_per_utente(codice)})


@bp.delete("/test/<codice>")
@richiede_docente
def elimina_test(codice):
    if autore_del_test(codice) != g.utente["id"]:
        raise ErroreApi("Puoi eliminare solo i test che hai creato.", 403)
    connessione = db()
    # Le domande, gli invii e i feedback si cancellano da soli (ON DELETE CASCADE)
    connessione.execute("DELETE FROM test WHERE codice = ?", (normalizza_codice(codice),))
    connessione.commit()
    return jsonify({"ok": True})
