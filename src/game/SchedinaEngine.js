/**
 * ⚽ Schedina della Serie A (v5.69.0).
 * 20 squadre con una forza vicina a quella reale, campionato da 38 giornate (andata e ritorno,
 * una giornata a settimana di gioco), forma che sale e scende, quote calcolate dalle probabilità
 * vere e risultati estratti dalle stesse probabilità. Tutto deterministico (seme = partita + stagione):
 * niente da salvare, la classifica si ricalcola.
 */

/** Forza (stile Elo, su 100) delle squadre di Serie A. */
export const SERIE_A_CLUBS = [
  { id: 'inter', name: 'Inter', short: 'INT', power: 88 },
  { id: 'napoli', name: 'Napoli', short: 'NAP', power: 86 },
  { id: 'juventus', name: 'Juventus', short: 'JUV', power: 84 },
  { id: 'milan', name: 'Milan', short: 'MIL', power: 83 },
  { id: 'atalanta', name: 'Atalanta', short: 'ATA', power: 81 },
  { id: 'roma', name: 'Roma', short: 'ROM', power: 80 },
  { id: 'como', name: 'Como', short: 'COM', power: 78 },
  { id: 'bologna', name: 'Bologna', short: 'BOL', power: 77 },
  { id: 'lazio', name: 'Lazio', short: 'LAZ', power: 76 },
  { id: 'fiorentina', name: 'Fiorentina', short: 'FIO', power: 74 },
  { id: 'torino', name: 'Torino', short: 'TOR', power: 70 },
  { id: 'udinese', name: 'Udinese', short: 'UDI', power: 69 },
  { id: 'genoa', name: 'Genoa', short: 'GEN', power: 68 },
  { id: 'sassuolo', name: 'Sassuolo', short: 'SAS', power: 67 },
  { id: 'cagliari', name: 'Cagliari', short: 'CAG', power: 66 },
  { id: 'parma', name: 'Parma', short: 'PAR', power: 65 },
  { id: 'lecce', name: 'Lecce', short: 'LEC', power: 63 },
  { id: 'verona', name: 'Verona', short: 'VER', power: 62 },
  { id: 'cremonese', name: 'Cremonese', short: 'CRE', power: 61 },
  { id: 'pisa', name: 'Pisa', short: 'PIS', power: 60 },
];

export const SCHEDINA_RULES = {
  rounds: 38,
  minPicks: 3,
  homeAdvantage: 4, // punti di forza a chi gioca in casa
  eloScale: 22, // differenza di forza per ~76% di vittoria (senza pareggi)
  drawBase: 0.3, // pareggio tra squadre pari
  drawDrop: 0.14, // il pareggio cala quando una è molto più forte
  margin: 0.95, // quota = margine / probabilità (come al bar)
  minOdd: 1.05,
  maxOdd: 15,
  maxTotalOdds: 5000,
  tredici: 2, // tutte e 10 indovinate = vincita ×2
  formMax: 6, // la forma sposta la forza di ± questi punti
};

const clubById = new Map(SERIE_A_CLUBS.map((c) => [c.id, c]));
export const getClub = (id) => clubById.get(id) || null;

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const hash = (...n) => n.reduce((h, v) => Math.imul(h ^ (v | 0), 2654435761) >>> 0, 0x9e3779b9);

/** Giornata e stagione della settimana di gioco (una giornata a settimana). */
export function schedinaRoundFor(weekNum) {
  const w = Math.max(1, weekNum | 0) - 1;
  return { season: Math.floor(w / SCHEDINA_RULES.rounds), round: w % SCHEDINA_RULES.rounds };
}

/** Calendario della stagione: metodo del cerchio, ritorno a campi invertiti. */
const calendarCache = new Map();
export function seasonCalendar(runSeed, season) {
  const key = `${runSeed}:${season}`;
  if (calendarCache.has(key)) return calendarCache.get(key);
  const r = rng(hash(runSeed, season, 7));
  const ids = SERIE_A_CLUBS.map((c) => c.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const n = ids.length;
  const half = [];
  let rot = ids.slice(1);
  for (let k = 0; k < n - 1; k += 1) {
    const all = [ids[0], ...rot];
    const games = [];
    for (let i = 0; i < n / 2; i += 1) {
      const a = all[i];
      const b = all[n - 1 - i];
      games.push((k + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    half.push(games);
    rot = [rot[rot.length - 1], ...rot.slice(0, -1)];
  }
  const cal = [...half, ...half.map((g) => g.map(([h, a]) => [a, h]))];
  if (calendarCache.size > 8) calendarCache.clear();
  calendarCache.set(key, cal);
  return cal;
}

/** Forma della squadra prima della giornata: passeggiata a caso, tra ±formMax. */
export function clubForm(runSeed, season, clubIdx, round) {
  const r = rng(hash(runSeed, season, clubIdx, 31));
  let f = 0;
  for (let k = 0; k <= round; k += 1) {
    f += (r() - 0.5) * 3;
    f = Math.max(-SCHEDINA_RULES.formMax, Math.min(SCHEDINA_RULES.formMax, f * 0.92));
  }
  return f;
}

/** Probabilità 1/X/2 dalla forza (con campo e forma). */
export function matchProbs(homePower, awayPower) {
  const R = SCHEDINA_RULES;
  const d = homePower + R.homeAdvantage - awayPower;
  const e = 1 / (1 + 10 ** (-d / R.eloScale));
  const px = Math.max(0.12, R.drawBase - R.drawDrop * Math.abs(2 * e - 1));
  return { 1: (1 - px) * e, X: px, 2: (1 - px) * (1 - e) };
}

export function oddsFromProbs(p) {
  const R = SCHEDINA_RULES;
  const o = (q) => Math.max(R.minOdd, Math.min(R.maxOdd, Math.round((R.margin / q) * 100) / 100));
  return { 1: o(p[1]), X: o(p.X), 2: o(p[2]) };
}

/** Le 10 partite della giornata, con quote, esito e gol (l'esito si guarda solo a giornata finita). */
const roundCache = new Map();
export function schedinaRound(runSeed, season, round) {
  const key = `${runSeed}:${season}:${round}`;
  if (roundCache.has(key)) return roundCache.get(key);
  const cal = seasonCalendar(runSeed, season);
  const idx = new Map(SERIE_A_CLUBS.map((c, i) => [c.id, i]));
  const fixtures = cal[round].map(([h, a], i) => {
    const hi = idx.get(h);
    const ai = idx.get(a);
    const fh = clubForm(runSeed, season, hi, round);
    const fa = clubForm(runSeed, season, ai, round);
    const probs = matchProbs(getClub(h).power + fh, getClub(a).power + fa);
    const r = rng(hash(runSeed, season, round, i, 101));
    const x = r();
    const result = x < probs[1] ? '1' : x < probs[1] + probs.X ? 'X' : '2';
    // Gol coerenti con il segno
    const g = () => (r() < 0.45 ? 1 : r() < 0.7 ? 2 : r() < 0.85 ? 0 : 3);
    let gh = g();
    let ga = g();
    if (result === 'X') ga = gh;
    else if (result === '1' && gh <= ga) gh = ga + 1 + (r() < 0.3 ? 1 : 0);
    else if (result === '2' && ga <= gh) ga = gh + 1 + (r() < 0.3 ? 1 : 0);
    return {
      id: `s${season}r${round}m${i}`,
      home: getClub(h).name,
      away: getClub(a).name,
      homeId: h,
      awayId: a,
      homeForm: fh,
      awayForm: fa,
      odds: oddsFromProbs(probs),
      result,
      score: `${gh}-${ga}`,
    };
  });
  if (roundCache.size > 60) roundCache.clear();
  roundCache.set(key, fixtures);
  return fixtures;
}

/** Classifica dopo le giornate 0..lastRound (comprese). */
export function serieAStandings(runSeed, season, lastRound) {
  const rows = new Map(SERIE_A_CLUBS.map((c) => [c.id, { id: c.id, name: c.name, pts: 0, played: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }]));
  for (let k = 0; k <= lastRound; k += 1) {
    for (const f of schedinaRound(runSeed, season, k)) {
      const [gh, ga] = f.score.split('-').map(Number);
      const h = rows.get(f.homeId);
      const a = rows.get(f.awayId);
      h.played += 1;
      a.played += 1;
      h.gf += gh;
      h.ga += ga;
      a.gf += ga;
      a.ga += gh;
      if (f.result === '1') {
        h.pts += 3;
        h.w += 1;
        a.l += 1;
      } else if (f.result === '2') {
        a.pts += 3;
        a.w += 1;
        h.l += 1;
      } else {
        h.pts += 1;
        a.pts += 1;
        h.d += 1;
        a.d += 1;
      }
    }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.name.localeCompare(y.name));
}

export function formArrow(f) {
  return f > 2 ? '↗️' : f < -2 ? '↘️' : '➡️';
}
