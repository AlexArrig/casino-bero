import { LIFE_GAMES_OPEN, LIFE_GAMES_AVATAR_ITEMS } from './LifeCatalog.js';
export const AVATAR_SLOTS = [
  { id: 'shirt', label: 'Outfit', icon: '👕' },
  { id: 'hat', label: 'Cappelli', icon: '🎩' },
  { id: 'glasses', label: 'Occhiali', icon: '🕶️' },
  { id: 'aura', label: 'Aure', icon: '✨' },
  { id: 'pet', label: 'Pet 3D', icon: '🐙' },
  { id: 'hair', label: 'Capelli', icon: '💇' },
];

const ALL_AVATAR_ITEMS = {
  shirt: [
    {
      id: 'auto',
      name: 'Colore Casuale',
      icon: '🎨',
      price: 0,
      color: '#3b82f6',
      desc: 'Colore felpa automatico legato al tuo nome.',
    },
    {
      id: 'divano',
      name: 'Tuta da Divano',
      icon: '🛋️',
      price: 250,
      color: '#2563eb',
      desc: 'Comodità assoluta blu notte per sessioni infinite.',
    },
    {
      id: 'serra',
      name: 'Gilet da Serra & Muletto',
      icon: '🚜',
      price: 350,
      color: '#eab308',
      desc: 'Alta visibilità con bande riflettenti da turno in serra!',
    },
    {
      id: 'juve10',
      name: 'Maglia Bianconera #10',
      icon: '⚫',
      price: 1200,
      color: '#f8fafc',
      desc: 'Strisce bianconere iconiche da vero tifoso della Vecchia Signora!',
    },
    {
      id: 'ibiza',
      name: 'Camicia Hawaiana Ibiza',
      icon: '🌴',
      price: 2500,
      color: '#f43f5e',
      desc: 'Trama tropicale sgargiante da serata VIP in Versilia.',
    },
    {
      id: 'gaming_rgb',
      name: 'Felpa Gaming RGB',
      icon: '🌈',
      price: 4500,
      color: '#1e1b4b',
      desc: 'Strisce LED RGB animate che cambiano colore in tempo reale!',
    },
    {
      id: 'vip_gold',
      name: 'Completo VIP Oro & Nero',
      icon: '🤵',
      price: 12000,
      color: '#14131c',
      desc: 'Smoking nero con risvolti dorati da high-roller del Casinò Berò!',
    },
    // --- SBLOCCABILI CON OBIETTIVI / MISSIONI / PRESTIGIO / ASCENSIONE ---
    {
      id: 'spettri_armor',
      name: 'Armatura degli Spettri',
      icon: '⚔️',
      price: 0,
      reqAchievement: 'wow_spettri',
      unlockLabel: '🏆 Obiettivo: Veterano degli Spettri (1 Raid WoW)',
      color: '#6d28d9',
      desc: 'Corazza runica viola della gilda GLI SPETTRI!',
    },
    {
      id: 'giaguaro_suit',
      name: 'Giacca del Giaguaro',
      icon: '🐆',
      price: 0,
      reqAchievement: 'giaguaro_10',
      unlockLabel: '🏆 Obiettivo: Giaguaro Leggendario (10 Mosse)',
      color: '#d97706',
      desc: 'Giacca maculata nero-oro per chi non sente mai la sveglia!',
    },
    {
      id: 'chef_coat',
      name: 'Giacca da Chef Stellato',
      icon: '👨‍🍳',
      price: 0,
      reqAchievement: 'recipes_40',
      unlockLabel: '🏆 Obiettivo: 40 Piatti nel Ricettario',
      color: '#f8fafc',
      desc: 'Divisa bianca a doppio petto con bottoni d’oro della Friggitora!',
    },
    {
      id: 'prestige3_tux',
      name: 'Giacca Intoccabile P2',
      icon: '🔇',
      price: 0,
      minPrestige: 2,
      unlockLabel: '⭐ Prestigio 2 (Imperatore del Mercoldì)',
      color: '#881337',
      desc: 'Velluto bordeaux e oro imperiale riservato ai Prestigio 2+!',
    },
    {
      id: 'patron_diamond',
      name: 'Armatura del Patron',
      icon: '🔱',
      price: 0,
      minAscension: 1,
      unlockLabel: '🔱 Ascensione I (Patron di Camaiore)',
      color: '#0ea5e9',
      desc: 'Esclusivo Ascensione 🔱 I+: completo olografico ciano e oro 24K!',
    },
    {
      id: 'capo_suit',
      name: 'Completo da Capo',
      icon: '🧥',
      price: 0,
      reqCapoSeason: 1,
      unlockLabel: '👑 Capo della Serra: chiudi la Primavera',
      color: '#14532d',
      desc: 'Giacca verde serra con cravatta d’oro: il Consiglio ti saluta per primo.',
    },
    {
      id: 'juve_scarf',
      name: 'Sciarpa Bianconera del Presidente',
      icon: '🧣',
      price: 0,
      reqAchievement: 'juve_president',
      unlockLabel: '🏆 Obiettivo: Presidente Bianconero (51% della Juve)',
      color: '#111827',
      desc: 'Cappotto nero da tribuna d’onore e sciarpa a strisce bianche e nere.',
    },
    {
      id: 'camo_suit',
      name: 'Mimetica del Commando',
      icon: '🪖',
      price: 0,
      reqAchievement: 'shooter_10',
      unlockLabel: '🏆 Obiettivo: Commando d’Élite (10 ondate)',
      color: '#4d5d3a',
      desc: 'Mimetica verde oliva con le macchie: dieci ondate e neanche un graffio.',
    },
  ],

  hat: [
    {
      id: 'none',
      name: 'Nessun Cappello',
      icon: '🚫',
      price: 0,
      desc: 'Capelli al vento.',
    },
    {
      id: 'cap_versilia',
      name: 'Cappellino Versilia',
      icon: '🧢',
      price: 450,
      color: '#0284c7',
      desc: 'Cappellino da mare con visiera stile lungomare.',
    },
    {
      id: 'helmet_serra',
      name: 'Caschetto da Muletto',
      icon: '👷',
      price: 800,
      color: '#facc15',
      desc: 'Sicurezza prima di tutto (tranne quando fai la Mossa del Giaguaro).',
    },
    {
      id: 'headset_rgb',
      name: 'Cuffie Gaming RGB',
      icon: '🎧',
      price: 1800,
      color: '#38e8ff',
      desc: 'Padiglioni luminosi RGB + microfono aperto su Discord!',
    },
    {
      id: 'chef_hat',
      name: 'Cappello da Chef Friggitora',
      icon: '👨‍🍳',
      price: 3200,
      color: '#ffffff',
      desc: 'Toque bianco altissimo benedetto dall’olio bollente!',
    },
    // --- SBLOCCABILI ---
    {
      id: 'bucket_versilia',
      name: 'Cappello Pescatore VIP',
      icon: '🪣',
      price: 0,
      reqChapter: 'cap2',
      unlockLabel: '📜 Missione: Completa Capitolo 2',
      color: '#f59e0b',
      desc: 'Cappello pescatore oro-mare da vero Re del Mercoldì!',
    },
    {
      id: 'night_owl_hood',
      name: 'Cappuccio Gufo delle 05:00',
      icon: '🦉',
      price: 0,
      reqAchievement: 'all_nighter',
      unlockLabel: '🏆 Obiettivo: Gufo delle 05:00 (Fai Nottata)',
      color: '#312e81',
      desc: 'Cappuccio notturno blu-indaco con occhi dorati luminosi!',
    },
    {
      id: 'ssl_tiara',
      name: 'Diadema Supersonic Legend',
      icon: '🚀',
      price: 0,
      reqAchievement: 'rl_ssl',
      unlockLabel: '🏆 Obiettivo: Raggiungi SSL su Rocket League',
      color: '#e879f9',
      desc: 'Emblema Supersonic Legend bianco-viola fluttuante sulla fronte!',
    },
    {
      id: 'royal_crown',
      name: 'Corona Reale d’Oro',
      icon: '👑',
      price: 0,
      minPrestige: 3,
      unlockLabel: '⭐ Prestigio 3 (Leggenda della Versilia)',
      color: '#ffd54f',
      desc: 'Esclusiva Prestigio ⭐3+: corona d’oro massiccio con gemme!',
    },
    {
      id: 'patron_halo',
      name: 'Aureola del Patron',
      icon: '😇',
      price: 0,
      minAscension: 1,
      unlockLabel: '🔱 Ascensione I (Patron di Camaiore)',
      color: '#38e8ff',
      desc: 'Esclusiva Ascensione 🔱 I+: aureola olografica rotante sopra la testa!',
    },
    {
      id: 'cal_loyal_cap',
      name: 'Berretto del Fedele',
      icon: '🧢',
      price: 0,
      reqCalendar: 'hat_loyal',
      unlockLabel: '📅 Calendario: 11° giorno',
      color: '#facc15',
      desc: 'Berretto oro e nero, per chi torna tutti i giorni.',
    },
    {
      id: 'serra_crown',
      name: 'Corona della Serra',
      icon: '👑',
      price: 0,
      reqCapoSeason: 5,
      unlockLabel: '👑 Capo della Serra: chiudi la Stagione d’Oro',
      color: '#22c55e',
      desc: 'La corona del Re della Serra: oro e smeraldi, foglie comprese.',
    },
    {
      id: 'racing_helmet',
      name: 'Casco da Pilota',
      icon: '🏎️',
      price: 0,
      reqAchievement: 'sim_all_tracks',
      unlockLabel: '🏆 Obiettivo: Re dei Circuiti (vinci su tutti e 3 i circuiti)',
      color: '#dc2626',
      desc: 'Casco rosso con la fascia gialla e la visiera scura, come in Formula.',
    },
  ],

  glasses: [
    {
      id: 'none',
      name: 'Nessun Occhiale',
      icon: '🚫',
      price: 0,
      desc: 'Sguardo libero.',
    },
    {
      id: 'shades',
      name: 'Occhiali da Sole Tamarri',
      icon: '🕶️',
      price: 500,
      color: '#0f172a',
      desc: 'Lenti scurissime anche dentro casa alle 2 di notte.',
    },
    {
      id: 'gold_shades',
      name: 'Occhiali VIP Oro',
      icon: '✨',
      price: 2200,
      color: '#ffd54f',
      desc: 'Montatura dorata da vero magnate della frittura!',
    },
    {
      id: 'cyber_visor',
      name: 'Visiera Cyber Neon',
      icon: '🤖',
      price: 6000,
      color: '#38e8ff',
      desc: 'Visiera futuristica luminosa stile Cyber-Versilia!',
    },
    // --- SBLOCCABILI ---
    {
      id: 'jeep_aviator',
      name: 'Aviator da Jeep Avenger',
      icon: '🚙',
      price: 0,
      reqAchievement: 'jeep_owner',
      unlockLabel: '🏆 Obiettivo: Acquista la Jeep Avenger',
      color: '#d97706',
      desc: 'Occhiali a goccia specchiati bronzo-sabbia da vero proprietario di Jeep!',
    },
    {
      id: 'maffucci_monocle',
      name: 'Monocolo del Maffucci',
      icon: '🧐',
      price: 0,
      minPrestige: 1,
      unlockLabel: '⭐ Prestigio 1 (L’Erede del Maffucci)',
      color: '#fbbf24',
      desc: 'Monocolo d’oro con catenella da vero signore con la Carta del Maffucci!',
    },
    {
      id: 'asc2_cyber',
      name: 'Visiera Cyber-Versilia II',
      icon: '⚡',
      price: 0,
      minAscension: 2,
      unlockLabel: '🔱 Ascensione II (Imperatore della Versilia)',
      color: '#f472b6',
      desc: 'Doppia visiera olografica magenta & ciano per gli Ascesi di Grado II!',
    },
    {
      id: 'cal_rgb_glasses',
      name: 'Occhiali RGB',
      icon: '🕶️',
      price: 0,
      reqCalendar: 'glasses_rgb',
      unlockLabel: '📅 Calendario: 5° giorno',
      color: '#22d3ee',
      desc: 'Lenti che cambiano colore di continuo.',
    },
    {
      id: 'capo_shades',
      name: 'Occhiali da Capo',
      icon: '🕶️',
      price: 0,
      reqCapoSeason: 3,
      unlockLabel: '👑 Capo della Serra: chiudi l’Autunno',
      color: '#16a34a',
      desc: 'Montatura verde da riunione: nessuno capisce se stai dormendo.',
    },
  ],

  aura: [
    {
      id: 'none',
      name: 'Nessuna Aura',
      icon: '🚫',
      price: 0,
      desc: 'Camminata sobria.',
    },
    {
      id: 'flow_fire',
      name: 'Aura Fiamme da Flow',
      icon: '🔥',
      price: 1600,
      color: '#ff6b1a',
      desc: 'Anello infuocato pulsante sotto i piedi da striscia vincente!',
    },
    {
      id: 'neon_rgb',
      name: 'Aura Neon RGB',
      icon: '🌈',
      price: 4000,
      color: '#a855f7',
      desc: 'Cerchio luminoso arcobaleno che ruota attorno a te!',
    },
    {
      id: 'gold_coins',
      name: 'Scia di Monetine d’Oro',
      icon: '🪙',
      price: 9500,
      color: '#ffd54f',
      desc: 'Monete d’oro 3D che orbitano continuamente ai tuoi piedi!',
    },
    // --- SBLOCCABILI ---
    {
      id: 'triplete_aura',
      name: 'Aura del Triplete',
      icon: '🏆',
      price: 0,
      reqAchievement: 'triplete_first',
      unlockLabel: '🏆 Obiettivo: Triplete della Friggitora',
      color: '#22c55e',
      desc: 'Anello smeraldo & oro con 3 stelle orbitanti per chi ha fatto Triplete!',
    },
    {
      id: 'mercoldi_aura',
      name: 'Aura Imperiale del Mercoldì',
      icon: '🎺',
      price: 0,
      minPrestige: 2,
      unlockLabel: '⭐ Prestigio 2 (Imperatore del Mercoldì)',
      color: '#c084fc',
      desc: 'Doppio cerchio porpora-oro dedicato ai sovrani del Mercoldì!',
    },
    {
      id: 'master_chef_aura',
      name: 'Aura dei 150 Piatti',
      icon: '🌟',
      price: 0,
      reqAchievement: 'recipes_all',
      unlockLabel: '🏆 Obiettivo: Ricettario 100% (150/150 Piatti)',
      color: '#fde047',
      desc: 'Sigillo leggendario oro-arcobaleno per chi ha scoperto tutti i 150 piatti!',
    },
    {
      id: 'patron_aura',
      name: 'Sigillo del Patron',
      icon: '🔱',
      price: 0,
      minAscension: 1,
      unlockLabel: '🔱 Ascensione I (Patron di Camaiore)',
      color: '#38e8ff',
      desc: 'Esclusiva Ascensione 🔱 I+: doppio sigillo olografico rotante!',
    },
    {
      id: 'serra_aura',
      name: 'Aura della Serra',
      icon: '🌿',
      price: 0,
      reqCapoSeason: 4,
      unlockLabel: '👑 Capo della Serra: chiudi l’Inverno',
      color: '#4ade80',
      desc: 'Un anello verde con le foglie che ti girano intorno, come i Dudu in serra.',
    },
    // Epoche dell'Ascensione (v5.96.0)
    {
      id: 'onda_aura',
      name: 'Aura dell’Onda',
      icon: '🌊',
      price: 0,
      minAscension: 6,
      unlockLabel: '🔱 VI · L’Epoca del Mare',
      color: '#22d3ee',
      desc: 'Due anelli d’acqua che ondeggiano e schiuma che ti gira intorno.',
    },
    {
      id: 'polpo_ink_aura',
      name: 'Aura dell’Inchiostro',
      icon: '🐙',
      price: 0,
      minAscension: 9,
      unlockLabel: '🔱 IX · L’Epoca del Polpo',
      color: '#a855f7',
      desc: 'Una pozza viola d’inchiostro con otto tentacoli di luce.',
    },
    {
      id: 'corona_aura',
      name: 'Aura della Corona',
      icon: '👑',
      price: 0,
      minAscension: 10,
      unlockLabel: '🔱 X · L’Epoca del Re',
      color: '#facc15',
      desc: 'Una corona d’oro che ti gira ai piedi, per il Re dei Re.',
    },
  ],

  pet: [
    {
      id: 'cal_mini_friggitora',
      name: 'Mini Friggitora',
      icon: '👩‍🍳',
      price: 0,
      reqCalendar: 'pet_friggitora',
      unlockLabel: '📅 Calendario: 14° giorno',
      color: '#f97316',
      desc: 'Una piccola Friggitora che ti vola accanto con la padella in mano.',
    },
    {
      id: 'none',
      name: 'Nessun Pet',
      icon: '🚫',
      price: 0,
      desc: 'Giri da solo.',
    },
    {
      id: 'mini_ball',
      name: 'Pallone Bianconero',
      icon: '⚽',
      price: 2200,
      color: '#ffffff',
      desc: 'Pallone 3D che palleggia in aria accanto alla tua spalla!',
    },
    {
      id: 'mini_pan',
      name: 'Padellina d’Oro',
      icon: '🍳',
      price: 2800,
      color: '#f59e0b',
      desc: 'Mascotte sacra della Friggitora fluttuante al tuo fianco!',
    },
    {
      id: 'mini_polpo',
      name: 'Mini-Polpo 3D',
      icon: '🐙',
      price: 3500,
      color: '#a855f7',
      desc: 'Un polpetto animato viola-oro che ti segue ovunque in stanza!',
    },
    // --- SBLOCCABILI ---
    {
      id: 'mini_jeep',
      name: 'Mini-Jeep Avenger 3D',
      icon: '🚙',
      price: 0,
      reqChapter: 'cap4',
      unlockLabel: '📜 Missione: Completa Capitolo 4',
      color: '#c5b6a3',
      desc: 'Miniatura 3D color Sabbia della Jeep Avenger che vola sulla tua spalla!',
    },
    {
      id: 'golden_polpo',
      name: 'Polpo d’Oro 24K',
      icon: '🌟',
      price: 0,
      minPrestige: 1,
      unlockLabel: '⭐ Prestigio 1 (L’Erede del Maffucci)',
      color: '#ffd54f',
      desc: 'Esclusivo Prestigio ⭐1+: Mini-Polpo in oro massiccio 24 carati!',
    },
    {
      id: 'patron_crystal',
      name: 'Cristallo del Patron II',
      icon: '💎',
      price: 0,
      minAscension: 2,
      unlockLabel: '🔱 Ascensione II (Imperatore della Versilia)',
      color: '#38e8ff',
      desc: 'Cristallo olografico con anelli orbitanti per gli Ascesi di Grado II!',
    },
  ],

  hair: [
    { id: 'auto', name: 'Automatico (Default)', icon: '🎲', price: 0, color: '#4b2f21', desc: 'Stile base automatico.' },
    { id: 'bald', name: 'Pelato (Testa Lucida)', icon: '🧑‍🦲', price: 300, color: '#f4c29f', desc: 'Aerodinamico, lucido a specchio e zero shampoo!' },
    { id: 'dark', name: 'Nero Corvino', icon: '🖤', price: 250, color: '#16161d', desc: 'Classico nero intenso.' },
    { id: 'brown', name: 'Castano', icon: '🤎', price: 250, color: '#4b2f21', desc: 'Castano caldo versiliese.' },
    { id: 'blonde', name: 'Biondo Oro', icon: '💛', price: 350, color: '#d4a338', desc: 'Colpi di sole da spiaggia.' },
    { id: 'silver', name: 'Platino VIP', icon: '🤍', price: 650, color: '#cbd5e1', desc: 'Look argentato da veterano.' },
    { id: 'neon', name: 'Ciano Cyber', icon: '🩵', price: 950, color: '#22d3ee', desc: 'Tinta neon da gamer estremo.' },
    // --- SBLOCCABILE ---
    {
      id: 'super_gold',
      name: 'Ciuffo Super Oro',
      icon: '⚡',
      price: 0,
      minPrestige: 5,
      unlockLabel: '⭐ Prestigio 5 (o Ascensione 🔱 I+)',
      color: '#fde047',
      desc: 'Capigliatura dorata luminosa da leggenda assoluta di Prestigio 5+!',
    },
  ],
};

export const EMOTE_LIST = [
  { id: 'wave', key: '1', icon: '👋', name: 'Saluta', bubble: '👋 Ciao raga!' },
  { id: 'cheer', key: '2', icon: '🎉', name: 'Esulta', bubble: '🎉 SIUUU! Grande!' },
  { id: 'monty', key: '3', icon: '😤', name: 'Il Monty', bubble: '😤 Il Monty mi sta sulle palle!' },
  { id: 'giaguaro', key: '4', icon: '🐆', name: 'Giaguaro', bubble: '🐆 Mossa del Giaguaro!' },
  { id: 'dance', key: '5', icon: '🕺', name: 'Balletto', bubble: '🕺 Si balla in sala!' },
  // Premi del 📅 Calendario (v5.64.0): si vedono nella barra solo quando sono sbloccati.
  { id: 'cheers', key: '6', icon: '🍻', name: 'Brindisi', bubble: '🍻 Alla salute raga!', calendar: true },
  { id: 'polpo', key: '7', icon: '🐙', name: 'Ballo del Polpo', bubble: '🐙 Ondeggia come il Polpo!', calendar: true },
  { id: 'money', key: '8', icon: '💸', name: 'Pioggia di Soldi', bubble: '💸 Offro io, stasera!', calendar: true },
];

export const AVATAR_ITEMS = LIFE_GAMES_OPEN
  ? ALL_AVATAR_ITEMS
  : Object.fromEntries(Object.entries(ALL_AVATAR_ITEMS).map(([slot, list]) => [slot, list.filter((it) => !LIFE_GAMES_AVATAR_ITEMS.includes(it.id))]));

export function getEmoteById(id) {
  return EMOTE_LIST.find((e) => e.id === id) || null;
}

export const DEFAULT_AVATAR_EQUIPPED = Object.freeze({
  shirt: 'auto',
  hat: 'none',
  glasses: 'none',
  aura: 'none',
  pet: 'none',
  hair: 'auto',
});

export function getAvatarItem(slot, itemId) {
  const list = AVATAR_ITEMS[slot];
  if (!Array.isArray(list)) return null;
  return list.find((it) => it.id === itemId) || null;
}

export function avatarKey(slot, itemId) {
  return `${slot}:${itemId}`;
}

export function getAvatarRewardsForAchievement(achievementId) {
  const out = [];
  for (const [slot, list] of Object.entries(AVATAR_ITEMS)) {
    for (const item of list) {
      if (item.reqAchievement === achievementId) out.push({ slot, item });
    }
  }
  return out;
}

/** Oggetti dell'Armadio che arrivano chiudendo la Stagione n del Capo (v5.56.0). */
export function getAvatarRewardsForCapoSeason(season) {
  const out = [];
  for (const [slot, list] of Object.entries(AVATAR_ITEMS)) {
    for (const item of list) {
      if (item.reqCapoSeason === season) out.push({ slot, item });
    }
  }
  return out;
}

export function getAvatarRewardsForChapter(chapterId) {
  const out = [];
  for (const [slot, list] of Object.entries(AVATAR_ITEMS)) {
    for (const item of list) {
      if (item.reqChapter === chapterId) out.push({ slot, item });
    }
  }
  return out;
}

export function sanitizeAvatarPayload(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validOr = (slot, id, fallback) => (getAvatarItem(slot, id) ? id : fallback);
  return {
    s: validOr('shirt', src.s ?? src.shirt, 'auto'),
    h: validOr('hat', src.h ?? src.hat, 'none'),
    g: validOr('glasses', src.g ?? src.glasses, 'none'),
    a: validOr('aura', src.a ?? src.aura, 'none'),
    p: validOr('pet', src.p ?? src.pet, 'none'),
    hr: validOr('hair', src.hr ?? src.hair, 'auto'),
  };
}
