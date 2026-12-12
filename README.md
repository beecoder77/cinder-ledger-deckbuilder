# cinder-ledger-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/beecoder77/cinder-ledger-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/beecoder77/cinder-ledger-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**MOTHBOUND** — the archivist's deck in the sunlit stacks. You are the last archivist, climbing by moth-light; nine floors of pages refuse to turn, and **THE UNBALANCED BOOK** waits at the top of the stacks. Every run is a route through a branching map of battles, elites, rests, shops, events and treasure — and a deck you build card by card.

Three archetypes interlock: **BURN** stacks Burn, then collects it for triple damage; **INK** draws deep and compounds energy so the big turns happen; **THORN** turns Block into a weapon that bites back. Read enemy intents a turn ahead — attacks, buffs, charges, summons — and plan around them. Twelve relics bend the rules, seals are one-shot saves, and Moth Stamps persist between runs, unlocking Ascension levels for harder, higher-scoring climbs.

![Mid-combat against the Auditor Prime and Moth Librarian: hand fanned, Burn stacked, labelled intents, map route to the boss overhead](ss/01-cover.jpg)

![The branching room map: every route ends at the Book](ss/02-map.jpg)

![Elite reward: choose 1 of 3 cards, relic gained](ss/03-reward.jpg)

![THE UNBALANCED BOOK, phase two, burning](ss/04-boss.jpg)

## Play

- **Click a card**, then click its target (or press the card again for the first enemy). Keys **1–5** play cards, **E** ends the turn.
- Watch the **intent badges** over enemies and the **incoming damage** warning under the Archivist.
- Choose your route on the map — elites pay relics, rests heal or rewrite, shops sell and tear out pages.
- Stack **Burn**, then **Collect the Debt**. Let **Thorns** and **Plating** punish attackers. Draw with **Ink** until the combo assembles.

## Run it

```sh
node serve.ts
# then open the printed URL
```

Plain static files under `game/` — no build step, no library, no network request; all art is procedural canvas and all sound is synthesized WebAudio. `main.ts` hands the game in (copies `game/` and `screenshots/` to the output and writes `dossier.json`).

## Test it

```sh
node tests/autopilot.mjs
```

A greedy policy plays 240 full seeded runs (map → boss) through the real rules, asserting no softlocks, pile/energy invariants, and a reachable boss on every map.
