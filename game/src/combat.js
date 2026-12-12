// Combat rules: turns, energy, status, intents. Pure logic with an
// event log the renderer animates — the autopilot test plays full
// runs through these exact functions, so what is tested is what ships.

import { TUNING } from './config.js';
import { cardDef, cardCost } from './cards-data.js';
import { ENEMY_BY_ID, BOSS_PHASE2 } from './enemies-data.js';
import { makePiles, drawCards, discardHand } from './deck.js';

const hasRelic = (run, id) => run.relics.includes(id);

function makeEnemy(id, floor, ascension, rng) {
  const def = ENEMY_BY_ID[id];
  const hpScale = 1 + Math.min(floor, 6) * 0.035 + ascension * 0.08;
  const hp = Math.round(def.hp * hpScale * (0.92 + rng() * 0.16));
  return {
    id, name: def.name, art: def.art, scale: def.scale, flavor: def.flavor,
    hp, maxHp: hp, block: 0,
    status: { burn: 0, vulnerable: 0, weak: 0, strength: 0 },
    intent: null, lastMove: null, sameMove: 0, charging: 0, phase2: false,
    flash: 0, dead: false,
  };
}

export function chooseIntent(enemy, rng) {
  if (enemy.charging > 0) {
    enemy.intent = { kind: 'attack', value: enemy.charging, charged: true };
    enemy.charging = 0;
    return enemy.intent;
  }
  const def = ENEMY_BY_ID[enemy.id];
  const moves = enemy.phase2 ? BOSS_PHASE2 : def.moves;
  let move = rng.weighted(moves, (m) => m[2]);
  if (move[0] === enemy.lastMove && enemy.sameMove >= 2) {
    move = moves.find((m) => m[0] !== enemy.lastMove) || move;
  }
  enemy.sameMove = move[0] === enemy.lastMove ? enemy.sameMove + 1 : 1;
  enemy.lastMove = move[0];
  enemy.intent = { kind: move[0], value: move[1] };
  return enemy.intent;
}

export function startCombat(run, enemyIds, rng) {
  const combat = {
    piles: makePiles(run.deck.map((c) => ({ ...c })), rng),
    energy: TUNING.energyPerTurn, maxEnergy: TUNING.energyPerTurn,
    turn: 1, enemies: enemyIds.map((id) => makeEnemy(id, run.floor, run.ascension, rng)),
    player: { block: 0, thorns: 0, plating: 0 },
    powers: { pyre: 0, archive: 0 }, powersPlayed: 0,
    energyNext: 0, retainAll: false,
    drawnThisTurn: 0, cardsPlayed: 0, cardsThisTurn: 0,
    firstCardFree: hasRelic(run, 'brass-bookmark'),
    events: [], over: false, won: false, fled: false,
  };
  if (hasRelic(run, 'iron-ruler')) combat.player.block += 6;
  if (hasRelic(run, 'thorn-crown')) combat.player.thorns += 2;
  if (hasRelic(run, 'cold-inkwell')) combat.energy += 1;
  if (hasRelic(run, 'quiet-bell')) for (const e of combat.enemies) e.status.weak += 1;
  for (const e of combat.enemies) chooseIntent(e, rng);
  const opening = TUNING.handSize + (hasRelic(run, 'second-shelf') ? 1 : 0);
  combat.drawnThisTurn = drawCards(combat.piles, opening, rng, combat.events);
  return combat;
}

function damageEnemy(run, combat, enemy, raw, events, opts = {}) {
  if (enemy.dead) return 0;
  let amount = raw;
  if (opts.fromCard && enemy.status.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  events.push({ kind: 'dmg', target: enemy, amount: dealt, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    events.push({ kind: 'kill', target: enemy });
    if (enemy.status.burn > 0 && hasRelic(run, 'ash-pocket')) {
      combat.energy += 1;
      events.push({ kind: 'energy', amount: 1 });
    }
  }
  return dealt;
}

function damagePlayer(run, combat, raw, events, source) {
  let amount = raw;
  if (source && source.status.weak > 0) amount = Math.floor(amount * 0.75);
  const blocked = Math.min(combat.player.block, amount);
  combat.player.block -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  events.push({ kind: 'playerDmg', amount: dealt, blocked, source });
  if (source && combat.player.thorns > 0 && !source.dead) {
    damageEnemy(run, combat, source, combat.player.thorns, events);
    events.push({ kind: 'thorns', target: source, amount: combat.player.thorns });
  }
  return dealt;
}

function applyBurn(run, enemy, stacks, events) {
  if (enemy.dead) return;
  const total = stacks + (hasRelic(run, 'ember-lens') ? 1 : 0);
  enemy.status.burn += total;
  events.push({ kind: 'burn', target: enemy, amount: total });
}

const alive = (combat) => combat.enemies.filter((e) => !e.dead);

function checkOver(run, combat) {
  if (alive(combat).length === 0) { combat.over = true; combat.won = true; }
  if (run.hp <= 0) { run.hp = 0; combat.over = true; combat.won = false; }
  return combat.over;
}

// Interpret one fx list. target = chosen enemy (may be null).
export function applyFx(run, combat, fxList, target, rng, events) {
  for (const fx of fxList) {
    const [op, a, b] = fx;
    const foes = alive(combat);
    switch (op) {
      case 'dmg': {
        const hits = b || 1;
        for (let i = 0; i < hits && target && !target.dead; i++) {
          damageEnemy(run, combat, target, a + (combat.strengthBonus || 0), events, { fromCard: true });
        }
        break;
      }
      case 'dmgAll': for (const e of foes) damageEnemy(run, combat, e, a, events, { fromCard: true }); break;
      case 'backdraft': for (const e of foes) damageEnemy(run, combat, e, a + b * e.status.burn, events, { fromCard: true }); break;
      case 'collect': if (target) damageEnemy(run, combat, target, a * target.status.burn, events, { fromCard: true }); break;
      case 'ironBinding': {
        if (target) {
          const dealt = damageEnemy(run, combat, target, a, events, { fromCard: true });
          combat.player.block += Math.floor(dealt / 2);
          events.push({ kind: 'block', amount: Math.floor(dealt / 2) });
        }
        break;
      }
      case 'blockDmg': if (target) damageEnemy(run, combat, target, Math.min(a, combat.player.block), events, { fromCard: true }); break;
      case 'xref': if (target) damageEnemy(run, combat, target, Math.min(b, a * combat.drawnThisTurn), events, { fromCard: true }); break;
      case 'block': combat.player.block += a; events.push({ kind: 'block', amount: a }); break;
      case 'doubleBlock': combat.player.block *= 2; events.push({ kind: 'block', amount: combat.player.block }); break;
      case 'burn': if (target) applyBurn(run, target, a, events); break;
      case 'burnAll': for (const e of foes) applyBurn(run, e, a, events); break;
      case 'burnIfBurning': if (target) applyBurn(run, target, target.status.burn > 0 ? a * 2 : a, events); break;
      case 'vuln': if (target) { target.status.vulnerable += a; events.push({ kind: 'status', target, label: 'Vulnerable' }); } break;
      case 'weak': if (target) { target.status.weak += a; events.push({ kind: 'status', target, label: 'Weak' }); } break;
      case 'weakAll': for (const e of foes) { e.status.weak += a; events.push({ kind: 'status', target: e, label: 'Weak' }); } break;
      case 'thorns': combat.player.thorns += a; events.push({ kind: 'status', label: `Thorns ${combat.player.thorns}` }); break;
      case 'platingNow': combat.player.plating += a; break;
      case 'draw': combat.drawnThisTurn += drawCards(combat.piles, a, rng, events); events.push({ kind: 'draw', amount: a }); break;
      case 'energy': combat.energy += a; events.push({ kind: 'energy', amount: a }); break;
      case 'energyNext': combat.energyNext += a; events.push({ kind: 'energyNext', amount: a }); break;
      case 'ashEnergy': {
        const gain = target ? Math.min(3, Math.floor(target.status.burn / a)) : 0;
        combat.energy += gain; events.push({ kind: 'energy', amount: gain });
        break;
      }
      case 'auditBonus':
        if (target && target.status.burn > 0) {
          combat.energy += 1;
          combat.drawnThisTurn += drawCards(combat.piles, 1, rng, events);
          events.push({ kind: 'energy', amount: 1 });
        }
        break;
      case 'heal': run.hp = Math.min(run.maxHp, run.hp + a); events.push({ kind: 'heal', amount: a }); break;
      case 'gold': run.gold += a; events.push({ kind: 'gold', amount: a }); break;
      case 'retainHand': combat.retainAll = true; events.push({ kind: 'status', label: 'Hand retained' }); break;
      case 'redraft': {
        const n = combat.piles.hand.length;
        combat.piles.discardPile.push(...combat.piles.hand);
        combat.piles.hand = [];
        combat.drawnThisTurn += drawCards(combat.piles, n + 1, rng, events);
        break;
      }
      case 'copyHand': {
        const others = combat.piles.hand;
        if (others.length) {
          const src = rng.pick(others);
          const copy = { ...src, uid: -Math.floor(rng() * 1e9), costDelta: -99 };
          combat.piles.hand.push(copy);
          events.push({ kind: 'status', label: 'Copied!' });
        }
        break;
      }
      case 'power':
        if (a === 'pyre') combat.powers.pyre += b;
        if (a === 'archive') combat.powers.archive += b;
        if (a === 'plating') combat.player.plating += b;
        events.push({ kind: 'power', label: a });
        break;
      default: break;
    }
    if (checkOver(run, combat)) return;
  }
}

export function canPlay(combat, handIndex) {
  const inst = combat.piles.hand[handIndex];
  if (!inst || combat.over) return false;
  const cost = combat.firstCardFree && combat.cardsPlayed === 0 ? 0 : cardCost(inst);
  return cost <= combat.energy;
}

export function playCard(run, combat, handIndex, target, rng) {
  const events = [];
  const inst = combat.piles.hand[handIndex];
  if (!inst || !canPlay(combat, handIndex)) return events;
  const def = cardDef(inst);
  const cost = combat.firstCardFree && combat.cardsPlayed === 0 ? 0 : cardCost(inst);
  combat.energy -= cost;
  combat.piles.hand.splice(handIndex, 1);
  combat.cardsPlayed++;
  combat.cardsThisTurn++;
  events.push({ kind: 'play', card: inst, target });
  const needsTarget = def.target === 'enemy';
  const chosen = needsTarget ? (target && !target.dead ? target : alive(combat)[0]) : target;
  applyFx(run, combat, def.fx, chosen, rng, events);
  if (def.type === 'power') {
    // powers stay in play, tracked in combat.powers / plating
    combat.powersPlayed++;
  } else if (def.exhaust) {
    combat.piles.exhaustPile.push(inst);
  } else {
    combat.piles.discardPile.push(inst);
  }
  if (hasRelic(run, 'ledger-chain') && combat.cardsThisTurn % 3 === 0 && !combat.over) {
    combat.drawnThisTurn += drawCards(combat.piles, 1, rng, events);
    events.push({ kind: 'draw', amount: 1 });
  }
  checkOver(run, combat);
  return events;
}

export function useSeal(run, combat, sealDef, rng) {
  const events = [{ kind: 'seal', seal: sealDef }];
  applyFx(run, combat, sealDef.fx, alive(combat)[0], rng, events);
  checkOver(run, combat);
  return events;
}

// End turn: discard, enemies act on their intents, burn ticks,
// then a fresh hand with fresh energy.
export function endTurn(run, combat, rng) {
  const events = [];
  if (combat.over) return events;
  for (const card of combat.piles.hand) {
    const def = cardDef(card);
    if (def.retain) card.retainOnce = true;
    if (def.ethereal) card.ethereal = true;
  }
  discardHand(combat.piles, combat.retainAll);
  combat.retainAll = false;

  for (const enemy of alive(combat)) {
    if (enemy.status.burn > 0) {
      damageEnemy(run, combat, enemy, enemy.status.burn, events);
      events.push({ kind: 'burnTick', target: enemy, amount: enemy.status.burn });
      enemy.status.burn = Math.max(0, enemy.status.burn - 1);
    }
    if (enemy.dead || checkOver(run, combat)) continue;
    const intent = enemy.intent || { kind: 'attack', value: 5 };
    const scale = 1 + run.floor * 0.02 + run.ascension * 0.06;
    switch (intent.kind) {
      case 'attack': damagePlayer(run, combat, Math.round(intent.value * scale) + enemy.status.strength, events, enemy); break;
      case 'attack2':
        damagePlayer(run, combat, Math.round(intent.value * scale) + enemy.status.strength, events, enemy);
        if (run.hp > 0) damagePlayer(run, combat, Math.round(intent.value * scale) + enemy.status.strength, events, enemy);
        break;
      case 'block': enemy.block += intent.value; events.push({ kind: 'enemyBlock', target: enemy, amount: intent.value }); break;
      case 'buff': enemy.status.strength += intent.value; events.push({ kind: 'enemyBuff', target: enemy, amount: intent.value }); break;
      case 'debuff': case 'weak':
        combat.weakNext = (combat.weakNext || 0) + 1;
        events.push({ kind: 'playerWeak', amount: intent.value });
        break;
      case 'charge': enemy.charging = intent.value; events.push({ kind: 'charge', target: enemy, amount: intent.value }); break;
      case 'summon':
        if (alive(combat).length < 3) {
          const imp = makeEnemy('index-imp', run.floor, run.ascension, rng);
          combat.enemies.push(imp);
          events.push({ kind: 'summon', target: imp });
        }
        break;
      default: break;
    }
    if (enemy.id === 'unbalanced-book' && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2 && !enemy.dead) {
      enemy.phase2 = true;
      events.push({ kind: 'phase2', target: enemy });
    }
    if (enemy.status.vulnerable > 0) enemy.status.vulnerable--;
    if (enemy.status.weak > 0) enemy.status.weak--;
    if (checkOver(run, combat)) return events;
  }

  combat.turn++;
  combat.cardsThisTurn = 0;
  combat.drawnThisTurn = 0;
  combat.player.block = combat.player.plating;
  combat.energy = combat.maxEnergy + combat.energyNext;
  combat.energyNext = 0;
  if (combat.powers.pyre > 0) {
    for (const e of alive(combat)) applyBurn(run, e, combat.powers.pyre, events);
  }
  for (const e of alive(combat)) chooseIntent(e, rng);
  const drawN = TUNING.handSize + combat.powers.archive;
  combat.drawnThisTurn = drawCards(combat.piles, drawN, rng, events);
  events.push({ kind: 'newTurn', turn: combat.turn });
  checkOver(run, combat);
  return events;
}

// What the enemy intends, as the player reads it (scaled, with strength).
export function intentLabel(run, enemy) {
  const intent = enemy.intent;
  if (!intent) return { icon: '…', text: '' };
  const scale = 1 + run.floor * 0.02 + run.ascension * 0.06;
  const hit = Math.round(intent.value * scale) + enemy.status.strength;
  switch (intent.kind) {
    case 'attack': return { icon: '⚔', text: `ATTACK ${hit}`, danger: hit };
    case 'attack2': return { icon: '⚔', text: `ATTACK ${hit}×2`, danger: hit * 2 };
    case 'block': return { icon: '🛡', text: `DEFEND ${intent.value}`, danger: 0 };
    case 'buff': return { icon: '▲', text: `BUFF +${intent.value} STR`, danger: 0 };
    case 'debuff': case 'weak': return { icon: '▽', text: 'WEAKEN', danger: 0 };
    case 'charge': return { icon: '◉', text: 'CHARGING', danger: intent.value };
    case 'summon': return { icon: '✚', text: 'SUMMON', danger: 0 };
    default: return { icon: '?', text: '' };
  }
}

export function incomingDamage(run, combat) {
  return alive(combat).reduce((sum, e) => sum + (intentLabel(run, e).danger || 0), 0);
}
