// Deck piles: draw, hand, discard, exhaust. Pure logic, no DOM —
// the autopilot test drives exactly these functions.

export function makePiles(deckCards, rng) {
  return {
    drawPile: rng.shuffle(deckCards),
    hand: [],
    discardPile: [],
    exhaustPile: [],
  };
}

export function drawCards(piles, n, rng, events = []) {
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (piles.hand.length >= 10) break; // hand cap: extra draws fizzle
    if (piles.drawPile.length === 0) {
      if (piles.discardPile.length === 0) break;
      piles.drawPile = rng.shuffle(piles.discardPile);
      piles.discardPile = [];
      events.push({ kind: 'reshuffle' });
    }
    piles.hand.push(piles.drawPile.pop());
    drawn++;
  }
  return drawn;
}

// End of turn: hand goes to discard, except retained cards;
// ethereal cards that were not played exhaust instead.
export function discardHand(piles, retainAll) {
  const kept = [];
  for (const card of piles.hand) {
    if (retainAll || card.retainOnce) {
      card.retainOnce = false;
      kept.push(card);
    } else if (card.ethereal) {
      piles.exhaustPile.push(card);
    } else {
      piles.discardPile.push(card);
    }
  }
  piles.hand = kept;
}

export function pileCounts(piles) {
  return {
    draw: piles.drawPile.length,
    hand: piles.hand.length,
    discard: piles.discardPile.length,
    exhaust: piles.exhaustPile.length,
  };
}
