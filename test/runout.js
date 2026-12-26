const {open}=require('./film.js');(async()=>{const{b,p}=await open();const L=+process.argv[2];
await p.evaluate(async l=>{await go(130);game.load(l);await go(130)},L);
// burn energy until one move left, avoiding a win
for(let i=0;i<60;i++){const left=await p.evaluate(()=>game.L.limit-game.trail.length);if(left<=1)break;
 await p.evaluate(async()=>{const l=game.L,c=l.code(game.at);const m=[0,1,2,3].filter(m=>l.move(c,m)!==c&&l.left[l.move(c,m)]>0).sort((a,b)=>l.left[l.move(c,b)]-l.left[l.move(c,a)])[0];game.hit(m);for(let i=0;i<150&&game.busy;i++)await go(1)})}
await p.evaluate(()=>{const l=game.L,c=l.code(game.at);const m=[0,1,2,3].filter(m=>l.move(c,m)!==c&&l.left[l.move(c,m)]>0)[0];game.hit(m)});
const f=[];for(let i=0;i<36;i++){await p.evaluate(()=>go(4));const q=`/tmp/ro-${i}.jpg`;await p.screenshot({path:q,type:'jpeg'});f.push(q)}
console.log(f.join(' '),'\n',await p.evaluate(()=>JSON.stringify([game.trail.length,game.busy])));await b.close()})()
