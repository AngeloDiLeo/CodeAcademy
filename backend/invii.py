"""Risposte degli studenti ai test (invii), con correzione sul server.

Formato di un invio (uguale al frontend, js/test.js):
    { id, codice, studente, risposte: [indici scelti],
      punteggio, totale, inviatoIl, feedback: {...} (se c'è) }
"""

from flask import Blueprint, g, jsonify

from autenticazione import richiede_accesso
from database import adesso
from test_docenti import autore_del_test, leggi_test, normalizza_codice
from utilita import ErroreApi, dati_json, db, testo

bp = Blueprint("invii", __name__)


def descrivi_invio(riga):
    connessione = db()
    risposte = [r[0] for r in connessione.execute(
        "SELECT scelta FROM risposte_invio WHERE invio_id = ? ORDER BY posizione_domanda", (riga["id"],))]
    invio = {"id": str(riga["id"]), "codice": riga["test_codice"], "studente": riga["studente"],
             "risposte": risposte, "punteggio": riga["punteggio"], "totale": riga["totale"],
             "inviatoIl": riga["inviato_il"]}
    feedback = connessione.execute("SELECT * FROM feedback WHERE invio_id = ?", (riga["id"],)).fetchone()
    if feedback:
        invio["feedback"] = {"testo": feedback["testo"], "data": feedback["scritto_il"],
                             "letto": bool(feedback["letto"])}
    return invio


SELEZIONE_INVII = """SELECT invii.*, utenti.username AS studente FROM invii
                     JOIN utenti ON utenti.id = invii.studente_id"""


def leggi_invii(condizione, parametri):
    righe = db().execute(f"{SELEZIONE_INVII} WHERE {condizione} ORDER BY invii.inviato_il", parametri)
    return [descrivi_invio(riga) for riga in righe]


def invio_per_id(invio_id):
    riga = db().execute(f"{SELEZIONE_INVII} WHERE invii.id = ?", (invio_id,)).fetchone()
    if riga is None:
        raise ErroreApi("Invio non trovato.", 404)
    return riga


@bp.post("/test/<codice>/invii")
@richiede_accesso
def invia_risposte(codice):
    """Lo studente invia le risposte: il server le corregge e le salva."""
    codice = normalizza_codice(codice)
    if autore_del_test(codice) == g.utente["id"]:
        raise ErroreApi("Non puoi rispondere a un test creato da te.", 403)
    test = leggi_test(codice, con_soluzioni=True)

    connessione = db()
    gia_inviato = connessione.execute(
        f"{SELEZIONE_INVII} WHERE invii.test_codice = ? AND invii.studente_id = ?",
        (codice, g.utente["id"])).fetchone()
    if gia_inviato:
        raise ErroreApi("Hai già inviato le risposte a questo test.", 409)

    risposte = dati_json().get("risposte")
    domande = test["domande"]
    if not isinstance(risposte, list) or len(risposte) != len(domande):
        raise ErroreApi("Rispondi a tutte le domande prima di inviare.")
    for scelta, domanda in zip(risposte, domande):
        if isinstance(scelta, bool) or not isinstance(scelta, int) or not 0 <= scelta < len(domanda["opzioni"]):
            raise ErroreApi("Risposta non valida.")

    punteggio = sum(1 for scelta, domanda in zip(risposte, domande) if scelta == domanda["corretta"])
    cursore = connessione.execute(
        "INSERT INTO invii (test_codice, studente_id, punteggio, totale, inviato_il) VALUES (?, ?, ?, ?, ?)",
        (codice, g.utente["id"], punteggio, len(domande), adesso()),
    )
    connessione.executemany(
        "INSERT INTO risposte_invio (invio_id, posizione_domanda, scelta) VALUES (?, ?, ?)",
        [(cursore.lastrowid, n, scelta) for n, scelta in enumerate(risposte)],
    )
    connessione.commit()
    return jsonify({"ok": True, "invio": descrivi_invio(invio_per_id(cursore.lastrowid))}), 201


@bp.get("/invii/miei")
@richiede_accesso
def miei_invii():
    """Gli invii dello studente collegato, dal più recente."""
    invii = leggi_invii("invii.studente_id = ?", (g.utente["id"],))
    return jsonify({"ok": True, "invii": invii[::-1]})


@bp.get("/test/<codice>/invii")
@richiede_accesso
def invii_del_test(codice):
    """Report: tutti gli invii di un test (solo per il docente che l'ha creato)."""
    if autore_del_test(codice) != g.utente["id"]:
        raise ErroreApi("Solo il docente che ha creato il test può vedere il report.", 403)
    return jsonify({"ok": True, "invii": leggi_invii("invii.test_codice = ?", (normalizza_codice(codice),))})


@bp.put("/invii/<int:invio_id>/feedback")
@richiede_accesso
def scrivi_feedback(invio_id):
    """Il docente scrive (o modifica) il feedback per uno studente."""
    invio = invio_per_id(invio_id)
    if autore_del_test(invio["test_codice"]) != g.utente["id"]:
        raise ErroreApi("Solo il docente che ha creato il test può scrivere il feedback.", 403)
    testo_feedback = testo(dati_json(), "testo", 1000)
    if len(testo_feedback) < 3:
        raise ErroreApi("Scrivi un feedback di almeno 3 caratteri.")

    connessione = db()
    # Se il docente modifica il feedback, lo studente lo vede di nuovo come "nuovo"
    connessione.execute(
        """INSERT INTO feedback (invio_id, testo, scritto_il, letto) VALUES (?, ?, ?, 0)
           ON CONFLICT (invio_id) DO UPDATE SET
               testo = excluded.testo, scritto_il = excluded.scritto_il, letto = 0""",
        (invio_id, testo_feedback, adesso()),
    )
    connessione.commit()
    return jsonify({"ok": True, "invio": descrivi_invio(invio_per_id(invio_id))})


@bp.post("/invii/<int:invio_id>/letto")
@richiede_accesso
def segna_letto(invio_id):
    """Lo studente ha letto il feedback."""
    invio = invio_per_id(invio_id)
    if invio["studente_id"] != g.utente["id"]:
        raise ErroreApi("Puoi segnare come letti solo i tuoi feedback.", 403)
    connessione = db()
    connessione.execute("UPDATE feedback SET letto = 1 WHERE invio_id = ?", (invio_id,))
    connessione.commit()
    return jsonify({"ok": True, "invio": descrivi_invio(invio_per_id(invio_id))})
