"""Salvataggio dei progressi: XP, streak, badge, lezioni lette,
quiz superati ed esercizi risolti.

Il formato è lo stesso usato dal frontend (js/storage.js):
    { lezioniLette: [1, 2], quizSuperati: {"1": 3}, xp: 45,
      streak: 2, recordStreak: 4, ultimoGiornoAttivo: "2026-12-10",
      badge: ["primi-passi"], eserciziRisolti: ["1-saluto"] }

Logica di progressione: i progressi non si perdono mai.
Se arrivano dati più vecchi (es. da un secondo computer non
aggiornato) il server li UNISCE a quelli salvati: tiene gli XP
più alti, tutte le lezioni, tutti i badge e il miglior punteggio
di ogni quiz.
"""

import re

from flask import Blueprint, g, jsonify

from autenticazione import richiede_accesso
from database import adesso
from utilita import ErroreApi, dati_json, db

bp = Blueprint("progressi", __name__)

MASSIMO_XP = 1_000_000


def progressi_vuoti():
    return {"lezioniLette": [], "quizSuperati": {}, "xp": 0, "streak": 0,
            "recordStreak": 0, "ultimoGiornoAttivo": None, "badge": [],
            "eserciziRisolti": []}


def leggi_progressi(utente_id):
    connessione = db()
    progressi = progressi_vuoti()
    riga = connessione.execute("SELECT * FROM progressi WHERE utente_id = ?", (utente_id,)).fetchone()
    if riga:
        progressi.update(xp=riga["xp"], streak=riga["streak"], recordStreak=riga["record_streak"],
                         ultimoGiornoAttivo=riga["ultimo_giorno_attivo"])
    progressi["lezioniLette"] = [r[0] for r in connessione.execute(
        "SELECT lezione_id FROM lezioni_lette WHERE utente_id = ? ORDER BY lezione_id", (utente_id,))]
    progressi["quizSuperati"] = {str(r[0]): r[1] for r in connessione.execute(
        "SELECT lezione_id, punteggio_migliore FROM quiz_superati WHERE utente_id = ? ORDER BY lezione_id",
        (utente_id,))}
    progressi["badge"] = [r[0] for r in connessione.execute(
        "SELECT badge_id FROM badge_utenti WHERE utente_id = ? ORDER BY rowid", (utente_id,))]
    progressi["eserciziRisolti"] = [r[0] for r in connessione.execute(
        "SELECT esercizio_id FROM esercizi_risolti WHERE utente_id = ? ORDER BY rowid", (utente_id,))]
    return progressi


# ----- Controllo dei dati ricevuti -----

def intero(valore, nome, minimo=0, massimo=MASSIMO_XP):
    if isinstance(valore, bool) or not isinstance(valore, int) or not minimo <= valore <= massimo:
        raise ErroreApi(f"Valore non valido per '{nome}'.")
    return valore


def elenco_di_testi(valore, nome, schema=r"[A-Za-z0-9_-]{1,60}"):
    if not isinstance(valore, list) or len(valore) > 1000:
        raise ErroreApi(f"'{nome}' deve essere un elenco.")
    for elemento in valore:
        if not isinstance(elemento, str) or not re.fullmatch(schema, elemento):
            raise ErroreApi(f"Elemento non valido in '{nome}'.")
    return valore


def controlla_progressi(dati):
    progressi = progressi_vuoti()
    progressi.update({chiave: dati[chiave] for chiave in progressi if chiave in dati})

    intero(progressi["xp"], "xp")
    intero(progressi["streak"], "streak", massimo=100_000)
    intero(progressi["recordStreak"], "recordStreak", massimo=100_000)
    giorno = progressi["ultimoGiornoAttivo"]
    if giorno is not None and (not isinstance(giorno, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", giorno)):
        raise ErroreApi("Valore non valido per 'ultimoGiornoAttivo'.")

    if not isinstance(progressi["lezioniLette"], list):
        raise ErroreApi("'lezioniLette' deve essere un elenco.")
    for lezione in progressi["lezioniLette"]:
        intero(lezione, "lezioniLette", minimo=1, massimo=10_000)

    if not isinstance(progressi["quizSuperati"], dict):
        raise ErroreApi("'quizSuperati' deve essere un oggetto.")
    quiz = {}
    for lezione, punteggio in progressi["quizSuperati"].items():
        if not str(lezione).isdigit():
            raise ErroreApi("Lezione non valida in 'quizSuperati'.")
        quiz[int(lezione)] = intero(punteggio, "quizSuperati", massimo=1000)
    progressi["quizSuperati"] = quiz

    elenco_di_testi(progressi["badge"], "badge")
    elenco_di_testi(progressi["eserciziRisolti"], "eserciziRisolti")
    return progressi


def unisci(salvati, nuovi):
    """Unisce i progressi salvati con quelli arrivati, senza perdere niente."""
    quiz = {int(k): v for k, v in salvati["quizSuperati"].items()}
    for lezione, punteggio in nuovi["quizSuperati"].items():
        quiz[lezione] = max(punteggio, quiz.get(lezione, 0))

    # La streak è quella dell'attività più recente
    giorno_salvato = salvati["ultimoGiornoAttivo"] or ""
    giorno_nuovo = nuovi["ultimoGiornoAttivo"] or ""
    piu_recente = nuovi if giorno_nuovo >= giorno_salvato else salvati

    def unione(chiave):
        risultato = list(salvati[chiave])
        risultato += [x for x in nuovi[chiave] if x not in risultato]
        return risultato

    return {
        "xp": max(salvati["xp"], nuovi["xp"]),
        "streak": piu_recente["streak"],
        "ultimoGiornoAttivo": piu_recente["ultimoGiornoAttivo"],
        "recordStreak": max(salvati["recordStreak"], nuovi["recordStreak"], piu_recente["streak"]),
        "lezioniLette": sorted(set(salvati["lezioniLette"]) | set(nuovi["lezioniLette"])),
        "quizSuperati": quiz,
        "badge": unione("badge"),
        "eserciziRisolti": unione("eserciziRisolti"),
    }


def scrivi_progressi(utente_id, progressi):
    connessione = db()
    connessione.execute(
        """INSERT INTO progressi (utente_id, xp, streak, record_streak, ultimo_giorno_attivo, aggiornato_il)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT (utente_id) DO UPDATE SET
               xp = excluded.xp, streak = excluded.streak,
               record_streak = excluded.record_streak,
               ultimo_giorno_attivo = excluded.ultimo_giorno_attivo,
               aggiornato_il = excluded.aggiornato_il""",
        (utente_id, progressi["xp"], progressi["streak"], progressi["recordStreak"],
         progressi["ultimoGiornoAttivo"], adesso()),
    )
    connessione.executemany("INSERT OR IGNORE INTO lezioni_lette VALUES (?, ?)",
                            [(utente_id, x) for x in progressi["lezioniLette"]])
    connessione.executemany(
        """INSERT INTO quiz_superati VALUES (?, ?, ?)
           ON CONFLICT (utente_id, lezione_id) DO UPDATE SET punteggio_migliore = excluded.punteggio_migliore""",
        [(utente_id, lezione, punteggio) for lezione, punteggio in progressi["quizSuperati"].items()])
    connessione.executemany("INSERT OR IGNORE INTO badge_utenti VALUES (?, ?)",
                            [(utente_id, x) for x in progressi["badge"]])
    connessione.executemany("INSERT OR IGNORE INTO esercizi_risolti VALUES (?, ?)",
                            [(utente_id, x) for x in progressi["eserciziRisolti"]])
    connessione.commit()


# ----- API -----

@bp.get("/progressi")
@richiede_accesso
def dammi_progressi():
    return jsonify({"ok": True, "progressi": leggi_progressi(g.utente["id"])})


@bp.put("/progressi")
@richiede_accesso
def salva_progressi():
    nuovi = controlla_progressi(dati_json().get("progressi") or {})
    salvati = leggi_progressi(g.utente["id"])
    scrivi_progressi(g.utente["id"], unisci(salvati, nuovi))
    return jsonify({"ok": True, "progressi": leggi_progressi(g.utente["id"])})
