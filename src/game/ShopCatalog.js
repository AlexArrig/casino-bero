export const POWERUPS = [
  {
    id: 'sniff',
    name: 'Annusa il Corridoio',
    icon: '👃',
    price: 40,
    shortDesc: 'Elimina 2 piatti sbagliati',
    description: 'Ti affacci verso la cucina della Friggitora ed elimini 2 piatti sicuramente sbagliati.',
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp a Berò',
    icon: '📱',
    price: 70,
    shortDesc: 'Indizio diretto sul piatto',
    description: 'Scrivi dal divano: scopri un indizio preciso sul piatto vincente della Friggitora.',
  },
  {
    id: 'oil2x',
    name: 'Olio Bollente 2x',
    icon: '🍳',
    price: 90,
    shortDesc: 'Raddoppia la vincita',
    description: 'Frittura turbo! Se indovini il piatto di questo pasto, la vincita raddoppia (2x).',
  },
  {
    id: 'sofaShield',
    name: 'Polizza Divano',
    icon: '🛋️',
    price: 60,
    shortDesc: 'Rimborso 100% se perdi',
    description: 'Zero rischi, pura vita da sogno: se sbagli piatto, ti rimborsa l’intera puntata.',
  },
];

export const CONSOLES = [
  {
    id: 'switch',
    name: 'Nintendo Switch',
    icon: '🕹️',
    price: 350,
    bonusPct: 10,
    gameId: 'muletto',
    gameTitle: 'Corsa col Muletto in Serra',
    description: 'Sblocca il mini-gioco "Corsa col Muletto" (schiva i vasi e prendi soldi) +10% vincite!',
  },
  {
    id: 'ps5',
    name: 'PlayStation 5',
    icon: '🎮',
    price: 550,
    bonusPct: 15,
    gameId: 'rigori',
    gameTitle: 'Rigori del Berò',
    description: 'Sblocca il mini-gioco "Rigori contro il Capo della Serra" per vincere euro extra +15% vincite!',
  },
  {
    id: 'steamdeck',
    name: 'Steam Deck',
    icon: '📟',
    price: 700,
    bonusPct: 20,
    gameId: 'friggitora',
    gameTitle: 'Riflessi della Friggitora',
    description: 'Sblocca "Riflessi della Friggitora" (acchiappa finocchini & patate novelle) — giocabile anche da letto! +20% vincite!',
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
  bonusPct: 50,
  workBonusEuro: 30,
  description:
    'Il sogno assoluto di Berò! +50% su tutte le vincite, +30 € extra quando vai in serra e Jeep Avenger 3D parcheggiata in sala!',
};

export const TROPHIES = [
  {
    id: 'ciabatte',
    name: 'Ciabatte Deluxe di Berò',
    icon: '🥿',
    price: 250,
    bonusPct: 15,
    description: 'Mai tolte dal 2019. Bonus permanente +15% su tutte le vincite.',
  },
  {
    id: 'sedia-oro',
    name: 'Cuscino Ergonomico Pro',
    icon: '🪑',
    price: 600,
    bonusPct: 25,
    description: 'Supporto lombare livello leggenda. Bonus permanente +25% su tutte le vincite.',
  },
  {
    id: 'padella',
    name: "Padella d'Oro della Friggitora",
    icon: '🍳',
    price: 1200,
    bonusPct: 50,
    description: 'Frittura leggendaria garantita. Bonus permanente +50% su tutte le vincite.',
  },
  {
    id: 'diploma',
    name: 'Trofeo Vita da Sogno',
    icon: '👑',
    price: 2500,
    bonusPct: 100,
    description: 'Il traguardo definitivo del Berò: gaming, buona cucina e zero pensieri! +100% vincite + Trofeo d’Oro 3D al centro sala!',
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
