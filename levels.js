// ---- The four chapters ----
// Every puzzle was designed by hand, reviewed, and checked with lab/judge.js. Signs: # rock, A lime alien and a its target,
// M violet (mirrored) alien and m its target, + arrow square, @ spiral, p plate, g flower gate, . empty.
const CHAPTERS=[
  [ // 1. Moving together, then arrows
    'AA. ..a #.a',                      // 1. Side by side, but the rock catches one, so they end up one above the other.
    'Aa. #A. .a.',                      // 2. Line up at the wall first, then step in together.
    '.#. a.a .AA',                      // 3. Neighbours split round the rock and drop on opposite sides.
    '.... ..a# #A.. A.a.',              // 4. One climbs while the rock holds the other, then both walk across.
    'aA# A.a .#.',                      // 5. The target next door belongs to the friend.
    '.a.. A..A .#.a ....',              // 6. One goes a step past home, and the last press lands both.
    '.... .a.. .a.A #A..',              // 7. Wait against the rock until the friend stands right on top, then go up as a tower.
    '.... .... #aa# A..A',              // 8. Hug at the side wall, slide back to the middle, go through the doorway together.
    '.A.. .#.. a... #Aa.',              // 9. Every press moves only one alien, because rocks and edges hold the other.
    '.+A a.# ...',                      // 10. Meet the arrow: step on it and it carries you one more square.
    '..A a+A .a.',                      // 11. One rides the arrow while the other walks, and both arrive on the same press.
    '.a.. #a.. A... A+..',              // 12. Side by side, the arrow sends one ahead: the gap between the aliens changes.
    'A#.. +.#A a... ..a.',              // 13. The arrow works both ways: ride back up before coming home.
    '.... .... A++A #aa#',              // 14. The doorway again, now with arrows in front: line up above them, then ride in together.
    '.... .... .++a .aAA',              // 15. Finale: right beside the targets, but the way home is round the back and one big launch.
  ],
  [ // 2. The flower gate, then spirals
    '.#A aag .pA',                      // 1. The shut gate stops you; a friend on the plate opens it. Only one press moves anything, and it shows this.
    '#.a Aag p#A',                      // 2. Walk away from home first, because the plate is there.
    'Aap .A# ag.',                      // 3. Walk past home to the plate, then one press lands both.
    'g.A #pA #aa',                      // 4. The gate is a side pocket that lets two in a tower come down side by side.
    '#a#. .gA. a.p. ..A.',              // 5. The gate that let one alien through shuts again and holds the other back.
    '#.a Aga Ap#',                      // 6. One plate lets both through the same gate, one after the other.
    '.ga A.# Apa',                      // 7. The one who opened the gate is carried along and has to come back down.
    'agap #... ..A. .A#.',              // 8. Wait at the top until the friend catches up, then arrive together.
    'AAa @#@ ..a',                      // 9. Into one spiral and out of the other, past the rock.
    '.a. @.a A@A',                      // 10. The spiral beside you brings you out behind you, in the row you need.
    '.... .#@a .@a. .AA.',              // 11. A friend in the mouth of the spiral stops you coming out, so you stay where you are.
    'A... @.#. .#a@ A.a.',              // 12. Through the same spiral one after the other, the lower friend first.
    '@aA gpA @a.',                      // 13. One takes the gate, the other the spiral, and they meet standing on the two spirals.
    '@#.. a.A. .A.@ ..#a',              // 14. Dive in at one corner while the friend steps aside, twice over.
    'agaA #@.p .#@. .A..',              // 15. Finale: one dives into the closed room, the other opens its gate, and both come home on the last press.
  ],
  [ // 3. The violet alien
    'M... ...A m.a# ....',              // 1. The violet alien goes the other way: meet in the middle, then bounce apart.
    '.... .a.. A.#M ..m.',              // 2. The rock is a lid that keeps violet home while lime climbs on.
    '.A. .M# am.',                      // 3. Lime steps off violet's back while the rock holds violet.
    '.m. MAa ##.',                      // 4. Lime ducks into the corner, where left and right can't move it, while violet walks on alone.
    '.... #am. .M.. .A..',              // 5. Go one row too high to get level, then both step down.
    '.... A.#M .... .ma.',              // 6. Swap sides without walking through each other: a rock holds one back a row.
    'M.A .m+ .a.',                      // 7. First arrow: one press carries lime two squares and violet one.
    '.a. #mA M+.',                      // 8. Step away from home so that both can step home together.
    '.... MA.. ..++ .a.m',              // 9. An arrow road carries violet right across, once lime has gone round the other way.
    'aAm .pg .M.',                      // 10. First gate: violet stands on the plate and opens its own way.
    '.M.. g### Am.p ..a.',              // 11. While lime walks right to the plate, violet walks left to the gate.
    'm.a @A@ .M.',                      // 12. First spirals: lime steps out on the left and comes back in on the right.
    'aA@. .@.. ...M ...m',              // 13. One step from home, but violet needs time: take the long way through the spiral.
    '.... .m.. #g#M Aap.',              // 14. Violet hides in the gateway, where left and right can't move it, while lime goes home.
    'A..M .@.@ .... m..a',              // 15. Finale: swap corners. They can't pass each other, but the spiral lets lime jump over.
  ],
  [ // 4. Everything together, with three aliens at the very end
    'A#a m.M gp.',                      // 1. Violet and gate: cross over at the bottom, then both go up.
    'M... +#a. .m#+ ...A',              // 2. Each rides an arrow round its own rock, then one press turns both to the middle.
    'A#p ga@ A@a',                      // 3. Gate and spiral: through the spiral, hold the plate, and one press brings both home.
    'A+p Aag a..',                      // 4. The arrow throws you onto the plate, and from there straight into the gate.
    '.AA. @..@ .+.a .a..',              // 5. Fall side by side; one press splits them, one through the spiral and one on foot.
    'M.#A p..g ..a. m...',              // 6. A relay: lime is in the gateway in the very press that violet leaves the plate.
    '...m ...M A@a. ...@',              // 7. Violet stands right under its target but must step aside while lime goes round by the spiral.
    '.#aa ..gp ...+ .A.A',              // 8. A lift: the arrow carries one onto the plate, and as it rides on, the other slips through the gate.
    '.@@. M..A .am. ....',              // 9. Dive into the two spirals together and swap sides.
    'A...A .+.+. .+.+. .+.+. #a.a#',    // 10. Squeeze against the edge until the gap is right, then both ride down together.
    '...A@ ...#. .a+a. .#... @A...',    // 11. One goes round through the spiral, so that they come in from opposite sides.
    'a@a gAp @A.',                      // 12. Go back through the spiral, so that the friend lands on the plate and opens its own door.
    '..A.. .#a.. ..gp. .#m.. ..M..',    // 13. Swing apart and back: the plate and the gate in step, then one press lands both.
    'A... A.aA .##. a..a',              // 14. Three aliens: two wait at the rocks while the third walks across, then all drop home.
    'A.M@ a..a ...m @A..',              // 15. Finale: all three gather one row above home, one of them through the spiral, and drop together.
  ],
];
