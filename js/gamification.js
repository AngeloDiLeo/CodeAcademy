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

// =====================================================
// Streak giornaliera: giorni consecutivi in cui l'utente
// ha studiato (letto una lezione o completato un quiz).
// =====================================================

const XP_STREAK_GIORNALIERA = 5; // bonus per ogni nuovo giorno di studio

// Data nel formato "AAAA-MM-GG" usando l'ora locale
function dataInTesto(data) {
  const mese = String(data.getMonth() + 1).padStart(2, "0");
  const giorno = String(data.getDate()).padStart(2, "0");
  return data.getFullYear() + "-" + mese + "-" + giorno;
}

function oggi() {
  return dataInTesto(new Date());
}

function ieri() {
  const data = new Date();
  data.setDate(data.getDate() - 1);
  return dataInTesto(data);
}

// Da chiamare ogni volta che l'utente fa un'attività.
// Restituisce un premio solo il primo giorno di attività della giornata.
function registraAttivita(progressi) {
  if (progressi.ultimoGiornoAttivo === oggi()) {
    return null; // oggi ha già studiato: la streak è già contata
  }

  if (progressi.ultimoGiornoAttivo === ieri()) {
    progressi.streak += 1;      // giorno consecutivo
  } else {
    progressi.streak = 1;       // streak interrotta: si riparte
  }
  progressi.ultimoGiornoAttivo = oggi();
  progressi.recordStreak = Math.max(progressi.recordStreak, progressi.streak);

  return aggiungiXp(progressi, XP_STREAK_GIORNALIERA, "Streak di " + progressi.streak + (progressi.streak === 1 ? " giorno" : " giorni"));
}

// Streak da mostrare: se l'ultimo giorno attivo è prima di ieri
// la serie è ormai interrotta, quindi vale 0.
function streakAttuale(progressi) {
  if (progressi.ultimoGiornoAttivo === oggi() || progressi.ultimoGiornoAttivo === ieri()) {
    return progressi.streak;
  }
  return 0;
}

// =====================================================
// Badge: riconoscimenti che si sbloccano al verificarsi
// di una condizione. Per aggiungerne uno basta
// aggiungere un elemento a questa lista.
// =====================================================

// Conta i quiz completati senza errori
function contaQuizPerfetti(progressi) {
  return LEZIONI.filter(function (lezione) {
    return progressi.quizSuperati[lezione.id] === lezione.quiz.length;
  }).length;
}

const BADGE = [
  {
    id: "primi-passi",
    icona: "&#128099;",
    nome: "Primi passi",
    descrizione: "Leggi la tua prima lezione",
    condizione: function (p) { return p.lezioniLette.length >= 1; }
  },
  {
    id: "primo-quiz",
    icona: "&#9989;",
    nome: "Primo quiz",
    descrizione: "Supera il tuo primo quiz",
    condizione: function (p) { return Object.keys(p.quizSuperati).length >= 1; }
  },
  {
    id: "perfezionista",
    icona: "&#127919;",
    nome: "Perfezionista",
    descrizione: "Completa un quiz senza errori",
    condizione: function (p) { return contaQuizPerfetti(p) >= 1; }
  },
  {
    id: "costante",
    icona: "&#128293;",
    nome: "Costante",
    descrizione: "Studia per 3 giorni di fila",
    condizione: function (p) { return p.recordStreak >= 3; }
  },
  {
    id: "inarrestabile",
    icona: "&#9889;",
    nome: "Inarrestabile",
    descrizione: "Studia per 7 giorni di fila",
    condizione: function (p) { return p.recordStreak >= 7; }
  },
  {
    id: "cento-xp",
    icona: "&#11088;",
    nome: "100 XP",
    descrizione: "Raggiungi 100 punti esperienza",
    condizione: function (p) { return p.xp >= 100; }
  },
  {
    id: "percorso-completo",
    icona: "&#127942;",
    nome: "Percorso completato",
    descrizione: "Supera tutti i quiz del percorso",
    condizione: function (p) {
      return LEZIONI.every(function (l) { return p.quizSuperati[l.id] !== undefined; });
    }
  }
];

// Controlla tutti i badge e assegna quelli appena conquistati.
// Restituisce la lista dei badge nuovi (vuota se non ce ne sono).
function controllaBadge(progressi) {
  const nuovi = [];
  BADGE.forEach(function (badge) {
    const giaPreso = progressi.badge.includes(badge.id);
    if (!giaPreso && badge.condizione(progressi)) {
      progressi.badge.push(badge.id);
      nuovi.push(badge);
    }
  });
  return nuovi;
}
