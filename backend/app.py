"""Server di CodeAcademy: API REST con database SQLite.

Avvio:
    pip install -r requirements.txt
    python inizializza_db.py
    python app.py

Il server risponde su http://localhost:8000:
  - /api/...   le API usate dal sito (vedi README.md)
  - /...       le pagine del sito (login.html, index.html, ...)
"""

import os
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_from_directory
from werkzeug.exceptions import HTTPException

import database
import autenticazione
import banca_domande
import progressi
import test_docenti
import invii
import sincronizzazione
from utilita import ErroreApi, chiudi_db, risposta_errore

PORTA = int(os.environ.get("PORTA", 8000))
CARTELLA_SITO = database.CARTELLA.parent
# Il server mostra solo i file del sito, mai il database o il codice Python
ESTENSIONI_SITO = {".html", ".css", ".js", ".png", ".jpg", ".jpeg", ".svg", ".ico", ".webp"}


def crea_app(percorso_db=None):
    app = Flask(__name__, static_folder=None)
    app.json.ensure_ascii = False  # lettere accentate leggibili nelle risposte
    app.config["MAX_CONTENT_LENGTH"] = 200 * 1024  # al massimo 200 KB per richiesta
    app.config["PERCORSO_DB"] = Path(percorso_db or database.percorso_db())
    database.inizializza(app.config["PERCORSO_DB"])
    # Al primo avvio la banca domande è vuota: la carichiamo da domande.json
    with database.connetti(app.config["PERCORSO_DB"]) as connessione:
        if connessione.execute("SELECT COUNT(*) FROM banca_domande").fetchone()[0] == 0:
            banca_domande.carica_banca_domande(connessione)

    app.register_blueprint(autenticazione.bp, url_prefix="/api")
    app.register_blueprint(progressi.bp, url_prefix="/api")
    app.register_blueprint(test_docenti.bp, url_prefix="/api")
    app.register_blueprint(invii.bp, url_prefix="/api")
    app.register_blueprint(banca_domande.bp, url_prefix="/api")
    app.register_blueprint(sincronizzazione.bp, url_prefix="/api")
    app.teardown_appcontext(chiudi_db)

    # Il sito può essere aperto anche da un altro indirizzo (es. Live Server
    # di VS Code sulla porta 5500): permettiamo le richieste da altre origini.
    # Non si usano cookie, l'accesso passa dal token, quindi è sicuro.
    @app.after_request
    def intestazioni_cors(risposta):
        if request.path.startswith("/api/"):
            risposta.headers["Access-Control-Allow-Origin"] = "*"
            risposta.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
            risposta.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
        return risposta

    # ----- Errori sempre in JSON per le API -----

    @app.errorhandler(ErroreApi)
    def errore_api(errore):
        return risposta_errore(errore.messaggio, errore.codice)

    messaggi = {404: "Indirizzo non trovato.", 405: "Metodo non permesso.",
                413: "Dati troppo grandi."}

    @app.errorhandler(HTTPException)
    def errore_http(errore):
        if request.path.startswith("/api/"):
            return risposta_errore(messaggi.get(errore.code, errore.name), errore.code)
        return errore

    # ----- Pagine del sito -----

    @app.get("/")
    def pagina_iniziale():
        return send_from_directory(CARTELLA_SITO, "index.html")

    @app.get("/<path:percorso>")
    def file_del_sito(percorso):
        parti = Path(percorso).parts
        if (parti[0] == "backend" or any(parte.startswith(".") for parte in parti)
                or Path(percorso).suffix.lower() not in ESTENSIONI_SITO):
            abort(404)
        return send_from_directory(CARTELLA_SITO, percorso)

    @app.get("/api/stato")
    def stato():
        return jsonify({"ok": True, "servizio": "CodeAcademy"})

    return app


if __name__ == "__main__":
    crea_app().run(host="127.0.0.1", port=PORTA, debug=os.environ.get("DEBUG") == "1")
