// 🏆 Vetrina del Campione (v5.73.0, solo dati): pezzi da collezione sulle mensole sotto l'insegna della Camera.
// Ognuno dà +1% addizionale su tutto quello che fai in Camera (come il Condizionatore 32°C, fuori dal tetto).
// Gli id sono salvati in gameState.showcaseOwned: mai cambiarli.

export const SHOWCASE_BONUS_PCT = 1;

export const SHOWCASE_ITEMS = [
  { id: 'thor_hammer', icon: '🔨', name: 'Martello di Thor', price: 14000, desc: 'Replica in metallo, pesantissima. Solo chi ne è degno la solleva dalla mensola.' },
  { id: 'helmet_hamilton', icon: '🪖', name: 'Casco di Hamilton', price: 16000, desc: 'Casco da Formula 1 in scala 1:2, giallo e viola, firmato sulla visiera.' },
  { id: 'helmet_leclerc', icon: '🏎️', name: 'Casco di Leclerc', price: 16000, desc: 'Casco da Formula 1 in scala 1:2, rosso e blu, con la sua firma.' },
  { id: 'tallneck', icon: '🦕', name: 'Collolungo di Horizon Zero Dawn', price: 11000, desc: 'Action figure della macchina dal collo lunghissimo, con la testa che si illumina.' },
  { id: 'batmobile', icon: '🦇', name: 'Batmobile (Trilogia di Nolan)', price: 18000, desc: 'Il carro armato nero dei film di Nolan, in scala da collezione.' },
  { id: 'fig_minato', icon: '⚡', name: 'Action Figure di Minato', price: 9000, desc: 'Il Lampo Giallo col mantello bianco, in posa da teletrasporto.' },
  { id: 'fig_naruto', icon: '🍥', name: 'Action Figure di Naruto', price: 9000, desc: 'Tuta arancione e fascia sulla fronte, pronto al Rasengan.' },
  { id: 'fig_sololeveling', icon: '🗡️', name: 'Action Figure di Solo Leveling', price: 10000, desc: 'Il cacciatore più forte, cappotto nero e occhi viola.' },
  { id: 'fig_kakashi', icon: '📙', name: 'Action Figure di Kakashi', price: 9000, desc: 'Capelli argento, maschera e libro in mano.' },
  { id: 'fig_goku', icon: '🐉', name: 'Goku Super Saiyan', price: 12000, desc: 'Capelli d’oro, aura accesa: la statuetta che brilla di più.' },
  { id: 'funko_pop', icon: '🧸', name: 'Funko POP del Berò', price: 7500, desc: 'Testone, occhi neri e scatola tenuta da parte: il pezzo da collezionista.' },
  { id: 'fig_ezio', icon: '🦅', name: 'Statuetta di Ezio Auditore', price: 12000, desc: 'Cappuccio bianco e fascia rossa, in posa sul tetto.' },
  { id: 'fig_altair', icon: '🕊️', name: 'Statuetta di Altaïr', price: 12000, desc: 'Il primo degli assassini, tunica bianca e lama celata.' },
  { id: 'sl_dagger', icon: '🔪', name: 'Pugnale di Solo Leveling', price: 13000, desc: 'Lama nera con riflessi viola, sul suo supporto.' },
];

export function getShowcaseItem(id) {
  return SHOWCASE_ITEMS.find((it) => it.id === id) || null;
}
