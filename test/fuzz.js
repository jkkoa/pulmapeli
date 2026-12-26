const {open}=require('./film.js');(async()=>{const seed=+process.argv[2];const{b,p}=await open(...(seed%2?[1080,810]:[810,1080]));
console.log(seed,await p.evaluate(async seed=>{let s=seed*7919;const R=n=>{s=(s*16807)%2147483647;return s%n};const dn=id=>{const e=document.getElementById(id);if(!e.hidden)e.dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true}))};
 let bad=[],n=0,wins=0;const t0=Date.now();
 while(Date.now()-t0<45000){for(let i=0;i<14;i++){const a=R(24);n++;if(a<12)dn('k'+R(4));else if(a<14){dn('k'+R(2));dn('k'+(2+R(2)))}else if(a<16)dn('undo');else if(a<17)dn('again');else if(a<19)dn('next');else if(a<21)document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:R(1080),clientY:R(800),bubbles:true}));else if(a===21&&!R(4))game.load(1+R(180));else if(a===22&&!R(6))dispatchEvent(new Event('resize'));
   else if(game.L.left&&!game.busy){const c=game.L.code(game.at);const m=[0,1,2,3].find(m=>game.L.left[game.L.move(c,m)]===game.L.left[c]-1);if(m>=0)dn('k'+m)}await go(1+R(26))}
  let w=0;while((game.busy&&!game.won)&&w<600){await go(1);w++}if(w>=600)bad.push('stuck '+game.L.level);await go(game.won?170:30);if(game.won){wins++;if(R(2)){dn('next');await go(260);if(game.busy||game.won)bad.push('next stuck')}continue}
  game.A.forEach((a,i)=>{const n=game.L.n,c=game.at[i];if(Math.hypot(a.u-(c%n+.5),a.v-(Math.floor(c/n)+.5))>.01||a.z>8.5||Math.abs(a.scale-1)>.01)bad.push(['pos',game.L.level,i,a.u,a.v,a.z,c])});
  for(const o of game.T)if(o.type==='pad'){const c=game.at.some((q,i)=>q===o.c&&game.L.kinds[i]===o.k);if(c!==o.was)bad.push('pad')}}
 return JSON.stringify({n,wins,bad:bad.slice(0,6)})},seed));await b.close()})()
