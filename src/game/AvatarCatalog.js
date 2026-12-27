export const AVATAR_SLOTS = [
  { id: 'shirt', label: 'Outfit', icon: '👕' },
  { id: 'hat', label: 'Cappelli', icon: '🎩' },
  { id: 'glasses', label: 'Occhiali', icon: '🕶️' },
  { id: 'aura', label: 'Aure', icon: '✨' },
  { id: 'pet', label: 'Pet 3D', icon: '🐙' },
  { id: 'hair', label: 'Capelli', icon: '💇' },
];

export const AVATAR_ITEMS = {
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
    {
      id: 'patron_diamond',
      name: 'Armatura del Patron',
      icon: '🔱',
      price: 0,
      minAscension: 1,
      color: '#0ea5e9',
      desc: 'Esclusivo Ascensione 🔱 I+: completo olografico ciano e oro 24K!',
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
    {
      id: 'royal_crown',
      name: 'Corona Reale d’Oro',
      icon: '👑',
      price: 0,
      minPrestige: 5,
      color: '#ffd54f',
      desc: 'Esclusiva Prestigio ⭐5+: corona d’oro massiccio con gemme!',
    },
    {
      id: 'patron_halo',
      name: 'Aureola del Patron',
      icon: '😇',
      price: 0,
      minAscension: 1,
      color: '#38e8ff',
      desc: 'Esclusiva Ascensione 🔱 I+: aureola olografica rotante sopra la testa!',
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
    {
      id: 'patron_aura',
      name: 'Sigillo del Patron',
      icon: '🔱',
      price: 0,
      minAscension: 1,
      color: '#38e8ff',
      desc: 'Esclusiva Ascensione 🔱 I+: doppio sigillo olografico rotante!',
    },
  ],

  pet: [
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
    {
      id: 'golden_polpo',
      name: 'Polpo d’Oro 24K',
      icon: '🌟',
      price: 0,
      minPrestige: 2,
      color: '#ffd54f',
      desc: 'Esclusivo Prestigio ⭐2+: Mini-Polpo in oro massiccio 24 carati!',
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
  ],
};

export const EMOTE_LIST = [
  { id: 'wave', key: '1', icon: '👋', name: 'Saluta', bubble: '👋 Ciao raga!' },
  { id: 'cheer', key: '2', icon: '🎉', name: 'Esulta', bubble: '🎉 SIUUU! Grande!' },
  { id: 'monty', key: '3', icon: '😤', name: 'Il Monty', bubble: '😤 Il Monty mi sta sulle palle!' },
  { id: 'giaguaro', key: '4', icon: '🐆', name: 'Giaguaro', bubble: '🐆 Mossa del Giaguaro!' },
  { id: 'dance', key: '5', icon: '🕺', name: 'Balletto', bubble: '🕺 Si balla in sala!' },
];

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
