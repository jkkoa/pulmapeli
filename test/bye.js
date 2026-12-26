const {open}=require('./film.js');(async()=>{const{b,p}=await open();const l=+process.argv[2];await p.evaluate(async l=>{game.load(l);await go(180);document.getElementById('bye').click()},l);const f=[];
const n=+process.argv[3]||30;for(let i=0;i<n;i++){await p.evaluate(()=>go(12));const q=`/tmp/bye-${i}.jpg`;await p.screenshot({path:q,type:'jpeg'});f.push(q)}
await p.evaluate(()=>go(120));await p.evaluate(()=>document.getElementById('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:500,clientY:300,bubbles:true})));
for(let i=0;i<6;i++){await p.evaluate(()=>go(16));const q=`/tmp/bye-w${i}.jpg`;await p.screenshot({path:q,type:'jpeg'});f.push(q)}
await p.evaluate(()=>go(120));console.log(f.join(' '));console.log(await p.evaluate(()=>[game.L.level,game.busy,document.getElementById('k0').hidden]));await b.close()})()
