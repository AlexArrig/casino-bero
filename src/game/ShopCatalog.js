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
    description: 'Scrivi a Nicola sul divano: ti risponde con un indizio preciso sul piatto vincente.',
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
    description: 'Zero rischi, stile anti-lavoro: se sbagli piatto, ti rimborsa l’intera puntata.',
  },
];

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
    id: 'console',
    name: 'Console del Salotto',
    icon: '🎮',
    price: 600,
    bonusPct: 25,
    description: 'Maratone fino alle 4 di notte. Bonus permanente +25% su tutte le vincite.',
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
    name: 'Diploma Anti-Lavoro',
    icon: '👑',
    price: 2500,
    bonusPct: 100,
    description: '38 anni e zero CV inviati. Bonus +100% alle vincite + Trofeo d’Oro 3D al centro sala!',
  },
];

export function getPowerUpById(id) {
  return POWERUPS.find((item) => item.id === id) || null;
}

export function getTrophyById(id) {
  return TROPHIES.find((item) => item.id === id) || null;
}
