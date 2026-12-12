// The card pool: 40 cards across three archetypes that interlock.
// EMBER stacks Burn then collects it; INK draws and compounds energy so
// the big Ember turns actually happen; THORN turns Block into damage.
// fx is a tiny effect list interpreted by combat.js — data, not code,
// so rewards, shop and upgrades all read the same table.

const C = (id, name, arch, rarity, cost, type, target, text, fx, extra = {}) =>
  ({ id, name, arch, rarity, cost, type, target, text, fx, ...extra });

export const CARDS = [
  // ---- starter ledger (plain) ----
  C('quill-jab', 'Quill Jab', 'plain', 0, 1, 'attack', 'enemy', 'Deal 6 damage.', [['dmg', 6]], { up: { text: 'Deal 9 damage.', fx: [['dmg', 9]] } }),
  C('paper-aegis', 'Paper Aegis', 'plain', 0, 1, 'skill', 'self', 'Gain 5 Block.', [['block', 5]], { up: { text: 'Gain 8 Block.', fx: [['block', 8]] } }),
  C('ink-surge', 'Ink Surge', 'ink', 0, 1, 'skill', 'self', 'Draw 2 cards.', [['draw', 2]], { up: { cost: 0 } }),
  C('ember-mark', 'Ember Mark', 'ember', 0, 1, 'skill', 'enemy', 'Apply 4 Burn.', [['burn', 4]], { up: { text: 'Apply 6 Burn.', fx: [['burn', 6]] } }),

  // ---- EMBER: stack Burn, then collect ----
  C('stoke', 'Stoke', 'ember', 0, 1, 'attack', 'enemy', 'Deal 5 damage. Apply 3 Burn.', [['dmg', 5], ['burn', 3]], { up: { text: 'Deal 7 damage. Apply 4 Burn.', fx: [['dmg', 7], ['burn', 4]] } }),
  C('candle-wick', 'Candle Wick', 'ember', 0, 0, 'skill', 'enemy', 'Apply 2 Burn. Draw 1 card.', [['burn', 2], ['draw', 1]], { up: { text: 'Apply 3 Burn. Draw 1 card.', fx: [['burn', 3], ['draw', 1]] } }),
  C('kindling', 'Kindling', 'ember', 0, 1, 'skill', 'self', 'Gain 2 Energy next turn. Exhaust.', [['energyNext', 2]], { exhaust: true, up: { exhaust: false, text: 'Gain 2 Energy next turn.' } }),
  C('wildfire-ledger', 'Wildfire Ledger', 'ember', 1, 2, 'skill', 'all', 'Apply 5 Burn to ALL enemies.', [['burnAll', 5]], { up: { text: 'Apply 7 Burn to ALL enemies.', fx: [['burnAll', 7]] } }),
  C('collect-debt', 'Collect the Debt', 'ember', 1, 1, 'attack', 'enemy', 'Deal damage equal to 3× the target’s Burn. Exhaust.', [['collect', 3]], { exhaust: true, up: { text: 'Deal damage equal to 4× the target’s Burn. Exhaust.', fx: [['collect', 4]] } }),
  C('ash-dividend', 'Ash Dividend', 'ember', 1, 0, 'skill', 'enemy', 'Gain 1 Energy per 3 Burn on the target (max 3). Exhaust.', [['ashEnergy', 3]], { exhaust: true, up: { text: 'Gain 1 Energy per 2 Burn on the target (max 3). Exhaust.', fx: [['ashEnergy', 2]] } }),
  C('furnace-door', 'Furnace Door', 'ember', 1, 2, 'attack', 'enemy', 'Deal 11 damage. Apply 4 Burn to yourself? No — to the target, twice over if it already burns.', [['dmg', 11], ['burnIfBurning', 4]], { up: { text: 'Deal 14 damage. Double Burn bonus if it already burns.', fx: [['dmg', 14], ['burnIfBurning', 6]] } }),
  C('smoke-signal', 'Smoke Signal', 'ember', 1, 1, 'skill', 'self', 'Gain 7 Block. Apply 2 Burn to ALL enemies.', [['block', 7], ['burnAll', 2]], { up: { text: 'Gain 10 Block. Apply 3 Burn to ALL enemies.', fx: [['block', 10], ['burnAll', 3]] } }),
  C('backdraft', 'Backdraft', 'ember', 2, 2, 'attack', 'all', 'Deal 8 damage to ALL enemies. Burn on them flares: +2 damage per Burn.', [['backdraft', 8, 2]], { up: { text: 'Deal 10 damage to ALL enemies. +3 damage per Burn on them.', fx: [['backdraft', 10, 3]] } }),
  C('pyre-account', 'Pyre Account', 'ember', 2, 3, 'power', 'self', 'POWER: at the start of your turn, apply 3 Burn to ALL enemies.', [['power', 'pyre', 3]], { up: { cost: 2 } }),
  C('final-audit', 'Final Audit', 'ember', 2, 2, 'attack', 'enemy', 'Deal 16 damage. If the target burns, gain 1 Energy and draw 1.', [['dmg', 16], ['auditBonus']], { up: { text: 'Deal 20 damage. If the target burns, gain 1 Energy and draw 1.', fx: [['dmg', 20], ['auditBonus']] } }),
  C('slow-match', 'Slow Match', 'ember', 0, 1, 'skill', 'enemy', 'Apply 3 Burn and 1 Vulnerable.', [['burn', 3], ['vuln', 1]], { up: { text: 'Apply 4 Burn and 2 Vulnerable.', fx: [['burn', 4], ['vuln', 2]] } }),

  // ---- INK: draw, retain, compound ----
  C('marginalia', 'Marginalia', 'ink', 0, 1, 'skill', 'self', 'Draw 2 cards. Gain 3 Block.', [['draw', 2], ['block', 3]], { up: { text: 'Draw 3 cards. Gain 3 Block.', fx: [['draw', 3], ['block', 3]] } }),
  C('footnote', 'Footnote', 'ink', 0, 0, 'skill', 'self', 'Draw 1 card. Exhaust.', [['draw', 1]], { exhaust: true, up: { exhaust: false, text: 'Draw 1 card.' } }),
  C('redraft', 'Redraft', 'ink', 0, 1, 'skill', 'self', 'Discard your hand. Draw that many +1.', [['redraft']], { up: { cost: 0 } }),
  C('compound-interest', 'Compound Interest', 'ink', 1, 1, 'skill', 'self', 'Gain 1 Energy. Draw 1 card. Exhaust.', [['energy', 1], ['draw', 1]], { exhaust: true, up: { text: 'Gain 2 Energy. Draw 1 card. Exhaust.', fx: [['energy', 2], ['draw', 1]] } }),
  C('cross-reference', 'Cross-Reference', 'ink', 1, 1, 'attack', 'enemy', 'Deal 4 damage per card drawn this turn (max 20).', [['xref', 4, 20]], { up: { text: 'Deal 5 damage per card drawn this turn (max 25).', fx: [['xref', 5, 25]] } }),
  C('paper-trail', 'Paper Trail', 'ink', 1, 1, 'skill', 'self', 'Retain your hand this turn. Gain 6 Block.', [['retainHand'], ['block', 6]], { up: { text: 'Retain your hand this turn. Gain 9 Block.', fx: [['retainHand'], ['block', 9]] } }),
  C('second-copy', 'Second Copy', 'ink', 1, 1, 'skill', 'self', 'Add a copy of a random card in your hand to your hand. It costs 0 this turn.', [['copyHand']], { up: { cost: 0 } }),
  C('index-card', 'Index Card', 'ink', 0, 0, 'attack', 'enemy', 'Deal 3 damage. Draw 1 card.', [['dmg', 3], ['draw', 1]], { up: { text: 'Deal 5 damage. Draw 1 card.', fx: [['dmg', 5], ['draw', 1]] } }),
  C('deep-archive', 'Deep Archive', 'ink', 2, 2, 'power', 'self', 'POWER: draw 1 extra card each turn.', [['power', 'archive', 1]], { up: { cost: 1 } }),
  C('overdue-notice', 'Overdue Notice', 'ink', 1, 1, 'skill', 'enemy', 'Apply 2 Weak and 2 Vulnerable.', [['weak', 2], ['vuln', 2]], { up: { text: 'Apply 3 Weak and 3 Vulnerable.', fx: [['weak', 3], ['vuln', 3]] } }),
  C('golden-margin', 'Golden Margin', 'ink', 2, 1, 'skill', 'self', 'Gain 25 Gold. Draw 2 cards. Exhaust.', [['gold', 25], ['draw', 2]], { exhaust: true, up: { text: 'Gain 40 Gold. Draw 2 cards. Exhaust.', fx: [['gold', 40], ['draw', 2]] } }),
  C('blot', 'Blot', 'ink', 0, 1, 'attack', 'enemy', 'Deal 7 damage. Apply 1 Weak.', [['dmg', 7], ['weak', 1]], { up: { text: 'Deal 10 damage. Apply 1 Weak.', fx: [['dmg', 10], ['weak', 1]] } }),

  // ---- THORN: block that bites back ----
  C('binding-spines', 'Binding Spines', 'thorn', 0, 1, 'skill', 'self', 'Gain 4 Block and 3 Thorns.', [['block', 4], ['thorns', 3]], { up: { text: 'Gain 6 Block and 4 Thorns.', fx: [['block', 6], ['thorns', 4]] } }),
  C('hardcover', 'Hardcover', 'thorn', 1, 2, 'power', 'self', 'POWER: gain 3 Plating (Block every turn).', [['power', 'plating', 3]], { up: { text: 'POWER: gain 4 Plating (Block every turn).', fx: [['power', 'plating', 4]] } }),
  C('paper-cut-barrage', 'Paper Cut Barrage', 'thorn', 1, 1, 'attack', 'enemy', 'Deal damage equal to your Block (max 24).', [['blockDmg', 24]], { up: { text: 'Deal damage equal to your Block (max 32).', fx: [['blockDmg', 32]] } }),
  C('closed-book', 'Closed Book', 'thorn', 1, 2, 'skill', 'all', 'Gain 14 Block. Apply 1 Weak to ALL enemies.', [['block', 14], ['weakAll', 1]], { up: { text: 'Gain 18 Block. Apply 1 Weak to ALL enemies.', fx: [['block', 18], ['weakAll', 1]] } }),
  C('pressed-flower', 'Pressed Flower', 'thorn', 0, 1, 'skill', 'self', 'Gain 6 Block. Heal 2 HP. Exhaust.', [['block', 6], ['heal', 2]], { exhaust: true, up: { text: 'Gain 8 Block. Heal 3 HP. Exhaust.', fx: [['block', 8], ['heal', 3]] } }),
  C('thorn-hedge', 'Thorn Hedge', 'thorn', 1, 1, 'skill', 'self', 'Gain 5 Thorns. Exhaust.', [['thorns', 5]], { exhaust: true, up: { text: 'Gain 7 Thorns. Exhaust.', fx: [['thorns', 7]] } }),
  C('gilded-edges', 'Gilded Edges', 'thorn', 0, 1, 'attack', 'enemy', 'Deal 4 damage twice. Gain 4 Block.', [['dmg', 4, 2], ['block', 4]], { up: { text: 'Deal 5 damage twice. Gain 5 Block.', fx: [['dmg', 5, 2], ['block', 5]] } }),
  C('rooted-shelf', 'Rooted Shelf', 'thorn', 2, 2, 'skill', 'self', 'Double your Block. Gain 2 Plating. Exhaust.', [['doubleBlock'], ['platingNow', 2]], { exhaust: true, up: { cost: 1 } }),
  C('briar-index', 'Briar Index', 'thorn', 1, 1, 'attack', 'all', 'Deal 5 damage to ALL enemies. Gain 3 Thorns.', [['dmgAll', 5], ['thorns', 3]], { up: { text: 'Deal 7 damage to ALL enemies. Gain 4 Thorns.', fx: [['dmgAll', 7], ['thorns', 4]] } }),
  C('wax-seal', 'Wax Seal', 'thorn', 0, 0, 'skill', 'self', 'Gain 3 Block. Retain.', [['block', 3]], { retain: true, up: { text: 'Gain 5 Block. Retain.', fx: [['block', 5]] } }),
  C('iron-binding', 'Iron Binding', 'thorn', 2, 3, 'attack', 'enemy', 'Deal 20 damage. Gain Block equal to half the damage dealt.', [['ironBinding', 20]], { up: { text: 'Deal 26 damage. Gain Block equal to half the damage dealt.', fx: [['ironBinding', 26]] } }),
  C('dust-jacket', 'Dust Jacket', 'thorn', 0, 1, 'skill', 'self', 'Gain 8 Block. Ethereal.', [['block', 8]], { ethereal: true, up: { text: 'Gain 11 Block. Ethereal.', fx: [['block', 11]] } }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = [
  'quill-jab', 'quill-jab', 'quill-jab', 'quill-jab',
  'paper-aegis', 'paper-aegis', 'paper-aegis', 'paper-aegis',
  'ink-surge', 'ember-mark',
];
export const REWARD_POOL = CARDS.filter((c) => !STARTER_DECK.includes(c.id) || c.arch !== 'plain')
  .filter((c) => c.id !== 'quill-jab' && c.id !== 'paper-aegis');

// A card instance in a run: {uid, id, up} — upgraded copies keep identity.
let nextUid = 1;
export function makeCard(id, up = false) {
  return { uid: nextUid++, id, up, costDelta: 0, retainOnce: false };
}
export function cardDef(inst) {
  const base = CARD_BY_ID[inst.id];
  if (!inst.up || !base.up) return base;
  return { ...base, ...base.up, name: base.name + '+' };
}
export function cardCost(inst) {
  return Math.max(0, cardDef(inst).cost + (inst.costDelta || 0));
}
