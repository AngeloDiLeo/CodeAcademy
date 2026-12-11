"""Banca domande di Python: controllo e caricamento di domande.json."""

import json
import random
import re

from flask import Blueprint, jsonify, request

from autenticazione import richiede_accesso
from database import CARTELLA
from utilita import ErroreApi, dati_json, db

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


# ----- API -----
# Domande di allenamento a due risposte: il client riceve le
# domande senza la soluzione e chiede al server se ha risposto bene.

bp = Blueprint("banca_domande", __name__)
MASSIMO_PER_RICHIESTA = 30


@bp.get("/domande")
@richiede_accesso
def domande_casuali():
    """Es. /api/domande?difficolta=facile&numero=5"""
    difficolta = request.args.get("difficolta")
    if difficolta is not None and difficolta not in DIFFICOLTA:
        raise ErroreApi("Difficoltà non valida: usa facile, medio o difficile.")
    numero = request.args.get("numero", "10")
    if not numero.isdigit() or not 1 <= int(numero) <= MASSIMO_PER_RICHIESTA:
        raise ErroreApi(f"Il numero di domande deve essere tra 1 e {MASSIMO_PER_RICHIESTA}.")

    righe = db().execute(
        """SELECT * FROM banca_domande WHERE (? IS NULL OR difficolta = ?)
           ORDER BY random() LIMIT ?""",
        (difficolta, difficolta, int(numero)),
    ).fetchall()
    domande = []
    for riga in righe:
        opzioni = [riga["risposta_corretta"], riga["risposta_errata"]]
        random.shuffle(opzioni)  # la risposta giusta non è sempre la prima
        domande.append({"id": riga["id"], "difficolta": riga["difficolta"],
                        "domanda": riga["domanda"], "opzioni": opzioni})
    return jsonify({"ok": True, "domande": domande})


@bp.post("/domande/<id_domanda>/verifica")
@richiede_accesso
def verifica_risposta(id_domanda):
    riga = db().execute("SELECT * FROM banca_domande WHERE id = ?", (id_domanda.upper(),)).fetchone()
    if riga is None:
        raise ErroreApi("Domanda non trovata.", 404)
    risposta = dati_json().get("risposta")
    if not isinstance(risposta, str):
        raise ErroreApi("Manca la risposta.")
    return jsonify({"ok": True, "giusta": risposta.strip() == riga["risposta_corretta"].strip(),
                    "rispostaCorretta": riga["risposta_corretta"]})
