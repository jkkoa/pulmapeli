const {open}=require('./film.js');(async()=>{const{b,p}=await open();
const ev=`window.dn=id=>document.getElementById(id).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true}))`;await p.evaluate(ev);
const both=async(lv,a,c,gap)=>p.evaluate(async([lv,a,c,gap])=>{game.load(lv);await go(200);dn('k'+a);await go(gap);dn('k'+c);await go(200);return game.trail.length},[lv,a,c,gap]);
console.log('two children together (want 2)',await both(8,0,1,1),await both(8,2,3,3),'level15',await both(15,0,1,3));
console.log('same child mash 10x100ms',await p.evaluate(async()=>{game.load(8);await go(200);for(let i=0;i<10;i++){dn('k'+(i%2?0:2));await go(6)}await go(60);return game.trail.length}));
console.log('early next',await p.evaluate(async()=>{game.load(59);await go(200);const n=game.L.level;for(const k of game.L.path){dn('k'+k);while(game.busy&&!game.won)await go(1)}let f=0;const L=game.L;while(game.L===L&&f<400){dn('next');await go(1);f++}const t=f;while(game.busy)await go(1),f++;return [n,game.L.level,'leave ms',t*16.7|0,'playable ms',f*16.7|0]}));
console.log('press in arrival',await p.evaluate(async()=>{game.load(1);await go(45);dn('k1');await go(80);return game.trail.length}));
console.log('mode switches',await p.evaluate(async()=>{for(let t=50;t<80;t+=2){game.load(83);await go(t);game.load(82);await go(5)}for(let i=0;i<8;i++){game.load(85);await go(130);dn('k3');await go(8+i*3);game.load(1);await go(30)}await go(200);return game.busy}));
console.log('drag/tap board',await p.evaluate(async()=>{game.load(112);await go(200);for(let y=100;y<660;y+=40)for(let x=100;x<1000;x+=60){document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true}));await go(1)}await go(100);return [game.busy,game.trail.length]}));
await b.close()})()
