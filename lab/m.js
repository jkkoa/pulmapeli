const fs=require('fs');const src=fs.readFileSync(process.argv[2]||'../engine.js','utf8');
const E=new Function('module',src+';return {makeLevel,follow,spec,easier,pairings,play,NONE}')({});
// exact chance that a player wins within the limit. how: random = any key that moves something; greedy = always a key that brings the aliens closest, never plans
function chance(p,how){const size=p.size,h=new Map(),pairs=E.pairings(p.kinds,true);const H=u=>{let x=h.get(u);if(x===undefined){const a=p.cells(u);x=Math.min(...pairs.map(o=>a.reduce((t,c,i)=>t+p.solo[o[i]][c],0)));h.set(u,x)}return x};
 let cur=new Map([[p.code(p.start),1]]),win=0;const memo=new Map();
 const opts=u=>{let o=memo.get(u);if(!o){o=[0,1,2,3].map(m=>p.move(u,m)).filter(v=>v!==u);if(how==='greedy'){const b=Math.min(...o.map(H));o=o.map(v=>[v,H(v)===b?.85:0]);const n=o.filter(x=>x[1]).length;o=o.map(([v,w])=>[v,(w?w/n:0)+.15/o.length])}else o=o.map(v=>[v,1/o.length]);memo.set(u,o)}return o};
 for(let i=0;i<p.limit;i++){const nx=new Map();for(const[u,w]of cur)for(const[v,q]of opts(u)){if(p.left[v]===0)win+=w*q;else nx.set(v,(nx.get(v)||0)+w*q)}cur=nx}return win}
// fewest presses when no alien ever sets off a special square
function without(p){const g=p.g,sp=new Set([...g.slide,...g.warp,...g.gate]);if(!sp.size)return null;const d=new Map([[p.code(p.start),0]]),q=[p.code(p.start)];for(const u of q){if(p.left[u]===0)return d.get(u);const a=p.cells(u);for(let m=0;m<4;m++){const st=p.stages(a,m);if(st.some((s,k)=>s.some((c,i)=>c!==(k?st[k-1]:a)[i]&&sp.has(c))))continue;const v=p.code(st[st.length-1]);if(!d.has(v)){d.set(v,d.get(u)+1);q.push(v)}}}return Infinity}
module.exports={E,chance,without};
if(require.main===module){const r=[];for(let l=1;l<=150;l++){const p=E.makeLevel(l);r.push({l,n:p.n,s:p.shortest,lim:p.limit,rnd:chance(p,'random'),gr:chance(p,'greedy'),wo:without(p),tw:!!(p.g.slide.size||p.g.warp.length||p.g.gate.size)})}
const av=(a,f)=>(a.reduce((t,x)=>t+f(x),0)/a.length*100).toFixed(0)+'%';
for(const[a,b]of[[1,20],[21,36],[37,52],[53,82],[83,98],[99,110],[111,150]]){const q=r.filter(x=>x.l>=a&&x.l<=b),t=q.filter(x=>x.tw);console.log(a+'-'+b,'random wins',av(q,x=>x.rnd),'greedy wins',av(q,x=>x.gr),'| special puzzles',t.length,'solvable without it in the limit',t.filter(x=>x.wo<=x.lim).length)}
const t=r.filter(x=>x.tw);console.log('all special',t.length,'avoidable',t.filter(x=>x.wo<=x.lim).length,'avg greedy',av(r,x=>x.gr),'greedy>70%:',r.filter(x=>x.gr>.7).length)}
