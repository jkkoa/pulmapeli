// Pictures of the portal screen: node home.js [w h]
const {open}=require('./film.js');(async()=>{const[w,h]=process.argv.slice(2).map(Number);const{b,p}=await open(w||1080,h||750);const f=[],shot=async n=>{const q=`/tmp/home-${w||1080}-${n}.png`;await p.screenshot({path:q});f.push(q)};
await p.evaluate(()=>{game.book[2].done.fill(1);return go(120)});await shot('all');
await p.evaluate(async()=>{for(const i of[0,1,2,3,4])game.book[0].done[i]=1;game.book[2].done.fill(1);game.book[0].at=6;document.getElementById('p0').click();await go(60)});await shot('open');
await p.evaluate(async()=>{document.getElementById('go').click();await go(45)});await shot('dive');await p.evaluate(()=>go(25));await shot('arrive');await p.evaluate(()=>go(120));await shot('play');
console.log(f.join(' '),await p.evaluate(()=>JSON.stringify([game.ch,game.num,game.busy,localStorage.getItem('neon2-session')])));await b.close()})()
