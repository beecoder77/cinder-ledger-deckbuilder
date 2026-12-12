// Autopilot: a greedy policy plays full runs (map → boss) through the
// real rules. Asserts no softlocks, pile/energy invariants, a route to
// the boss on every map, and a sane win rate. Run: node tests/autopilot.mjs

import { makeRng } from '../game/src/random.js';
import { newRun, cardRewardChoices, battleGold, addRelic, randomRelic } from '../game/src/run-state.js';
import { startCombat, playCard, endTurn, canPlay, incomingDamage } from '../game/src/combat.js';
import { encounterFor } from '../game/src/enemies-data.js';
import { reachableNodes } from '../game/src/map-gen.js';
import { cardDef, makeCard } from '../game/src/cards-data.js';

function cardScore(run, combat, inst) {
  const def = cardDef(inst);
  let score = 0;
  const incoming = incomingDamage(run, combat);
  for (const [op, a] of def.fx) {
    if (op === 'dmg' || op === 'dmgAll' || op === 'backdraft' || op === 'ironBinding' || op === 'xref') score += a * 1.2;
    if (op === 'collect') score += Math.max(...combat.enemies.map((e) => e.status.burn), 0) * 3;
    if (op === 'block' || op === 'doubleBlock') score += Math.min(a, Math.max(0, incoming - combat.player.block)) * 1.1 + a * 0.2;
    if (op === 'burn' || op === 'burnAll') score += a * 1.6;
    if (op === 'draw') score += a * 3;
    if (op === 'energy' || op === 'energyNext' || op === 'ashEnergy') score += 4;
    if (op === 'heal') score += run.hp < run.maxHp * 0.6 ? a * 1.5 : a * 0.3;
    if (op === 'power') score += 9;
    if (op === 'thorns' || op === 'platingNow') score += a * 1.4;
    if (op === 'weak' || op === 'weakAll' || op === 'vuln') score += a * 3;
    if (op === 'gold') score += 2;
    if (op === 'blockDmg') score += Math.min(24, combat.player.block) * 1.2;
  }
  return score;
}

function playCombat(run, combat, rng) {
  let turns = 0;
  while (!combat.over && turns < 60) {
    turns++;
    let guard = 0;
    while (!combat.over && guard++ < 30) {
      const hand = combat.piles.hand;
      let best = -1; let bestScore = 0.5;
      for (let i = 0; i < hand.length; i++) {
        if (!canPlay(combat, i)) continue;
        const s = cardScore(run, combat, hand[i]);
        if (s > bestScore) { bestScore = s; best = i; }
      }
      if (best < 0) break;
      const target = combat.enemies.filter((e) => !e.dead)
        .sort((a, b) => a.hp - b.hp)[0];
      const before = combat.piles.hand.length;
      playCard(run, combat, best, target, rng);
      if (combat.piles.hand.length >= before + 5) break; // copy loops
      // invariants
      if (combat.energy < 0) throw new Error('energy went negative');
      const total = combat.piles.drawPile.length + combat.piles.hand.length
        + combat.piles.discardPile.length + combat.piles.exhaustPile.length;
      if (total + combat.powersPlayed < run.deck.length) {
        throw new Error(`cards vanished: ${total}+${combat.powersPlayed} < ${run.deck.length}`);
      }
    }
    if (!combat.over) endTurn(run, combat, rng);
  }
  if (turns >= 60) throw new Error('combat softlock (60 turns)');
  return combat.won;
}

function playRun(seed) {
  const rng = makeRng(seed);
  const run = newRun(seed, rng, 0);
  // map sanity: boss reachable from every floor-0 node via BFS
  const seen = new Set();
  const queue = run.map.nodes.filter((n) => n.floor === 0).map((n) => n.id);
  while (queue.length) {
    const id = queue.shift();
    if (seen.has(id)) continue;
    seen.add(id);
    const node = run.map.nodes.find((n) => n.id === id);
    queue.push(...node.next);
  }
  if (!seen.has(run.map.bossId)) throw new Error(`seed ${seed}: boss unreachable`);

  let steps = 0;
  while (steps++ < 30) {
    const options = reachableNodes(run.map, run.currentNodeId);
    if (!options.length) break;
    // greedy route: rest when hurt, else prefer battle/elite for rewards
    const node = options.slice().sort((a, b) => {
      const rank = (n) => {
        if (n.type === 'boss') return 0;
        if (run.hp < run.maxHp * 0.45 && n.type === 'rest') return 1;
        if (n.type === 'elite' && run.hp > run.maxHp * 0.7) return 2;
        if (n.type === 'battle') return 3;
        if (n.type === 'treasure') return 4;
        if (n.type === 'shop' && run.gold >= 90) return 5;
        if (n.type === 'event') return 6;
        return 7;
      };
      return rank(a) - rank(b);
    })[0];
    node.visited = true;
    run.currentNodeId = node.id;
    run.floor = node.floor + 1;
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const combat = startCombat(run, encounterFor(rng, node.floor, node.type), rng);
      const won = playCombat(run, combat, rng);
      if (!won || run.hp <= 0) return { victory: false, floor: run.floor };
      if (node.type === 'boss') return { victory: true, floor: run.floor };
      run.battlesWon++;
      run.gold += battleGold(run, rng, node.type);
      if (node.type === 'elite') {
        const relic = randomRelic(run, rng);
        if (relic) addRelic(run, relic.id);
      }
      const choices = cardRewardChoices(run, rng);
      if (run.deck.length < 22) {
        // pick the reward a human would: highest raw effect value
        const value = (id) => cardDef(makeCard(id)).fx.reduce((sum, [op, a]) =>
          sum + (typeof a === 'number' ? a : 4), 0);
        const best = choices.slice().sort((x, y) => value(y) - value(x))[0];
        run.deck.push(makeCard(best));
      }
    } else if (node.type === 'rest') {
      if (run.hp < run.maxHp * 0.75) run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.32));
      else {
        const up = run.deck.filter((c) => !c.up);
        if (up.length) rng.pick(up).up = true;
      }
    } else if (node.type === 'treasure') {
      const relic = randomRelic(run, rng);
      if (relic) addRelic(run, relic.id);
    } else if (node.type === 'shop') {
      if (run.gold >= 60) {
        run.gold -= 55;
        run.deck.push(makeCard(rng.pick(cardRewardChoices(run, rng))));
      }
    } else if (node.type === 'event') {
      run.gold += 25;
    }
  }
  return { victory: false, floor: run.floor };
}

const N = 240;
let wins = 0;
let floorSum = 0;
for (let seed = 1; seed <= N; seed++) {
  const result = playRun(seed * 7919);
  if (result.victory) wins++;
  floorSum += result.floor;
}
console.log(`autopilot: ${N} runs, wins ${wins} (${(wins / N * 100).toFixed(1)}%), avg floor ${(floorSum / N).toFixed(2)}`);
if (wins === 0) { console.error('FAIL: greedy policy never wins — too hard'); process.exit(1); }
if (wins / N > 0.85) { console.error('FAIL: greedy policy almost always wins — too easy'); process.exit(1); }
console.log('autopilot OK: no softlocks, invariants held, boss reachable on every map');
