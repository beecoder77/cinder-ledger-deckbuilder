// CINDER LEDGER — boot, screen flow and event animation.
// Screens: title → map → combat → reward / rest / shop / event /
// treasure → map … → boss → the run's last page.

import { W, H, PALETTE } from './config.js';
import { makeRng, seedFromString } from './random.js';
import { cardDef } from './cards-data.js';
import { startCombat, playCard, endTurn, useSeal, canPlay } from './combat.js';
import { encounterFor } from './enemies-data.js';
import { SEAL_BY_ID, RELIC_BY_ID } from './relics-data.js';
import {
  newRun, addRelic, randomRelic, randomSeal, cardRewardChoices,
  battleGold, shopStock, EVENTS, loadMeta, saveMeta, runScore,
} from './run-state.js';
import { drawCombat, enemyPositions } from './render-combat.js';
import { drawTitle, drawMap, drawReward, drawPanelScreen, drawEnd } from './render-map.js';
import { attachInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const game = {
  screen: 'title',
  run: null, combat: null, rng: makeRng(1),
  meta: loadMeta(), ascension: 0,
  ui: {
    hits: [], hoverCard: null, hoverEnemy: null, hoverReward: null,
    selectedCard: null, floaters: [], time: 0, mouse: { x: 0, y: 0 },
  },
  rewardChoices: [], rewardGold: 0, rewardRelic: null,
  rewardTitle: '', rewardText: '',
  shopItems: [], panelTitle: '', panelText: '', panelMessage: '',
  eventDef: null, eventDone: false, restUsed: false, treasureRelic: null,
  pendingNode: null, shotMode: false,
};

function floater(x, y, text, color, size = 30) {
  game.ui.floaters.push({ x, y, text, color, size, age: 0 });
}

function enemyXY(enemy) {
  const idx = game.combat.enemies.indexOf(enemy);
  const pos = enemyPositions(Math.max(1, game.combat.enemies.length))[idx];
  return pos || { x: 880, y: 300 };
}

// Turn combat events into floating numbers and sounds.
function presentEvents(events) {
  for (const ev of events) {
    switch (ev.kind) {
      case 'play': sfx.playCard(); break;
      case 'dmg': {
        const p = enemyXY(ev.target);
        floater(p.x, p.y - 60, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED',
          ev.amount > 0 ? PALETTE.emberHot : '#94a3b8', ev.amount >= 15 ? 40 : 30);
        if (ev.amount > 0) sfx.hit();
        break;
      }
      case 'burn': { const p = enemyXY(ev.target); floater(p.x, p.y - 108, `♨ +${ev.amount}`, PALETTE.ember, 23); sfx.burn(); break; }
      case 'burnTick': { const p = enemyXY(ev.target); floater(p.x, p.y - 108, `♨ -${ev.amount}`, PALETTE.ember, 24); break; }
      case 'kill': { const p = enemyXY(ev.target); floater(p.x, p.y - 40, 'CLOSED!', PALETTE.emberHot, 34); break; }
      case 'playerDmg':
        floater(215, 250, ev.amount > 0 ? `-${ev.amount}` : 'BLOCKED',
          ev.amount > 0 ? '#ff8a8a' : PALETTE.teal, 32);
        if (ev.amount > 0) sfx.hurt(); else sfx.block();
        break;
      case 'block': floater(215, 300, `🛡 +${ev.amount}`, PALETTE.teal, 24); sfx.block(); break;
      case 'heal': floater(215, 280, `✚ +${ev.amount}`, '#7ac74f', 26); sfx.heal(); break;
      case 'gold': floater(215, 260, `◈ +${ev.amount}`, PALETTE.emberHot, 24); sfx.gold(); break;
      case 'energy': if (ev.amount > 0) floater(168, 540, `⚡ +${ev.amount}`, PALETTE.teal, 24); break;
      case 'draw': sfx.draw(); break;
      case 'status': floater(640, 420, ev.label, PALETTE.paper, 22); break;
      case 'power': floater(640, 420, 'POWER!', PALETTE.violet, 28); break;
      case 'phase2': floater(880, 150, 'THE BOOK UNBALANCES FURTHER!', '#ff8a8a', 30); break;
      case 'charge': { const p = enemyXY(ev.target); floater(p.x, p.y - 120, 'CHARGING…', '#ff8a8a', 24); break; }
      case 'summon': floater(880, 170, 'A PAGE TEARS FREE!', PALETTE.paper, 24); break;
      case 'newTurn': sfx.turn(); break;
      default: break;
    }
  }
}

function startRun(seed) {
  const actualSeed = seed ?? Math.floor(Math.random() * 2 ** 31);
  game.rng = makeRng(actualSeed);
  game.run = newRun(actualSeed, game.rng, game.ascension);
  game.combat = null;
  game.screen = 'map';
  floater(W / 2, 200, 'THE LEDGER OPENS', PALETTE.emberHot, 36);
}

function finishRun(victory) {
  const run = game.run;
  run.over = true;
  run.victory = victory;
  game.meta.runs++;
  if (victory) {
    game.meta.wins++;
    game.meta.ascensionUnlocked = Math.min(5, Math.max(game.meta.ascensionUnlocked, run.ascension + 1));
  }
  game.meta.bestScore = Math.max(game.meta.bestScore, runScore(run));
  saveMeta(game.meta);
  game.screen = 'end';
  if (victory) sfx.win(); else sfx.lose();
}

function enterNode(node) {
  const run = game.run;
  node.visited = true;
  run.currentNodeId = node.id;
  run.floor = node.floor + 1;
  game.pendingNode = node;
  game.panelMessage = '';
  game.restUsed = false;
  game.eventDone = false;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const ids = encounterFor(game.rng, node.floor, node.type);
    game.combat = startCombat(run, ids, game.rng);
    game.ui.selectedCard = null;
    game.screen = 'combat';
    const names = game.combat.enemies.map((e) => e.name).join(' + ');
    floater(W / 2, 150, names, PALETTE.paper, 30);
  } else if (node.type === 'rest') {
    game.screen = 'rest';
    game.panelTitle = '✦ A QUIET READING ROOM';
    game.panelText = 'The fire has not reached this room. Yet. Rest, rewrite, or burn a page you no longer need.';
  } else if (node.type === 'shop') {
    game.screen = 'shop';
    game.panelTitle = '◈ THE MARGIN MERCHANT';
    game.panelText = '“Cards, relics, seals — and I buy back your worst pages. No refunds. The fire is coming.”';
    game.shopItems = shopStock(run, game.rng);
  } else if (node.type === 'event') {
    game.screen = 'event';
    game.eventDef = game.rng.pick(EVENTS);
    game.panelTitle = `? ${game.eventDef.title.toUpperCase()}`;
    game.panelText = game.eventDef.text;
  } else if (node.type === 'treasure') {
    game.screen = 'treasure';
    game.panelTitle = '⬢ A SEALED DRAWER';
    game.panelText = 'Inside, wrapped in oilcloth, something the fire wanted very badly.';
    const relic = randomRelic(run, game.rng);
    game.treasureRelic = relic ? relic.id : null;
    if (relic) addRelic(run, relic.id);
    else { run.gold += 60; game.panelMessage = 'No relic — but 60 Gold in loose coin.'; }
  }
}

function afterCombat() {
  const run = game.run;
  const node = game.pendingNode;
  if (run.hp <= 0) { finishRun(false); return; }
  if (node.type === 'boss') { finishRun(true); return; }
  run.battlesWon++;
  if (node.type === 'elite') {
    run.elitesWon++;
    if (run.relics.includes('moth-wing')) run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  game.rewardGold = battleGold(run, game.rng, node.type);
  run.gold += game.rewardGold;
  game.rewardRelic = null;
  if (node.type === 'elite') {
    const relic = randomRelic(run, game.rng);
    if (relic) { addRelic(run, relic.id); game.rewardRelic = relic.id; }
  }
  if (game.rng.chance(0.22) && run.seals.length < 3) {
    const seal = randomSeal(game.rng);
    run.seals.push(seal.id);
    floater(W / 2, 250, `${seal.icon} Seal gained: ${seal.name}`, PALETTE.teal, 24);
  }
  game.rewardTitle = node.type === 'elite' ? 'ELITE CLOSED' : 'ENTRY CLOSED';
  game.rewardText = 'Choose a card for your deck — or skip and stay lean.';
  game.rewardChoices = cardRewardChoices(run, game.rng);
  game.screen = 'reward';
  sfx.win();
}

function checkCombatEnd() {
  if (game.combat?.over) {
    game.ui.selectedCard = null;
    setTimeout(() => { if (game.screen === 'combat') afterCombat(); }, game.shotMode ? 0 : 900);
  }
}

function tryPlayCard(index, targetEnemy = null) {
  const combat = game.combat;
  if (!combat || combat.over) return;
  const inst = combat.piles.hand[index];
  if (!inst) return;
  if (!canPlay(combat, index)) {
    floater(W / 2, 440, 'NOT ENOUGH ENERGY', '#ff8a8a', 24);
    return;
  }
  const def = cardDef(inst);
  if (def.target === 'enemy' && !targetEnemy && game.ui.selectedCard !== index) {
    game.ui.selectedCard = index; // first click: aim
    sfx.click();
    return;
  }
  const target = targetEnemy || combat.enemies.find((e) => !e.dead);
  const events = playCard(game.run, combat, index, target, game.rng);
  game.run.cardsPlayedTotal++;
  game.ui.selectedCard = null;
  presentEvents(events);
  checkCombatEnd();
}

function dispatch(hit) {
  ensureAudio();
  const run = game.run;
  switch (hit.action) {
    case 'newRun': startRun(); break;
    case 'ascUp': game.ascension = Math.min(game.meta.ascensionUnlocked, game.ascension + 1); break;
    case 'ascDown': game.ascension = Math.max(0, game.ascension - 1); break;
    case 'node': if (game.screen === 'map') enterNode(hit.node); break;
    case 'card': tryPlayCard(hit.index); break;
    case 'hotkeyCard': if (game.screen === 'combat') tryPlayCard(hit.index); break;
    case 'enemy':
      if (game.screen === 'combat' && game.ui.selectedCard != null) {
        tryPlayCard(game.ui.selectedCard, hit.enemy);
      }
      break;
    case 'cancel': game.ui.selectedCard = null; break;
    case 'endTurn':
      if (game.screen === 'combat' && game.combat && !game.combat.over) {
        game.ui.selectedCard = null;
        presentEvents(endTurn(run, game.combat, game.rng));
        checkCombatEnd();
      }
      break;
    case 'seal': {
      if (game.screen !== 'combat' || !game.combat || game.combat.over) break;
      const sealId = run.seals[hit.index];
      run.seals.splice(hit.index, 1);
      presentEvents(useSeal(run, game.combat, SEAL_BY_ID[sealId], game.rng));
      checkCombatEnd();
      break;
    }
    case 'relic': {
      const relic = RELIC_BY_ID[hit.id];
      floater(W / 2, 96, `${relic.name}: ${relic.text}`, PALETTE.paper, 20);
      break;
    }
    case 'rewardCard': {
      const id = game.rewardChoices[hit.index];
      run.deck.push({ uid: -Date.now() - hit.index, id, up: false, costDelta: 0, retainOnce: false });
      floater(W / 2, 250, `${cardDef(run.deck[run.deck.length - 1]).name} added to deck (${run.deck.length})`, PALETTE.teal, 24);
      game.screen = 'map';
      break;
    }
    case 'rewardSkip': game.screen = 'map'; break;
    case 'shopItem': {
      const item = game.shopItems[hit.index];
      if (!item || item.sold) break;
      if (run.gold < item.price) { game.panelMessage = 'Not enough Gold. The Merchant shrugs.'; break; }
      if (item.kind === 'card') {
        run.gold -= item.price; item.sold = true;
        run.deck.push({ uid: -Date.now() - hit.index, id: item.id, up: false, costDelta: 0, retainOnce: false });
        game.panelMessage = `${cardDef(run.deck[run.deck.length - 1]).name} joins your deck.`;
      } else if (item.kind === 'relic') {
        run.gold -= item.price; item.sold = true;
        addRelic(run, item.id);
        game.panelMessage = `${RELIC_BY_ID[item.id].name} is yours.`;
      } else if (item.kind === 'seal') {
        if (run.seals.length >= 3) { game.panelMessage = 'Your seal slots are full (3).'; break; }
        run.gold -= item.price; item.sold = true;
        run.seals.push(item.id);
        game.panelMessage = `${SEAL_BY_ID[item.id].name} pocketed.`;
      } else if (item.kind === 'remove') {
        const idx = run.deck.findIndex((c) => (c.id === 'quill-jab' || c.id === 'paper-aegis') && !c.up);
        if (idx < 0) { game.panelMessage = 'No basic page left to tear out.'; break; }
        run.gold -= item.price; item.sold = true;
        const [removed] = run.deck.splice(idx, 1);
        game.panelMessage = `${cardDef(removed).name} torn out and burned.`;
      }
      sfx.gold();
      break;
    }
    case 'restHeal': {
      const heal = Math.round(run.maxHp * 0.32);
      run.hp = Math.min(run.maxHp, run.hp + heal);
      game.restUsed = true;
      game.panelMessage = `You rest among unburned pages. +${heal} HP.`;
      sfx.heal();
      break;
    }
    case 'restUpgrade': {
      const upgradable = run.deck.filter((c) => !c.up);
      if (upgradable.length) {
        const card = game.rng.pick(upgradable);
        card.up = true;
        game.panelMessage = `Rewritten in a steadier hand: ${cardDef(card).name}.`;
      } else game.panelMessage = 'Every page is already rewritten.';
      game.restUsed = true;
      break;
    }
    case 'restRemove': {
      const idx = run.deck.findIndex((c) => (c.id === 'quill-jab' || c.id === 'paper-aegis') && !c.up);
      if (idx >= 0) {
        const [removed] = run.deck.splice(idx, 1);
        game.panelMessage = `${cardDef(removed).name} feeds the fire. The deck is leaner.`;
      } else game.panelMessage = 'No basic page left to burn.';
      game.restUsed = true;
      break;
    }
    case 'eventChoice': {
      const choice = game.eventDef.choices[hit.index];
      game.panelMessage = choice.apply(run, game.rng);
      game.eventDone = true;
      break;
    }
    case 'panelDone': game.screen = 'map'; break;
    case 'confirm':
      if (game.screen === 'title' || game.screen === 'end') startRun();
      break;
    default: break;
  }
}

attachInput(canvas, game, dispatch);

// screenshot scenes + seeded runs via URL
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  game.shotMode = true;
  applyShot(game, params.get('shot'), seedFromString(params.get('seed') || '11'));
} else if (params.has('seed')) {
  startRun(seedFromString(params.get('seed')));
}

const statusEl = document.getElementById('status');
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.ui.time += dt;
  game.ui.hits = [];
  for (const f of game.ui.floaters) f.age += dt;
  game.ui.floaters = game.ui.floaters.filter((f) => f.age < 1.15);
  ctx.save();
  switch (game.screen) {
    case 'title': drawTitle(ctx, game); break;
    case 'map': drawMap(ctx, game); break;
    case 'combat': drawCombat(ctx, game); break;
    case 'reward': drawReward(ctx, game); break;
    case 'rest': case 'shop': case 'event': case 'treasure': drawPanelScreen(ctx, game); break;
    case 'end': drawEnd(ctx, game); break;
    default: drawTitle(ctx, game);
  }
  ctx.restore();
  if (statusEl && game.run) {
    statusEl.textContent = `CINDER LEDGER · seed ${game.run.seed} · floor ${game.run.floor} · HP ${game.run.hp}/${game.run.maxHp} · deck ${game.run.deck.length}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
