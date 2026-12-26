// full playthrough at normal speed-independent stepping, through the real DOM buttons
const {open}=require('./film.js');(async()=>{const{b,p}=await open();let bad=0;
for(const mode of process.argv.slice(2))for(const l of[1,9,13,18,22,34,36,52,54,60,90]){
 const r=await p.evaluate(async([mode,l])=>{document.getElementById('mode').value=mode;document.getElementById('mode').onchange({target:document.getElementById('mode')});await go(5);game.load(l);
  for(let i=0;i<200&&game.busy;i++)await go(1);const path=[...game.L.path];for(const k of path){document.getElementById('k'+k).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true}));for(let i=0;i<250&&game.busy&&!game.won;i++)await go(1)}
  await go(150);const won=game.won,btn=!document.getElementById('next').hidden;document.getElementById('next').click();for(let i=0;i<330;i++)await go(1);return [won,btn,game.L.level,game.busy]},[mode,l]);
 if(!r[0]||!r[1]||r[3]){bad++;console.log('BAD',mode,l,r)}}
console.log('bad',bad);await b.close()})()
