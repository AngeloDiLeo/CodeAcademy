"""Test automatici delle API (usano un database temporaneo).

Uso:  python -m unittest -v
"""

import tempfile
import unittest
from pathlib import Path

from app import crea_app
from banca_domande import controlla_domande, leggi_domande


class BaseApi(unittest.TestCase):
    def setUp(self):
        self.cartella = tempfile.TemporaryDirectory()
        self.app = crea_app(Path(self.cartella.name) / "test.db")
        self.client = self.app.test_client()

    def tearDown(self):
        self.cartella.cleanup()

    def registra(self, nome, ruolo="studente", password="segreta1"):
        risposta = self.client.post("/api/registrazione",
                                    json={"nome": nome, "password": password, "ruolo": ruolo})
        self.assertEqual(risposta.status_code, 201, risposta.json)
        return {"Authorization": "Bearer " + risposta.json["token"]}

    def crea_test(self, docente, codice="ABCDEF"):
        risposta = self.client.post("/api/test", headers=docente, json={
            "codice": codice, "titolo": "Verifica variabili", "descrizione": "Fine modulo 1",
            "domande": [
                {"testo": "Quale nome è valido?", "opzioni": ["2numero", "numero_2"], "corretta": 1},
                {"testo": "Cosa stampa print(2 + 3)?", "opzioni": ["23", "5", "2 + 3"], "corretta": 1},
            ]})
        self.assertEqual(risposta.status_code, 201, risposta.json)
        return risposta.json["test"]


class TestAutenticazione(BaseApi):
    def test_registrazione_e_accesso(self):
        self.registra("Angelo")
        risposta = self.client.post("/api/accesso", json={"nome": "angelo", "password": "segreta1"})
        self.assertEqual(risposta.status_code, 200)
        self.assertEqual(risposta.json["utente"], {"nome": "Angelo", "ruolo": "studente"})

    def test_password_sbagliata_e_utente_inesistente(self):
        self.registra("Angelo")
        for nome, password in (("Angelo", "sbagliata"), ("Nessuno", "segreta1")):
            risposta = self.client.post("/api/accesso", json={"nome": nome, "password": password})
            self.assertEqual(risposta.status_code, 401)
            self.assertEqual(risposta.json["errore"], "Nome utente o password non corretti.")

    def test_dati_non_validi(self):
        casi = [{"nome": "ab", "password": "segreta1"}, {"nome": "Mario", "password": "123"},
                {"nome": "Mario", "password": "segreta1", "ruolo": "admin"}]
        for dati in casi:
            self.assertEqual(self.client.post("/api/registrazione", json=dati).status_code, 400)

    def test_nome_gia_usato(self):
        self.registra("Angelo")
        risposta = self.client.post("/api/registrazione", json={"nome": "ANGELO", "password": "segreta1"})
        self.assertEqual(risposta.status_code, 409)

    def test_password_non_salvata_in_chiaro(self):
        self.registra("Angelo")
        with self.app.app_context():
            from utilita import db
            hash_salvato = db().execute("SELECT password_hash FROM utenti").fetchone()[0]
        self.assertNotIn("segreta1", hash_salvato)

    def test_uscita_invalida_il_token(self):
        utente = self.registra("Angelo")
        self.assertEqual(self.client.get("/api/io", headers=utente).status_code, 200)
        self.client.post("/api/uscita", headers=utente)
        self.assertEqual(self.client.get("/api/io", headers=utente).status_code, 401)

    def test_senza_token(self):
        self.assertEqual(self.client.get("/api/progressi").status_code, 401)


class TestProgressi(BaseApi):
    def test_salvataggio_e_unione(self):
        utente = self.registra("Angelo")
        primi = {"lezioniLette": [1, 2], "quizSuperati": {"1": 2}, "xp": 45, "streak": 2,
                 "recordStreak": 2, "ultimoGiornoAttivo": "2026-12-10", "badge": ["primi-passi"],
                 "eserciziRisolti": ["1-saluto"]}
        self.client.put("/api/progressi", headers=utente, json={"progressi": primi})
        # Dati più vecchi da un altro computer: non si perde niente
        vecchi = {"lezioniLette": [3], "quizSuperati": {"1": 3}, "xp": 10, "streak": 1,
                  "recordStreak": 1, "ultimoGiornoAttivo": "2026-12-09", "badge": ["primo-quiz"]}
        progressi = self.client.put("/api/progressi", headers=utente,
                                    json={"progressi": vecchi}).json["progressi"]
        self.assertEqual(progressi["xp"], 45)
        self.assertEqual(progressi["lezioniLette"], [1, 2, 3])
        self.assertEqual(progressi["quizSuperati"], {"1": 3})
        self.assertEqual(progressi["badge"], ["primi-passi", "primo-quiz"])
        self.assertEqual(progressi["streak"], 2)

    def test_progressi_non_validi(self):
        utente = self.registra("Angelo")
        for sbagliati in ({"xp": -5}, {"xp": "tanti"}, {"lezioniLette": "1"}, {"badge": ["<script>"]}):
            risposta = self.client.put("/api/progressi", headers=utente, json={"progressi": sbagliati})
            self.assertEqual(risposta.status_code, 400, sbagliati)


class TestTestEInvii(BaseApi):
    def setUp(self):
        super().setUp()
        self.docente = self.registra("ProfRossi", "docente")
        self.studente = self.registra("Luca")

    def test_solo_i_docenti_creano_test(self):
        risposta = self.client.post("/api/test", headers=self.studente, json={"titolo": "x"})
        self.assertEqual(risposta.status_code, 403)

    def test_controllo_delle_domande(self):
        risposta = self.client.post("/api/test", headers=self.docente, json={
            "titolo": "x", "domande": [{"testo": "?", "opzioni": ["a", "b"], "corretta": 5}]})
        self.assertEqual(risposta.status_code, 400)

    def test_studente_non_vede_le_soluzioni(self):
        self.crea_test(self.docente)
        test = self.client.get("/api/test/abcdef", headers=self.studente).json["test"]
        self.assertNotIn("corretta", test["domande"][0])
        test = self.client.get("/api/test/ABCDEF", headers=self.docente).json["test"]
        self.assertEqual(test["domande"][0]["corretta"], 1)

    def test_invio_corretto_dal_server(self):
        self.crea_test(self.docente)
        risposta = self.client.post("/api/test/ABCDEF/invii", headers=self.studente,
                                    json={"risposte": [1, 0]})
        self.assertEqual(risposta.status_code, 201)
        self.assertEqual((risposta.json["invio"]["punteggio"], risposta.json["invio"]["totale"]), (1, 2))
        # Un solo invio per studente
        risposta = self.client.post("/api/test/ABCDEF/invii", headers=self.studente,
                                    json={"risposte": [1, 1]})
        self.assertEqual(risposta.status_code, 409)

    def test_risposte_mancanti(self):
        self.crea_test(self.docente)
        risposta = self.client.post("/api/test/ABCDEF/invii", headers=self.studente, json={"risposte": [1]})
        self.assertEqual(risposta.status_code, 400)

    def test_report_e_feedback(self):
        self.crea_test(self.docente)
        invio = self.client.post("/api/test/ABCDEF/invii", headers=self.studente,
                                 json={"risposte": [1, 1]}).json["invio"]
        # Lo studente non può vedere il report né scrivere feedback
        self.assertEqual(self.client.get("/api/test/ABCDEF/invii", headers=self.studente).status_code, 403)
        url_feedback = f"/api/invii/{invio['id']}/feedback"
        self.assertEqual(self.client.put(url_feedback, headers=self.studente,
                                         json={"testo": "Bravo!"}).status_code, 403)

        report = self.client.get("/api/test/ABCDEF/invii", headers=self.docente).json["invii"]
        self.assertEqual(len(report), 1)
        self.client.put(url_feedback, headers=self.docente, json={"testo": "Ottimo lavoro!"})

        mio = self.client.get("/api/invii/miei", headers=self.studente).json["invii"][0]
        self.assertEqual(mio["feedback"]["testo"], "Ottimo lavoro!")
        self.assertFalse(mio["feedback"]["letto"])
        self.client.post(f"/api/invii/{invio['id']}/letto", headers=self.studente)
        mio = self.client.get("/api/invii/miei", headers=self.studente).json["invii"][0]
        self.assertTrue(mio["feedback"]["letto"])

    def test_eliminazione_cancella_anche_gli_invii(self):
        self.crea_test(self.docente)
        self.client.post("/api/test/ABCDEF/invii", headers=self.studente, json={"risposte": [1, 1]})
        self.assertEqual(self.client.delete("/api/test/ABCDEF", headers=self.studente).status_code, 403)
        self.assertEqual(self.client.delete("/api/test/ABCDEF", headers=self.docente).status_code, 200)
        self.assertEqual(self.client.get("/api/invii/miei", headers=self.studente).json["invii"], [])

    def test_sincronizzazione(self):
        self.crea_test(self.docente)
        dati = self.client.get("/api/sincronizza?codice=abcdef", headers=self.studente).json
        self.assertIn("ABCDEF", dati["test"])
        self.assertNotIn("corretta", dati["test"]["ABCDEF"]["domande"][0])
        dati = self.client.get("/api/sincronizza", headers=self.docente).json
        self.assertEqual(dati["utente"]["ruolo"], "docente")
        self.assertEqual(dati["test"]["ABCDEF"]["domande"][1]["corretta"], 1)


class TestBancaDomande(BaseApi):
    def test_file_domande_valido(self):
        domande = leggi_domande()
        self.assertEqual(controlla_domande(domande), [])
        self.assertGreaterEqual(len(domande), 30)

    def test_errori_trovati(self):
        errori = controlla_domande([
            {"id": "PY001", "difficolta": "facile", "domanda": "?", "risposta_corretta": "a",
             "risposta_errata": "a"},
            {"id": "PY001", "difficolta": "impossibile", "domanda": "?", "risposta_corretta": "a",
             "risposta_errata": "b"},
        ])
        self.assertEqual(len(errori), 3)

    def test_domande_e_verifica(self):
        utente = self.registra("Angelo")
        domande = self.client.get("/api/domande?difficolta=facile&numero=5", headers=utente).json["domande"]
        self.assertEqual(len(domande), 5)
        self.assertTrue(all(d["difficolta"] == "facile" for d in domande))
        domanda = domande[0]
        risultati = [self.client.post(f"/api/domande/{domanda['id']}/verifica", headers=utente,
                                      json={"risposta": opzione}).json["giusta"]
                     for opzione in domanda["opzioni"]]
        self.assertEqual(sorted(risultati), [False, True])


class TestSito(BaseApi):
    def test_file_protetti(self):
        for percorso in ("/backend/app.py", "/backend/codeacademy.db", "/.git/config", "/README.md"):
            self.assertEqual(self.client.get(percorso).status_code, 404, percorso)


if __name__ == "__main__":
    unittest.main()
