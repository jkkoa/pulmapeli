const {E,chance,without}=require('./m.js');let bad=0,slow=0,r=[],av=0,ns=0;for(let l=1;l<=200;l++)for(let v=0;v<4;v++){const t=performance.now(),p=E.makeLevel(l,'full',v),d=performance.now()-t;slow=Math.max(slow,d);let a=p.start;for(const k of p.path)a=p.stages(a,k).pop();if(p.left[p.code(a)]!==0)bad++;const w=without(p);if(w!==null){ns++;if(w<=p.limit)av++}if(!v)r.push({l,gr:chance(p,'greedy'),rnd:chance(p,'random')})}
console.log('unsolved',bad,'slowest ms',slow|0,'special',ns,'avoidable',av);
for(const[a,b]of[[1,8],[9,17],[18,25],[26,35],[36,49],[50,100],[101,200]]){const q=r.filter(x=>x.l>=a&&x.l<=b);const f=k=>(q.reduce((t,x)=>t+x[k],0)/q.length*100|0)+'%';console.log(a,b,'random',f('rnd'),'greedy',f('gr'))}
console.log('greedy>70%',r.filter(x=>x.gr>.7).map(x=>x.l).join(' '));
for(const m of['slide','warp','gate','mirror','one']){let t0=performance.now(),mx=0;for(let l=1;l<=40;l++){const t=performance.now();E.makeLevel(l,m);mx=Math.max(mx,performance.now()-t)}console.log(m,'max ms',mx|0)}
let t0=performance.now(),mx=0;for(let l=201;l<=208;l++){const t=performance.now();E.makeLevel(l);mx=Math.max(mx,performance.now()-t)}console.log('live 201+ max ms',mx|0)
