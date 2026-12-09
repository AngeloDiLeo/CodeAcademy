import sqlite3
from pathlib import Path


cartella = Path(__file__).resolve().parent
schema = (cartella / "schema.sql").read_text(encoding="utf-8")
percorso_db = cartella / "codeacademy.db"

with sqlite3.connect(percorso_db) as connessione:
    connessione.executescript(schema)

print("Database inizializzato in:", percorso_db)
