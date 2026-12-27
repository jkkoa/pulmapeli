// Setup on three screen sizes, and what its keys do.
const {open}=require('./film.js');(async()=>{const f=[];for(const[w,h]of[[1080,750],[390,844],[1080,810]]){const{b,p}=await open(w,h,{deviceScaleFactor:2});await p.evaluate(async()=>{game.start(1,8);await go(200);document.getElementById('setup').click();await go(30)});await p.screenshot({path:`/tmp/m${w}${h}.png`});f.push(`/tmp/m${w}${h}.png`);
 if(h===750)console.log(await p.evaluate(async()=>{const $=i=>document.getElementById(i),dn=i=>$(i).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true}));const o=[];dn('sound');o.push(game.opts.sound);await go(30);dn('hint');await go(30);o.push($('panel').open,game.menu.x);return JSON.stringify(o)}));await b.close()}
console.log(f.join(' '))})()
