// Combat screen: the cover shot. One frame must show a deck, a hand,
// an energy counter, enemies with intents AND the route map — so the
// top bar carries a route ribbon (rooms climbed, boss at the end),
// the hand fans across the bottom, and intent badges loom over foes.

import { W, H, PALETTE, NODE_TYPES, STATUS_INFO } from './config.js';
import { intentLabel, incomingDamage, canPlay } from './combat.js';
import { pileCounts } from './deck.js';
import { RELIC_BY_ID, SEAL_BY_ID } from './relics-data.js';
import { drawCard, handLayout, roundRect, CARD_W } from './render-cards.js';
import { routeSoFar } from './map-gen.js';

export function drawBackground(ctx, time, heat = 0.5) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#fdf3d8');
  grad.addColorStop(0.5, '#f7e3b8');
  grad.addColorStop(1, '#eecfa0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // sunlit stacks: rows of saturated book spines on teal shelves
  for (let row = 0; row < 4; row++) {
    const y = 70 + row * 92;
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, y + 62, W, 8);
    for (let x = 6; x < W; x += 26) {
      const seed = Math.sin(x * 12.9898 + row * 78.233) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const bh = 44 + frac * 18;
      const lit = frac < heat * 0.3;
      ctx.fillStyle = ['#0d9488', '#e11d48', '#f59e0b', '#7c3aed', '#65a30d', '#0284c7', '#db2777'][Math.floor(frac * 7) % 7];
      ctx.fillRect(x, y + 62 - bh, 20, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x + 3, y + 62 - bh + 6, 14, 3);
      if (lit) {
        ctx.fillStyle = `rgba(255,${170 + Math.floor(Math.sin(time * 6 + x) * 30)},60,0.9)`;
        ctx.fillRect(x, y + 60 - bh, 20, 3);
      }
    }
  }
  // floor glow
  const glow = ctx.createRadialGradient(W / 2, H + 80, 60, W / 2, H + 80, 760);
  glow.addColorStop(0, 'rgba(255,197,61,0.4)');
  glow.addColorStop(1, 'rgba(255,197,61,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // drifting moth-light motes
  ctx.fillStyle = 'rgba(217,119,6,0.65)';
  for (let i = 0; i < 42; i++) {
    const ex = ((i * 173 + time * (14 + (i % 5) * 6)) % W);
    const ey = H - ((i * 97 + time * (22 + (i % 7) * 5)) % H);
    ctx.beginPath();
    ctx.arc(ex, ey, 1.4 + (i % 3) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawArchivist(ctx, x, y, time, block) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2) * 3);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 96, 62, 14, 0, 0, Math.PI * 2); ctx.fill();
  // coat
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(-38, 92); ctx.quadraticCurveTo(-46, 0, -20, -52);
  ctx.lineTo(20, -52); ctx.quadraticCurveTo(46, 0, 38, 92);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.ember; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, 92); ctx.stroke();
  // coral scarf
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.moveTo(-24, -56); ctx.quadraticCurveTo(0, -38, 24, -56);
  ctx.quadraticCurveTo(16, -30, 6, -34); ctx.quadraticCurveTo(-4, -26, -14, -34);
  ctx.quadraticCurveTo(-22, -42, -24, -56); ctx.fill();
  // head + hat
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(0, -72, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#134e4a';
  ctx.fillRect(-34, -92, 68, 8);
  ctx.fillRect(-20, -122, 40, 32);
  ctx.fillStyle = PALETTE.emberHot;
  ctx.fillRect(-20, -96, 40, 5);
  // eyes
  ctx.fillStyle = '#1c1917';
  ctx.beginPath(); ctx.arc(-7, -72, 2.4, 0, Math.PI * 2); ctx.arc(7, -72, 2.4, 0, Math.PI * 2); ctx.fill();
  // quill + ledger in hands
  ctx.save();
  ctx.translate(38, -6); ctx.rotate(-0.5 + Math.sin(time * 3) * 0.06);
  ctx.fillStyle = '#f7ecd2';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(26, -44, 8, -66);
  ctx.quadraticCurveTo(-2, -40, -4, -4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.ember; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(8, -62); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(-42, 16); ctx.rotate(0.18);
  ctx.fillStyle = '#7c2d12'; ctx.fillRect(-24, -16, 48, 36);
  ctx.fillStyle = PALETTE.paper; ctx.fillRect(-20, -12, 40, 28);
  ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-15, -6 + i * 7); ctx.lineTo(15, -6 + i * 7); ctx.stroke(); }
  ctx.restore();
  if (block > 0) {
    ctx.strokeStyle = 'rgba(45,212,191,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -6, 88, Math.PI * 0.75, Math.PI * 1.65); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -6, 88, Math.PI * 1.75, Math.PI * 2.25); ctx.stroke();
  }
  ctx.restore();
}

const ART_COLORS = {
  wraith: ['#6d28d9', '#f5d0fe'], golem: ['#b45309', '#fef3c7'], moth: ['#0d9488', '#fda4af'],
  fiend: ['#be123c', '#fecdd3'], serpent: ['#15803d', '#bbf7d0'], collector: ['#c2410c', '#ffedd5'],
  imp: ['#2563eb', '#bfdbfe'], shark: ['#0369a1', '#e0f2fe'], auditor: ['#4338ca', '#facc15'],
  binder: ['#a16207', '#fef9c3'], book: ['#701a3d', '#fda4af'],
};

function drawEnemyFigure(ctx, enemy, x, y, time) {
  const [body, glow] = ART_COLORS[enemy.art] || ART_COLORS.wraith;
  const s = enemy.scale;
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 1.8 + x) * 4);
  ctx.scale(s, s);
  if (enemy.flash > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 98, 66, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  ctx.strokeStyle = glow;
  ctx.lineWidth = 2.5;
  if (enemy.art === 'book') {
    // THE UNBALANCED BOOK: a giant open tome with a maw
    ctx.beginPath();
    ctx.moveTo(-95, 80); ctx.quadraticCurveTo(-95, -70, -30, -88);
    ctx.quadraticCurveTo(0, -70, 30, -88); ctx.quadraticCurveTo(95, -70, 95, 80);
    ctx.quadraticCurveTo(45, 58, 0, 76); ctx.quadraticCurveTo(-45, 58, -95, 80);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.paper;
    ctx.beginPath();
    ctx.moveTo(-82, 66); ctx.quadraticCurveTo(-82, -56, -28, -72);
    ctx.quadraticCurveTo(-6, -58, 0, -64); ctx.lineTo(0, 60);
    ctx.quadraticCurveTo(-40, 46, -82, 66); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(82, 66); ctx.quadraticCurveTo(82, -56, 28, -72);
    ctx.quadraticCurveTo(6, -58, 0, -64); ctx.lineTo(0, 60);
    ctx.quadraticCurveTo(40, 46, 82, 66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-68, -38 + i * 18); ctx.lineTo(-14, -30 + i * 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(14, -30 + i * 18); ctx.lineTo(68, -38 + i * 18); ctx.stroke();
    }
    // maw + eyes
    ctx.fillStyle = '#1a0b12';
    ctx.beginPath(); ctx.ellipse(0, 22, 30, 17 + Math.sin(time * 3) * 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 11 - 4, 8); ctx.lineTo(i * 11 + 4, 8); ctx.lineTo(i * 11, 20); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = glow;
    ctx.shadowColor = glow; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(-34, -34, 6, 0, Math.PI * 2); ctx.arc(34, -34, 6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  } else if (enemy.art === 'serpent' || enemy.art === 'shark') {
    ctx.beginPath();
    ctx.moveTo(-70, 88); ctx.quadraticCurveTo(-78, 10, -20, -34);
    ctx.quadraticCurveTo(30, -72, 62, -44); ctx.quadraticCurveTo(84, -24, 58, -4);
    ctx.quadraticCurveTo(16, 22, 26, 88); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow; ctx.shadowColor = glow; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(48, -36, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#f7ecd2'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(38 + i * 9, -12); ctx.lineTo(42 + i * 9, -2); ctx.stroke();
    }
  } else if (enemy.art === 'moth') {
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.scale(dir, 1);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(6, -30); ctx.quadraticCurveTo(96, -84, 92, -16);
      ctx.quadraticCurveTo(88, 30, 20, 22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = glow; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(58, -30, 13, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 8, 24, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = glow; ctx.shadowColor = glow; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(-9, -46, 4.5, 0, Math.PI * 2); ctx.arc(9, -46, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  } else {
    // cloaked figure family (wraith/golem/fiend/collector/imp/auditor/binder)
    const wide = enemy.art === 'golem' || enemy.art === 'binder' ? 58 : 42;
    ctx.beginPath();
    ctx.moveTo(-wide, 92);
    ctx.quadraticCurveTo(-wide - 8, -10, -wide * 0.55, -58);
    ctx.quadraticCurveTo(0, -86, wide * 0.55, -58);
    ctx.quadraticCurveTo(wide + 8, -10, wide, 92);
    for (let i = 0; i < 5; i++) {
      const tx = wide - (i + 0.5) * (wide * 2 / 5);
      ctx.lineTo(tx, 78 + (i % 2) * 10);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // hood shadow + glowing eyes
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.ellipse(0, -52, wide * 0.5, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = glow; ctx.shadowColor = glow; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(-11, -54, 4.6, 0, Math.PI * 2); ctx.arc(11, -54, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // arms
    ctx.strokeStyle = body; ctx.lineWidth = 15; ctx.lineCap = 'round';
    const sway = Math.sin(time * 2.2 + x) * 8;
    ctx.beginPath(); ctx.moveTo(-wide * 0.8, -24); ctx.quadraticCurveTo(-wide - 26, 16, -wide - 8, 52 + sway); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wide * 0.8, -24); ctx.quadraticCurveTo(wide + 26, 16, wide + 8, 52 - sway); ctx.stroke();
    ctx.strokeStyle = glow; ctx.lineWidth = 2;
    if (enemy.art === 'auditor' || enemy.art === 'fiend') {
      // oversized red pen / stamp
      ctx.save(); ctx.translate(wide + 10, 40 - sway); ctx.rotate(0.7);
      ctx.fillStyle = '#e5484d'; ctx.fillRect(-5, -58, 10, 62);
      ctx.fillStyle = '#f7ecd2';
      ctx.beginPath(); ctx.moveTo(-5, 4); ctx.lineTo(5, 4); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (enemy.art === 'golem') {
      ctx.fillStyle = glow; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(0, 26); ctx.rotate(-0.12);
      ctx.strokeStyle = glow; ctx.lineWidth = 2.5; ctx.strokeRect(-42, -15, 84, 30);
      ctx.fillText('OVERDUE', 0, 6); ctx.restore();
    }
  }
  if (enemy.flash > 0) {
    ctx.fillStyle = `rgba(255,240,220,${enemy.flash * 0.55})`;
    ctx.beginPath(); ctx.ellipse(0, 0, 78, 100, 0, 0, Math.PI * 2); ctx.fill();
    enemy.flash = Math.max(0, enemy.flash - 0.08);
  }
  ctx.restore();
}

function statusChips(ctx, status, x, y) {
  const chips = Object.entries(status).filter(([k, v]) => v > 0 && STATUS_INFO[k]);
  if (!chips.length) return;
  ctx.font = 'bold 15px Georgia, serif';
  const widths = chips.map(([k, v]) => ctx.measureText(`${STATUS_INFO[k].icon} ${v}`).width + 18);
  const total = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 6;
  let cx = x - total / 2;
  chips.forEach(([k, v], i) => {
    roundRect(ctx, cx, y, widths[i], 25, 12);
    ctx.fillStyle = 'rgba(10,12,20,0.82)'; ctx.fill();
    ctx.strokeStyle = STATUS_INFO[k].color; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = STATUS_INFO[k].color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${STATUS_INFO[k].icon} ${v}`, cx + widths[i] / 2, y + 13);
    cx += widths[i] + 6;
  });
}

export function drawTopBar(ctx, game) {
  const { run } = game;
  ctx.fillStyle = 'rgba(10,13,22,0.88)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = PALETTE.ember;
  ctx.fillRect(0, 54, W, 3);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = PALETTE.paper;
  ctx.fillText('🦋 MOTHBOUND', 18, 28);
  // HP
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#e5484d';
  ctx.fillText(`♥ ${run.hp}/${run.maxHp}`, 238, 28);
  ctx.fillStyle = '#3f1d22'; ctx.fillRect(238, 42, 130, 6);
  ctx.fillStyle = '#e5484d'; ctx.fillRect(238, 42, 130 * Math.max(0, run.hp / run.maxHp), 6);
  ctx.fillStyle = PALETTE.emberHot;
  ctx.fillText(`◈ ${run.gold}`, 392, 28);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`DECK ${run.deck.length}`, 472, 28);
  if (run.ascension > 0) ctx.fillText(`ASC ${run.ascension}`, 552, 28);
  // relics
  run.relics.forEach((id, i) => {
    const relic = RELIC_BY_ID[id];
    const x = 628 + i * 36;
    ctx.beginPath(); ctx.arc(x, 27, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#262e47'; ctx.fill();
    ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = PALETTE.paper; ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(relic.icon, x, 28);
    ctx.textAlign = 'left';
    game.ui.hits.push({ x: x - 15, y: 12, w: 30, h: 30, action: 'relic', id });
  });
  // route ribbon: rooms climbed -> boss (the map, inside combat)
  const route = routeSoFar(run.map);
  const total = run.map.floors + 1;
  const ribbonX = W - 356;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = PALETTE.emberHot;
  ctx.fillText('MAP · ROUTE → BOSS ♛', ribbonX, 13);
  for (let i = 0; i < total; i++) {
    const x = ribbonX + 10 + i * 34;
    const node = route[i];
    const isBoss = i === total - 1;
    const done = i < route.length;
    const current = i === route.length - 1;
    ctx.beginPath(); ctx.arc(x, 37, isBoss ? 15 : 12, 0, Math.PI * 2);
    ctx.fillStyle = done ? (isBoss ? '#e5484d' : '#7c2d12') : '#262e47';
    ctx.fill();
    ctx.strokeStyle = current ? PALETTE.emberHot : done ? PALETTE.ember : '#475069';
    ctx.lineWidth = current ? 3 : 1.6;
    ctx.stroke();
    ctx.fillStyle = done ? '#f7ecd2' : '#8b93a7';
    ctx.font = `${isBoss ? 15 : 12}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(isBoss ? '♛' : node ? NODE_TYPES[node.type].icon : '·', x, 37);
    ctx.textAlign = 'left';
    if (i < total - 1) {
      ctx.strokeStyle = i < route.length - 1 ? PALETTE.ember : '#3a4258';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x + 13, 37); ctx.lineTo(x + 21, 37); ctx.stroke();
    }
  }
}

export function enemyPositions(count) {
  if (count === 1) return [{ x: 880, y: 300 }];
  if (count === 2) return [{ x: 770, y: 296 }, { x: 1010, y: 296 }];
  return [{ x: 690, y: 290 }, { x: 880, y: 272 }, { x: 1065, y: 290 }];
}

export function drawCombat(ctx, game) {
  const { run, combat, ui } = game;
  drawBackground(ctx, ui.time, 0.35 + run.floor * 0.06);
  drawTopBar(ctx, game);

  // player
  drawArchivist(ctx, 215, 322, ui.time, combat.player.block);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(253,243,216,0.9)';
  ctx.strokeText('THE ARCHIVIST', 215, 452);
  ctx.fillStyle = '#1c1917';
  ctx.fillText('THE ARCHIVIST', 215, 452);
  // player hp + block plate
  roundRect(ctx, 130, 466, 170, 30, 8);
  ctx.fillStyle = 'rgba(10,12,20,0.85)'; ctx.fill();
  ctx.strokeStyle = '#475069'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#e5484d';
  ctx.fillText(`♥ ${run.hp}/${run.maxHp}`, 178, 482);
  if (combat.player.block > 0) {
    ctx.fillStyle = PALETTE.teal;
    ctx.fillText(`🛡 ${combat.player.block}`, 262, 482);
  }
  const pStatus = { thorns: combat.player.thorns, plating: combat.player.plating };
  statusChips(ctx, pStatus, 215, 502);
  const incoming = incomingDamage(run, combat);
  if (incoming > 0 && !combat.over) {
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = incoming > combat.player.block ? '#ff8a8a' : PALETTE.teal;
    ctx.fillText(`⚠ incoming ${incoming}`, 148, 544);
  }

  // enemies
  const aliveList = combat.enemies.filter((e) => !e.dead);
  const positions = enemyPositions(Math.max(1, combat.enemies.length));
  combat.enemies.forEach((enemy, i) => {
    const pos = positions[i] || positions[positions.length - 1];
    enemy._x = pos.x; enemy._y = pos.y;
    if (enemy.dead) return;
    const targeted = ui.selectedCard != null && ui.hoverEnemy === enemy;
    if (targeted) {
      ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y, 104 * enemy.scale, 128 * enemy.scale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawEnemyFigure(ctx, enemy, pos.x, pos.y, ui.time);
    // intent badge — big, above the head
    const label = intentLabel(run, enemy);
    const badgeY = pos.y - 148 * enemy.scale;
    ctx.font = 'bold 27px Georgia, serif';
    const text = `${label.icon} ${label.text}`;
    const bw = ctx.measureText(text).width + 30;
    roundRect(ctx, pos.x - bw / 2, badgeY - 21, bw, 42, 12);
    ctx.fillStyle = label.danger > 0 ? 'rgba(90,16,20,0.94)' : 'rgba(16,20,34,0.94)';
    ctx.fill();
    ctx.strokeStyle = label.danger > 0 ? PALETTE.blood : '#475069';
    ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = label.danger > 0 ? '#ffd7d7' : PALETTE.paper;
    ctx.fillText(text, pos.x, badgeY + 1);
    // name + hp bar
    ctx.font = 'bold 20px Georgia, serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(253,243,216,0.9)';
    ctx.strokeText(enemy.name, pos.x, pos.y + 124);
    ctx.fillStyle = '#1c1917';
    ctx.fillText(enemy.name, pos.x, pos.y + 124);
    const barW = 190;
    roundRect(ctx, pos.x - barW / 2, pos.y + 136, barW, 20, 7);
    ctx.fillStyle = 'rgba(10,12,20,0.88)'; ctx.fill();
    ctx.save();
    roundRect(ctx, pos.x - barW / 2, pos.y + 136, barW, 20, 7); ctx.clip();
    ctx.fillStyle = enemy.hp / enemy.maxHp < 0.3 ? '#e5484d' : '#c2410c';
    ctx.fillRect(pos.x - barW / 2, pos.y + 136, barW * Math.max(0, enemy.hp / enemy.maxHp), 20);
    ctx.restore();
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#ffffff';
    const blockText = enemy.block > 0 ? `  🛡${enemy.block}` : '';
    ctx.fillText(`${enemy.hp} / ${enemy.maxHp}${blockText}`, pos.x, pos.y + 147);
    statusChips(ctx, enemy.status, pos.x + 158, pos.y + 134);
    ui.hits.push({ x: pos.x - 95, y: pos.y - 130, w: 190, h: 260, action: 'enemy', enemy });
  });

  // turn banner
  ctx.textAlign = 'left';
  roundRect(ctx, 12, 68, 104, 32, 9);
  ctx.fillStyle = 'rgba(19,78,74,0.94)'; ctx.fill();
  ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#fef3c7';
  ctx.fillText(`TURN ${combat.turn}`, 24, 85);
  if (combat.powers.pyre > 0) ctx.fillText(`♨ Pyre Account ${combat.powers.pyre}`, 18, 108);
  if (combat.powers.archive > 0) ctx.fillText(`✎ Deep Archive +${combat.powers.archive}`, 18, 132);

  // seals (consumables, left column)
  run.seals.forEach((id, i) => {
    const seal = SEAL_BY_ID[id];
    const x = 44; const y = 176 + i * 62;
    ctx.beginPath(); ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2a1f'; ctx.fill();
    ctx.strokeStyle = PALETTE.emberHot; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '22px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.paper;
    ctx.fillText(seal.icon, x, y + 1);
    ui.hits.push({ x: x - 25, y: y - 25, w: 50, h: 50, action: 'seal', index: i });
  });

  // piles + energy orb + end turn
  const counts = pileCounts(combat.piles);
  drawPile(ctx, 70, 596, counts.draw, 'DECK', '#2dd4bf');
  drawPile(ctx, 1210, 596, counts.discard, 'DISCARD', '#94a3b8');
  if (counts.exhaust > 0) drawPile(ctx, 1210, 492, counts.exhaust, 'EXHAUST', '#e5484d');
  // energy orb
  const ex = 168; const ey = 612;
  const orb = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 46);
  orb.addColorStop(0, '#99f6e4'); orb.addColorStop(0.55, '#14b8a6'); orb.addColorStop(1, '#0f766e');
  ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI * 2);
  ctx.fillStyle = orb; ctx.fill();
  ctx.strokeStyle = '#ccfbf1'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#04211d';
  ctx.font = 'bold 34px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${combat.energy}/${combat.maxEnergy}`, ex, ey + 2);
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = PALETTE.teal;
  ctx.fillText('ENERGY', ex, ey + 58);
  // end turn button
  const bx = 1058; const by = 466;
  const spent = combat.energy === 0;
  roundRect(ctx, bx, by, 196, 58, 14);
  const bgrad = ctx.createLinearGradient(bx, by, bx, by + 58);
  bgrad.addColorStop(0, spent ? '#ff7a29' : '#374151');
  bgrad.addColorStop(1, spent ? '#c2410c' : '#1f2937');
  ctx.fillStyle = bgrad; ctx.fill();
  ctx.strokeStyle = spent ? PALETTE.emberHot : '#6b7280'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('END TURN ▸', bx + 98, by + 30);
  ui.hits.push({ x: bx, y: by, w: 196, h: 58, action: 'endTurn' });

  // hand fan
  const hand = combat.piles.hand;
  const layout = handLayout(hand.length, W / 2 - 16, 458);
  hand.forEach((inst, i) => {
    const pos = layout[i];
    const hover = ui.hoverCard === i;
    const selected = ui.selectedCard === i;
    const lift = hover || selected ? -64 : 0;
    drawCard(ctx, inst, pos.x + 5, pos.y + lift, {
      hover, selected, playable: canPlay(combat, i), scale: 0.94,
      angle: hover || selected ? 0 : pos.angle,
    });
    ui.hits.push({ x: pos.x, y: pos.y + lift, w: CARD_W, h: 222, action: 'card', index: i });
  });
  if (ui.selectedCard != null) {
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = PALETTE.emberHot;
    ctx.fillText('Choose a target — or press the card again to play it on the first enemy', W / 2 + 30, 462);
  }
  drawFloaters(ctx, ui);
}

function drawPile(ctx, x, y, count, label, color) {
  ctx.save();
  ctx.translate(x, y);
  for (let i = 2; i >= 0; i--) {
    roundRect(ctx, -34 + i * 3, -48 - i * 3, 68, 96, 8);
    ctx.fillStyle = i === 0 ? '#233047' : '#1a2236';
    ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = PALETTE.emberHot;
  ctx.font = '26px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🦋', 3, -18);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(String(count), 3, 16);
  ctx.font = 'bold 12.5px Georgia, serif';
  ctx.fillStyle = color;
  ctx.fillText(label, 3, 62);
  ctx.restore();
}

export function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.15);
    ctx.font = `bold ${f.size || 30}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    const y = f.y - f.age * 64;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
}
