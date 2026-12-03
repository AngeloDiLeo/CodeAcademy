// =====================================================
// Gamification: punti esperienza (XP) e livelli.
// Tutte le regole su punti e premi stanno in questo file,
// così si possono modificare senza toccare il resto.
// =====================================================

// Punti assegnati per ogni azione
const XP_LETTURA_LEZIONE = 10;   // prima volta che si arriva all'ultimo blocco
const XP_QUIZ_PERFETTO = 15;     // bonus se il quiz è tutto giusto
// Superando un quiz si ottengono gli XP indicati nella lezione (lezione.xp)

// XP necessari per raggiungere ogni livello
const LIVELLI = [
  { numero: 1, nome: "Principiante", xpMinimi: 0 },
  { numero: 2, nome: "Apprendista", xpMinimi: 40 },
  { numero: 3, nome: "Programmatore", xpMinimi: 100 },
  { numero: 4, nome: "Esperto", xpMinimi: 170 },
  { numero: 5, nome: "Maestro Python", xpMinimi: 240 }
];

// Restituisce il livello corrispondente agli XP posseduti
function calcolaLivello(xp) {
  let livello = LIVELLI[0];
  LIVELLI.forEach(function (l) {
    if (xp >= l.xpMinimi) {
      livello = l;
    }
  });
  return livello;
}

// Informazioni per disegnare la barra del livello
function avanzamentoLivello(xp) {
  const attuale = calcolaLivello(xp);
  const prossimo = LIVELLI[attuale.numero]; // undefined se siamo al massimo
  if (!prossimo) {
    return { attuale: attuale, prossimo: null, percentuale: 100, mancanti: 0 };
  }
  const fatti = xp - attuale.xpMinimi;
  const necessari = prossimo.xpMinimi - attuale.xpMinimi;
  return {
    attuale: attuale,
    prossimo: prossimo,
    percentuale: Math.round((fatti / necessari) * 100),
    mancanti: prossimo.xpMinimi - xp
  };
}

// Aggiunge XP all'utente.
// Restituisce un riepilogo che le pagine usano per avvisare l'utente.
function aggiungiXp(progressi, quantita, motivo) {
  const livelloPrima = calcolaLivello(progressi.xp);
  progressi.xp += quantita;
  const livelloDopo = calcolaLivello(progressi.xp);

  return {
    xp: quantita,
    motivo: motivo,
    nuovoLivello: livelloDopo.numero > livelloPrima.numero ? livelloDopo : null
  };
}
