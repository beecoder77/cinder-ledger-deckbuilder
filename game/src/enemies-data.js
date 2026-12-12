// The entries that refuse to be closed. Each enemy is a small intent
// machine: a weighted pattern the player can read a turn ahead —
// attack, defend, buff, debuff, charge, summon — so planning matters
// more than luck. `art` picks the procedural silhouette in render.

const E = (id, name, hp, art, scale, moves, flavor) =>
  ({ id, name, hp, art, scale, moves, flavor });

// move: [kind, value, weight]  kind: attack|attack2|block|buff|debuff|charge|summon|burnSelf
export const ENEMIES = [
  E('ink-wraith', 'Ink Wraith', 29, 'wraith', 1.0,
    [['attack', 7, 3], ['debuff', 1, 1], ['attack', 10, 1]],
    'A signature that learned to walk.'),
  E('overdue-golem', 'Overdue Golem', 44, 'golem', 1.15,
    [['attack', 9, 2], ['block', 12, 2], ['charge', 18, 1]],
    'Stamped LATE so often the stamp grew arms.'),
  E('moth-librarian', 'Moth Librarian', 24, 'moth', 0.9,
    [['buff', 2, 2], ['attack', 5, 2], ['debuff', 1, 1]],
    'She eats the margins first. Then the meaning.'),
  E('red-pen-fiend', 'Red-Pen Fiend', 34, 'fiend', 1.0,
    [['attack2', 4, 2], ['attack', 11, 2], ['weak', 1, 1]],
    'Every correction it makes is in you.'),
  E('bookmark-serpent', 'Bookmark Serpent', 32, 'serpent', 1.0,
    [['attack', 8, 3], ['block', 8, 1], ['attack', 13, 1]],
    'It always knows where you stopped reading.'),
  E('ash-collector', 'Ash Collector', 39, 'collector', 1.1,
    [['attack', 8, 2], ['buff', 3, 1], ['attack2', 6, 1]],
    'It sweeps up what the fire leaves. Sometimes that is you.'),
  E('index-imp', 'Index Imp', 20, 'imp', 0.8,
    [['attack', 6, 3], ['summon', 1, 1]],
    'Small, cross-referenced, never alone for long.'),
  E('margin-shark', 'Margin Shark', 37, 'shark', 1.05,
    [['charge', 16, 1], ['attack', 9, 2], ['block', 10, 1]],
    'Circles in the white space. The white space is shrinking.'),
];

export const ELITES = [
  E('auditor-prime', 'Auditor Prime', 80, 'auditor', 1.35,
    [['attack', 14, 2], ['debuff', 2, 1], ['block', 16, 1], ['attack2', 8, 1]],
    'It has read your whole ledger. It is not impressed.'),
  E('the-binder', 'The Binder', 74, 'binder', 1.3,
    [['buff', 3, 1], ['attack', 12, 2], ['charge', 22, 1]],
    'It sews loose pages into itself. You are a loose page.'),
];

export const BOSS = E('unbalanced-book', 'THE UNBALANCED BOOK', 150, 'book', 1.7,
  [['attack', 15, 2], ['attack2', 8, 1], ['debuff', 2, 1], ['block', 20, 1]],
  'Assets on the left. Ashes on the right. It wants the difference.');

// Phase two (below half HP): double intents and page summons.
export const BOSS_PHASE2 = [['attack', 18, 2], ['summon', 1, 1], ['attack2', 9, 2], ['buff', 2, 1]];

export const ENEMY_BY_ID = Object.fromEntries(
  [...ENEMIES, ...ELITES, BOSS].map((e) => [e.id, e]),
);

// Encounter tables by depth: pairs appear deeper, elites stay single.
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return [BOSS.id];
  if (kind === 'elite') return [rng.pick(ELITES).id];
  const pool = ENEMIES.filter((e) => e.id !== 'index-imp' || floor >= 2);
  if (floor <= 1) return [rng.pick(pool.slice(0, 5)).id];
  if (floor <= 4) return rng.chance(0.45) ? [rng.pick(pool).id, rng.pick(pool).id] : [rng.pick(pool).id];
  return rng.chance(0.65)
    ? [rng.pick(pool).id, rng.pick(pool).id]
    : [rng.pick(pool).id];
}
