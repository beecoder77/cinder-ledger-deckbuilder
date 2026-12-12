// CINDER LEDGER — shared tuning, palette and layout constants.
// The last archivist climbs a burning ledger: every room is an entry that
// refuses to be closed, every card is a tool of the trade, and the boss at
// the top of the book is the account that never balanced.

export const W = 1280;
export const H = 720;

export const PALETTE = {
  ink: '#141824',        // deep archive navy
  inkSoft: '#1d2336',
  shelf: '#262e47',
  paper: '#f3e5c3',      // card face cream
  paperDim: '#d9c69a',
  ember: '#ff7a29',
  emberHot: '#ffc53d',
  emberDeep: '#c2410c',
  teal: '#2dd4bf',       // block / energy
  tealDeep: '#0f766e',
  blood: '#e5484d',      // enemy intent
  violet: '#a78bfa',     // ink archetype
  thorn: '#7ac74f',      // paper/thorn archetype
  text: '#f5ecd7',
  textDim: '#b8b0a0',
  shadow: 'rgba(0,0,0,0.45)',
};

export const ARCHETYPES = {
  ember: { name: 'EMBER', color: PALETTE.ember, dark: '#7c2d12', blurb: 'Stack Burn, then collect.' },
  ink: { name: 'INK', color: PALETTE.violet, dark: '#4c1d95', blurb: 'Draw, retain, compound.' },
  thorn: { name: 'THORN', color: PALETTE.thorn, dark: '#365314', blurb: 'Block that bites back.' },
  plain: { name: 'LEDGER', color: PALETTE.paperDim, dark: '#57534e', blurb: 'Tools of the trade.' },
};

export const TUNING = {
  startHp: 80,
  startGold: 55,
  energyPerTurn: 3,
  handSize: 5,
  floors: 9,             // map rows before the boss
  mapCols: 5,
  rewardChoices: 3,
  shopCardPrice: [45, 65, 95],   // by rarity index
  shopRelicPrice: 130,
  shopRemovePrice: 60,
  restHealFrac: 0.32,
  eliteRelicChance: 1,
  ascensionMax: 5,
};

export const NODE_TYPES = {
  battle: { icon: '⚔', label: 'Battle', color: '#e5484d' },
  elite: { icon: '☠', label: 'Elite', color: '#ff7a29' },
  rest: { icon: '✦', label: 'Rest', color: '#2dd4bf' },
  shop: { icon: '◈', label: 'Shop', color: '#ffc53d' },
  event: { icon: '?', label: 'Event', color: '#a78bfa' },
  treasure: { icon: '⬢', label: 'Treasure', color: '#facc15' },
  boss: { icon: '♛', label: 'Boss', color: '#e5484d' },
};

export const STATUS_INFO = {
  burn: { icon: '♨', label: 'Burn', color: '#ff7a29' },
  vulnerable: { icon: '◎', label: 'Vulnerable', color: '#e5484d' },
  weak: { icon: '▽', label: 'Weak', color: '#94a3b8' },
  strength: { icon: '▲', label: 'Strength', color: '#ffc53d' },
  thorns: { icon: '✿', label: 'Thorns', color: '#7ac74f' },
  plating: { icon: '▦', label: 'Plating', color: '#2dd4bf' },
};
