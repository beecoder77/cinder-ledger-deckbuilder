// Run state: the ledger itself — deck, relics, seals, gold, route —
// plus rewards, shop stock, events and the persistent Ledger Stamps
// meta layer (localStorage, guarded so Node tests can import this).

import { TUNING } from './config.js';
import { STARTER_DECK, REWARD_POOL, makeCard } from './cards-data.js';
import { RELICS, SEALS } from './relics-data.js';
import { generateMap } from './map-gen.js';

export function newRun(seed, rng, ascension = 0) {
  return {
    seed, ascension,
    hp: TUNING.startHp, maxHp: TUNING.startHp,
    gold: TUNING.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], seals: ['seal-heal'],
    map: generateMap(rng),
    currentNodeId: null, floor: 0,
    battlesWon: 0, elitesWon: 0, cardsPlayedTotal: 0,
    startedAt: Date.now(), over: false, victory: false,
    log: ['The ledger opens. Nine floors of entries refuse to close.'],
  };
}

export function addRelic(run, relicId) {
  if (run.relics.includes(relicId)) return false;
  run.relics.push(relicId);
  if (relicId === 'wax-heart') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
  return true;
}

export function randomRelic(run, rng) {
  const owned = new Set(run.relics);
  const pool = RELICS.filter((r) => !owned.has(r.id));
  return pool.length ? rng.pick(pool) : null;
}

export function randomSeal(rng) {
  return rng.pick(SEALS);
}

// Card reward: 1 of 3, rarity weighted, archetype-aware so synergies
// the player already owns show up more often (builds feel authored).
export function cardRewardChoices(run, rng, count = TUNING.rewardChoices) {
  const ownedArch = {};
  for (const c of run.deck) {
    const arch = REWARD_POOL.find((p) => p.id === c.id)?.arch;
    if (arch) ownedArch[arch] = (ownedArch[arch] || 0) + 1;
  }
  const choices = [];
  const used = new Set();
  while (choices.length < count) {
    const card = rng.weighted(REWARD_POOL, (c) => {
      const rarityW = [10, 5, 2][c.rarity];
      const synergyW = 1 + (ownedArch[c.arch] || 0) * 0.35;
      return rarityW * synergyW;
    });
    if (used.has(card.id)) continue;
    used.add(card.id);
    choices.push(card.id);
  }
  return choices;
}

export function battleGold(run, rng, kind) {
  const base = kind === 'elite' ? rng.range(55, 80) : kind === 'boss' ? 0 : rng.range(18, 32);
  const bonus = run.relics.includes('greedy-quill') ? 1.3 : 1;
  return Math.round(base * bonus);
}

export function shopStock(run, rng) {
  const cards = cardRewardChoices(run, rng, 4).map((id) => {
    const def = REWARD_POOL.find((c) => c.id === id);
    return { kind: 'card', id, price: TUNING.shopCardPrice[def.rarity] + rng.range(-5, 10), sold: false };
  });
  const relic = randomRelic(run, rng);
  const items = [...cards];
  if (relic) items.push({ kind: 'relic', id: relic.id, price: TUNING.shopRelicPrice, sold: false });
  items.push({ kind: 'seal', id: randomSeal(rng).id, price: 40, sold: false });
  items.push({ kind: 'remove', id: 'remove', price: TUNING.shopRemovePrice, sold: false });
  return items;
}

export const EVENTS = [
  {
    id: 'margin-ghost', title: 'The Margin Ghost',
    text: 'A pale hand writes in your ledger’s margin: “I owed the fire too. Take my page — it still smoulders.”',
    choices: [
      { label: 'Take the smouldering page (gain a random Ember card, lose 6 HP)', apply: (run, rng) => {
        run.hp = Math.max(1, run.hp - 6);
        const ember = REWARD_POOL.filter((c) => c.arch === 'ember');
        const card = rng.pick(ember);
        run.deck.push(makeCard(card.id));
        return `The page burns its way into your deck: ${card.name}.`;
      } },
      { label: 'Close the margin (heal 8 HP)', apply: (run) => {
        run.hp = Math.min(run.maxHp, run.hp + 8);
        return 'The handwriting fades. You breathe easier.';
      } },
    ],
  },
  {
    id: 'golden-ink', title: 'A Well of Golden Ink',
    text: 'The ink in this well is liquid coin. Dipping your quill would be… profitable. And permanent.',
    choices: [
      { label: 'Dip the quill (gain 70 Gold, gain a curse-thin deck: remove nothing)', apply: (run) => {
        run.gold += 70;
        return 'Your quill drips gold. The ledger approves, greedily.';
      } },
      { label: 'Drink instead (heal to full, lose 30 Gold)', apply: (run) => {
        run.gold = Math.max(0, run.gold - 30);
        run.hp = run.maxHp;
        return 'It tastes of pennies and second chances.';
      } },
    ],
  },
  {
    id: 'burning-shelf', title: 'The Burning Shelf',
    text: 'One shelf still stands in the fire. You can save a book, or let it burn and warm your hands.',
    choices: [
      { label: 'Save a book (upgrade a random card, lose 5 HP)', apply: (run, rng) => {
        run.hp = Math.max(1, run.hp - 5);
        const upgradable = run.deck.filter((c) => !c.up);
        if (upgradable.length) rng.pick(upgradable).up = true;
        return 'Singed but stronger, the book joins your deck.';
      } },
      { label: 'Warm your hands (gain a random Seal)', apply: (run, rng) => {
        if (run.seals.length < 3) run.seals.push(randomSeal(rng).id);
        return 'The fire presses a seal into your palm.';
      } },
    ],
  },
  {
    id: 'quiet-auditor', title: 'The Quiet Auditor',
    text: '“Your deck,” it whispers, “has a page that does not belong. I can tear it out. For a fee of blood or coin.”',
    choices: [
      { label: 'Pay in coin (40 Gold: remove a card)', apply: (run, rng) => {
        if (run.gold < 40) return 'You cannot afford the audit.';
        run.gold -= 40;
        removeWeakest(run);
        return 'A page flutters away. The deck feels lighter.';
      } },
      { label: 'Pay in blood (lose 8 HP: remove a card, gain 30 Gold)', apply: (run) => {
        run.hp = Math.max(1, run.hp - 8);
        run.gold += 30;
        removeWeakest(run);
        return 'The Auditor stamps your receipt in red.';
      } },
    ],
  },
];

function removeWeakest(run) {
  const idx = run.deck.findIndex((c) => c.id === 'quill-jab' && !c.up);
  const at = idx >= 0 ? idx : run.deck.findIndex((c) => c.id === 'paper-aegis' && !c.up);
  if (at >= 0 && run.deck.length > 5) run.deck.splice(at, 1);
}

export function runScore(run) {
  return run.battlesWon * 100 + run.elitesWon * 250 + run.floor * 60
    + (run.victory ? 1000 : 0) + run.gold + run.deck.length * 5
    + run.ascension * 200;
}

// ---- Ledger Stamps (meta, localStorage) ----
const META_KEY = 'cinder-ledger-meta';
export function loadMeta() {
  try {
    const raw = globalThis.localStorage?.getItem(META_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* Node / private mode */ }
  return { runs: 0, wins: 0, bestScore: 0, ascensionUnlocked: 0 };
}
export function saveMeta(meta) {
  try { globalThis.localStorage?.setItem(META_KEY, JSON.stringify(meta)); } catch { /* ignore */ }
}
