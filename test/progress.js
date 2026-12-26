// What a pair keeps and what a child can't undo by accident: holds in Setup, help when stuck, the puzzle number, reloads, Next, speed.
const {open}=require('./film.js');const fs=require('fs');
const E=new Function(fs.readFileSync(__dirname+'/../engine.js','utf8')+';return {spec,easier,follow,makeLevel}')();let bad=0;
const ok=(name,x,info='')=>{if(!x)bad++;console.log(x?'ok  ':'BAD ',name,info)};
for(let l=1;l<=200;l++){const e=E.easier(l,'full'),a=E.spec(l),b=E.spec(e);if(l>1&&!(e<l)||b.kinds.length>a.kinds.length||b.ease<Math.min(.9,a.ease+.08))ok('easier '+l,false,e)}
ok('no skipping from 26',E.follow(24,'full',4,4,0)===26&&E.follow(25,'full',4,4,0)===26&&E.follow(30,'full',4,4,0)===31);
(async()=>{const{b,p}=await open(1080,750);
await p.evaluate(()=>{window.$$=i=>document.getElementById(i);window.dn=(i,id=1)=>$$(i).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true,pointerId:id}));window.up=(id=1)=>dispatchEvent(new PointerEvent('pointerup',{pointerId:id}));
 window.kept=()=>JSON.parse(localStorage.getItem('neon2-session'));window.tap=async i=>{dn(i);await go(6);up();await go(12)};window.hold=async i=>{dn(i);await go(62);up();await go(25)};
 window.idle=async()=>{for(let i=0;i<600&&(game.busy&&!game.won);i++)await go(1)};window.solve=async()=>{while(!game.won){const c=game.L.code(game.at),m=[0,1,2,3].find(m=>game.L.left[game.L.move(c,m)]===game.L.left[c]-1);game.hit(m);await idle()}};
 window.wrong=async()=>{const L=game.L,c=L.code(game.at),o=[0,1,2,3].filter(m=>L.move(c,m)!==c&&L.left[L.move(c,m)]>0).sort((a,b)=>L.left[L.move(c,b)]-L.left[L.move(c,a)]);game.hit(o[0]);await go(1);await idle()};
 window.sides=()=>parseFloat($$('k0').style.left)>500?1:0});
const run=(f,a)=>p.evaluate(f,a);
let r=await run(async()=>{game.load(20);await go(200);await tap('setup');const a=$$('panel').open;await hold('setup');const b=$$('panel').open;await tap('fresh');const c=[game.L.level,$$('panel').open];await tap('bye');await go(60);const d=$$('panel').open;await hold('fresh');await go(200);return {a,b,c,d,e:[game.L.level,$$('panel').open]}});
ok('Setup, New pair and Goodbye need a hold',!r.a&&r.b&&r.c[0]===20&&r.c[1]&&r.d&&r.e[0]===1&&!r.e[1],JSON.stringify(r));
r=await run(async()=>{game.num=12;game.load(15);await go(250);const L=game.L;let n=0;while(game.L===L&&n<200){for(let i=0;i<5&&game.L===L;i++){await wrong();n++}if(game.L===L){await tap('again');await idle()}}await go(260);await idle();return {n,limit:L.limit,level:game.L.level,num:kept().num}});
ok('starting over again and again brings an easier puzzle, number stays',r.level<15&&r.n<=3*r.limit+6&&r.num===12,JSON.stringify(r));
r=await run(async()=>{game.load(37);await go(250);const L=game.L;let n=0;while(game.L===L&&n++<200)await wrong();await go(260);await idle();return {n,level:game.L.level,kinds:game.L.kinds,num:kept().num}});
ok('running out three times: easier, two aliens, number stays',r.level<37&&r.kinds.length===2&&r.num===12,JSON.stringify(r));
r=await run(async()=>{game.load(12);await go(250);await solve();const s=[];let at=0;for(let i=0;i<200&&!at;i++){const t=game.L.level;$$('next').click();dn('next');if(game.busy===2)at=i;await go(1)}await go(330);await idle();return {frames:at,level:game.L.level,num:kept().num}});
ok('Next waits for the big landing',r.frames>60&&r.frames<130&&r.num===13,JSON.stringify(r));
const snap=()=>run(()=>({level:game.L.level,at:game.at.join(),left:game.L.limit-game.trail.length,num:kept().num,runs:kept().runs,side:sides()}));
await run(async()=>{game.load(16);await go(250);for(let i=0;i<11;i++)await wrong();await go(200);await idle()});
const init=await p.evaluate(()=>['$$','dn','up','kept','tap','hold','idle','solve','wrong','sides'].map(k=>`window['${k}']=${window[k]}`).join(';\n'));
const before=await snap();await p.reload();await p.evaluate(init);await run(()=>go(250));const after=await snap();ok('a reload keeps everything',JSON.stringify(before)===JSON.stringify(after),JSON.stringify([before,after]));
r=await run(async()=>{const a=[game.at.join(),game.trail.length];await tap('undo');await idle();return [a[1],game.trail.length]});ok('undo still works after a reload',r[1]===r[0]-1,r);
const b4=await snap();r=await run(async()=>{$$('setup').click();await go(20);await hold('bye');await go(700);const s=$$('k0').hidden;$$('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:500,clientY:300,bubbles:true}));await go(330);await idle();return s});const af=await snap();ok('goodbye and waking keep everything',r&&JSON.stringify(b4)===JSON.stringify(af),JSON.stringify([b4,af]));
r=await run(async()=>{const n=kept().num;await solve();await go(130);const k=kept();return {n,k:[k.num,k.level]}});await p.reload();await p.evaluate(init);await run(()=>go(250));const s2=await snap();ok('a reload after a win goes on to the next puzzle',s2.num===r.n+1&&s2.level===r.k[1],JSON.stringify([r,s2]));
r=await run(async()=>{const a=sides();$$('setup').click();await go(20);dn('more');up();await new Promise(r=>setTimeout(r,350));await go(250);const b=sides();dn('more');up();await hold('bye');await new Promise(r=>setTimeout(r,350));await go(700);return {a,b,open:$$('panel').open,asleep:$$('k0').hidden}});ok('level arrows keep the sides; an arrow right before goodbye is harmless',r.a===r.b&&r.asleep,JSON.stringify(r));
r=await run(async()=>{localStorage.setItem('neon2-session','{"v":2,"mode":"full","level":"x","num":-3,"seen":7,"trail":[[99]],"at":5}')});await p.reload();await p.evaluate(init);await run(()=>go(250));r=await run(()=>[game.L.level,game.busy]);ok('garbage in storage',r[0]===1&&!r[1],r);
for(const fps of[60,20,12]){r=await run(async fps=>{game.load(10);await go(250);const m=[...game.L.path][0];game.hit(m);let n=0;while(game.busy&&n<200){await tick(1000/fps);n++}return Math.round(n*1000/fps)},fps);ok('one move at '+fps+' pictures a second',r<800,r+' ms')}
console.log('bad',bad);await b.close()})()
