// Aggiunge alla Radio del Berò gli MP3 messi in `canzoni-nuove/`.
// Uso: node tools/add-songs.mjs   (di solito lo lancia tools/pubblica-canzoni.ps1)
//
// Nome del file = titolo della canzone. Con " - " si possono aggiungere descrizione e genere:
//   "La Friggitora.mp3"                            -> titolo "La Friggitora"
//   "La Friggitora - Piuma e Fero.mp3"             -> titolo "La Friggitora", sottotitolo "Piuma e Fero"
//   "La Friggitora - Piuma e Fero - Techno.mp3"    -> sottotitolo "Piuma e Fero · Techno", genre "Techno"
// Se una canzone con lo stesso titolo esiste già, il file viene sostituito.
//
// Fa anche: copia in public/audio/, aggiorna src/game/data/soundtrack.json,
// alza la versione (package.json, ChangelogData.js, CLAUDE.md/GEMINI.md) con una voce di changelog.
// Codici di uscita: 0 = canzoni aggiunte, 2 = nessuna canzone da aggiungere, 1 = errore.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DROP = path.join(ROOT, 'canzoni-nuove');
const AUDIO = path.join(ROOT, 'public', 'audio');
const DATA = path.join(ROOT, 'src', 'game', 'data', 'soundtrack.json');
const MAX_BYTES = 25 * 1024 * 1024; // limite Cloudflare per singolo file
const ICONS = ['🎵', '🎶', '🎸', '🎤', '🎹', '🥁', '🎺', '🎷', '🪗', '💿'];
const FORBIDDEN = [/\b38\b/, /anti-lavoro/i, /zero cv/i, /\bq8\b/i, /di berò/i, /@/];

const fail = (msg) => {
  console.error(`❌ ${msg}`);
  process.exit(1);
};

const slugify = (txt) =>
  txt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

fs.mkdirSync(DROP, { recursive: true });
const files = fs.readdirSync(DROP).filter((f) => f.toLowerCase().endsWith('.mp3'));
if (files.length === 0) {
  console.log(`ℹ️  Nessun MP3 in ${DROP}. Mettici le canzoni e rilancia.`);
  process.exit(2);
}

const tracks = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const added = [];
const replaced = [];

for (const file of files) {
  const base = path.basename(file, path.extname(file)).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const [rawTitle, rawDesc, rawGenre] = base.split(' - ');
  const title = (rawTitle || '').trim();
  const desc = (rawDesc || '').trim();
  const genre = (rawGenre || '').trim();
  const sub = [desc, genre].filter(Boolean).join(' · ');
  if (!title) fail(`Nome file non valido: "${file}"`);
  const bad = FORBIDDEN.find((re) => re.test(base));
  if (bad) fail(`"${file}": il nome contiene un termine vietato nel gioco (${bad}). Rinominalo.`);
  const slug = slugify(title);
  if (!slug) fail(`"${file}": il titolo deve contenere almeno una lettera o un numero.`);
  const full = path.join(DROP, file);
  const size = fs.statSync(full).size;
  if (size > MAX_BYTES) fail(`"${file}" pesa ${(size / 1048576).toFixed(1)} MB: il limite è 25 MB. Riducilo (es. 192 kbps).`);
  const head = fs.readFileSync(full).subarray(0, 3);
  const looksMp3 = head.toString('latin1') === 'ID3' || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0);
  if (!looksMp3) fail(`"${file}" non sembra un vero MP3.`);

  fs.copyFileSync(full, path.join(AUDIO, `${slug}.mp3`));
  const existing = tracks.find((t) => t.id === slug.replace(/-/g, '_'));
  const subtitle = sub || 'Soundtrack Casinò Berò';
  if (existing) {
    const v = Number((existing.src.match(/\?v=(\d+)/) || [])[1] || 1) + 1;
    existing.src = `./audio/${slug}.mp3?v=${v}`;
    if (genre) existing.genre = genre;
    if (sub) existing.subtitle = subtitle;
    replaced.push(existing.name);
  } else {
    tracks.push({
      id: slug.replace(/-/g, '_'),
      icon: ICONS[tracks.length % ICONS.length],
      name: title,
      ...(genre ? { genre } : {}),
      subtitle,
      src: `./audio/${slug}.mp3`,
    });
    added.push(title);
  }
  fs.unlinkSync(full);
  console.log(`✅ ${existing ? 'Sostituita' : 'Aggiunta'}: ${title}`);
}

fs.writeFileSync(DATA, `${JSON.stringify(tracks, null, 2)}\n`);

// --- Versione e changelog ---
const pkgPath = path.join(ROOT, 'package.json');
const pkg = fs.readFileSync(pkgPath, 'utf8');
const oldVersion = JSON.parse(pkg).version;
const [maj, min, pat] = oldVersion.split('.').map(Number);
const version = `${maj}.${min}.${pat + 1}`;
fs.writeFileSync(pkgPath, pkg.replace(`"version": "${oldVersion}"`, `"version": "${version}"`));

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const changes = [
  ...added.map((n) => `🎵 Nuova canzone nella Radio del Berò: “${n}”.`),
  ...replaced.map((n) => `🔁 Aggiornata la canzone “${n}”.`),
];
const clPath = path.join(ROOT, 'src', 'game', 'ChangelogData.js');
let cl = fs.readFileSync(clPath, 'utf8');
if (!cl.includes(`export const APP_VERSION = '${oldVersion}';`)) fail('APP_VERSION non allineata a package.json.');
cl = cl.replace(`export const APP_VERSION = '${oldVersion}';`, `export const APP_VERSION = '${version}';`);
cl = cl.replace("    tag: 'ATTUALE',\n", '');
const entry = `  {
    version: '${version}',
    title: '🎵 Nuove canzoni nella Radio del Berò',
    tag: 'ATTUALE',
    changes: [
${changes.map((c) => `      '${esc(c)}',`).join('\n')}
    ],
  },
`;
if (!cl.includes('export const CHANGELOG_ENTRIES = [\n')) fail('CHANGELOG_ENTRIES non trovato.');
cl = cl.replace('export const CHANGELOG_ENTRIES = [\n', `export const CHANGELOG_ENTRIES = [\n${entry}`);
fs.writeFileSync(clPath, cl);

for (const doc of ['CLAUDE.md', 'GEMINI.md']) {
  const p = path.join(ROOT, doc);
  if (!fs.existsSync(p)) continue;
  const txt = fs
    .readFileSync(p, 'utf8')
    .replace(`**Versione attuale:** \`v${oldVersion}\``, `**Versione attuale:** \`v${version}\``)
    .replace(`Versione corrente (${oldVersion})`, `Versione corrente (${version})`);
  fs.writeFileSync(p, txt);
}

console.log(`\n📦 Versione ${oldVersion} → ${version} · ${tracks.length} canzoni nella Soundtrack.`);
