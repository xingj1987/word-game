# MORPH — One Letter at a Time

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xingj1987/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xingj1987/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun bounty "Build a Word Game People Want to Play"
(https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

MORPH is a word-ladder game with a twist: you do not guess a hidden
word — you **build the bridge** from a start word to a target word,
changing exactly one letter per rung, and every rung must be a real
dictionary word. Letters that land where the target wants them lock
green and feed an **Echo combo** multiplier (up to ×3.0); unlock one
and the echo dies. Five ladders, three hearts, a ticking clock on
every ladder, one Wild (change two letters) and two Hints per ladder
when you are stuck. Finish at par for a bonus and bank your leftover
seconds; end with a rank from Alphabet Tourist to Master
Morphologist.

## The five ladders

1. **Warm-up** — CAT → DOG (par 3)
2. **Cold Snap** — COLD → WARM (par 4)
3. **Head to Tail** — HEAD → TAIL (par 5)
4. **Thin Line** — LOVE → HATE (par 3)
5. **Stone to Sting** — STONE → STING (par 5)

Par is not hand-waved: the game runs a breadth-first search over its
own dictionary graph, so par is the true shortest ladder, and hints
always point along a shortest path.

## How to play

- Click a tile (or use ← →) and type a letter, or use the on-screen
  keyboard. Enter / SUBMIT RUNG plays the rung.
- A rung must change exactly one letter and be a real word in the
  game's dictionary. Repeating a word already on the ladder is
  refused.
- Scoring: 60 points per rung, +20 per newly locked letter, all
  multiplied by the Echo combo; +120 for finishing a ladder, +100
  for finishing exactly at par (+40 at par+1), +2 per second left.
  Wild costs 75, a Hint costs 40.
- Time out or give up and you lose a heart. Lose all three and the
  climb ends.

## Build notes

- `game/` is plain static files, no build step, no network: open
  `game/index.html` in desktop Chrome (or run `node serve.ts` and
  open http://localhost:8080).
- `game/src/words.js` — the dictionary (3/4/5-letter word lists)
  and the five-ladder deck.
- `game/src/core.js` — pure game logic: dictionary lookup, BFS
  ladder graph, rung validation, scoring, run state machine. No
  DOM access, so Node can exercise it exactly as shipped.
- `game/src/ui.js` — the DOM layer: rendering, keyboard/mouse
  input, the ladder clock.
- `main.ts` (Node 22, standard library only) hands the entry in:
  it copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with `buildDossier` from
  `vendor/makefun-game.ts`. Outside the grader,
  `MAKEFUN_OUTPUT_DIR` stands in for `/output`.
- `screenshots/` holds four PNGs: the title/how-to-play screen
  (cover), ladder 1 mid-climb, the Echo combo on ladder 2, and the
  results screen.
