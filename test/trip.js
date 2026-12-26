// node trip.js name style(0-4) fromLevel toLevel count every : films from the tap on Next
const {open}=require('./film.js');(async()=>{const[,,name,st,l,to,count,every]=process.argv;const{b,p}=await open();
await p.evaluate(async([l,st])=>{document.getElementById('follow').checked=false;game.load(+l);await go(200);game.num=1+(+st);const L=game.L;for(const k of L.path){game.hit(k);for(let i=0;i<300&&game.busy&&!game.won;i++)await go(1)}await go(170);document.getElementById('next').click()},[l,st]);
const f=[];for(let i=0;i<+count;i++){await p.evaluate(e=>go(e),+every);const q=`/tmp/${name}-${i}.jpg`;await p.screenshot({path:q,type:'jpeg',quality:85});f.push(q)}
let n=0;while(await p.evaluate(()=>game.busy)&&n<300){await p.evaluate(()=>go(1));n++}console.log(f.join(' '),'\n',await p.evaluate(()=>[game.L.level,game.busy,...game.A.map(a=>[a.u,a.v,a.z,a.free,a.bubble,a.scale,a.turn].join())].join(' | ')),n);await b.close()})()
