// Relics: passive rules that bend a run. Seals: one-shot consumables
// in three visible slots. Both are pure data; combat.js applies them.

export const RELICS = [
  { id: 'brass-bookmark', name: 'Brass Bookmark', icon: '⚑', text: 'The first card you play each combat costs 0.' },
  { id: 'cold-inkwell', name: 'Cold Inkwell', icon: '◍', text: '+1 Energy on the first turn of each combat.' },
  { id: 'moth-wing', name: 'Moth Wing', icon: '🦋', text: 'Heal 12 HP after defeating an Elite.' },
  { id: 'ember-lens', name: 'Ember Lens', icon: '◎', text: 'Burn you apply is +1.' },
  { id: 'iron-ruler', name: 'Iron Ruler', icon: '▤', text: 'Start each combat with 6 Block.' },
  { id: 'wax-heart', name: 'Wax Heart', icon: '♥', text: '+10 Max HP. Heal 10 now.' },
  { id: 'greedy-quill', name: 'Greedy Quill', icon: '✒', text: 'Gain 30% more Gold from battles.' },
  { id: 'second-shelf', name: 'Second Shelf', icon: '▦', text: 'Draw 1 extra card on the first turn of each combat.' },
  { id: 'thorn-crown', name: 'Thorn Crown', icon: '♛', text: 'Start each combat with 2 Thorns.' },
  { id: 'ash-pocket', name: 'Ash Pocket', icon: '⬢', text: 'Whenever an enemy dies burning, gain 1 Energy.' },
  { id: 'quiet-bell', name: 'Quiet Bell', icon: '♪', text: 'Enemies start each combat with 1 Weak.' },
  { id: 'ledger-chain', name: 'Ledger Chain', icon: '⛓', text: 'Every 3rd card you play each turn draws 1.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const SEALS = [
  { id: 'seal-heal', name: 'Seal of Mending', icon: '✚', text: 'Heal 14 HP.', fx: [['heal', 14]] },
  { id: 'seal-fire', name: 'Seal of Cinders', icon: '♨', text: 'Apply 8 Burn to ALL enemies.', fx: [['burnAll', 8]] },
  { id: 'seal-energy', name: 'Seal of Surge', icon: '⚡', text: 'Gain 2 Energy.', fx: [['energy', 2]] },
  { id: 'seal-block', name: 'Seal of Binding', icon: '▦', text: 'Gain 14 Block.', fx: [['block', 14]] },
  { id: 'seal-draw', name: 'Seal of Margins', icon: '✎', text: 'Draw 3 cards.', fx: [['draw', 3]] },
  { id: 'seal-gold', name: 'Seal of Tribute', icon: '◈', text: 'Gain 60 Gold.', fx: [['gold', 60]] },
];
export const SEAL_BY_ID = Object.fromEntries(SEALS.map((s) => [s.id, s]));
