// 🃏 Carte del Berò (v5.70.0): set base + Espansioni che si aprono ogni 2 Prestigi fatti.
// Solo dati. Gli id delle carte sono salvati in gameState.cardCollection: mai riusarli né cambiarli.
import { FRIENDS, friendCardIds } from './FriendsCatalog.js';

export const CARD_RARITIES = {
  common: { label: 'Comune', color: '#94a3b8', duplicateRefund: 25, npcXp: 8 },
  rare: { label: 'Rara', color: '#38bdf8', duplicateRefund: 65, npcXp: 14 },
  epic: { label: 'Epica', color: '#c084fc', duplicateRefund: 160, npcXp: 24 },
  holo: { label: 'Olografica', color: '#f4c44e', duplicateRefund: 420, npcXp: 40 },
  legend: { label: 'Leggendaria', color: '#ff7a1a', duplicateRefund: 0, npcXp: 0 }, // v5.72.0: solo dagli amici al Lv.5
};

/** Copie per le stelle di una carta: 1 = ★, 3 = ★★, 6 = ★★★ (oltre, i doppioni rendono soldi). */
export const CARD_STAR_COPIES = [1, 3, 6];
export const CARD_MAX_STARS = 3;

/** Set completo con tutte le carte a ★★★: +1% fisso (fuori dal tetto) per set. */
export const CARD_GOLD_SET_BONUS = 1;

/** Prezzo di una Bustina: base × crescita^espansione, poi scalato col Prestigio (getScaledPrice). */
export const CARD_PACK_RULES = {
  basePrice: 250,
  growth: 1.6,
  vipMult: 4,
  cardsCount: 3,
  everyPrestiges: 2,
};

export const CARD_PACKS = [
  { id: 'standard', name: 'Bustina', icon: '🃏', priceMult: 1, guaranteedEpicOrBetter: false, description: '3 carte di questa Espansione.' },
  { id: 'vip', name: 'Box VIP Oro', icon: '✨', priceMult: CARD_PACK_RULES.vipMult, guaranteedEpicOrBetter: true, description: '3 carte, almeno 1 Epica o Olografica.' },
];

const c = (id, icon, name, rarity, quote) => ({ id, icon, name, rarity, quote });

/**
 * Ogni set: tier (0 = base), npc (affinità che sale con le carte nuove), perk (premio del set completo).
 * perk.type è letto da gameState.getCardBonus(type).
 */
export const CARD_SETS = [
  {
    id: 'vita',
    tier: 0,
    icon: '🏠',
    name: 'La Vita del Berò',
    color: '#e84365',
    npc: null,
    perk: { type: 'passive', value: 1, text: '+1% fisso sulle vincite, fuori dal tetto' },
    cards: [
      c('c_sveglia', '⏰', 'Settima Sveglia Ignorata', 'common', 'Ancora 5 minuti...'),
      c('c_muletto', '🚜', 'Muletto della Serra', 'common', 'Retromarcia tra i gerani.'),
      c('c_pesto', '🍝', 'Pasta al Pesto Espresso', 'common', 'Pronta in 9 minuti netti.'),
      c('c_schiacciata', '🥪', 'Schiacciata Calda', 'common', 'Merenda sacra delle 17.'),
      c('c_ciabatte', '🥿', 'Ciabatte da Casa', 'common', 'Grip certificato su parquet.'),
      c('c_discord', '💬', 'Vocale su Discord', 'common', 'Raga ma che si mangia?'),
      c('r_patate', '🥔', 'Patate Novelle Croccanti', 'rare', 'Rosmarino e forno ventilato.'),
      c('r_giaguaro', '🐆', 'Mossa del Giaguaro', 'rare', 'Silenzioso, letale, sotto le coperte.'),
      c('r_triplo', '🖥️', 'Setup Triplo Monitor', 'rare', '240 FPS e Discord sempre aperto.'),
      c('r_inps', '🛏️', 'Scatto Anti-INPS', 'rare', 'Da cucina a letto in 4.2 secondi.'),
      c('e_jeep', '🚙', 'Jeep Avenger Giallo Sun', 'epic', 'Parcheggio VIP assicurato.'),
      c('e_poker', '♠️', 'All-In al Tavolo 6-Max', 'epic', 'Scala reale contro la Mamma.'),
      c('e_pollo', '🍗', 'Pollo & Patate Novelle EX', 'epic', 'Il classico che non delude mai.'),
      c('e_padella', '🍳', 'Padella Ruggente', 'epic', 'Olio a 180°C perfetti.'),
      c('h_finocchino', '🥬', 'Finocchino Gratinato Shiny', 'holo', 'Besciamella dorata leggendaria!'),
      c('h_polpo', '🐙', "Il Polpo d'Oro Full-Art", 'holo', 'Otto tentacoli, zero bluff.'),
    ],
  },
  {
    id: 'cucina',
    tier: 1,
    icon: '🍳',
    name: 'La Cucina della Friggitora',
    color: '#f97316',
    npc: 'friggitora',
    perk: { type: 'dish', value: 5, text: '+5% sulle vincite dei piatti' },
    cards: [
      c('c2_mestolo', '🥄', 'Mestolo di Legno', 'common', 'Ha visto cose.'),
      c('c2_grembiule', '🧑‍🍳', 'Grembiule a Fiori', 'common', 'Macchiato dal 1998.'),
      c('c2_sugo', '🍅', 'Sugo della Domenica', 'common', 'Cuoce da stamattina.'),
      c('c2_frittata', '🍳', 'Frittata di Recupero', 'common', 'Il frigo non si spreca.'),
      c('c2_moka', '☕', 'Moka delle 7', 'common', 'Il primo rumore della casa.'),
      c('r2_fritto', '🍤', 'Fritto Misto Croccante', 'rare', "Carta paglia d'ordinanza."),
      c('r2_lasagna', '🍝', 'Lasagna a Strati', 'rare', 'Sette strati, zero pietà.'),
      c('r2_tiramisu', '🍰', 'Tiramisù della Festa', 'rare', 'Si fa il giorno prima.'),
      c('r2_lavagna', '📋', 'Menù sulla Lavagna', 'rare', 'Cambia quando le pare.'),
      c('e2_pentolone', '🍲', 'Pentolone delle Feste', 'epic', 'Per 20, ma siamo in 4.'),
      c('e2_olio', '🫒', 'Olio Bollente a 180°', 'epic', 'Il suono della felicità.'),
      c('h2_friggitora', '👩‍🍳', 'La Friggitora Full-Art', 'holo', 'Regina indiscussa dei fornelli.'),
    ],
  },
  {
    id: 'ip',
    tier: 2,
    icon: '⛽',
    name: 'IP di Bicchio',
    color: '#22c55e',
    npc: 'marika',
    perk: { type: 'scratch', value: 1, text: '+1 Power-Up nel Gratta giornaliero' },
    cards: [
      c('c3_pompa', '⛽', 'Pompa Self 24h', 'common', 'Accetta solo banconote stirate.'),
      c('c3_brioche', '🥐', 'Brioche alla Crema', 'common', 'Calda alle 8 in punto.'),
      c('c3_scontrino', '🧾', 'Scontrino Lunghissimo', 'common', 'Benzina e tre Gratta.'),
      c('c3_vetri', '🧽', 'Vetri Puliti Gratis', 'common', 'Li fa anche se non serve.'),
      c('c3_profumino', '🌲', 'Profumino alla Vaniglia', 'common', 'Il profumo della Jeep.'),
      c('r3_gratta', '🎟️', "Gratta d'Oro IP", 'rare', 'Si gratta con la moneta fortunata.'),
      c('r3_caffe', '☕', 'Caffè al Banco', 'rare', 'Due chiacchiere con Marika.'),
      c('r3_pieno', '🚙', 'Pieno alla Jeep', 'rare', 'Il conto fa male.'),
      c('r3_liberty', '🛵', 'Liberty al Distributore', 'rare', 'Cinque euro e via.'),
      c('e3_marika', '😊', 'Il Sorriso di Marika', 'epic', 'Il miglior servizio della Versilia.'),
      c('e3_ottani', '🎶', 'Amore e Ottani', 'epic', "La hit dell'IP di Bicchio."),
      c('h3_ip', '✨', "L'IP di Bicchio Full-Art", 'holo', 'Aperta anche quando chiude.'),
    ],
  },
  {
    id: 'polpo',
    tier: 3,
    icon: '🐙',
    name: 'Il Polpo e la Coin',
    color: '#a855f7',
    npc: 'polpo',
    perk: { type: 'packDiscount', value: 20, text: '−20% su Bustine e Box di tutte le Espansioni' },
    cards: [
      c('c4_fiche', '🪙', 'Fiche da 5', 'common', 'Sempre una in tasca.'),
      c('c4_wallet', '👛', 'Wallet Dimenticato', 'common', 'La password era Polpo123.'),
      c('c4_grafico', '📈', 'Grafico Verde', 'common', 'Dura 3 minuti.'),
      c('c4_occhiali', '🕶️', 'Occhiali da Poker', 'common', 'Nascondono il panico.'),
      c('c4_tentacolo', '🦑', 'Tentacolo al Tavolo', 'common', 'Tocca sempre le fiches.'),
      c('r4_bluff', '🃏', 'Bluff del Polpo', 'rare', 'Sette di picche, faccia seria.'),
      c('r4_dump', '📉', 'Il Grande Dump', 'rare', 'Tutti al bar a piangere.'),
      c('r4_tg', '📺', 'Soffiata al TG', 'rare', 'Il conduttore sa qualcosa.'),
      c('r4_torneo', '🏆', 'Polpo Invitational', 'rare', 'Iscrizione solo su invito.'),
      c('e4_pump', '🚀', 'Pump Leggendario', 'epic', 'Fino alla luna e ritorno.'),
      c('e4_allin', '♣️', 'All-In sul River', 'epic', 'Il Polpo non si piega.'),
      c('h4_re', '👑', 'Il Re dei Tentacoli', 'holo', 'Otto braccia, otto assi.'),
    ],
  },
  {
    id: 'serra',
    tier: 4,
    icon: '🌿',
    name: 'La Serra del Maffucci',
    color: '#16a34a',
    npc: null,
    perk: { type: 'serra', value: 25, text: 'Il Sospetto del Capo sale un quarto in meno; da Capo i Dudu producono +5%' },
    cards: [
      c('c5_vaso', '🪴', 'Vaso di Gerani', 'common', 'Uno su mille ce la fa.'),
      c('c5_annaffiatoio', '🚿', 'Annaffiatoio Bucato', 'common', 'Bagna più le scarpe.'),
      c('c5_carrello', '🛒', 'Carrello della Serra', 'common', 'Ruota storta di serie.'),
      c('c5_cartellino', '🪪', 'Cartellino Timbrato', 'common', 'Alle 7:59 e 59.'),
      c('c5_guanti', '🧤', 'Guanti da Lavoro', 'common', 'Ancora col cartellino attaccato.'),
      c('r5_muletto', '🚜', 'Muletto in Retromarcia', 'rare', 'Bip bip bip bip.'),
      c('r5_consiglio', '🪑', 'Consiglio da 20', 'rare', 'Si parla, non si decide.'),
      c('r5_dudu', '🌱', 'Dudu Uno', 'rare', 'Il primo della squadra.'),
      c('r5_scuse', '📇', 'Mazzo delle Scuse', 'rare', "C'era traffico sull'Aurelia."),
      c('e5_capo', '👔', 'Il Capo della Serra', 'epic', 'Firma senza leggere.'),
      c('e5_trono', '💺', 'Trono della Reggia', 'epic', 'Comodo come il letto.'),
      c('h5_serra', '🌺', "La Serra d'Oro Full-Art", 'holo', 'Dove i fiori lavorano per te.'),
    ],
  },
  {
    id: 'juve',
    tier: 5,
    icon: '⚽',
    name: 'Juventus del Berò',
    color: '#e5e7eb',
    npc: null,
    perk: { type: 'juve', value: 10, text: '+10% sulle vincite di Juve e Schedina' },
    cards: [
      c('c6_sciarpa', '🧣', 'Sciarpa Bianconera', 'common', 'Lavata solo dopo le vittorie.'),
      c('c6_biglietto', '🎫', 'Biglietto di Curva', 'common', 'Fila 1, posto in piedi.'),
      c('c6_divano', '🛋️', 'Divano da Partita', 'common', 'Posizione fissa, scaramanzia.'),
      c('c6_schedina', '📝', 'Schedina del Sabato', 'common', 'Manca sempre una partita.'),
      c('c6_birra', '🍺', 'Birra del Secondo Tempo', 'common', 'Calda al novantesimo.'),
      c('r6_inno', '🎵', 'Inno della Champions', 'rare', "Pelle d'oca garantita."),
      c('r6_derby', '🔥', "Derby d'Italia", 'rare', 'Una settimana di sfottò.'),
      c('r6_var', '📺', 'Rigore al VAR', 'rare', 'Tre minuti di silenzio.'),
      c('r6_mercato', '💼', 'Calciomercato Notturno', 'rare', 'Ultime ore, zero firme.'),
      c('e6_stadio', '🏟️', 'Lo Stadio del Berò', 'epic', 'Il tuo nome sulla tribuna.'),
      c('e6_tredici', '🍀', 'Il Tredici', 'epic', 'Dieci su dieci, si festeggia.'),
      c('h6_scudetto', '🏆', 'Lo Scudetto Full-Art', 'holo', 'Cucito sul petto per sempre.'),
    ],
  },
  {
    id: 'gaming',
    tier: 6,
    icon: '🎮',
    name: 'Notti di Gaming',
    color: '#38bdf8',
    npc: null,
    perk: { type: 'morning', value: 1, text: 'Una cosa in più sotto le coperte ogni mattina' },
    cards: [
      c('c7_mouse', '🖱️', 'Mouse RGB', 'common', 'Più luci, più mira.'),
      c('c7_cuffie', '🎧', 'Cuffie col Microfono', 'common', "Muto per sbaglio da un'ora."),
      c('c7_lattina', '🥤', 'Lattina Energetica', 'common', 'Alle 3 di notte è acqua.'),
      c('c7_tastiera', '⌨️', 'Tastiera Meccanica', 'common', 'La sente tutta la casa.'),
      c('c7_sedia', '🪑', 'Sedia Gaming', 'common', 'Ergonomica, dicono.'),
      c('r7_giada', '🛡️', 'Giada la Raid Leader', 'rare', 'Pull tra 10 secondi!'),
      c('r7_ranked', '🚀', 'Ranked di Rocket League', 'rare', 'Ancora una e vado a letto.'),
      c('r7_server', '💬', 'Il Server Discord', 'rare', 'Sempre qualcuno online.'),
      c('r7_patch', '📜', 'Patch Notes di WoW', 'rare', 'Nerfato di nuovo.'),
      c('e7_raid', '🐉', 'Raid Completato', 'epic', 'Il boss è giù al primo colpo.'),
      c('e7_ssl', '🏅', 'Rank SSL', 'epic', 'Supersonic Legend del Berò.'),
      c('h7_postazione', '🖥️', 'La Postazione Full-Art', 'holo', 'Quattro schermi, una leggenda.'),
    ],
  },
  {
    // v5.72.0: carte degli amici, mai nelle Bustine. Rara al Lv.3, Leggendaria al Lv.5.
    id: 'amici',
    tier: 0,
    noPacks: true,
    icon: '🤝',
    name: 'Gli Amici del Berò',
    color: '#ff7a1a',
    npc: null,
    perk: { type: 'passive', value: 2, text: '+2% fisso sulle vincite, fuori dal tetto' },
    cards: FRIENDS.flatMap((fr) => {
      const ids = friendCardIds(fr.id);
      return [
        c(ids.rare, fr.cards.rare[0], fr.cards.rare[1], 'rare', fr.cards.rare[2]),
        c(ids.legend, fr.cards.legend[0], fr.cards.legend[1], 'legend', fr.cards.legend[2]),
      ];
    }),
  },
];

/** Tutte le carte, con il set di appartenenza. */
export const BERO_CARDS = CARD_SETS.flatMap((s) => s.cards.map((card) => ({ ...card, set: s.id })));

export function getCardSetById(id) {
  return CARD_SETS.find((s) => s.id === id) || null;
}

/** Prestigi fatti in tutto (Ascensioni comprese) per aprire l'Espansione. */
export function cardSetUnlockAt(set) {
  return set.tier * CARD_PACK_RULES.everyPrestiges;
}

export function cardStars(copies) {
  let stars = 0;
  for (const need of CARD_STAR_COPIES) if (copies >= need) stars += 1;
  return stars;
}
