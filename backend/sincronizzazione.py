"""Tutti i dati che servono al sito per l'utente collegato, in una
sola richiesta. Il sito li tiene come copia nel browser, così le
pagine si aprono subito anche senza aspettare il server.

Risposta:
    { utente:   { nome, ruolo },
      progressi: { ... },                  (vedi progressi.py)
      test:     { "K7PX2M": { ... }, ... }, (vedi test_docenti.py)
      invii:    [ { ... }, ... ] }          (vedi invii.py)

Cosa vede ciascuno:
  - il docente: i suoi test (con le soluzioni) e tutti gli invii a quei test;
  - tutti: i propri invii, i test a cui hanno risposto e il test
    indicato con ?codice=... (quello aperto dal link), senza soluzioni.
"""

from flask import Blueprint, g, jsonify, request

from autenticazione import descrivi_utente, richiede_accesso
from invii import leggi_invii
from progressi import leggi_progressi
from test_docenti import leggi_test, normalizza_codice
from utilita import db

bp = Blueprint("sincronizzazione", __name__)


@bp.get("/sincronizza")
@richiede_accesso
def sincronizza():
    utente_id = g.utente["id"]
    elenco_test = {}

    # Test creati dall'utente (solo i docenti ne hanno)
    for (codice,) in db().execute("SELECT codice FROM test WHERE docente_id = ?", (utente_id,)):
        elenco_test[codice] = leggi_test(codice, con_soluzioni=True)

    invii = leggi_invii(
        "invii.studente_id = ? OR invii.test_codice IN (SELECT codice FROM test WHERE docente_id = ?)",
        (utente_id, utente_id),
    )

    # Test a cui l'utente ha risposto + test aperto dal link
    codici = {invio["codice"] for invio in invii}
    if request.args.get("codice"):
        codici.add(normalizza_codice(request.args["codice"]))
    for codice in codici - elenco_test.keys():
        test = leggi_test(codice, con_soluzioni=False)
        if test:
            elenco_test[codice] = test

    return jsonify({"ok": True, "utente": descrivi_utente(g.utente),
                    "progressi": leggi_progressi(utente_id),
                    "test": elenco_test, "invii": invii})
