// Help when stuck, the puzzle number, Next, undo, speed. What is kept between visits: see chapters.js.
const {open}=require('./film.js');
let bad=0;
const ok=(name,x,info='')=>{if(!x)bad++;console.log(x?'ok  ':'BAD ',name,info)};
(async()=>{const{b,p}=await open(1080,750);
await p.evaluate(()=>{window.$$=i=>document.getElementById(i);window.dn=(i,id=1)=>$$(i).dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true,pointerId:id}));window.up=(id=1)=>dispatchEvent(new PointerEvent('pointerup',{pointerId:id}));
 window.kept=()=>JSON.parse(localStorage.getItem('neon2-session'));window.tap=async i=>{dn(i);await go(6);up();await go(12)};window.hold=async i=>{dn(i);await go(62);up();await go(25)};
 window.idle=async()=>{for(let i=0;i<600&&(game.busy&&!game.won);i++)await go(1)};window.solve=async()=>{while(!game.won){const c=game.L.code(game.at),m=[0,1,2,3].find(m=>game.L.left[game.L.move(c,m)]===game.L.left[c]-1);game.hit(m);await idle()}};
 window.wrong=async()=>{const L=game.L,c=L.code(game.at),o=[0,1,2,3].filter(m=>L.move(c,m)!==c&&L.left[L.move(c,m)]>0).sort((a,b)=>L.left[L.move(c,b)]-L.left[L.move(c,a)]);game.hit(o[0]);await go(1);await idle()};
 window.sides=()=>parseFloat($$('k0').style.left)>500?1:0});
const run=(f,a)=>p.evaluate(f,a);
let r=await run(async()=>{game.start(1,8);await go(250);const L=game.L;let n=0;while(game.L===L&&n<200){for(let i=0;i<5&&game.L===L;i++){await wrong();n++}if(game.L===L){await tap('again');await idle()}}await go(260);await idle();return {n,limit:L.limit,mode:game.L.mode,level:game.L.level,num:kept().num}});
ok('starting over again and again brings an easier puzzle, number stays',r.mode==='full'&&r.n<=3*r.limit+6&&r.num===8,JSON.stringify(r));
r=await run(async()=>{game.start(3,14);await go(250);const L=game.L;let n=0;while(game.L===L&&n++<200)await wrong();await go(260);await idle();return {n,kinds:game.L.kinds,num:kept().num}});
ok('running out three times: easier, two aliens, number stays',r.kinds.length===2&&r.num===14,JSON.stringify(r));
r=await run(async()=>{game.start(1,3);await go(250);await solve();let at=0;for(let i=0;i<200&&!at;i++){$$('next').click();dn('next');if(game.busy===2)at=i;await go(1)}await go(330);await idle();return {frames:at,num:kept().num}});
ok('Next waits for the big landing',r.frames>60&&r.frames<130&&r.num===4,JSON.stringify(r));
r=await run(async()=>{game.start(2,6);await go(250);await wrong();await wrong();const a=game.trail.length;await tap('undo');await idle();return [a,game.trail.length]});ok('undo',r[1]===r[0]-1,r);
for(const fps of[60,20,12]){r=await run(async fps=>{game.setMode('full');game.load(10);await go(250);const m=[...game.L.path][0];game.hit(m);let n=0;while(game.busy&&n<200){await tick(1000/fps);n++}return Math.round(n*1000/fps)},fps);ok('one move at '+fps+' pictures a second',r<800,r+' ms')}
console.log('bad',bad);await b.close()})()
