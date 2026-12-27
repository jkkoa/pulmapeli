// Judges designed puzzles. Usage: node lab/judge.js maps.txt        one puzzle per line: map | optional note
//                                 node lab/judge.js --show "A.. .#a ..."   one puzzle, with its shortest solution drawn press by press
const fs=require('fs'),E=new Function(fs.readFileSync(__dirname+'/../engine.js','utf8')+';return {fromMap,play,explore,pairings,limitFor,shortestWithout,unplanned,solo,NONE}')();
const KEYS='RDLU';
let S=1;const R=()=>{S=(S*16807)%2147483647;return S/2147483647};
// A pretend child: looks a few presses ahead, prefers whatever brings the aliens closer, dislikes going round in circles, sometimes slips.
function child(p,ahead,slip){
  const H=p.far,M=p.memo??=new Map(),best=(u,d)=>{if(p.left[u]===0)return -5-d;if(!d)return H(u);const k=u*8+d;let b=M.get(k);if(b!==undefined)return b;b=H(u)+.3;for(let m=0;m<4;m++){const v=p.move(u,m);if(v!==u)b=Math.min(b,best(v,d-1))}M.set(k,b);return b};
  let u=p.code(p.start);const seen={};
  for(let i=0;i<p.limit;i++){seen[u]=(seen[u]||0)+1;const c=[0,1,2,3].filter(m=>p.move(u,m)!==u);let m=c[R()*c.length|0];
    if(R()>=slip){let b=1e9;for(const q of c){const v=p.move(u,q),s=best(v,ahead-1)+(seen[v]||0)*1.5+R()*.5;if(s<b){b=s;m=q}}}
    u=p.move(u,m);if(p.left[u]===0)return 1}
  return 0;
}
function mashing(p){let now=new Map([[p.code(p.start),1]]),win=0;for(let i=0;i<p.limit;i++){const next=new Map();for(const[u,w]of now){const v=[0,1,2,3].map(m=>p.move(u,m)).filter(v=>v!==u);for(const x of v)if(p.left[x]===0)win+=w/v.length;else next.set(x,(next.get(x)||0)+w/v.length)}now=next}return win}
// The same board turned and mirrored counts as the same puzzle.
function shapeOf(map){const r=map.trim().split(/\s+/),n=r.length,o=[];for(let k=0;k<8;k++)o.push(Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>{let a=k&1?n-1-x:x,b=k&2?n-1-y:y;if(k&4)[a,b]=[b,a];return r[b][a]}).join('')).join(' '));return o.sort()[0]}
function judge(map,runs=400){
  S=1;const p=E.fromMap(map),bad=[],g=p.g,K=p.kinds.length,start=p.code(p.start);
  if(p.shortest<0)return {map,bad:['cannot be solved']};
  p.map=map;p.limit=E.limitFor(p.shortest);
  {const f=p.move,memo=new Map();p.move=(u,m)=>{const k=u*4+m;let v=memo.get(k);if(v===undefined)memo.set(k,v=f(u,m));return v}}
  const lone={...g,gate:E.NONE},pairs=E.pairings(p.kinds,true),far=new Map();
  p.solo=p.goal.map(c=>E.solo(p.n,c,(c,m)=>E.play(lone,'c',[c],m).pop()[0]));
  p.far=u=>{let x=far.get(u);if(x===undefined){const a=p.cells(u);x=Math.min(...pairs.map(o=>a.reduce((t,c,i)=>{const d=p.solo[o[i]][c];return t+(d<0?99:d)},0)));far.set(u,x)}return x};
  const all=E.explore(p,[0,1,2,3]),dead=all.q.filter(u=>p.left[u]<0).length;if(dead)bad.push(dead+' dead ends');
  for(const[k,dirs]of[['left/right',[0,2]],['up/down',[1,3]]])if(E.explore(p,dirs).q.some(u=>p.left[u]===0))bad.push('the '+k+' player can solve it alone');
  const special=[['arrow',[...g.slide].map(c=>[c])],['spiral',g.warp.length?[g.warp]:[]],['gate',[...g.gate].map(c=>[c])]];
  for(const[k,sets]of special)for(const s of sets)if(E.shortestWithout(p,new Set(s),p.limit)<=p.limit)bad.push(k+' at '+s.map(c=>'row '+(1+(c/p.n|0))+' col '+(1+c%p.n)).join(' and ')+' can be avoided within the energy');
  // every shortest solution, up to a point
  const paths=[];(function walk(u,o){if(paths.length>=60)return;if(!p.left[u])return void paths.push(o);for(let m=0;m<4;m++){const v=p.move(u,m);if(p.left[v]===p.left[u]-1)walk(v,o+KEYS[m])}})(start,'');
  const facts=paths.map(o=>{let u=start,hold=0,back=0,on=0;for(const k of o){const v=p.move(u,KEYS.indexOf(k)),a=p.cells(u),b=p.cells(v);if(K>1&&a.some((c,i)=>c===b[i]))hold++;if(p.far(v)>=p.far(u))back++;u=v}return {o,hold,back,lr:[...o].filter(k=>'RL'.includes(k)).length}});
  const least=f=>Math.min(...facts.map(f));
  // a rock that changes neither the shortest solution nor who gets there is only decoration
  const idle=[],rows=map.trim().split(/\s+/);for(const c of g.walls){const q=E.fromMap(rows.map((r,y)=>[...r].map((s,x)=>y*p.n+x===c?'.':s).join('')).join(' '));if(q.shortest===p.shortest&&pathCount(q)<=paths.length)idle.push('row '+(1+(c/p.n|0))+' col '+(1+c%p.n))}
  // an arrow, spiral or gate that every shortest solution would also manage without: it may only be there to block a shortcut, so look at it
  const fake=[...g.slide,...(g.warp.length?[g.warp[0]]:[]),...g.gate].filter(c=>{const k=[...rows.join('')][c],q=E.fromMap(rows.map((r,y)=>[...r].map((s,x)=>k==='+'?(y*p.n+x===c?'.':s):k==='@'?(s==='@'?'.':s):s==='g'?'#':s==='p'?'.':s).join('')).join(' '));
    return paths.every(o=>{let at=q.start;for(const x of o)at=q.stages(at,KEYS.indexOf(x)).pop();return q.left[q.code(at)]===0})}).map(c=>'row '+(1+(c/p.n|0))+' col '+(1+c%p.n));
  let w2=0,w1=0;for(let i=0;i<runs;i++){w2+=child(p,2,.12);w1+=child(p,1,.2)}
  const first=[0,1,2,3].filter(m=>p.move(start,m)!==start),good=first.filter(m=>p.left[p.move(start,m)]===p.shortest-1);
  return {map,p,moves:p.shortest,limit:p.limit,ways:paths.length,path:p.path.map(m=>KEYS[m]).join(''),paths,lr:facts[0].lr,ud:p.shortest-facts[0].lr,still:least(f=>f.hold),away:least(f=>f.back),
    plan2:w2/runs,plan1:w1/runs,greedy:E.unplanned(p,pairs,p.limit),mash:mashing(p),idle,fake,start:good.length+'/'+first.length,states:all.q.length,bad,shape:shapeOf(map)};
}
function pathCount(p){let n=0;(function w(u){if(n>=60)return;if(!p.left[u])return void n++;for(let m=0;m<4;m++){const v=p.move(u,m);if(p.left[v]===p.left[u]-1)w(v)}})(p.code(p.start));return n}
const pc=x=>String(Math.round(x*100)).padStart(3)+'%';
const report=j=>j.p?`${j.map}\n   ${j.moves} moves (energy ${j.limit})  ${j.path}  ways ${j.ways}  L/R ${j.lr} U/D ${j.ud}  one-stands-still ${j.still}  no-closer ${j.away}  right first presses ${j.start}\n   wins at the first go: plans two ahead ${pc(j.plan2)}, one ahead ${pc(j.plan1)}, never plans ${pc(j.greedy)}, mashes ${pc(j.mash)}${j.idle.length?'\n   rocks that do nothing: '+j.idle.join('; '):''}${j.fake.length?'\n   special squares the solution does not need: '+j.fake.join('; '):''}${j.bad.length?'\n   BAD: '+j.bad.join('; '):''}`:`${j.map}\n   BAD: ${j.bad.join('; ')}`;
function show(j){
  const p=j.p,n=p.n,base=[...j.map.replace(/\s+/g,'')].map(c=>'AM'.includes(c)?'.':c),pic=at=>{const o=base.slice();at.forEach((c,i)=>o[c]=p.goal.some((q,k)=>q===c&&p.kinds[k]===p.kinds[i])?'*':p.kinds[i]==='c'?'A':'M');return Array.from({length:n},(_,y)=>o.slice(y*n,y*n+n).join(' '))};
  let at=p.start;const pics=[['start',pic(at)]];for(const m of p.path){at=p.stages(at,m).pop();pics.push([KEYS[m],pic(at)])}
  for(let k=0;k<pics.length;k+=6){const r=pics.slice(k,k+6);console.log(r.map(q=>q[0].padEnd(2*n+3)).join(''));for(let y=0;y<n;y++)console.log(r.map(q=>q[1][y].padEnd(2*n+3)).join(''));console.log()}
}
module.exports={E,judge,report,show,shapeOf};
if(require.main===module){
  const a=process.argv.slice(2);
  if(a[0]==='--show')for(const m of a.slice(1)){const j=judge(m);console.log(report(j)+'\n');if(j.p)show(j)}
  else{const seen={};fs.readFileSync(a[0],'utf8').split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('//')).forEach((l,i)=>{const[m,...note]=l.split('|'),map=m.trim();let j;try{j=judge(map)}catch(e){return console.log(`${i+1}. ${e.message}\n`)}
    if(seen[j.shape])j.bad.push('same as puzzle '+seen[j.shape]);seen[j.shape]=i+1;console.log(`${i+1}. ${report(j)}${note.length?'\n   note: '+note.join('|').trim():''}\n`)})}
}
