"""Crea il database con tutte le tabelle e carica la banca domande.

Uso:  python inizializza_db.py
Si può rieseguire senza perdere i dati: le tabelle già esistenti
restano e le domande vengono solo aggiornate.
"""

from banca_domande import carica_banca_domande
from database import connetti, inizializza, percorso_db

inizializza()
with connetti() as connessione:
    numero = carica_banca_domande(connessione)

print("Database inizializzato in:", percorso_db())
print("Domande caricate nella banca:", numero)
