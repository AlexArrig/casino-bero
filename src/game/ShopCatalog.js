export const POWERUPS = [
  {
    id: 'sniff',
    name: 'Annusa il Corridoio',
    icon: '👃',
    price: 140,
    shortDesc: 'Elimina 2 piatti sbagliati',
    description: 'Ti affacci verso la cucina della Friggitora ed elimini 2 piatti sicuramente sbagliati (max 1 per pasto).',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp a Berò',
    icon: '📱',
    price: 180,
    shortDesc: 'Indizio diretto sul piatto',
    description: 'Scrivi dal divano: scopri un indizio preciso sul piatto vincente della Friggitora (max 1 per pasto).',
  },
  {
    id: 'oil2x',
    name: 'Olio Bollente 1.5x',
    icon: '🍳',
    price: 260,
    shortDesc: 'Moltiplica vincita 1.5x',
    description: 'Frittura turbo! Se indovini il piatto di questo pasto, la vincita aumenta di 1.5x (max 1 per pasto).',
  },
  {
    id: 'sofaShield',
    name: 'Polizza Divano',
    icon: '🛋️',
    price: 190,
    shortDesc: 'Rimborso 100% se perdi',
    description: 'Zero rischi, pura vita da sogno: se sbagli piatto, ti rimborsa l’intera puntata (max 1 per pasto).',
  },
];

export const KONG_STRONG = {
  id: 'kongStrong',
  name: 'Kong Strong',
  icon: '🥫',
  price: 90,
  speedBonus: 0.25,
  requiresFriend: 'walter',
  requiresFriendLv: 2,
  description:
    'L’energy drink leggendario sbloccato con Walter Lv.2! Bevila o prendila dal Minifrigo in Camera per muoverti +25% più veloce per tutto il giorno.',
};

export const CONSOLES = [
  {
    id: 'switch',
    name: 'Nintendo Switch',
    icon: '🕹️',
    price: 400,
    bonusPct: 4,
    gameId: 'muletto',
    gameTitle: 'Turbo Stop del Muletto',
    description: 'Mini-gioco lampo di riflessi (fino a 2.6x la puntata!) +4% vincite sul menù!',
  },
  {
    id: 'ps5',
    name: 'PlayStation 5',
    icon: '🎮',
    price: 650,
    bonusPct: 6,
    gameId: 'rigori',
    gameTitle: 'Rigore Secco al 90°',
    description: '1 solo tiro decisivo contro il Capo (fino a 2.6x col Cucchiaio!) +6% vincite sul menù!',
  },
  {
    id: 'steamdeck',
    name: 'Steam Deck',
    icon: '📟',
    price: 850,
    bonusPct: 8,
    gameId: 'dungeon',
    gameTitle: 'Dungeon del Berò',
    description: 'Scendi nel Dungeon del Berò: 5 piani, 3 porte, dietro una c’è il mostro. Incassi quando vuoi (fino a 7.9x)! +8% vincite sul menù!',
  },
];

export const LIBERTY_150S = {
  id: 'liberty-150s',
  name: 'Motorino Liberty 150S',
  icon: '🛵',
  price: 3200,
  bonusPct: 6,
  workBonusEuro: 15,
  description:
    'Piaggio Liberty 150S grigio sportivo parcheggiato in Garage 3D! +6% vincite menù e un extra in busta paga andando in serra (occhio al traffico!).',
};

export const GAMBLING_PITY_PERK = {
  id: 'pity_perk',
  name: 'Perk: Pietà della Dea Bendata',
  icon: '🍀',
  price: 850,
  threshold: 5,
  description:
    'Quando la fortuna ti volta le spalle troppo a lungo ai giochi d’azzardo, prima o poi la Dea Bendata si impietosisce...',
};

export const CYCLIST_STANCE_POWERUP = {
  id: 'cyclist_stance',
  name: 'Power-Up: Posizione da Ciclista',
  icon: '🚴',
  price: 420,
  bonusPct: 15,
  description:
    'Ti pieghi in posizione da ciclista aerodinamica davanti ai 3 schermi giocando a Rocket League: +15% permanente su tutte le vincite di Rocket League!',
};

export const SPEED_SHOES_POWERUP = {
  id: 'speed_shoes',
  name: 'Power-Up: Scarpe da Corsa Turbo',
  icon: '👟',
  price: 380,
  speedMult: 1.45,
  description:
    'Scarpe ultraleggere per sfrecciare tra Camera, Cucina e Garage: +45% velocità di movimento e meno fatica nello scatto!',
};

export const AC_HEATER_POWERUP = {
  id: 'ac_heater_32',
  name: 'Power-Up: Condizionatore 32°C',
  icon: '🌡️',
  price: 6500,
  bonusPct: 10,
  targetTemp: 32,
  weeklyBillExtra: 180,
  description:
    'Climatizzatore in Camera del Berò, sempre a 32°C. Da acceso dà +10% su quello che fai in Camera (PC, Rocket League, Raid WoW, Console, Aviator, Juve e Schedina in TV). Questo +10% non conta nel tetto dei bonus. Costa qualcosa in più in bolletta.',
};

export const WARDROBE_ITEM = {
  id: 'wardrobe_3d',
  name: 'Armadio & Specchio del Berò',
  icon: '👔',
  price: 4500,
  description:
    'Armadio 3D con specchio in Camera del Berò! Sblocca la personalizzazione completa del tuo avatar multiplayer: outfit, cappelli, occhiali, acconciature (incluso Pelato!), aure 3D e pet fluttuanti sulla spalla.',
};

/** 🚀 Overshot (v5.108.0): a ogni vittoria a Rocket League, metà delle volte sali di due rank invece di uno. */
export const OVERSHOT_PERK = {
  id: 'overshot',
  name: 'Perk: Overshot',
  icon: '🚀',
  price: 1800,
  doubleRankChance: 0.5,
  description:
    'Il Berò prende la palla in volo e la manda in porta prima che tocchi terra. Rocket League: +50% di rank up, metà delle vittorie ti fa salire di due rank invece di uno. La strada da Bronze I a SSL diventa davvero fattibile.',
};

/** v5.108.0: si parte da Bronze I (indice 0). Gold I è l'indice 6 (prima era lo 0: i salvataggi vecchi vengono spostati). */
export const RL_GOLD_INDEX = 6;
export const RL_CHAMPION_INDEX = 15;

export const ROCKET_LEAGUE_RANKS = [
  { id: 'b1', name: 'Bronze I', icon: '🥉', color: '#cd7f32', winPay: 18 },
  { id: 'b2', name: 'Bronze II', icon: '🥉', color: '#cd7f32', winPay: 20 },
  { id: 'b3', name: 'Bronze III', icon: '🥉', color: '#cd7f32', winPay: 22 },
  { id: 's1', name: 'Silver I', icon: '🥈', color: '#cbd5e1', winPay: 25 },
  { id: 's2', name: 'Silver II', icon: '🥈', color: '#cbd5e1', winPay: 28 },
  { id: 's3', name: 'Silver III', icon: '🥈', color: '#cbd5e1', winPay: 31 },
  { id: 'g1', name: 'Gold I', icon: '🥇', color: '#f4c430', winPay: 35 },
  { id: 'g2', name: 'Gold II', icon: '🥇', color: '#f4c430', winPay: 38 },
  { id: 'g3', name: 'Gold III', icon: '🥇', color: '#f4c430', winPay: 42 },
  { id: 'p1', name: 'Platinum I', icon: '💠', color: '#38bdf8', winPay: 46 },
  { id: 'p2', name: 'Platinum II', icon: '💠', color: '#38bdf8', winPay: 50 },
  { id: 'p3', name: 'Platinum III', icon: '💠', color: '#38bdf8', winPay: 54 },
  { id: 'd1', name: 'Diamond I', icon: '💎', color: '#60a5fa', winPay: 60 },
  { id: 'd2', name: 'Diamond II', icon: '💎', color: '#60a5fa', winPay: 65 },
  { id: 'd3', name: 'Diamond III', icon: '💎', color: '#60a5fa', winPay: 70 },
  { id: 'c1', name: 'Champion I', icon: '🔮', color: '#c084fc', winPay: 78 },
  { id: 'c2', name: 'Champion II', icon: '🔮', color: '#c084fc', winPay: 85 },
  { id: 'c3', name: 'Champion III', icon: '🔮', color: '#c084fc', winPay: 92 },
  { id: 'gc1', name: 'Grand Champion I', icon: '🔥', color: '#f43f5e', winPay: 102 },
  { id: 'gc2', name: 'Grand Champion II', icon: '🔥', color: '#f43f5e', winPay: 112 },
  { id: 'gc3', name: 'Grand Champion III', icon: '🔥', color: '#f43f5e', winPay: 125 },
  { id: 'ssl', name: 'Supersonic Legend (SSL)', icon: '🌟', color: '#f8fafc', winPay: 150 },
];

export const JEEP_AVENGER = {
  id: 'jeep-avenger',
  name: 'Jeep Avenger',
  icon: '🚙',
  cashPrice: 27000,
  financeTotal: 45000,
  downPayment: 0,
  dailyRate: 250,
  bonusPct: 15,
  workBonusEuro: 30,
  description:
    'Il sogno assoluto del Berò! +15% sulle vincite del menù, un bel extra in busta paga quando vai in serra e Jeep Avenger 3D nel Garage!',
};

export const ROOM_UPGRADES = [
  {
    id: 'minifridge',
    name: 'Mini-Frigo da Gaming',
    icon: '🧊',
    price: 350,
    bonusPct: 4,
    description: 'Pieno di bibite fresche accanto alla scrivania (visibile in 3D in Camera!). +4% vincite menù.',
  },
  {
    id: 'dolby',
    name: 'Impianto Audio Dolby & Sub',
    icon: '🔊',
    price: 550,
    bonusPct: 5,
    description: 'Casse tower e subwoofer RGB in Camera del Berò (visibili in 3D!). +5% vincite menù.',
  },
  {
    id: 'ledrug',
    name: 'Tappeto LED RGB Pro',
    icon: '🌈',
    price: 800,
    bonusPct: 6,
    description: 'Illumina il pavimento della Camera con bordi neon RGB dinamici! +6% vincite menù.',
  },
  {
    id: 'tv85',
    name: 'TV 85" OLED a Parete',
    icon: '📺',
    price: 1200,
    bonusPct: 8,
    description: 'Maxi schermo OLED gigante davanti al letto in Camera del Berò! +8% vincite menù.',
  },
];

export const TROPHIES = [
  {
    id: 'ciabatte',
    name: 'Ciabatte Deluxe del Berò',
    icon: '🥿',
    price: 300,
    bonusPct: 4,
    description: 'Mai tolte dal 2019. Bonus permanente +4% sulle vincite del menù.',
  },
  {
    id: 'sedia-oro',
    name: 'Cuscino Ergonomico Pro',
    icon: '🪑',
    price: 700,
    bonusPct: 6,
    description: 'Supporto lombare livello leggenda. Bonus permanente +6% sulle vincite del menù.',
  },
  {
    id: 'padella',
    name: "Padella d'Oro della Friggitora",
    icon: '🍳',
    price: 1500,
    bonusPct: 10,
    description: 'Frittura leggendaria garantita. Bonus permanente +10% sulle vincite del menù.',
  },
  {
    id: 'diploma',
    name: 'Trofeo Vita da Sogno',
    icon: '👑',
    price: 3500,
    bonusPct: 15,
    description: 'Il traguardo definitivo del Berò: gaming, buona cucina e zero pensieri! +15% vincite menù + Trofeo d’Oro 3D!',
  },
];

export function getPowerUpById(id) {
  return POWERUPS.find((item) => item.id === id) || null;
}

export function getConsoleById(id) {
  return CONSOLES.find((item) => item.id === id) || null;
}

export function getTrophyById(id) {
  return TROPHIES.find((item) => item.id === id) || null;
}

export function getRoomUpgradeById(id) {
  return ROOM_UPGRADES.find((item) => item.id === id) || null;
}
