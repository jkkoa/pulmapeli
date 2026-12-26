p=open('page.html').read()
open('index.html','w').write(p.replace('/*ENGINE*/',open('engine.js').read()).replace('/*GAME*/',open('game.js').read()))
