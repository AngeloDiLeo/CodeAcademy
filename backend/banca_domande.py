"""Banca domande di Python: controllo e caricamento di domande.json."""

import json
import re

from database import CARTELLA

FILE_DOMANDE = CARTELLA / "domande.json"
DIFFICOLTA = ("facile", "medio", "difficile")
CAMPI = ("id", "difficolta", "domanda", "risposta_corretta", "risposta_errata")


def controlla_domande(domande):
    """Restituisce l'elenco degli errori trovati (vuoto se è tutto giusto)."""
    errori = []
    visti = set()
    for numero, domanda in enumerate(domande, start=1):
        nome = domanda.get("id", f"domanda n. {numero}")
        mancanti = [campo for campo in CAMPI if not str(domanda.get(campo, "")).strip()]
        if mancanti:
            errori.append(f"{nome}: mancano i campi {', '.join(mancanti)}")
            continue
        if not re.fullmatch(r"PY\d{3}", domanda["id"]):
            errori.append(f"{nome}: l'id deve avere la forma PY001")
        if domanda["id"] in visti:
            errori.append(f"{nome}: id ripetuto")
        visti.add(domanda["id"])
        if domanda["difficolta"] not in DIFFICOLTA:
            errori.append(f"{nome}: difficoltà non valida ({domanda['difficolta']})")
        if domanda["risposta_corretta"].strip() == domanda["risposta_errata"].strip():
            errori.append(f"{nome}: la risposta giusta e quella sbagliata sono uguali")
    return errori


def leggi_domande():
    with open(FILE_DOMANDE, encoding="utf-8") as file:
        return json.load(file)


def carica_banca_domande(connessione):
    """Inserisce (o aggiorna) le domande di domande.json nel database.
    Se il file contiene errori non carica niente."""
    domande = leggi_domande()
    errori = controlla_domande(domande)
    if errori:
        raise ValueError("Errori in domande.json:\n- " + "\n- ".join(errori))
    connessione.executemany(
        """INSERT INTO banca_domande (id, difficolta, domanda, risposta_corretta, risposta_errata)
           VALUES (:id, :difficolta, :domanda, :risposta_corretta, :risposta_errata)
           ON CONFLICT (id) DO UPDATE SET
               difficolta = excluded.difficolta,
               domanda = excluded.domanda,
               risposta_corretta = excluded.risposta_corretta,
               risposta_errata = excluded.risposta_errata""",
        domande,
    )
    return len(domande)
