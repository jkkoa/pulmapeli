// Plays the chapters through the real buttons: portals, dots, all 60 puzzles, help when stuck, the ending, and what is kept.
// node chapters.js            everything;  node chapters.js 2   only plays chapter 2;  node chapters.js keep   only the rest
const {open}=require('./film.js');let bad=0;const ok=(name,x,info='')=>{if(!x)bad++;console.log(x?'ok  ':'BAD ',name,info)};
const init=()=>{window.$$=i=>document.getElementById(i);window.dn=(i,id=1)=>{const e=$$(i);if(e.hidden)return false;e.dispatchEvent(new PointerEvent('pointerdown',{cancelable:true,bubbles:true,pointerId:id}));return true};window.up=(id=1)=>dispatchEvent(new PointerEvent('pointerup',{pointerId:id}));
  window.kept=()=>JSON.parse(localStorage.getItem('neon2-session'));window.hold=async i=>{dn(i);await go(62);up();await go(25)};
  window.until=async(f,n=900)=>{for(let i=0;i<n;i++){if(f())return true;await go(1)}return false};
  window.free=()=>until(()=>game.won||!game.busy);window.athome=()=>until(()=>game.home.on&&game.busy===3);
  window.solve=async()=>{await free();const L=game.L;for(const m of L.path){dn('k'+m);await go(1);await free()}return game.won};
  window.onward=async()=>{await until(()=>!$$('next').hidden);const L=game.L;dn('next');await until(()=>game.L!==L);await until(()=>game.home.on?game.busy===3:!game.busy)};
  window.wrong=async()=>{const L=game.L,c=L.code(game.at),o=[0,1,2,3].filter(m=>L.move(c,m)!==c&&L.left[L.move(c,m)]>0).sort((a,b)=>L.left[L.move(c,b)]-L.left[L.move(c,a)]);game.hit(o[0]);await go(1);await free()};
  window.enter=async(c,n)=>{await athome();if(game.home.pick>=0){dn('home');await athome()}dn('p'+c);await athome();dn(n?'d'+(n-1):'go');return until(()=>game.L&&!game.busy)};
  window.lit=c=>game.book[c].done.join('')};
(async()=>{const only=process.argv[2],{b,p}=await open(1080,750),run=(f,a)=>p.evaluate(f,a),again=async()=>{await p.reload();await p.evaluate(init);await p.evaluate(()=>go(120))};await p.evaluate(init);await run(()=>go(120));let r;
for(let c=0;c<4;c++)if(only!=='keep'&&(!only||+only===c+1)){
  r=await run(async c=>{const o=[];await enter(c);for(let n=1;n<=15;n++){if(game.ch!==c||game.num!==n||game.L.level!==n)o.push(['where',n,game.num]);if(!await solve())o.push(['unsolved',n]);await onward()}
    const party=game.home.party,pick=game.home.pick;await until(()=>game.home.pick<0,1500);return {o,party,pick,lit:lit(c),on:game.home.on,busy:game.busy}},c);
  ok('chapter '+(c+1)+' from 1 to 15, then the ending',!r.o.length&&r.party&&r.pick===c&&r.lit==='1'.repeat(15)&&r.on&&r.busy===3,JSON.stringify(r));
}
if(!only||only==='keep'){
  await run(()=>localStorage.clear());await again();
  r=await run(async()=>{await enter(1,7);const L=game.L;let n=0;while(game.L===L&&n++<200)await wrong();await free();const a=[game.L.mode,game.L.level,game.num,game.L.g.gate.size,kept().mode];await solve();await onward();return {a,n,b:[game.L.mode,game.num],lit:lit(1)}});
  ok('stuck: an easier gate puzzle, then on to the next; the dot stays open',r.a[0]==='full'&&r.a[2]===7&&r.a[3]===1&&r.b[0]==='c1'&&r.b[1]===8&&!r.lit.includes('1'),JSON.stringify(r));
  const spot=()=>run(()=>[game.ch,game.num,game.at.join(),game.trail.length,game.home.on].join('|'));
  await run(async()=>{await wrong();await wrong()});let a=await spot();await again();let b2=await spot();ok('a reload in the middle of a puzzle keeps the place',a===b2&&a.split('|')[3]==='2',a+' '+b2);
  r=await run(async()=>{dn('home');await athome();const pick=game.home.pick;await enter(3);const other=[game.ch,game.num];dn('home');await athome();return {pick,other}});
  ok('home, then another chapter',r.pick===-1&&r.other.join()==='3,1',JSON.stringify(r));
  r=await run(async()=>{await enter(1);return [game.ch,game.num]});ok('go carries on where that chapter was left',r.join()==='1,8',r);
  await run(async()=>{await wrong();dn('home');await athome()});await again();r=await run(async()=>{await athome();await enter(1);return [game.num,game.trail.length]});ok('a half-solved puzzle waits behind the portal, also after a reload',r.join()==='8,1',r);
  r=await run(async()=>{dn('home');await athome();await enter(0,15);await solve();await onward();const s=[game.home.pick,!!game.home.party,$$('go').hidden,lit(0)];dn('go');await until(()=>game.L&&!game.busy);return {s,n:[game.ch,game.num]}});
  ok('the last puzzle with open dots: back to the portal, go leads to the first open one',r.s[0]===0&&!r.s[1]&&!r.s[2]&&r.n.join()==='0,1',JSON.stringify(r));
  r=await run(async()=>{await solve();await go(200);return [game.num,kept().num,kept().book[0].done[0]]});await again();b2=await spot();ok('a reload after a win goes on to the next puzzle',r[1]===2&&r[2]===1&&b2.startsWith('0|2|'),r+' '+b2);
  r=await run(async()=>{await solve();await until(()=>!$$('next').hidden);dn('home');await athome();return [lit(0).slice(0,3),game.book[0].at]});ok('home right after a win counts the win',r[0]==='110'&&r[1]===3,r);
  r=await run(async()=>{await enter(2,4);dn('setup');await go(6);up();await go(12);const a=$$('panel').open;await hold('setup');const b=$$('panel').open;await hold('bye');await go(700);const asleep=$$('k0').hidden&&$$('home').hidden;$$('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:500,clientY:300,bubbles:true}));await until(()=>game.L&&!game.busy);return {a,b,asleep,n:[game.ch,game.num]}});
  ok('setup needs a hold; goodbye and waking keep the puzzle',!r.a&&r.b&&r.asleep&&r.n.join()==='2,4',JSON.stringify(r));
  r=await run(async()=>{dn('home');await athome();await hold('setup');const o=$$('panel').open;await hold('bye');await go(700);$$('game').dispatchEvent(new PointerEvent('pointerdown',{clientX:500,clientY:300,bubbles:true}));await go(60);const w=await athome();return {o,w,x:game.home.x,p:$$('p0').hidden}});ok('goodbye and waking at the portals',r.o&&r.w&&r.x===1&&!r.p,JSON.stringify(r));
  r=await run(async()=>{await enter(0,3);await hold('setup');await hold('fresh');const h=await athome();return {h,l:[0,1,2,3].map(lit).join('').includes('1'),k:kept().spot}});ok('New pair clears every dot',r.h&&!r.l&&!r.k,JSON.stringify(r));
  for(const junk of['{"v":3,"ch":9,"num":99,"mode":"c9","book":[1,2]}','{"v":3,"ch":1,"num":3,"mode":"full","level":"x","book":[],"spot":{"ch":0}}','{"v":2,"level":40}','nonsense']){await run(j=>localStorage.setItem('neon2-session',j),junk);
    await p.addInitScript(()=>0);await p.evaluate(j=>{const s=Storage.prototype.setItem;window.addEventListener('pagehide',()=>s.call(localStorage,'neon2-session',j))},junk);await again();r=await run(async()=>[await athome(),game.home.on]);ok('garbage in storage: '+junk.slice(0,30),r[1],r)}
  r=await run(()=>Object.keys(localStorage).map(k=>k+'='+localStorage.getItem(k)).join(' '));console.log('all that is kept:',r.slice(0,300));
}
console.log('bad',bad);await b.close()})()
