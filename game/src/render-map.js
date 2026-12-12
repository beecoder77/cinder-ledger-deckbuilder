// Non-combat screens: title, the branching room map, card reward,
// rest / shop / event / treasure panels, and the run's last page.

import { W, H, PALETTE, NODE_TYPES } from './config.js';
import { drawBackground, drawTopBar, drawFloaters } from './render-combat.js';
import { drawCard, roundRect } from './render-cards.js';
import { makeCard, CARD_BY_ID } from './cards-data.js';
import { RELIC_BY_ID, SEAL_BY_ID } from './relics-data.js';
import { reachableNodes } from './map-gen.js';
import { runScore } from './run-state.js';

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(16,20,34,0.94)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.ember;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function button(ctx, game, x, y, w, h, label, action, data = {}, opts = {}) {
  roundRect(ctx, x, y, w, h, 12);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.disabled ? '#2a2f42' : '#7c2d12');
  grad.addColorStop(1, opts.disabled ? '#1c2133' : '#431407');
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#475069' : PALETTE.emberHot;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#8b93a7' : '#f7ecd2';
  ctx.font = `bold ${opts.fontSize || 20}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  if (!opts.disabled) game.ui.hits.push({ x, y, w, h, action, ...data });
}

export function drawTitle(ctx, game) {
  drawBackground(ctx, game.ui.time, 0.55);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('MOTHBOUND', W / 2, 168);
  const grad = ctx.createLinearGradient(0, 110, 0, 220);
  grad.addColorStop(0, '#ffc53d'); grad.addColorStop(1, '#ff7a29');
  ctx.fillStyle = grad;
  ctx.fillText('MOTHBOUND', W / 2, 168);
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillStyle = '#134e4a';
  ctx.fillText('The archivist\'s deck in the sunlit stacks', W / 2, 238);
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#44403c';
  const lines = [
    'You are the last archivist. Nine floors of entries refuse to close,',
    'and THE UNBALANCED BOOK waits at the top of the stacks.',
    'Stack Burn and collect it · draw deep with Ink · let Thorn block bite back.',
    'Read enemy intents. Choose your route. Close the book.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 292 + i * 30));
  const meta = game.meta;
  if (meta.runs > 0) {
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillStyle = PALETTE.emberHot;
    ctx.fillText(`Moth Stamps — runs ${meta.runs} · wins ${meta.wins} · best score ${meta.bestScore}`, W / 2, 438);
  }
  button(ctx, game, W / 2 - 190, 478, 380, 64, '▶  OPEN THE STACKS', 'newRun', {}, { fontSize: 26 });
  if (meta.ascensionUnlocked > 0) {
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(`Ascension ${game.ascension} / ${meta.ascensionUnlocked}`, W / 2, 578);
    button(ctx, game, W / 2 - 190, 556, 52, 44, '−', 'ascDown');
    button(ctx, game, W / 2 + 138, 556, 52, 44, '+', 'ascUp');
  }
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Mouse or keys 1–5 to play cards · E ends the turn · every run is seeded', W / 2, 664);
  drawFloaters(ctx, game.ui);
}

export function mapNodePos(node, map) {
  const topY = 152;
  const bottomY = 652;
  const y = bottomY - (node.floor / map.floors) * (bottomY - topY);
  const x = 300 + node.col * 170;
  return { x, y };
}

export function drawMap(ctx, game) {
  const { run, ui } = game;
  drawBackground(ctx, ui.time, 0.3 + run.floor * 0.05);
  ctx.fillStyle = 'rgba(253,243,216,0.28)';
  ctx.fillRect(0, 57, W, H - 57);
  drawTopBar(ctx, game);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillStyle = '#134e4a';
  ctx.fillText('🦋 THE MOTHBOUND STACKS', 36, 96);
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillStyle = '#44403c';
  ctx.fillText('Choose the next room. Every route ends at the Book.', 36, 128);
  // legend
  Object.entries(NODE_TYPES).forEach(([key, info], i) => {
    const y = 176 + i * 40;
    ctx.beginPath(); ctx.arc(56, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#262e47'; ctx.fill();
    ctx.strokeStyle = info.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = info.color; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(info.icon, 56, y + 1);
    ctx.textAlign = 'left'; ctx.fillStyle = '#292524'; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(info.label, 82, y + 1);
  });
  // edges
  const reachable = new Set(reachableNodes(run.map, run.currentNodeId).map((n) => n.id));
  for (const node of run.map.nodes) {
    const from = mapNodePos(node, run.map);
    for (const nextId of node.next) {
      const toNode = run.map.nodes.find((n) => n.id === nextId);
      const to = mapNodePos(toNode, run.map);
      const travelled = node.visited && toNode.visited;
      const open = node.id === run.currentNodeId && reachable.has(nextId);
      ctx.strokeStyle = travelled ? PALETTE.ember : open ? 'rgba(255,197,61,0.8)' : 'rgba(120,130,155,0.35)';
      ctx.lineWidth = travelled || open ? 4 : 2;
      ctx.setLineDash(open ? [7, 6] : []);
      ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // nodes
  for (const node of run.map.nodes) {
    const pos = mapNodePos(node, run.map);
    const info = NODE_TYPES[node.type];
    const isReachable = reachable.has(node.id);
    const isCurrent = node.id === run.currentNodeId;
    const r = node.type === 'boss' ? 37 : node.type === 'elite' ? 29 : 25;
    if (isReachable) {
      const pulse = 1 + Math.sin(ui.time * 4) * 0.1;
      ctx.beginPath(); ctx.arc(pos.x, pos.y, r * pulse + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,197,61,0.75)'; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? '#c2410c' : isReachable ? '#0f766e' : '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = isCurrent ? PALETTE.emberHot : info.color;
    ctx.lineWidth = isCurrent || isReachable ? 3.5 : 2;
    ctx.stroke();
    ctx.fillStyle = node.visited || isReachable ? '#f7ecd2' : info.color;
    ctx.font = `${node.type === 'boss' ? 40 : 27}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(info.icon, pos.x, pos.y + 1);
    if (node.type === 'boss') {
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillStyle = '#be123c';
      ctx.textAlign = 'left';
      ctx.fillText('♛ THE UNBALANCED BOOK', pos.x + 46, pos.y + 1);
      ctx.textAlign = 'center';
    }
    if (isReachable) {
      ui.hits.push({ x: pos.x - r - 6, y: pos.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', node });
      ctx.font = 'bold 14.5px Georgia, serif';
      ctx.fillStyle = '#9a3412';
      ctx.textAlign = 'left';
      ctx.fillText(info.label, pos.x + r + 10, pos.y + 1);
      ctx.textAlign = 'center';
    }
  }
  drawFloaters(ctx, ui);
}

export function drawReward(ctx, game) {
  const { run, ui } = game;
  drawBackground(ctx, ui.time, 0.4);
  drawTopBar(ctx, game);
  roundRect(ctx, 230, 74, 820, 164, 18);
  ctx.fillStyle = 'rgba(253,243,216,0.94)'; ctx.fill();
  ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillStyle = '#134e4a';
  ctx.fillText(game.rewardTitle || 'ENTRY CLOSED', W / 2, 118);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#44403c';
  ctx.fillText(game.rewardText || 'Choose a card for your deck — or skip and stay lean.', W / 2, 158);
  if (game.rewardGold) {
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillStyle = '#b45309';
    ctx.fillText(`◈ +${game.rewardGold} Gold`, W / 2, 192);
  }
  if (game.rewardRelic) {
    const relic = RELIC_BY_ID[game.rewardRelic];
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillStyle = '#0f766e';
    ctx.fillText(`${relic.icon} Relic gained: ${relic.name} — ${relic.text}`, W / 2, 224);
  }
  const choices = game.rewardChoices || [];
  choices.forEach((id, i) => {
    const x = W / 2 + (i - (choices.length - 1) / 2) * 288 - 105;
    const hover = ui.hoverReward === i;
    drawCard(ctx, makeCard(id), x, hover ? 232 : 248, { scale: 1.25, hover });
    ui.hits.push({ x, y: 232, w: 210, h: 295, action: 'rewardCard', index: i });
  });
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#134e4a';
  ctx.fillText(`🦋 Your deck: ${run.deck.length} cards · HP ${run.hp}/${run.maxHp} · Floor ${run.floor + 1} of 9 → BOSS ♛`, W / 2, 568);
  button(ctx, game, W / 2 - 150, 592, 300, 56, 'SKIP — STAY LEAN', 'rewardSkip');
  drawFloaters(ctx, ui);
}

export function drawPanelScreen(ctx, game) {
  const { run, ui } = game;
  drawBackground(ctx, ui.time, 0.4);
  drawTopBar(ctx, game);
  panel(ctx, 240, 104, 800, 520);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(game.panelTitle || '', W / 2, 160);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  wrapCenter(ctx, game.panelText || '', W / 2, 208, 700, 27);
  if (game.screen === 'shop') drawShopItems(ctx, game);
  else if (game.screen === 'rest') drawRestOptions(ctx, game);
  else if (game.screen === 'event') drawEventChoices(ctx, game);
  else if (game.screen === 'treasure') drawTreasure(ctx, game);
  if (game.panelMessage) {
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = PALETTE.emberHot;
    wrapCenter(ctx, game.panelMessage, W / 2, 548, 700, 26);
  }
  if (game.screen !== 'event' || game.eventDone) {
    button(ctx, game, W / 2 - 150, 640, 300, 54, 'CONTINUE ▸', 'panelDone');
  }
  drawFloaters(ctx, ui);
}

function wrapCenter(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
  return y + lines.length * lineHeight;
}

function drawShopItems(ctx, game) {
  const items = game.shopItems || [];
  items.forEach((item, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 292 + col * 182;
    const y = 268 + row * 196;
    if (item.kind === 'card') {
      drawCard(ctx, makeCard(item.id), x, y, { scale: 0.78, playable: !item.sold && game.run.gold >= item.price });
    } else {
      roundRect(ctx, x, y, 131, 184, 12);
      ctx.fillStyle = '#262e47'; ctx.fill();
      ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = '44px Georgia, serif'; ctx.fillStyle = PALETTE.paper;
      const icon = item.kind === 'relic' ? RELIC_BY_ID[item.id].icon
        : item.kind === 'seal' ? SEAL_BY_ID[item.id].icon : '✂';
      ctx.fillText(icon, x + 65, y + 52);
      ctx.font = 'bold 16px Georgia, serif';
      const name = item.kind === 'relic' ? RELIC_BY_ID[item.id].name
        : item.kind === 'seal' ? SEAL_BY_ID[item.id].name : 'Remove a card';
      wrapCenter(ctx, name, x + 65, y + 96, 120, 20);
    }
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = item.sold ? '#8b93a7' : game.run.gold >= item.price ? PALETTE.emberHot : '#ff8a8a';
    ctx.textAlign = 'center';
    ctx.fillText(item.sold ? 'SOLD' : `◈ ${item.price}`, x + 65, y + 202 - (row ? 14 : 0));
    if (!item.sold) game.ui.hits.push({ x, y, w: 131, h: 184, action: 'shopItem', index: i });
  });
}

function drawRestOptions(ctx, game) {
  const heal = Math.round(game.run.maxHp * 0.32);
  button(ctx, game, 340, 300, 600, 64, `✦ REST — heal ${heal} HP`, 'restHeal', {}, { disabled: game.restUsed });
  button(ctx, game, 340, 384, 600, 64, '✒ REWRITE — upgrade a random card', 'restUpgrade', {}, { disabled: game.restUsed });
  button(ctx, game, 340, 468, 600, 64, '♨ BURN A PAGE — remove a basic card', 'restRemove', {}, { disabled: game.restUsed });
}

function drawEventChoices(ctx, game) {
  if (game.eventDone) return;
  game.eventDef.choices.forEach((choice, i) => {
    button(ctx, game, 300, 320 + i * 92, 680, 72, choice.label, 'eventChoice', { index: i }, { fontSize: 17.5 });
  });
}

function drawTreasure(ctx, game) {
  if (!game.treasureRelic) return;
  const relic = RELIC_BY_ID[game.treasureRelic];
  ctx.textAlign = 'center';
  ctx.font = '84px Georgia, serif';
  ctx.fillStyle = PALETTE.emberHot;
  ctx.fillText(relic.icon, W / 2, 340);
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(relic.name, W / 2, 416);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(relic.text, W / 2, 456);
}

export function drawEnd(ctx, game) {
  const { run, ui } = game;
  drawBackground(ctx, ui.time, run.victory ? 0.25 : 0.85);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillStyle = run.victory ? PALETTE.emberHot : '#ff8a8a';
  ctx.fillText(run.victory ? 'THE BOOK IS CLOSED' : 'THE LEDGER BURNS ON', W / 2, 150);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText(run.victory
    ? 'Assets, ashes — balanced at last. The archive can rest.'
    : 'Your page joins the fire. The next archivist will read your margin notes.', W / 2, 212);
  panel(ctx, 390, 262, 500, 252);
  const rows = [
    ['Seed', String(run.seed)],
    ['Floors climbed', `${run.floor} / ${run.map.floors + 1}`],
    ['Battles won', String(run.battlesWon)],
    ['Elites closed', String(run.elitesWon)],
    ['Deck size', String(run.deck.length)],
    ['Relics', String(run.relics.length)],
    ['SCORE', String(runScore(run))],
  ];
  rows.forEach(([label, value], i) => {
    ctx.font = i === rows.length - 1 ? 'bold 26px Georgia, serif' : '20px Georgia, serif';
    ctx.fillStyle = PALETTE.textDim; ctx.textAlign = 'left';
    ctx.fillText(label, 440, 300 + i * 32);
    ctx.fillStyle = i === rows.length - 1 ? PALETTE.emberHot : PALETTE.paper;
    ctx.textAlign = 'right';
    ctx.fillText(value, 840, 300 + i * 32);
  });
  ctx.textAlign = 'center';
  button(ctx, game, W / 2 - 190, 556, 380, 62, '↻  NEW LEDGER', 'newRun', {}, { fontSize: 25 });
  drawFloaters(ctx, ui);
}
