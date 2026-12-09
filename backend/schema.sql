CREATE TABLE IF NOT EXISTS utenti (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    username TEXT NOT NULL,
    livelli_completati INTEGER NOT NULL DEFAULT 0
        CHECK (livelli_completati >= 0)
);
