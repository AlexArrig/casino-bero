// Rosa Juventus 2026-2027 — Allenatore: Luciano Spalletti (3-4-2-1 / 4-2-3-1)

export const JUVE_COACH = 'Luciano Spalletti';

export const JUVE_STARTERS_2026 = [
  // Portiere
  { name: 'Guglielmo Vicario', number: 25, role: 'Portiere' },
  // Difensori (undici tipo + rotazione stabile)
  { name: 'Pierre Kalulu', number: 15, role: 'Difensore' },
  { name: 'Bremer', number: 3, role: 'Difensore' },
  { name: 'Jhon Lucumí', number: 26, role: 'Difensore' },
  { name: 'Zeki Çelik', number: 2, role: 'Difensore' },
  { name: 'Andrea Cambiaso', number: 20, role: 'Difensore' },
  // Centrocampisti (undici tipo + rotazione stabile)
  { name: 'Teun Koopmeiners', number: 8, role: 'Centrocampista' },
  { name: 'Douglas Luiz', number: 12, role: 'Centrocampista' },
  { name: 'Pape Matar Sarr', number: 29, role: 'Centrocampista' },
  { name: 'Weston McKennie', number: 22, role: 'Centrocampista' },
  { name: 'Manuel Locatelli', number: 5, role: 'Centrocampista' },
  // Attaccanti (undici tipo + rotazione stabile)
  { name: 'Kenan Yıldız', number: 10, role: 'Attaccante' },
  { name: 'Francisco Conceição', number: 7, role: 'Attaccante' },
  { name: 'Randal Kolo Muani', number: 9, role: 'Attaccante' },
  { name: 'Nick Woltemade', number: 27, role: 'Attaccante' },
];

export const JUVE_BENCH_2026 = {
  Portiere: [
    { name: 'Kamil Grabara', number: 1 },
    { name: 'Neto', number: 33 },
    { name: 'Carlo Pinsoglio', number: 23 },
    { name: 'Riccardo Radu', number: 40 },
  ],
  Difensore: [
    { name: 'Andrea Cambiaso', number: 20 },
    { name: 'Federico Gatti', number: 4 },
    { name: 'Lloyd Kelly', number: 6 },
    { name: 'Juan Cabal', number: 32 },
    { name: 'Daniele Rugani', number: 24 },
    { name: 'Filippo Pagnucco', number: 43 },
  ],
  Centrocampista: [
    { name: 'Manuel Locatelli', number: 5 },
    { name: 'Khéphren Thuram', number: 19 },
    { name: 'Augusto Owusu', number: 41 },
    { name: 'Grady Makiobo', number: 49 },
    { name: 'Stefano Turco', number: 52 },
  ],
  Attaccante: [
    { name: 'Nick Woltemade', number: 27 },
    { name: 'Nico González', number: 31 },
    { name: 'Kerim Alajbegović', number: 17 },
    { name: 'Jérémie Boga', number: 13 },
    { name: 'Edon Zhegrova', number: 11 },
    { name: 'Jeff Ekhator', number: 18 },
    { name: 'Arkadiusz Milik', number: 14 },
    { name: 'Justin Oboavwoduo', number: 45 },
    { name: 'Arman Durmiši', number: 47 },
    { name: 'Destiny Elimoghale', number: 48 },
    { name: 'Antonio Stefano Merola', number: 51 },
  ],
};

const ROLE_BLAME_EXCUSES = {
  Portiere: [
    'ha fatto una papera clamorosa su un tiro centrale al minuto 87!',
    'è uscito a vuoto sul calcio d’angolo regalando il gol decisivo!',
    'si è fatto passare la palla sotto le braccia come al campetto!',
  ],
  Difensore: [
    'ha lisciato il rinvio in area regalando un rigore assurdo!',
    'si è perso completamente la marcatura sul secondo palo!',
    'ha sbagliato un retropassaggio suicida mandando in porta l’avversario!',
  ],
  Centrocampista: [
    'ha perso un pallone sanguinoso a centrocampo innescando il contropiede!',
    'ha camminato per tutta la ripresa senza mai fare un contrasto!',
    'ha sbagliato tre passaggi elementari di fila mandando in tilt il 3-4-2-1!',
  ],
  Attaccante: [
    'si è divorato un gol a porta vuota a due metri dalla linea!',
    'ha tirato alle stelle il rigore del possibile pareggio!',
    'ha dribblato anche se stesso invece di passarla in mezzo!',
  ],
};

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function pickJuveLossBlame() {
  const culprit = randomItem(JUVE_STARTERS_2026);
  const excuse = randomItem(ROLE_BLAME_EXCUSES[culprit.role] || ROLE_BLAME_EXCUSES.Centrocampista);
  const roleBench = (JUVE_BENCH_2026[culprit.role] || []).filter((p) => p.name !== culprit.name);
  const sub = roleBench.length > 0 ? randomItem(roleBench) : { name: 'Federico Gatti', number: 4 };
  return {
    player: culprit,
    sub,
    headline: `Tutta colpa di ${culprit.name} (#${culprit.number}, ${culprit.role})!`,
    detail: `${culprit.name} (#${culprit.number}) ${excuse} Spalletti doveva mettere subito ${sub.name} (#${sub.number}) dalla panchina!`,
  };
}

export function pickJuveScorers(goalsCount) {
  if (goalsCount <= 0) return [];
  const pool = JUVE_STARTERS_2026.filter((p) => p.role !== 'Portiere');
  const weighted = [
    ...pool.filter((p) => p.role === 'Attaccante'),
    ...pool.filter((p) => p.role === 'Attaccante'),
    ...pool.filter((p) => p.role === 'Centrocampista'),
    ...pool.filter((p) => p.role === 'Difensore'),
  ];
  const scorers = [];
  for (let i = 0; i < goalsCount; i += 1) {
    const p = randomItem(weighted);
    const min = Math.min(93, 9 + i * 24 + Math.floor(Math.random() * 19));
    scorers.push(`${p.name} (${min}')`);
  }
  return scorers;
}

export function getJuveExactScoreOdds(juveGoals, oppGoals) {
  const j = Math.max(0, Math.min(4, Math.floor(Number(juveGoals) || 0)));
  const o = Math.max(0, Math.min(4, Math.floor(Number(oppGoals) || 0)));
  const total = j + o;
  if (total >= 5 || j >= 4 || o >= 4) return 16;
  if (total === 0 || total >= 4 || Math.abs(j - o) >= 2 && total >= 3) return 12;
  return 9;
}

export const JUVE_1X2_ODDS = {
  '1': 2.1,
  X: 3.2,
  '2': 3.4,
};
