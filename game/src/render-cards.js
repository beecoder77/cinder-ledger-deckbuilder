// Card rendering: big, cream, readable at thumbnail size. Archetype
// colour bands, cost orb, keyword chips — a judge (or player) should
// read name + cost + effect in one glance at 768×480.

import { PALETTE, ARCHETYPES } from './config.js';
import { cardDef, cardCost } from './cards-data.js';

export const CARD_W = 168;
export const CARD_H = 236;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

const TYPE_ICON = { attack: '⚔', skill: '✦', power: '♛' };
const RARITY_COLOR = ['#9ca3af', '#38bdf8', '#facc15'];

export function drawCard(ctx, inst, x, y, opts = {}) {
  const { scale = 1, hover = false, selected = false, playable = true, angle = 0, costOverride = null } = opts;
  const def = cardDef(inst);
  const arch = ARCHETYPES[def.arch];
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  if (hover || selected) {
    ctx.shadowColor = selected ? PALETTE.emberHot : 'rgba(255,197,61,0.7)';
    ctx.shadowBlur = 26 * scale;
  } else {
    ctx.shadowColor = PALETTE.shadow;
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetY = 5 * scale;
  }
  // body
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f7ecd2');
  grad.addColorStop(1, '#e8d5ab');
  roundRect(ctx, 0, 0, w, h, 14 * scale);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = (selected ? 4 : 2.5) * scale;
  ctx.strokeStyle = selected ? PALETTE.emberHot : arch.dark;
  ctx.stroke();
  // archetype band
  ctx.save();
  roundRect(ctx, 0, 0, w, h, 14 * scale);
  ctx.clip();
  ctx.fillStyle = arch.color;
  ctx.fillRect(0, 0, w, 44 * scale);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 40 * scale, w, 4 * scale);
  // art window: archetype glyph scene
  const artGrad = ctx.createLinearGradient(0, 44 * scale, 0, 118 * scale);
  artGrad.addColorStop(0, arch.dark);
  artGrad.addColorStop(1, '#141824');
  ctx.fillStyle = artGrad;
  ctx.fillRect(8 * scale, 50 * scale, w - 16 * scale, 66 * scale);
  ctx.fillStyle = arch.color;
  ctx.font = `${44 * scale}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(TYPE_ICON[def.type] || '✦', w / 2, 84 * scale);
  // ember sparks in the art window
  ctx.fillStyle = 'rgba(255,197,61,0.8)';
  for (let i = 0; i < 7; i++) {
    const sx = ((i * 53 + def.name.length * 17) % 130 + 14) * scale;
    const sy = (58 + ((i * 29) % 48)) * scale;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.8 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // name
  ctx.fillStyle = '#1c1917';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // shrink-to-fit: a card name is never truncated, however long it is
  let nameSize = 16.5 * scale;
  ctx.font = `bold ${nameSize}px Georgia, serif`;
  while (ctx.measureText(def.name).width > w - 58 * scale && nameSize > 10 * scale) {
    nameSize -= 0.5 * scale;
    ctx.font = `bold ${nameSize}px Georgia, serif`;
  }
  ctx.fillText(def.name, w / 2 + 18 * scale, 22 * scale);
  // cost orb
  const cost = costOverride != null ? costOverride : cardCost(inst);
  ctx.beginPath();
  ctx.arc(24 * scale, 24 * scale, 19 * scale, 0, Math.PI * 2);
  ctx.fillStyle = playable ? PALETTE.tealDeep : '#57534e';
  ctx.fill();
  ctx.lineWidth = 2.5 * scale;
  ctx.strokeStyle = '#f7ecd2';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${24 * scale}px Georgia, serif`;
  ctx.fillText(String(cost), 24 * scale, 25 * scale);
  // type + archetype line
  ctx.fillStyle = arch.dark;
  ctx.font = `bold ${12.5 * scale}px Georgia, serif`;
  ctx.fillText(`${arch.name} · ${def.type.toUpperCase()}`, w / 2, 130 * scale);
  // rarity gem
  ctx.save();
  ctx.translate(w - 18 * scale, 130 * scale);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLOR[def.rarity];
  ctx.fillRect(-5 * scale, -5 * scale, 10 * scale, 10 * scale);
  ctx.restore();
  // rules text
  ctx.fillStyle = '#292524';
  ctx.font = `${15.5 * scale}px Georgia, serif`;
  const lines = wrapText(ctx, def.text, w - 24 * scale);
  lines.slice(0, 5).forEach((line, i) => {
    ctx.fillText(line, w / 2, (152 + i * 19) * scale);
  });
  // keyword chips
  const chips = [];
  if (def.exhaust) chips.push('EXHAUST');
  if (def.retain) chips.push('RETAIN');
  if (def.ethereal) chips.push('ETHEREAL');
  if (inst.up) chips.push('UPGRADED');
  chips.forEach((chip, i) => {
    const cw = 74 * scale;
    const cx = w / 2 - cw / 2;
    const cy = h - (chips.length - i) * 24 * scale - 6 * scale;
    roundRect(ctx, cx, cy, cw, 19 * scale, 9 * scale);
    ctx.fillStyle = arch.dark;
    ctx.fill();
    ctx.fillStyle = '#f7ecd2';
    ctx.font = `bold ${11 * scale}px Georgia, serif`;
    ctx.fillText(chip, w / 2, cy + 10 * scale);
  });
  if (!playable) {
    roundRect(ctx, 0, 0, w, h, 14 * scale);
    ctx.fillStyle = 'rgba(20,24,36,0.45)';
    ctx.fill();
  }
  ctx.restore();
  return { x, y, w, h };
}

// Fan layout for the hand: centre card highest, edges angled.
export function handLayout(count, cx, baseY) {
  const spacing = count <= 5 ? 156 : Math.min(156, 880 / count);
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
    out.push({
      x: cx + (i - (count - 1) / 2) * spacing - CARD_W / 2,
      y: baseY + Math.abs(t) * 12,
      angle: t * 0.09,
    });
  }
  return out;
}
