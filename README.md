# pulmapeli

A cooperative puzzle game for two children aged 6–7 sharing one iPad.

One player presses left and right, the other presses up and down. Every press moves all the aliens at once. A puzzle is solved when every target is covered at the same moment, before the energy runs out.

## Play

Open `index.html` in a browser. It is one self-contained file and needs no internet connection once loaded. Hold the puzzle number in the top left corner for a second to open the setup panel for the adult. New pair and Goodbye there also need a hold. The game remembers where a pair was, so they can carry on after the page closes, until someone chooses New pair.

## Files

| File | What it is |
|---|---|
| `index.html` | The finished game. Built from the three files below, so don't edit it directly. |
| `page.html` | Page layout, styles and the setup panel |
| `engine.js` | Rules, solver and level generator |
| `game.js` | Drawing, animation, sound and controls |
| `build.py` | Puts the three together: `python3 build.py` |
| `test/` | Checks that play the game in a browser. They need Node and Playwright. |
| `lab/` | Tools for measuring and choosing puzzles |
