"""Registrazione, accesso e uscita degli utenti.

Le password sono salvate solo come hash (scrypt, con sale casuale)
grazie a werkzeug. Dopo l'accesso il client riceve un token da
mandare in ogni richiesta nell'intestazione:
    Authorization: Bearer <token>
"""

import hashlib
import re
import secrets
from datetime import datetime, timedelta, timezone
from functools import wraps

from flask import Blueprint, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash

from database import adesso
from utilita import ErroreApi, dati_json, db

bp = Blueprint("autenticazione", __name__)

RUOLI = ("studente", "docente")
DURATA_SESSIONE = timedelta(days=7)
# Hash di una password qualsiasi: serve a impiegare lo stesso tempo
# anche quando il nome utente non esiste (così non si scopre quali esistono).
HASH_FINTO = generate_password_hash("password-che-non-esiste")


# ----- Controlli (uguali a quelli del frontend in js/auth.js) -----

def controlla_nome(nome):
    if not isinstance(nome, str) or not re.fullmatch(r"[A-Za-z0-9_]{3,20}", nome):
        raise ErroreApi("Il nome utente deve avere da 3 a 20 caratteri: lettere, numeri o trattino basso.")


def controlla_password(password):
    if not isinstance(password, str) or len(password) < 6:
        raise ErroreApi("La password deve avere almeno 6 caratteri.")
    if len(password) > 200:
        raise ErroreApi("La password è troppo lunga.")


# ----- Sessioni -----

def hash_token(token):
    return hashlib.sha256(token.encode()).hexdigest()


def crea_sessione(utente_id):
    token = secrets.token_urlsafe(32)
    ora = datetime.now(timezone.utc)
    connessione = db()
    # Pulizia delle sessioni scadute
    connessione.execute("DELETE FROM sessioni WHERE scade_il < ?", (adesso(),))
    connessione.execute(
        "INSERT INTO sessioni (token_hash, utente_id, creata_il, scade_il) VALUES (?, ?, ?, ?)",
        (hash_token(token), utente_id, adesso(),
         (ora + DURATA_SESSIONE).isoformat(timespec="milliseconds").replace("+00:00", "Z")),
    )
    connessione.commit()
    return token


def token_della_richiesta():
    intestazione = request.headers.get("Authorization", "")
    if intestazione.startswith("Bearer "):
        return intestazione[len("Bearer "):].strip()
    return None


def utente_della_richiesta():
    token = token_della_richiesta()
    if not token:
        return None
    return db().execute(
        """SELECT utenti.id, utenti.username, utenti.ruolo
           FROM sessioni JOIN utenti ON utenti.id = sessioni.utente_id
           WHERE sessioni.token_hash = ? AND sessioni.scade_il > ?""",
        (hash_token(token), adesso()),
    ).fetchone()


def richiede_accesso(funzione):
    """Decoratore: la richiesta deve avere un token valido.
    L'utente collegato è disponibile in g.utente."""
    @wraps(funzione)
    def controllata(*args, **kwargs):
        utente = utente_della_richiesta()
        if utente is None:
            raise ErroreApi("Accesso richiesto: effettua di nuovo il login.", 401)
        g.utente = utente
        return funzione(*args, **kwargs)
    return controllata


def richiede_docente(funzione):
    """Decoratore: come richiede_accesso, ma solo per i docenti."""
    @wraps(funzione)
    @richiede_accesso
    def controllata(*args, **kwargs):
        if g.utente["ruolo"] != "docente":
            raise ErroreApi("Operazione riservata ai docenti.", 403)
        return funzione(*args, **kwargs)
    return controllata


def descrivi_utente(utente):
    return {"nome": utente["username"], "ruolo": utente["ruolo"]}


# ----- API -----

@bp.post("/registrazione")
def registrazione():
    dati = dati_json()
    nome, password, ruolo = dati.get("nome"), dati.get("password"), dati.get("ruolo", "studente")
    controlla_nome(nome)
    controlla_password(password)
    if ruolo not in RUOLI:
        raise ErroreApi("Scegli se sei uno studente o un docente.")

    connessione = db()
    if connessione.execute("SELECT 1 FROM utenti WHERE username = ?", (nome,)).fetchone():
        raise ErroreApi("Questo nome utente è già in uso.", 409)

    cursore = connessione.execute(
        "INSERT INTO utenti (username, password_hash, ruolo, creato_il) VALUES (?, ?, ?, ?)",
        (nome, generate_password_hash(password), ruolo, adesso()),
    )
    connessione.commit()
    utente = {"id": cursore.lastrowid, "username": nome, "ruolo": ruolo}
    return jsonify({"ok": True, "token": crea_sessione(utente["id"]),
                    "utente": descrivi_utente(utente)}), 201


@bp.post("/accesso")
def accesso():
    dati = dati_json()
    nome, password = dati.get("nome"), dati.get("password")
    errore = ErroreApi("Nome utente o password non corretti.", 401)
    if not isinstance(nome, str) or not isinstance(password, str):
        raise errore

    utente = db().execute(
        "SELECT id, username, password_hash, ruolo FROM utenti WHERE username = ?", (nome,)
    ).fetchone()
    hash_salvato = utente["password_hash"] if utente else HASH_FINTO
    if not check_password_hash(hash_salvato, password) or utente is None:
        raise errore

    return jsonify({"ok": True, "token": crea_sessione(utente["id"]),
                    "utente": descrivi_utente(utente)})


@bp.post("/uscita")
def uscita():
    token = token_della_richiesta()
    if token:
        connessione = db()
        connessione.execute("DELETE FROM sessioni WHERE token_hash = ?", (hash_token(token),))
        connessione.commit()
    return jsonify({"ok": True})


@bp.get("/io")
@richiede_accesso
def io():
    return jsonify({"ok": True, "utente": descrivi_utente(g.utente)})
