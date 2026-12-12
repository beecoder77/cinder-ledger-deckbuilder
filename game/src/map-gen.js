// Branching room map: 9 floors of nodes with edges upward, crowned by
// the boss. Generation guarantees every node can reach the boss and
// every floor offers a real choice — a run is a route, not a corridor.

import { TUNING } from './config.js';

const FLOOR_RECIPES = [
  ['battle', 'battle', 'event'],
  ['battle', 'battle', 'shop', 'event'],
  ['battle', 'elite', 'rest', 'battle'],
  ['battle', 'event', 'treasure', 'battle'],
  ['elite', 'battle', 'rest', 'shop'],
  ['battle', 'battle', 'event', 'elite'],
  ['rest', 'battle', 'treasure', 'battle'],
  ['elite', 'shop', 'battle', 'rest'],
  ['rest', 'battle', 'elite'],
];

export function generateMap(rng) {
  const floors = TUNING.floors;
  const nodes = [];
  let id = 0;
  for (let f = 0; f < floors; f++) {
    const recipe = rng.shuffle(FLOOR_RECIPES[f % FLOOR_RECIPES.length]);
    const count = recipe.length;
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: id++,
        floor: f,
        col: count === 1 ? 2 : Math.round((i / (count - 1)) * (TUNING.mapCols - 1)),
        type: recipe[i],
        next: [],
        visited: false,
      });
    }
  }
  const boss = { id: id++, floor: floors, col: 2, type: 'boss', next: [], visited: false };
  nodes.push(boss);

  const byFloor = (f) => nodes.filter((n) => n.floor === f);
  for (let f = 0; f < floors; f++) {
    const here = byFloor(f);
    const above = byFloor(f + 1);
    for (const node of here) {
      // Connect to the nearest node above, plus a second branch often.
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - node.col) - Math.abs(b.col - node.col));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Any node above with no parent gets adopted by its nearest below.
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  for (const node of nodes) node.next = [...new Set(node.next)];
  return { nodes, bossId: boss.id, floors };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

// Nodes the player may move to: floor 0 at the start, then `next` edges.
export function reachableNodes(map, currentId) {
  if (currentId == null) return map.nodes.filter((n) => n.floor === 0);
  const cur = nodeById(map, currentId);
  return cur ? cur.next.map((id) => nodeById(map, id)) : [];
}

// The route taken so far, for the combat-screen ribbon.
export function routeSoFar(map) {
  return map.nodes.filter((n) => n.visited).sort((a, b) => a.floor - b.floor);
}
