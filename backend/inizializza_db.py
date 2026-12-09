"""Crea il database con tutte le tabelle.

Uso:  python inizializza_db.py
"""

from database import inizializza, percorso_db

inizializza()
print("Database inizializzato in:", percorso_db())
