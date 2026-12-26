'use strict';
// ---- Rules, solver and level generator, grown from the Linked moves prototype: same rules, stricter puzzles, faster pacing. No page code in this block. ----
// Directions: 0 right, 1 down, 2 left, 3 up. Even = left/right player, odd = up/down player.
const DX=[1,0,-1,0], DY=[0,1,0,-1], NONE=new Set();

// ---- Difficulty ramps ----
// kinds: one letter per piece. c = moves the same way, s = left/right mirrored.
// moves: shortest solution at the start and end of the stage. detours: least number of presses that bring
// the pieces no closer (a better guide to human difficulty than length). slide, warp, gate: number of each twist.
const WARMUP=[
  {to:4, n:3,walls:1,kinds:'c', moves:[2,3],detours:0},
  {to:10,n:3,walls:1,kinds:'cc',moves:[2,3],detours:0},
  {to:18,n:4,walls:2,kinds:'cc',moves:[3,4],detours:0},
  {to:30,n:4,walls:3,kinds:'cc',moves:[4,5],detours:1}];
const tryOne=(t,kinds='cc')=>({shared:true,from:5,every:20,max:10,stages:[     // one twist on its own, starting tiny
    {to:6, n:3,walls:1,kinds,moves:[2,3],detours:0,...t},
    {to:16,n:4,walls:2,kinds,moves:[3,4],detours:0,...t},
    {to:26,n:4,walls:2,kinds,moves:[4,5],detours:0,...t}],
  endless:[{n:5,walls:4,kinds,...t},{n:5,walls:5,kinds,...t}]});
const MODES={
  // The paced game. Every twist is met on a tiny board, used once or twice for real, and then mixed with the others.
  // brain: the most a player who never plans (always steps towards the targets) may win. ease: what a child who
  // plans 2 presses ahead should manage at the first go. Every special square on the board has to be used.
  // Odd mix/endless cycle lengths ensure +2 neat-pair skips visit every archetype without parity lock.
  full:{shared:true,from:5,every:24,max:7,stages:[
    {to:2,  n:3,walls:1,kinds:'c', moves:[2,3],ease:[.99,.97],meet:true},
    {to:3,  n:3,walls:1,kinds:'cc',moves:[2,2],ease:[.95,.95],meet:true,brain:.75},
    {to:5,  n:3,walls:2,kinds:'cc',moves:[3,3],ease:[.92,.88],brain:.6},
    {to:8,  n:4,walls:3,kinds:'cc',moves:[4,4],ease:[.85,.75],brain:.35,detours:1},
    {to:10, n:3,walls:1,kinds:'cc',moves:[2,3],ease:[.97,.9],meet:true,slide:1,brain:.75},
    {to:12, n:4,walls:2,kinds:'cc',moves:[4,4],ease:[.8,.75],slide:1,brain:.35},
    {to:14, n:3,walls:2,kinds:'cc',moves:[3,3],ease:[.95,.9],meet:true,gate:1,brain:.8},
    {to:16, n:4,walls:4,kinds:'cc',moves:[4,5],ease:[.8,.72],gate:1,brain:.35},
    {to:17, n:5,walls:5,kinds:'cc',moves:[5,5],ease:[.75,.75],meet:true,brain:.3,detours:1},
    {to:19, n:3,walls:1,kinds:'cs',moves:[2,3],ease:[.97,.9],meet:true,brain:.75},
    {to:21, n:4,walls:3,kinds:'cs',moves:[4,4],ease:[.8,.75],brain:.35,detours:1},
    {to:23, n:3,walls:1,kinds:'cc',moves:[2,3],ease:[.97,.9],meet:true,warp:1,brain:.75},
    {to:25, n:4,walls:2,kinds:'cc',moves:[4,4],ease:[.8,.75],warp:1,brain:.35},
    {to:33, n:4,walls:3,kinds:'cc',moves:[4,5],ease:[.78,.68],brain:.3,mix:[{slide:2},{walls:5,gate:1},{kinds:'cs',walls:3,detours:1},{n:5,walls:4,warp:1},{kinds:'cs',walls:3,slide:1}]},
    {to:35, n:4,walls:2,kinds:'ccc',moves:[3,3],ease:[.88,.82],meet:true,brain:.45},
    {to:49, n:4,walls:3,kinds:'cc',moves:[4,6],ease:[.72,.6],brain:.25,mix:[{kinds:'cs',slide:1},{walls:4,gate:1},{kinds:'ccc',walls:2},{n:5,walls:5,slide:2},{kinds:'cs',warp:1},{n:5,walls:6,detours:2},{kinds:'ccs',walls:2}]}],
    endless:[{n:4,walls:3,kinds:'cc',slide:1,warp:1},{n:4,walls:4,kinds:'cs',gate:1},{n:4,walls:2,kinds:'ccc',slide:1},{n:5,walls:5,kinds:'cs',warp:1},{n:4,walls:4,kinds:'cc',slide:1,gate:1},{n:4,walls:3,kinds:'ccs'},{n:5,walls:6,kinds:'cs',detours:2},{n:4,walls:4,kinds:'cc',warp:1,gate:1},{n:5,walls:5,kinds:'cc',gate:1,detours:1}]
      .map(r=>({brain:.2,ease:.6,...r}))},
  one:{shared:true,from:7,every:20,max:12,detours:2,stages:[...WARMUP,
    {to:44,n:5,walls:4,kinds:'cc',moves:[5,6],detours:1},
    {to:60,n:5,walls:5,kinds:'cc',moves:[6,7],detours:2}],
    endless:[{n:5,walls:4,kinds:'cc'},{n:6,walls:6,kinds:'cc'},{n:5,walls:5,kinds:'cc'},{n:6,walls:5,kinds:'cc'}]},
  gate:{shared:true,from:6,every:20,max:10,stages:[      // no two-move plate-and-gate puzzle exists, so this one starts at three
    {to:8, n:3,walls:2,kinds:'cc',moves:[3,4],detours:0,gate:1},
    {to:26,n:4,walls:5,kinds:'cc',moves:[4,6],detours:0,gate:1}],
    endless:[{n:4,walls:4,kinds:'cc',gate:1},{n:4,walls:5,kinds:'cc',gate:1},{n:5,walls:7,kinds:'cc',gate:1}]},
  slide:tryOne({slide:2}),warp:tryOne({warp:1}),mirror:tryOne({},'cs')};

function spec(level,mode='full'){
  if(!Object.hasOwn(MODES,mode))mode='full';
  level=Number.isFinite(level)?Math.max(1,Math.floor(level)):1;
  const M=MODES[mode],base={shared:M.shared,slide:0,warp:0,gate:0};let from=1;
  for(const s of M.stages){
    if(level<=s.to){const t=s.to===from?0:(level-from)/(s.to-from),ramp=r=>r&&r[0]+(r[1]-r[0])*t;
      return {...base,detours:0,...s,...(s.mix&&s.mix[(level-from)%s.mix.length]),strict:mode==='full',target:Math.round(ramp(s.moves)),ease:ramp(s.ease)}}
    from=s.to+1;
  }
  const k=level-from;
  return {...base,detours:M.detours||0,...M.endless[k%M.endless.length],strict:mode==='full',target:Math.min(M.max,M.from+Math.floor(k/M.every))};
}

// ---- Fixes against random pressing ----
const limitFor=shortest=>Math.max(6,2*shortest+2);         // moves before the pieces go back to the start
const TRIES=3;                                             // run out this often and the puzzle is swapped for an easier one
function easier(level,mode='full'){
  if(!Object.hasOwn(MODES,mode))mode='full';
  level=Number.isFinite(level)?Math.max(1,Math.floor(level)):1;
  const cur=spec(level,mode),now=cur.target,maxK=cur.kinds.length;
  const sig=s=>`${s.slide>0?1:0}${s.warp>0?1:0}${s.gate>0?1:0}${s.kinds.includes('s')?1:0}`;
  const curSig=sig(cur);
  // First try to step down in target while keeping the same mechanic family and no extra aliens.
  for(let l=level-1;l>=1;l--){const s=spec(l,mode);if(s.target<now&&s.kinds.length<=maxK&&sig(s)===curSig)return l}
  // Otherwise step down to the nearest strictly lower target without adding extra aliens.
  for(let l=level-1;l>=1;l--){const s=spec(l,mode);if(s.target<now&&s.kinds.length<=maxK)return l}
  return level;                                            // already as easy as it gets: same level, new puzzle
}
function follow(level,mode,shortest,moves,ranOut){          // the next level for this pair
  if(ranOut>=TRIES)return easier(level,mode);
  if(ranOut===2)return level;                              // same kind of puzzle once more
  if(ranOut===1)return level+1;                            // solved it in the end: onward
  // A neat solution skips one level, but never while meeting a twist, and never past the start of a chapter.
  return level+(moves<=shortest+1&&!spec(level,mode).meet&&!spec(level+1,mode).meet?2:1);
}

// ---- Movement ----
function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// Where a lone piece ends up on a plain grid. Blocked pieces stay put.
function step(n,walls,kind,cell,dir){
  if(kind==='s'&&dir%2===0)dir=(dir+2)%4;
  const x=cell%n+DX[dir],y=Math.floor(cell/n)+DY[dir];
  return x<0||y<0||x>=n||y>=n||walls.has(y*n+x)?cell:y*n+x;
}

// Nobody may share or swap cells: whoever would is held back, until the result is stable.
function settle(from,want){
  const to=want.slice();
  for(let again=true;again;){again=false;
    for(let i=0;i<to.length;i++)for(let j=0;j<i;j++)
      if(to[i]===to[j]||(to[i]===from[j]&&to[j]===from[i]))for(const k of[i,j])if(to[k]!==from[k]){to[k]=from[k];again=true}}
  return to;
}

// One press on a shared grid. g holds the squares: walls, slide, warp (two linked cells), plate and gate.
// The result depends only on what can be seen before the press. Returns each stage of the movement, for animation.
function play(g,kinds,at,dir){
  const n=g.n,open=at.some(c=>g.plate.has(c)),dirs=[...kinds].map(k=>k==='s'&&dir%2===0?(dir+2)%4:dir),
    ahead=(c,d)=>{const x=c%n+DX[d],y=Math.floor(c/n)+DY[d],v=y*n+x;return x<0||y<0||x>=n||y>=n||g.walls.has(v)||(g.gate.has(v)&&!open)?c:v};
  let was=at,now=settle(at,at.map((c,i)=>ahead(c,dirs[i])));
  const stages=[now];
  for(let k=0;g.slide.size&&k<n;k++){                       // a piece that just moved onto a slide square goes one further
    const next=settle(now,now.map((c,i)=>c!==was[i]&&g.slide.has(c)?ahead(c,dirs[i]):c));
    if(next.every((c,i)=>c===now[i]))break;
    was=now;now=next;stages.push(now);
  }
  if(g.warp.length){                                        // stepping onto one warp comes out at the other, if it is free
    const [a,b]=g.warp,to=now.map((c,i)=>c===at[i]?c:c===a?b:c===b?a:c),out=to.map((c,i)=>to.some((d,j)=>j!==i&&d===c)?now[i]:c);
    if(out.some((c,i)=>c!==now[i]))stages.push(out);
  }
  return stages;
}

// ---- Fast zero-allocation move tables for solver & generator ----
function makeFastMover(g,kinds,size){
  const n=g.n,C=n*n,K=kinds.length,hasSlide=g.slide.size>0,hasWarp=g.warp.length>0,wa=hasWarp?g.warp[0]:-1,wb=hasWarp?g.warp[1]:-1;
  const slideM=new Uint8Array(C),plateM=new Uint8Array(C),ah0=new Int8Array(4*C),ah1=new Int8Array(4*C);
  for(const c of g.slide)slideM[c]=1;for(const c of g.plate)plateM[c]=1;
  for(let d=0;d<4;d++)for(let c=0;c<C;c++){
    const x=c%n+DX[d],y=Math.floor(c/n)+DY[d],v=y*n+x,ok=x>=0&&y>=0&&x<n&&y<n&&!g.walls.has(v);
    ah1[d*C+c]=ok?v:c;ah0[d*C+c]=ok&&!g.gate.has(v)?v:c;
  }
  const dtab=new Int8Array(4*K);
  for(let m=0;m<4;m++)for(let i=0;i<K;i++)dtab[m*K+i]=(kinds[i]==='s'&&m%2===0?(m+2)%4:m)*C;
  const memo=new Int32Array(size*4).fill(-1);
  const at=new Int8Array(K),was=new Int8Array(K),now=new Int8Array(K),nxt=new Int8Array(K),to=new Int8Array(K);
  function settleInto(fr,wn,dst){
    for(let i=0;i<K;i++)dst[i]=wn[i];
    for(let again=true;again;){again=false;
      for(let i=0;i<K;i++)for(let j=0;j<i;j++)
        if(dst[i]===dst[j]||(dst[i]===fr[j]&&dst[j]===fr[i])){
          if(dst[i]!==fr[i]){dst[i]=fr[i];again=true}
          if(dst[j]!==fr[j]){dst[j]=fr[j];again=true}}}
  }
  return (u,m)=>{
    const key=u*4+m;let res=memo[key];if(res>=0)return res;
    let r=u,open=0;for(let i=0;i<K;i++){const c=r%C;at[i]=c;was[i]=c;if(plateM[c])open=1;r=(r-c)/C}
    const ah=open?ah1:ah0,db=m*K;
    for(let i=0;i<K;i++)nxt[i]=ah[dtab[db+i]+at[i]];
    settleInto(at,nxt,now);
    if(hasSlide){
      for(let stepK=0;stepK<n;stepK++){
        let anyWant=false;
        for(let i=0;i<K;i++){
          const c=now[i];
          if(c!==was[i]&&slideM[c]){const w=ah[dtab[db+i]+c];nxt[i]=w;if(w!==c)anyWant=true}
          else nxt[i]=c;
        }
        if(!anyWant)break;
        settleInto(now,nxt,to);
        let changed=false;for(let i=0;i<K;i++)if(to[i]!==now[i]){changed=true;break}
        if(!changed)break;
        for(let i=0;i<K;i++){was[i]=now[i];now[i]=to[i]}
      }
    }
    if(hasWarp){
      for(let i=0;i<K;i++){const c=now[i];to[i]=c===at[i]?c:c===wa?wb:c===wb?wa:c}
      for(let i=0;i<K;i++){
        let clash=false;const c=to[i];
        for(let j=0;j<K;j++)if(j!==i&&to[j]===c){clash=true;break}
        if(!clash)now[i]=c;
      }
    }
    res=0;for(let i=K-1;i>=0;i--)res=res*C+now[i];
    return memo[key]=res;
  };
}

// ---- Solver and generator ----
// Ways of giving pieces to targets: any matching kind on a shared grid, own target otherwise.
function pairings(kinds,shared){
  let out=[[]];
  for(let i=0;i<kinds.length;i++)out=out.flatMap(o=>[...kinds].map((_,j)=>j).filter(j=>shared?!o.includes(j)&&kinds[j]===kinds[i]:j===i).map(j=>[...o,j]));
  return out;
}

// A lone piece's distance to one target from every cell.
function solo(n,goal,go,intoCache){
  const C=n*n,into=intoCache||(()=>{const a=Array.from({length:C},()=>[]);for(let c=0;c<C;c++)for(let m=0;m<4;m++)a[go(c,m)].push(c);return a})();
  const d=new Int16Array(C).fill(-1),q=new Int32Array(C);let h=0,t=0;d[goal]=0;q[t++]=goal;
  while(h<t){const c=q[h++],list=into[c];for(let i=0;i<list.length;i++){const v=list[i];if(d[v]<0){d[v]=d[c]+1;q[t++]=v}}}
  return d;
}

function explore(p,dirs,move=p.move,maxDepth=1e9){
  const dist=new Int16Array(p.size).fill(-1),q=new Int32Array(p.size);let h=0,t=0;
  const s0=p.code(p.start);dist[s0]=0;q[t++]=s0;
  while(h<t){
    const u=q[h],du=dist[u];
    if(du>=maxDepth)break;
    h++;
    for(let i=0;i<dirs.length;i++){const v=move(u,dirs[i]);if(dist[v]<0){dist[v]=du+1;q[t++]=v}}
  }
  return {dist,q,h,t};
}
function finishExplore(state,dirs,move){
  const {dist,q}=state;let {h,t}=state;
  while(h<t){const u=q[h++],du=dist[u];for(let i=0;i<dirs.length;i++){const v=move(u,dirs[i]);if(dist[v]<0){dist[v]=du+1;q[t++]=v}}}
  state.h=h;state.t=t;return state;
}

// Fewest presses if no piece ever triggers one of these squares.
// For slides (slideCheck=true), triggers only when a slide stage actually launches a piece from that square.
function shortestWithout(p,squares,limit,slideCheck=false){
  const start=p.code(p.start),d=new Map([[start,0]]),q=[start];
  for(const u of q){const du=d.get(u);if(p.left[u]===0)return du;if(du>=limit)continue;const a=p.cells(u);
    for(let m=0;m<4;m++){const v=p.move(u,m);if(d.has(v))continue;const st=p.stages(a,m);
      let used=false;
      if(slideCheck){
        for(let k=1;k<st.length&&!used;k++){
          const prev=st[k-1],cur=st[k];
          if(k===st.length-1&&p.g.warp.length&&cur.some((c,i)=>c!==prev[i]&&p.g.warp.includes(c)&&p.g.warp.includes(prev[i])))continue;
          for(let i=0;i<cur.length;i++)if(cur[i]!==prev[i]&&squares.has(prev[i])){used=true;break}
        }
      }else{
        used=st.some((s,k)=>s.some((c,i)=>c!==(k?st[k-1]:a)[i]&&squares.has(c)));
      }
      if(!used){d.set(v,du+1);q.push(v)}}}
  return Infinity;
}
// The chance that someone wins who never plans: nearly always a key that brings the pieces closer, now and then any key.
function unplanned(p,pairs,limit){
  const far=new Map(),H=u=>{let x=far.get(u);if(x===undefined){const a=p.cells(u);x=Math.min(...pairs.map(o=>a.reduce((t,c,i)=>t+p.solo[o[i]][c],0)));far.set(u,x)}return x},memo=new Map();
  const keys=u=>{let o=memo.get(u);if(!o){const v=[0,1,2,3].map(m=>p.move(u,m)).filter(v=>v!==u),b=Math.min(...v.map(H)),n=v.filter(x=>H(x)===b).length;o=v.map(x=>[x,(H(x)===b?.85/n:0)+.15/v.length]);memo.set(u,o)}return o};
  let now=new Map([[p.code(p.start),1]]),win=0;
  for(let i=0;i<limit;i++){const next=new Map();for(const[u,w]of now)for(const[v,q]of keys(u))if(p.left[v]===0)win+=w*q;else next.set(v,(next.get(v)||0)+w*q);now=next}
  return win;
}

// Minimum axis switches across all shortest paths from start to goal.
function minAxisSwitches(start,target,left,move){
  // dp[u*2 + axis] = min switches needed to finish from u if previous move had axis (0=H, 1=V)
  const dp=new Map(),vis=[start],seen=new Set([start]);
  for(let i=0;i<vis.length;i++){const u=vis[i];if(left[u]===0)continue;for(let m=0;m<4;m++){const v=move(u,m);if(left[v]===left[u]-1&&!seen.has(v)){seen.add(v);vis.push(v)}}}
  vis.sort((a,b)=>left[a]-left[b]);
  for(const u of vis){
    if(left[u]===0){dp.set(u*2,0);dp.set(u*2+1,0);continue}
    for(const prev of[0,1]){
      let best=99;
      for(let m=0;m<4;m++){const v=move(u,m);if(left[v]===left[u]-1){const ax=m&1;best=Math.min(best,(ax!==prev?1:0)+dp.get(v*2+ax))}}
      dp.set(u*2+prev,best);
    }
  }
  let best=99;
  for(let m=0;m<4;m++){const v=move(start,m);if(left[v]===target-1)best=Math.min(best,dp.get(v*2+(m&1)))}
  return best;
}

// Whether an optimal path exists where every gate entry keeps a partner standing on the plate after the press.
function hasHoldPlatePath(p,start,left){
  const seen=new Set([start]),q=[start];
  for(let i=0;i<q.length;i++){
    const u=q[i];if(left[u]===0)return true;const a=p.cells(u);
    for(let m=0;m<4;m++){const v=p.move(u,m);if(left[v]!==left[u]-1||seen.has(v))continue;
      const st=p.stages(a,m),end=st[st.length-1];
      const enteredGate=st.some((s,k)=>s.some((c,j)=>c!==(k?st[k-1]:a)[j]&&p.g.gate.has(c)));
      if(enteredGate&&!end.some(c=>p.g.plate.has(c)))continue;
      seen.add(v);q.push(v);
    }
  }
  return false;
}

// Place board elements from rand — shared by attempt() and buildKnown() so seeds are 100% identical.
function placeBoard(s,rand){
  const C=s.n*s.n,K=s.kinds.length,size=C**K,pick=()=>Math.floor(rand()*C),p={n:s.n,kinds:s.kinds,shared:s.shared,size,walls:[],start:[],goal:[]};
  if(s.shared){
    const extra=s.slide+2*s.warp+2*s.gate,used=new Set();while(used.size<s.walls+2*K+extra)used.add(pick());
    const u=[...used],take=k=>u.splice(0,k),w=new Set(take(s.walls));
    p.walls=[...s.kinds].map(()=>w);p.start=take(K);p.goal=take(K);
    p.g={n:s.n,walls:w,slide:new Set(take(s.slide)),warp:take(2*s.warp),plate:new Set(take(s.gate)),gate:new Set(take(s.gate))};
  }else for(let i=0;i<K;i++){
    const w=new Set();while(w.size<s.walls)w.add(pick());
    let a,g;do a=pick();while(w.has(a));do g=pick();while(w.has(g)||g===a);
    p.walls.push(w);p.start.push(a);p.goal.push(g);
  }
  p.code=cells=>cells.reduceRight((t,c)=>t*C+c,0);
  p.cells=u=>{const o=[];for(let i=0;i<K;i++){o.push(u%C);u=Math.floor(u/C)}return o};
  return p;
}

function attachMotion(p,s){
  const C=s.n*s.n,K=s.kinds.length;
  if(s.shared){p.stages=(at,m)=>play(p.g,s.kinds,at,m);p.move=makeFastMover(p.g,s.kinds,p.size)}
  else{
    const next=p.walls.map((w,i)=>[0,1,2,3].map(m=>Array.from({length:C},(_,c)=>step(s.n,w,s.kinds[i],c,m))));
    p.stages=(at,m)=>[at.map((c,i)=>next[i][m][c])];
    p.move=(u,m)=>{let v=0,r=u,b=1;for(let i=0;i<K;i++){v+=next[i][m][r%C]*b;r=Math.floor(r/C);b*=C}return v};
  }
}

function buildReverseLeft(p,all,goals){
  const move=p.move,size=p.size,head=new Int32Array(size).fill(-1),totalE=all.t*4;
  const link=new Int32Array(totalE),from=new Int32Array(totalE),left=new Int16Array(size).fill(-1),q=new Int32Array(size);
  let ec=0,qt=0;
  for(let i=0;i<all.t;i++){const u=all.q[i];for(let m=0;m<4;m++){const v=move(u,m);link[ec]=head[v];from[ec]=u;head[v]=ec++}}
  for(let i=0;i<goals.length;i++){const g=goals[i];if(all.dist[g]>=0&&left[g]<0){left[g]=0;q[qt++]=g}}
  for(let qi=0;qi<qt;qi++){const u=q[qi],du=left[u]+1;for(let e=head[u];e>=0;e=link[e]){const f=from[e];if(left[f]<0){left[f]=du;q[qt++]=f}}}
  return {left,q,qt};
}

function extractPath(p,left,startCode,preferH=false){
  const path=[],order=preferH?[0,2,1,3]:[0,1,2,3];let u=startCode,lastAx=-1;
  while(left[u]>0){
    let pick=-1;
    // Prefer alternating axes when tied (and horizontal first if preferH) for cleaner canonical paths.
    for(const m of order){const v=p.move(u,m);if(left[v]===left[u]-1){
      if(pick<0){pick=m;if(lastAx<0&&preferH&&(m&1)===0)break}
      else if(lastAx>=0&&(m&1)!==lastAx&&(pick&1)===lastAx){pick=m;break}
    }}
    if(pick<0)break;
    path.push(pick);lastAx=pick&1;u=p.move(u,pick);
  }
  return path;
}

// Fast-path reconstruction for pre-validated SEEDS: skips generator filters (~10x faster).
function buildKnown(s,rand){
  const p=placeBoard(s,rand);
  attachMotion(p,s);
  const pairs=pairings(s.kinds,s.shared),goals=pairs.map(o=>p.code(o.map(j=>p.goal[j])));
  const all=explore(p,[0,1,2,3],p.move);
  const near=goals.reduce((b,g)=>all.dist[g]>=0&&(b<0||all.dist[g]<b)?all.dist[g]:b,-1);
  if(near<0)return null;
  const {left}=buildReverseLeft(p,all,goals);
  const startCode=p.code(p.start);
  if(left[startCode]<0)return null;
  p.left=left;p.shortest=near;
  p.path=extractPath(p,left,startCode,s.meet&&s.kinds.includes('s'));
  return p;
}

function attempt(s,rand){
  const C=s.n*s.n,K=s.kinds.length,p=placeBoard(s,rand);
  if(s.shared&&s.warp){const [a,b]=p.g.warp;if(Math.abs(a%s.n-b%s.n)+Math.abs(Math.floor(a/s.n)-Math.floor(b/s.n))<=1)return null} // never adjacent warps
  if(!s.shared&&new Set(p.start.map((c,i)=>c+':'+p.goal[i])).size<K)return null;  // boards must not be copies of each other
  const twisted=s.slide||s.warp||s.gate,lone=twisted&&{...p.g,gate:NONE};
  if(s.shared){
    const go=twisted?(c,m)=>play(lone,'c',[c],m).pop()[0]:(c,m)=>step(s.n,p.g.walls,'c',c,m);
    const into=Array.from({length:C},()=>[]);for(let c=0;c<C;c++)for(let m=0;m<4;m++)into[go(c,m)].push(c);
    // Single connectivity check first before computing all K goal distances.
    p.solo=[];
    for(let i=0;i<K;i++){
      const d=solo(s.n,p.goal[i],go,into);
      for(let c=0;c<C;c++)if(d[c]<0&&!p.g.walls.has(c))return null;
      p.solo.push(d);
    }
  }else{
    p.solo=p.walls.map((w,i)=>solo(s.n,p.goal[i],(c,m)=>step(s.n,w,'c',c,m)));
    if(p.solo.some((d,i)=>d.some((x,c)=>x<0&&!p.walls[i].has(c))))return null;
  }
  const pairs=pairings(s.kinds,s.shared),far=Math.min(...pairs.map(o=>Math.max(...p.start.map((c,i)=>p.solo[o[i]][c]))));
  if(far>s.target||(K>1&&s.walls&&s.target>(s.shared?3:2)&&far===s.target))return null; // moving together must cost something
  attachMotion(p,s);
  const goals=pairs.map(o=>p.code(o.map(j=>p.goal[j]))),near=d=>goals.reduce((b,g)=>d[g]>=0&&(b<0||d[g]<b)?d[g]:b,-1);
  // Depth-capped BFS rejects ~93% of non-matching targets cheaply before full expansion.
  const all=explore(p,[0,1,2,3],p.move,s.target);
  if(near(all.dist)!==s.target)return null;
  if(near(explore(p,[0,2]).dist)>=0||near(explore(p,[1,3]).dist)>=0)return null; // both players needed
  for(const off of[s.slide&&{slide:NONE},s.warp&&{warp:[]},s.gate&&{plate:NONE}])if(off){ // the twist must matter
    const d=near(explore(p,[0,1,2,3],makeFastMover({...p.g,...off},s.kinds,p.size),s.target).dist);
    if(d===s.target||((off.plate||s.meet)&&d>=0&&d<s.target))return null;           // and when meeting it, must help
  }
  const hasMirror=s.kinds.includes('s');
  let noMirrorMove=null;
  if(s.shared&&hasMirror){                                                          // mirroring must actually matter
    noMirrorMove=makeFastMover(p.g,s.kinds.replace(/s/g,'c'),p.size);
    const d=near(explore(p,[0,1,2,3],noMirrorMove,s.target).dist);
    if(d===s.target||(s.meet&&d>=0&&d<s.target))return null;
  }
  // Full reachability + reverse BFS: distance to the solution from every reachable position (zero dead ends).
  finishExplore(all,[0,1,2,3],p.move);
  const {left,q,qt}=buildReverseLeft(p,all,goals);
  if(qt!==all.t)return null;
  const startCode=p.code(p.start);
  const lim=limitFor(s.target);
  if(s.meet){
    // No 1-move soft-traps during intro stages.
    for(let m=0;m<4;m++){const v=p.move(startCode,m);if(v!==startCode&&1+left[v]>lim)return null}
    // Mirror intro must start with a horizontal move so kids discover inversion on press 1.
    if(hasMirror){
      const hOpt=[0,2].some(m=>left[p.move(startCode,m)]===s.target-1);
      const vOpt=[1,3].some(m=>left[p.move(startCode,m)]===s.target-1);
      if(!hOpt||(s.target<=2&&vOpt))return null;
    }
    // Gate intro teaches holding the plate while partner crosses (not simultaneous leave-plate + enter-gate).
    if(s.gate&&!hasHoldPlatePath(p,startCode,left))return null;
  }
  // Fewest detours over all shortest solutions, working outward from the goal.
  const move=p.move,cells=p.cells,total=a=>Math.min(...pairs.map(o=>a.reduce((t,c,i)=>t+p.solo[o[i]][c],0))),
    detour=(a,b)=>s.shared?total(b)>=total(a):b.some((c,i)=>p.solo[i][c]>p.solo[i][a[i]]),least={};
  for(let qi=0;qi<qt;qi++){const u=q[qi];if(left[u]===0){least[u]=0;continue}if(left[u]>s.target)continue;let best=1e9;const a=cells(u);
    for(let m=0;m<4;m++){const v=move(u,m);if(left[v]===left[u]-1)best=Math.min(best,least[v]+(detour(a,cells(v))?1:0))}
    least[u]=best}
  p.detours=least[startCode];
  if(p.detours<s.detours)return null;
  p.left=left;p.shortest=s.target;
  p.path=extractPath(p,left,startCode,s.meet&&hasMirror);
  if(noMirrorMove){
    let u2=startCode;for(const m of p.path)u2=noMirrorMove(u2,m);
    if(goals.includes(u2))return null;
  }
  if(twisted||s.brain){
    if(s.slide&&shortestWithout(p,p.g.slide,lim,true)<=lim)return null;             // must actually launch off a slide
    if(s.warp&&shortestWithout(p,new Set(p.g.warp),lim,false)<=lim)return null;
    if(s.gate&&shortestWithout(p,p.g.gate,lim,false)<=lim)return null;
    if(s.slide>1)for(const c of p.g.slide)if(shortestWithout(p,new Set([c]),s.target,true)<=s.target)return null; // no slide is there for show
    if(s.brain&&unplanned(p,pairs,lim)>s.brain)return null;
  }
  const x=p.path.filter(m=>m%2===0).length,minShare=s.minShare??(s.target>=4?2:1);
  if(Math.min(x,p.path.length-x)<minShare)return null;                              // neither player just watches
  if(s.strict&&!s.meet&&s.target>=4&&!s.noSwitchMin){
    if(minAxisSwitches(startCode,s.target,left,move)<2)return null;                 // require real back-and-forth
  }
  return p;
}

// Same level, mode and variant: same puzzle, on every device.
// SEEDS: puzzles of the paced game chosen beforehand, four per level, three signs each (--- where only fewer good ones were found). They load at once and are the same everywhere.
// Past the end of the list, and in the other modes, puzzles are made on the spot by the same rules.
const SEEDS='00201100m01800k0c201e03801400i09k00p02101f01j00402203200z00l0940di0mk0ai06z0ey00t08k0ce00n0jc09i0uz1yb0ya1vr0t400p0641iu1hc04d17i0vq1uu0cz29o0fi1cz1nm5a43qr17r53c0f324q2te3ix07w9ur1ra1pr1j723e07900203b03o2a43481kb1n20h903v0cs06r1wu00o0cs18q1dw0b116d0hs09r03s0cl0uh02b03s05a0410qh0n10n815f1io1d809011l2nq0w82v33zc2i02swbkv5751o117d1dh1fq0jd0z90am27z09m33e30m38i2b607i12e2wv1w62h90951qa0fs13704k12o0m301l03z0a50ko04k07p0341dv17u9r841d1fk13p0b945y0gk0ey0pp01l5p33ye585a0c00804d0cq0iy0mr0jr0yb0zj07o07p01f0701xh2bk3m10vb3ik0wy01p1z801j05504t0022wc1wk0fy17f0dx0jx0e604b0jl08j0gt06n01w01j01q00r2xc1dg0zh14c50d1v60h31k90ee07r0gd0gs0q50ro04z0wc3ex3ge4ro3oz06v0f200c0940ba0310hp23u2l106z3qz0in43k74f61e0q82rd2gc0n13iy43b31d04329806j0kx13j08j1ip13m0nz0xw3ov3ja36l27709e0vg00j00902n2yi0zi1160ft43b5xl3ag1ss16u7552lb30l2uv0p13on1vd4np4v52dn0mp0zk0dp2441pm0b90do1wr0lc4vj65g7ag0ct0j404l0ay0t90cn0n30jr0s31df0q01942e325a44n0hb28a3ty0mr0do0ia29l1u50lq0y10ko0j60w700d03p07v0qi03813w1oo06d00v04f0ez00a01d0bn0jf00q1xy2rx1ss0qd1ds1ii1lx20z15k13g1vq2tm1lj13e11v09q19x0fq0gn0al1050o90sx0of2wx0gy6oc0kl05c05u02300n10k0920b60bg0oi10z2tr1j53fb1tt09j0qw5pq2291hw36s2np24006j08u0by0ai0mh08a08r0b20f400o17x1013al05a01h02c04i02r01f0gt0780901100oj04r0w21g021c1lg00i0ks1sy2dm16q0o20mn0980ur06y07i0fm0hr0oq06y0oz0cx0922fm0tc22z00h02x01e00508u0iz0290cu1320nf0dg0qm1ml0co1tf03n1vr14e0hh28r16m08b1eu00g0910330fl09t01e06w0rb0q63d64r409e0dn02601f04802f0jc02k06s0570900yn0s60u32ot3310aw1pb05w1e40kj2rw00m0k50ee1fa08j0ed04r02r04o02i01t0l80p83hs1dk2xz02b04a00403309o09e06204h1430kf0wn0d01nn25s2no1m41zk3ds4hv0wo0l00h00a71w206300n01h0ew0ls05b08m05y2ku0sp0hw1yt03704201l0320c00be0p00tt0zm1be0pg0820032g90xs0ua0r111g0oa2hr21m05b0sd1ba0cz0520ep00t0ud0iw07k16d4jl19v1zu3b505o00t05a04107306907h0490wz0fb0i90wn1mv1s92q022t3aj3at1zx1og1ai19a0m30ub0di08h16v0ay0n700c03l12p16729f2ct4vs05b00b04l00308d0e004h08t0rz11p0rp16y1mf2b216b1lt1xs0i82pp0bp07d0pc2ae0vl09d0en0dm0d309w0c20030kr3793s80c84nd01m05y04n04b0ri0jv0jj00503k0470wc0d609w1r70p10ob2th35w1hj2rs14o0na1cb2lw04i07a08n03p0e30fl03n0031k42ov3xq1rb04400t0290260q30e407f0ai0iz0111aa1lj34h2rm1ek06h1fr0g53rx0wk0650uv1y600j09202c0g20nt08902z00v09d3py30f14e1ah02301801603x0mt0770580as0y01io14707q25z0d60vp0rk0280lg19l29o1iz0em0yl0nb0ah0h30kv0a00mk0ww0jj0j23jp0lw4de4or05j01600x02q0lf0er01b0dk0yb0db0zk1a02pk24z0kl02z16t0v50g50l509i1sd1mg0js03m0w50p10kn05k0h30nt0do53v0zi15n1wg04001o03402x0dr08u0gf031';
const seeded=(level,variant,k)=>random(level*7919+variant*104729+k*15485863+1000003);
function makeLevel(level,mode='full',variant=0){
  if(!Object.hasOwn(MODES,mode))mode='full';
  level=Number.isFinite(level)?Math.max(1,Math.floor(level)):1;
  variant=Number.isFinite(variant)?Math.max(0,Math.floor(variant)):0;
  const s=spec(level,mode),done=p=>Object.assign(p,{level,mode,variant,limit:limitFor(p.shortest)});
  const base=(level-1)*4;
  if(mode==='full'&&base*3<SEEDS.length){
    const valid=[0,1,2,3].filter(k=>SEEDS[(base+k)*3]!=='-'&&SEEDS[(base+k)*3]!==undefined);
    if(variant<valid.length){
      const v=valid[variant],known=SEEDS.substr((base+v)*3,3);
      if(known.length===3&&known!=='---'){
        const p=buildKnown(s,seeded(level,v,parseInt(known,36)));
        if(p)return done(p);
      }
    }
  }
  const rand=random(level*7919+variant*104729+(s.shared?1000003:17));
  for(let tries=1;;tries++){
    if(tries%3000===0){
      if(!s.noSwitchMin)s.noSwitchMin=true;
      else if(s.minShare!==1)s.minShare=1;
      else if(s.brain<.9)s.brain+=.15;
      else if(s.detours)s.detours=0;
      else s.target=s.target%12+1;
    }   // safety net: a level always appears
    const p=attempt(s,rand);if(p)return done(p);
  }
}

// A puzzle made in the background arrives without its functions; dress() gives them back.
const undress=p=>Object.fromEntries(Object.entries(p).filter(([,v])=>typeof v!=='function'));
function dress(p){
  const C=p.n*p.n,K=p.kinds.length;
  p.code=cells=>cells.reduceRight((t,c)=>t*C+c,0);
  p.cells=u=>{const o=[];for(let i=0;i<K;i++){o.push(u%C);u=Math.floor(u/C)}return o};
  p.stages=(at,m)=>play(p.g,p.kinds,at,m);p.move=(u,m)=>p.code(p.stages(p.cells(u),m).pop());
  return p;
}
