"""Funzioni comuni a tutte le API: database della richiesta,
lettura dei dati JSON e risposte di errore."""

from flask import current_app, g, jsonify, request

import database


def db():
    """Connessione al database, aperta una volta sola per richiesta."""
    if "db" not in g:
        g.db = database.connetti(current_app.config["PERCORSO_DB"])
    return g.db


def chiudi_db(_eccezione=None):
    connessione = g.pop("db", None)
    if connessione is not None:
        connessione.close()


class ErroreApi(Exception):
    """Errore da mostrare all'utente, es. raise ErroreApi("Test non trovato", 404)."""

    def __init__(self, messaggio, codice=400):
        super().__init__(messaggio)
        self.messaggio = messaggio
        self.codice = codice


def risposta_errore(messaggio, codice):
    return jsonify({"ok": False, "errore": messaggio}), codice


def dati_json():
    """Il corpo JSON della richiesta (deve essere un oggetto)."""
    dati = request.get_json(silent=True)
    if not isinstance(dati, dict):
        raise ErroreApi("Dati mancanti o non validi.")
    return dati


def testo(dati, campo, massimo, obbligatorio=True):
    """Legge un campo di testo, togliendo gli spazi all'inizio e alla fine."""
    valore = dati.get(campo, "")
    if not isinstance(valore, str):
        raise ErroreApi(f"Il campo '{campo}' deve essere un testo.")
    valore = valore.strip()
    if obbligatorio and not valore:
        raise ErroreApi(f"Il campo '{campo}' è obbligatorio.")
    if len(valore) > massimo:
        raise ErroreApi(f"Il campo '{campo}' può avere al massimo {massimo} caratteri.")
    return valore
