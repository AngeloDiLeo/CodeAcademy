"""Connessione al database SQLite di CodeAcademy."""

import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

CARTELLA = Path(__file__).resolve().parent
SCHEMA = CARTELLA / "schema.sql"

# Il percorso si può cambiare con la variabile CODEACADEMY_DB
# (i test automatici usano un database temporaneo).
PERCORSO_PREDEFINITO = CARTELLA / "codeacademy.db"


def percorso_db():
    return Path(os.environ.get("CODEACADEMY_DB", PERCORSO_PREDEFINITO))


def connetti(percorso=None):
    """Apre una connessione con le chiavi esterne attive e le righe
    leggibili per nome (riga["username"])."""
    connessione = sqlite3.connect(percorso or percorso_db())
    connessione.row_factory = sqlite3.Row
    connessione.execute("PRAGMA foreign_keys = ON")
    return connessione


def inizializza(percorso=None):
    """Crea le tabelle se non esistono ancora."""
    with connetti(percorso) as connessione:
        connessione.executescript(SCHEMA.read_text(encoding="utf-8"))


def adesso():
    """Data e ora attuali in formato ISO, come nel frontend
    (es. "2026-12-09T15:30:00.000Z")."""
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
