# pulmapeli

A cooperative puzzle game for two children aged 6–7 sharing one iPad.

One player presses left and right, the other presses up and down. Every press moves all the aliens at once. A puzzle is solved when every target is covered at the same moment, before the energy runs out.

## Chapters

The game opens on four portals. Each is a chapter of 15 designed puzzles, from easy (one square below the portal) to hardest (four squares). All are open from the start.

| Portal | What is in it |
|---|---|
| 1 | Moving together, rocks and edges, then arrow squares |
| 2 | The flower gate, then spirals |
| 3 | The violet alien that goes the other way, later with arrows, gate or spirals |
| 4 | Everything together, with three aliens in the last two puzzles |

Tap a portal, then the green key to carry on where the chapter was left, or a numbered dot to choose a puzzle. A dot lights up when its puzzle is solved. A pair that runs out of energy three times gets an easier generated puzzle and then moves on; the dot stays open.

## Play

Open `index.html` in a browser. It is one self-contained file and needs no internet connection once loaded. Hold the puzzle number for a second (or, at the portals, the three dots at the top right) to open the setup panel for the adult. New pair and Goodbye there also need a hold. The iPad remembers which puzzles are solved and where the last one was left, and nothing about who played, until someone chooses New pair.

## Files

| File | What it is |
|---|---|
| `index.html` | The finished game. Built from the four files below, so don't edit it directly. |
| `page.html` | Page layout, styles and the setup panel |
| `levels.js` | The 60 puzzles, drawn as text, with the idea of each |
| `engine.js` | Rules, solver and the generator behind the backup puzzles |
| `game.js` | Drawing, animation, sound and controls |
| `build.py` | Puts them together: `python3 build.py` |
| `test/` | Checks that play the game in a browser. They need Node and Playwright. |
| `lab/` | Tools for measuring and choosing puzzles |

To change a puzzle, edit its line in `levels.js`, check it with `node test/levels.js` (or draw its solution with `node lab/judge.js --show "A.. ... .a."`), and build.
