export const POWERUPS = [
  {
    id: 'sniff',
    name: 'Annusa il Corridoio',
    icon: '👃',
    price: 45,
    shortDesc: 'Elimina 2 piatti sbagliati',
    description: 'Ti affacci verso la cucina della Friggitora ed elimini 2 piatti sicuramente sbagliati.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp a Berò',
    icon: '📱',
    price: 75,
    shortDesc: 'Indizio diretto sul piatto',
    description: 'Scrivi dal divano: scopri un indizio preciso sul piatto vincente della Friggitora.',
  },
  {
    id: 'oil2x',
    name: 'Olio Bollente 1.5x',
    icon: '🍳',
    price: 110,
    shortDesc: 'Moltiplica vincita 1.5x',
    description: 'Frittura turbo! Se indovini il piatto di questo pasto, la vincita aumenta di 1.5x.',
  },
  {
    id: 'sofaShield',
    name: 'Polizza Divano',
    icon: '🛋️',
    price: 70,
    shortDesc: 'Rimborso 100% se perdi',
    description: 'Zero rischi, pura vita da sogno: se sbagli piatto, ti rimborsa l’intera puntata.',
  },
];

export const CONSOLES = [
  {
    id: 'switch',
    name: 'Nintendo Switch',
    icon: '🕹️',
    price: 400,
    bonusPct: 4,
    gameId: 'muletto',
    gameTitle: 'Corsa col Muletto in Serra',
    description: 'Sblocca "Corsa col Muletto" (+25 min a partita) e +4% vincite sul menù!',
  },
  {
    id: 'ps5',
    name: 'PlayStation 5',
    icon: '🎮',
    price: 650,
    bonusPct: 6,
    gameId: 'rigori',
    gameTitle: 'Rigori del Berò',
    description: 'Sblocca "Rigori del Berò" (+25 min a partita) e +6% vincite sul menù!',
  },
  {
    id: 'steamdeck',
    name: 'Steam Deck',
    icon: '📟',
    price: 850,
    bonusPct: 8,
    gameId: 'friggitora',
    gameTitle: 'Riflessi della Friggitora',
    description: 'Sblocca "Riflessi della Friggitora" (giocabile anche da letto!) e +8% vincite sul menù!',
  },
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
    'Il sogno assoluto di Berò! +15% sulle vincite del menù, +30 € extra quando vai in serra e Jeep Avenger 3D nel Garage!',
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
    description: 'Casse tower e subwoofer RGB in Camera di Berò (visibili in 3D!). +5% vincite menù.',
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
    description: 'Maxi schermo OLED gigante davanti al letto in Camera di Berò! +8% vincite menù.',
  },
];

export const TROPHIES = [
  {
    id: 'ciabatte',
    name: 'Ciabatte Deluxe di Berò',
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
