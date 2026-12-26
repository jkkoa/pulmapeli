const {open}=require('./film.js');(async()=>{const f=[];for(const[w,h]of[[1080,750],[390,844],[1080,810]]){const{b,p}=await open(w,h,{deviceScaleFactor:2});await p.evaluate(async()=>{game.load(38);await go(200);document.getElementById('setup').click();await go(30)});await p.screenshot({path:`/tmp/m${w}${h}.png`});f.push(`/tmp/m${w}${h}.png`);
 if(h===750)console.log(await p.evaluate(async()=>{const $=i=>document.getElementById(i),dn=i=>$(i).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true}));const W=ms=>new Promise(r=>setTimeout(r,ms));const o=[];
  // Standard menu controls
  dn('more');dispatchEvent(new PointerEvent('pointerup'));dn('more');dispatchEvent(new PointerEvent('pointerup'));await go(4);o.push(game.menu.level);await W(350);o.push(game.L.level);
  // Regression: fast #more + #close must keep level change
  dn('more');dispatchEvent(new PointerEvent('pointerup'));dn('close');await go(30);o.push('fastClose',game.L.level);
  // Regression: rapid open + close within 50ms must not leave menu.x stuck at 1
  $('setup').click();await go(2);dn('close');await go(30);o.push('noFreeze',game.menu.open,game.menu.x<.01);
  $('setup').click();await go(20);
  dn('sound');o.push(game.opts.sound);await go(10);dn('hint');await go(30);o.push($('panel').open,game.menu.x);
  $('setup').click();await go(20);dn('fresh');await go(100);o.push(game.L.level,$('panel').open);
  // Regression: #more + immediate #bye within 280ms must not abort goodbye
  $('setup').click();await go(20);dn('more');dispatchEvent(new PointerEvent('pointerup'));dn('bye');await W(350);await go(60);o.push('byeHeld',$('panel').open,$('k0').hidden,game.asleep>=1);
  return JSON.stringify(o)}));await b.close()}
console.log(f.join(' '))})()
