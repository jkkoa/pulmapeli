// real time, no stepped clock: frame times with a phone-class slowdown, touch taps on real buttons
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:1080,height:810},deviceScaleFactor:2,hasTouch:true}),p=await c.newPage();let err=0;p.on('pageerror',e=>{err++;console.log(e.message)});
await p.goto('file://'+__dirname+'/../index.html');await p.evaluate(()=>{document.getElementById('sound').checked=true;game.load(13)});await p.waitForTimeout(2500);
await p.evaluate(()=>{window.fr=[];let l=performance.now();const f=t=>{fr.push(t-l);l=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
for(const k of await p.evaluate(()=>[...game.L.path])){await p.touchscreen.tap(...await p.evaluate(k=>{const r=document.getElementById('k'+k).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},k));await p.waitForTimeout(700)}
await p.waitForTimeout(1500);const won=await p.evaluate(()=>game.won);await p.touchscreen.tap(540,710);await p.waitForTimeout(2600);
console.log('won',won,'then level',await p.evaluate(()=>[game.L.level,game.busy]),'errors',err,await p.evaluate(()=>{const f=fr.slice(3).sort((a,b)=>a-b);return {n:f.length,median:f[f.length>>1],p95:f[f.length*.95|0],max:f[f.length-1]}}));await b.close()})()
