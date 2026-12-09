-- =====================================================
-- Database di CodeAcademy (SQLite)
--
-- Gruppi di tabelle:
--   1. utenti e sessioni (accesso)
--   2. progressi e gamification (XP, streak, badge, lezioni)
--   3. test dei docenti, invii degli studenti e feedback
--   4. banca domande di Python
-- =====================================================

PRAGMA foreign_keys = ON;

-- ----- 1. Utenti e sessioni -----

CREATE TABLE IF NOT EXISTS utenti (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    ruolo         TEXT NOT NULL DEFAULT 'studente'
                  CHECK (ruolo IN ('studente', 'docente')),
    creato_il     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Ogni accesso crea una sessione. Nel database si salva solo
-- l'hash del token: chi legge il file .db non può usarlo.
CREATE TABLE IF NOT EXISTS sessioni (
    token_hash TEXT PRIMARY KEY,
    utente_id  INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    creata_il  TEXT NOT NULL,
    scade_il   TEXT NOT NULL
);

-- ----- 2. Progressi e gamification -----

CREATE TABLE IF NOT EXISTS progressi (
    utente_id            INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
    xp                   INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    streak               INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0),
    record_streak        INTEGER NOT NULL DEFAULT 0 CHECK (record_streak >= 0),
    ultimo_giorno_attivo TEXT,           -- "AAAA-MM-GG"
    aggiornato_il        TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS lezioni_lette (
    utente_id  INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    lezione_id INTEGER NOT NULL,
    PRIMARY KEY (utente_id, lezione_id)
);

CREATE TABLE IF NOT EXISTS quiz_superati (
    utente_id          INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    lezione_id         INTEGER NOT NULL,
    punteggio_migliore INTEGER NOT NULL CHECK (punteggio_migliore >= 0),
    PRIMARY KEY (utente_id, lezione_id)
);

CREATE TABLE IF NOT EXISTS badge_utenti (
    utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    badge_id  TEXT NOT NULL,
    PRIMARY KEY (utente_id, badge_id)
);

-- Esercizi risolti nell'editor (parte di Giovanni)
CREATE TABLE IF NOT EXISTS esercizi_risolti (
    utente_id    INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    esercizio_id TEXT NOT NULL,
    PRIMARY KEY (utente_id, esercizio_id)
);

-- ----- 3. Test, invii e feedback -----

CREATE TABLE IF NOT EXISTS test (
    codice      TEXT PRIMARY KEY,        -- es. "K7PX2M", usato nel link
    docente_id  INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    titolo      TEXT NOT NULL,
    descrizione TEXT NOT NULL DEFAULT '',
    creato_il   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS domande_test (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    test_codice TEXT NOT NULL REFERENCES test(codice) ON DELETE CASCADE,
    posizione   INTEGER NOT NULL,        -- 0 = prima domanda
    testo       TEXT NOT NULL,
    corretta    INTEGER NOT NULL,        -- posizione dell'opzione giusta
    UNIQUE (test_codice, posizione)
);

CREATE TABLE IF NOT EXISTS opzioni_domanda (
    domanda_id INTEGER NOT NULL REFERENCES domande_test(id) ON DELETE CASCADE,
    posizione  INTEGER NOT NULL,
    testo      TEXT NOT NULL,
    PRIMARY KEY (domanda_id, posizione)
);

-- Un solo invio per studente e per test
CREATE TABLE IF NOT EXISTS invii (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    test_codice TEXT NOT NULL REFERENCES test(codice) ON DELETE CASCADE,
    studente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
    punteggio   INTEGER NOT NULL,
    totale      INTEGER NOT NULL,
    inviato_il  TEXT NOT NULL,
    UNIQUE (test_codice, studente_id)
);

CREATE TABLE IF NOT EXISTS risposte_invio (
    invio_id          INTEGER NOT NULL REFERENCES invii(id) ON DELETE CASCADE,
    posizione_domanda INTEGER NOT NULL,
    scelta            INTEGER NOT NULL,
    PRIMARY KEY (invio_id, posizione_domanda)
);

CREATE TABLE IF NOT EXISTS feedback (
    invio_id   INTEGER PRIMARY KEY REFERENCES invii(id) ON DELETE CASCADE,
    testo      TEXT NOT NULL,
    scritto_il TEXT NOT NULL,
    letto      INTEGER NOT NULL DEFAULT 0 CHECK (letto IN (0, 1))
);

-- ----- 4. Banca domande di Python -----

CREATE TABLE IF NOT EXISTS banca_domande (
    id                TEXT PRIMARY KEY,  -- es. "PY001"
    difficolta        TEXT NOT NULL CHECK (difficolta IN ('facile', 'medio', 'difficile')),
    domanda           TEXT NOT NULL,
    risposta_corretta TEXT NOT NULL,
    risposta_errata   TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS indice_test_docente ON test (docente_id);
CREATE INDEX IF NOT EXISTS indice_invii_studente ON invii (studente_id);
CREATE INDEX IF NOT EXISTS indice_sessioni_utente ON sessioni (utente_id);
