// Looks for puzzles around an idea. Everything found passes the hard checks (solvable, no dead ends, needs both players, special squares needed).
//   node lab/explore.js "A.. .#a ..." 2          changes up to 2 squares of a map
//   node lab/explore.js 4 "AAaa###+"             scatters these signs over an empty 4x4 board
// Filters, in any order: moves=3-4 plan2=.7-.9 plan1=0-.6 greedy=0-.4 still=1 away=1 ways=1-3 idle=0-0 ; also show=12 ms=8000 keep="A.. ... ..?" (only ? squares may change) seed=3
const {judge,report,shapeOf,E}=require('./judge.js');
const args=process.argv.slice(2),opt={show:'12',ms:'8000',seed:'1'},pos=[];for(const a of args){const m=/^(\w+)=(.*)$/s.exec(a);m?opt[m[1]]=m[2]:pos.push(a)}
const range=k=>{if(!opt[k])return null;const[a,b]=opt[k].split('-').map(Number);return [a,b===undefined?(k==='still'||k==='away'?99:a):b]},ok=(k,x)=>{const r=range(k);return !r||(x>=r[0]&&x<=r[1])};
let s=(+opt.seed*7919)%2147483647||1;const R=n=>{s=(s*16807)%2147483647;return s%n};
const recipe=/^\d$/.test(pos[0]),t0=Date.now(),found=new Map(),tried=new Set();let n=0;
const keep=opt.keep?.trim().split(/\s+/).join('');
while(Date.now()-t0<+opt.ms){
  let c,N;
  if(recipe){N=+pos[0];c=Array(N*N).fill('.');for(const x of pos[1]){let i;do i=R(N*N);while(c[i]!=='.');c[i]=x}}
  else{const r=pos[0].trim().split(/\s+/);N=r.length;c=[...r.join('')];const free=c.map((_,i)=>i).filter(i=>!keep||keep[i]==='?');for(let k=1+R(+(pos[1]||1));k>0;k--){const i=free[R(free.length)],j=free[R(free.length)];if(R(3))[c[i],c[j]]=[c[j],c[i]];else if(c[i]==='.'||c[i]==='#')c[i]=c[i]==='#'?'.':'#'}}
  const map=Array.from({length:N},(_,y)=>c.slice(y*N,y*N+N).join('')).join(' ');if(tried.has(map)){if(tried.size>5e4||++n>2e5)break;continue}tried.add(map);
  const shape=shapeOf(map);if(found.has(shape))continue;
  const p=E.fromMap(map);if(p.shortest<2||!ok('moves',p.shortest))continue;
  let j=judge(map,60);if(j.bad.length||!ok('still',j.still)||!ok('away',j.away)||!ok('ways',j.ways)||!ok('idle',j.idle.length)||!ok('greedy',j.greedy))continue;
  j=judge(map);if(ok('plan2',j.plan2)&&ok('plan1',j.plan1))found.set(shape,j);
}
const l=[...found.values()].sort((a,b)=>a.idle.length-b.idle.length||a.ways-b.ways);
console.log(`${tried.size} boards tried, ${l.length} fit\n`);for(const j of l.slice(0,+opt.show))console.log(report(j)+'\n');
