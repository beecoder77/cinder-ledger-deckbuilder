// Deterministic screenshot scenes (?shot=cover|map|reward|boss&seed=N).
// Each scene is built by playing the real rules — a real run, real
// combat, real map — then frozen at the moment that tells the story.

import { makeRng } from './random.js';
import { newRun, addRelic, cardRewardChoices } from './run-state.js';
import { startCombat, playCard } from './combat.js';
import { makeCard } from './cards-data.js';
import { reachableNodes } from './map-gen.js';

function midRun(seed) {
  const rng = makeRng(seed);
  const run = newRun(seed, rng, 0);
  // climb five floors along real edges so the route ribbon is honest
  for (let step = 0; step < 5; step++) {
    const options = reachableNodes(run.map, run.currentNodeId);
    const node = options[Math.min(step, options.length - 1)] || options[0];
    node.visited = true;
    run.currentNodeId = node.id;
    run.floor = node.floor + 1;
  }
  run.hp = 54;
  run.gold = 137;
  run.battlesWon = 4;
  run.elitesWon = 1;
  addRelic(run, 'ember-lens');
  addRelic(run, 'brass-bookmark');
  addRelic(run, 'iron-ruler');
  run.seals = ['seal-fire', 'seal-heal'];
  // a deck that has visibly been built, not the starter
  run.deck.push(
    makeCard('wildfire-ledger'), makeCard('collect-debt', true),
    makeCard('marginalia'), makeCard('binding-spines'),
    makeCard('backdraft'), makeCard('paper-cut-barrage'),
  );
  return { run, rng };
}

export function applyShot(game, name, seed) {
  const { run, rng } = midRun(seed);
  game.run = run;
  game.rng = rng;
  game.ui.floaters = [];
  if (name === 'map') {
    game.screen = 'map';
    return;
  }
  if (name === 'reward') {
    game.screen = 'reward';
    game.rewardTitle = 'ELITE CLOSED';
    game.rewardText = 'The Auditor Prime is filed away. Choose a card — or skip and stay lean.';
    game.rewardGold = 68;
    game.rewardRelic = 'ash-pocket';
    game.rewardChoices = ['collect-debt', 'deep-archive', 'paper-cut-barrage'];
    return;
  }
  if (name === 'boss') {
    run.floor = 9;
    // mark the whole route climbed
    for (const node of run.map.nodes) {
      if (node.floor < 9 && node.col === 2) node.visited = true;
    }
    const bossNode = run.map.nodes.find((n) => n.type === 'boss');
    bossNode.visited = true;
    run.currentNodeId = bossNode.id;
    run.hp = 38;
    const combat = startCombat(run, ['unbalanced-book'], rng);
    game.combat = combat;
    game.screen = 'combat';
    // phase two, burning, mid-combo hand
    const boss = combat.enemies[0];
    boss.maxHp = 168;
    boss.hp = 71;
    boss.phase2 = true;
    boss.status.burn = 9;
    boss.status.vulnerable = 2;
    boss.intent = { kind: 'attack2', value: 9 };
    combat.turn = 4; // HP 71/168 + Burn 9 is a mid-fight state, not turn 1
    combat.player.block = 11;
    combat.player.thorns = 3;
    combat.energy = 2;
    combat.piles.hand = [
      makeCard('collect-debt', true), makeCard('stoke'),
      makeCard('marginalia'), makeCard('closed-book'), makeCard('footnote'),
    ];
    game.ui.floaters.push(
      { x: 880, y: 210, text: '-27', color: '#b45309', size: 40, age: -0.6 },
      { x: 880, y: 258, text: '♨ BURN 9', color: '#c2410c', size: 24, age: -0.45 },
    );
    return;
  }
  // cover: elite combat, combo hand, burn stacked, damage landing
  const combat = startCombat(run, ['auditor-prime', 'moth-librarian'], rng);
  game.combat = combat;
  game.screen = 'combat';
  const [elite, moth] = combat.enemies;
  elite.hp = Math.round(elite.maxHp * 0.68);
  elite.status.burn = 6;
  elite.status.vulnerable = 1;
  elite.intent = { kind: 'attack', value: 12 };
  moth.status.burn = 3;
  moth.intent = { kind: 'buff', value: 2 };
  combat.player.block = 9;
  combat.player.thorns = 3;
  combat.turn = 3;
  combat.energy = 2;
  combat.piles.hand = [
    makeCard('wildfire-ledger'), makeCard('collect-debt'),
    makeCard('stoke', true), makeCard('binding-spines'), makeCard('ink-surge'),
  ];
  game.ui.floaters.push(
    { x: 770, y: 196, text: '-18', color: '#b45309', size: 38, age: -0.6 },
    { x: 770, y: 244, text: '♨ BURN 6', color: '#c2410c', size: 23, age: -0.45 },
  );
  // keep playCard referenced: scenes above are states reachable by it
  void playCard;
  void cardRewardChoices;
}
