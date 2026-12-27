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
  full:{shared:true,from:5,every:24,max:7,stages:[
    {to:2,  n:3,walls:1,kinds:'c', moves:[2,3],ease:[.99,.97],meet:true},
    {to:5,  n:3,walls:2,kinds:'cc',moves:[3,3],ease:[.92,.88],brain:.6},
    {to:8,  n:4,walls:3,kinds:'cc',moves:[4,4],ease:[.85,.75],brain:.35,detours:1},
    {to:10, n:3,walls:1,kinds:'cc',moves:[2,3],ease:[.97,.9],meet:true,slide:1,brain:.75},
    {to:12, n:4,walls:2,kinds:'cc',moves:[4,4],ease:[.8,.75],slide:1,brain:.35},
    {to:14, n:3,walls:2,kinds:'cc',moves:[3,3],ease:[.95,.9],meet:true,gate:1,brain:.8},
    {to:15, n:4,walls:3,kinds:'cc',moves:[3,3],ease:[.88,.88],gate:1,brain:.6},                 // a bridge: only the board grows
    {to:16, n:4,walls:4,kinds:'cc',moves:[4,4],ease:[.8,.8],gate:1,brain:.4},
    {to:17, n:4,walls:3,kinds:'cc',moves:[4,4],ease:[.78,.78],brain:.35,detours:1},
    {to:19, n:3,walls:1,kinds:'cs',moves:[2,3],ease:[.97,.9],meet:true,brain:.75},
    {to:21, n:4,walls:3,kinds:'cs',moves:[4,4],ease:[.8,.75],brain:.35,detours:1},
    {to:23, n:3,walls:1,kinds:'cc',moves:[2,3],ease:[.97,.9],meet:true,warp:1,brain:.75},
    {to:25, n:4,walls:2,kinds:'cc',moves:[4,4],ease:[.8,.75],warp:1,brain:.35},
    {to:33, n:4,walls:3,kinds:'cc',moves:[4,5],ease:[.78,.68],brain:.3,mix:[{slide:2},{walls:5,gate:1},{kinds:'cs',walls:3,detours:1},{n:5,walls:4,detours:1},{slide:2},{walls:5,gate:1},{kinds:'cs',walls:3,detours:1},{n:5,walls:4,warp:1}]},
    {to:35, n:4,walls:2,kinds:'ccc',moves:[3,3],ease:[.88,.82],meet:true,brain:.45},
    {to:49, n:4,walls:3,kinds:'cc',moves:[4,6],ease:[.72,.6],brain:.25,mix:[{kinds:'cs',slide:1},{walls:4,gate:1},{kinds:'ccc',walls:2},{n:5,walls:5,slide:2},{kinds:'cs',warp:1},{n:5,walls:6,detours:2},{kinds:'ccs',walls:2}]}],
    endless:[{n:4,walls:3,kinds:'cc',slide:1,warp:1},{n:4,walls:4,kinds:'cs',gate:1},{n:4,walls:2,kinds:'ccc',slide:1},{n:5,walls:5,kinds:'cs',warp:1},{n:4,walls:4,kinds:'cc',slide:1,gate:1},{n:4,walls:3,kinds:'ccs'},{n:5,walls:6,kinds:'cs',detours:2},{n:4,walls:4,kinds:'cc',warp:1,gate:1}]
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
  const M=MODES[mode],base={shared:M.shared,slide:0,warp:0,gate:0};let from=1;
  for(const s of M.stages){
    if(level<=s.to){const t=s.to===from?0:(level-from)/(s.to-from),ramp=r=>r&&r[0]+(r[1]-r[0])*t;
      return {...base,detours:0,...s,...(s.mix&&s.mix[(level-from)%s.mix.length]),strict:mode==='full',target:Math.round(ramp(s.moves)),ease:ramp(s.ease)}}
    from=s.to+1;
  }
  const k=level-from;
  return {...base,...M.endless[k%M.endless.length],strict:mode==='full',target:Math.min(M.max,M.from+Math.floor(k/M.every)),detours:M.detours||0};
}

// ---- Fixes against random pressing ----
const limitFor=shortest=>Math.max(6,2*shortest+2);         // moves before the pieces go back to the start
const TRIES=3;                                             // run out this often and an easier puzzle takes its place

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

// ---- Solver and generator ----
// Ways of giving pieces to targets: any matching kind on a shared grid, own target otherwise.
function pairings(kinds,shared){
  let out=[[]];
  for(let i=0;i<kinds.length;i++)out=out.flatMap(o=>[...kinds].map((_,j)=>j).filter(j=>shared?!o.includes(j)&&kinds[j]===kinds[i]:j===i).map(j=>[...o,j]));
  return out;
}

// A lone piece's distance to one target from every cell.
function solo(n,goal,go){
  const into=Array.from({length:n*n},()=>[]),d=new Array(n*n).fill(-1),q=[goal];d[goal]=0;
  for(let c=0;c<n*n;c++)for(let m=0;m<4;m++)into[go(c,m)].push(c);
  for(const c of q)for(const v of into[c])if(d[v]<0){d[v]=d[c]+1;q.push(v)}
  return d;
}

function explore(p,dirs,move=p.move){
  const dist=new Int16Array(p.size).fill(-1),q=[p.code(p.start)];dist[q[0]]=0;
  for(const u of q)for(const m of dirs){const v=move(u,m);if(dist[v]<0){dist[v]=dist[u]+1;q.push(v)}}
  return {dist,q};
}

// Distance to the solution from every reachable position. Positions it misses are dead ends.
function toGoal(p,goals,reached){
  const head=new Int32Array(p.size).fill(-1),link=[],from=[],left=new Int16Array(p.size).fill(-1),q=goals.slice();
  for(const u of reached)for(let m=0;m<4;m++){const v=p.move(u,m);link.push(head[v]);from.push(u);head[v]=link.length-1}
  for(const g of q)left[g]=0;for(const u of q)for(let e=head[u];e>=0;e=link[e])if(left[from[e]]<0){left[from[e]]=left[u]+1;q.push(from[e])}
  return {left,q};
}
// The presses of one shortest solution.
function pathOf(p){const o=[];let u=p.code(p.start);while(p.left[u]>0)for(let m=0;m<4;m++){const v=p.move(u,m);if(p.left[v]===p.left[u]-1){o.push(m);u=v;break}}return o}

// Fewest presses if no piece ever sets off one of these squares.
function shortestWithout(p,squares,limit){
  const start=p.code(p.start),d=new Map([[start,0]]),q=[start];
  for(const u of q){const du=d.get(u);if(p.left[u]===0)return du;if(du>limit)break;const a=p.cells(u);
    for(let m=0;m<4;m++){const v=p.move(u,m);if(d.has(v))continue;const st=p.stages(a,m);
      if(!st.some((s,k)=>s.some((c,i)=>c!==(k?st[k-1]:a)[i]&&squares.has(c)))){d.set(v,du+1);q.push(v)}}}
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

function attempt(s,rand){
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
  if(!s.shared&&new Set(p.start.map((c,i)=>c+':'+p.goal[i])).size<K)return null;  // boards must not be copies of each other
  const twisted=s.slide||s.warp||s.gate,lone=twisted&&{...p.g,gate:NONE};
  p.code=cells=>cells.reduceRight((t,c)=>t*C+c,0);
  p.cells=u=>{const o=[];for(let i=0;i<K;i++){o.push(u%C);u=Math.floor(u/C)}return o};
  p.solo=p.walls.map((w,i)=>solo(s.n,p.goal[i],twisted?(c,m)=>play(lone,'c',[c],m).pop()[0]:(c,m)=>step(s.n,w,'c',c,m)));
  if(p.solo.some((d,i)=>d.some((x,c)=>x<0&&!p.walls[i].has(c))))return null;      // no sealed-off cells
  const pairs=pairings(s.kinds,s.shared),far=Math.min(...pairs.map(o=>Math.max(...p.start.map((c,i)=>p.solo[o[i]][c]))));
  if(far>s.target||(K>1&&s.walls&&s.target>(s.shared?3:2)&&far===s.target))return null; // moving together must cost something
  const mover=g=>{const memo=new Int32Array(size*4).fill(-1);return (u,m)=>{const k=u*4+m;return memo[k]<0?memo[k]=p.code(play(g,s.kinds,p.cells(u),m).pop()):memo[k]}};
  if(s.shared){p.stages=(at,m)=>play(p.g,s.kinds,at,m);p.move=mover(p.g)}
  else{
    const next=p.walls.map((w,i)=>[0,1,2,3].map(m=>Array.from({length:C},(_,c)=>step(s.n,w,s.kinds[i],c,m))));
    p.stages=(at,m)=>[at.map((c,i)=>next[i][m][c])];
    p.move=(u,m)=>{let v=0,r=u,b=1;for(let i=0;i<K;i++){v+=next[i][m][r%C]*b;r=Math.floor(r/C);b*=C}return v};
  }
  const goals=pairs.map(o=>p.code(o.map(j=>p.goal[j]))),near=d=>goals.reduce((b,g)=>d[g]>=0&&(b<0||d[g]<b)?d[g]:b,-1),all=explore(p,[0,1,2,3]);
  if(near(all.dist)!==s.target)return null;
  if(near(explore(p,[0,2]).dist)>=0||near(explore(p,[1,3]).dist)>=0)return null; // both players needed
  for(const off of[s.slide&&{slide:NONE},s.warp&&{warp:[]},s.gate&&{plate:NONE}])if(off){ // the twist must matter
    const d=near(explore(p,[0,1,2,3],mover({...p.g,...off})).dist);
    if(d===s.target||((off.plate||s.meet)&&d>=0&&d<s.target))return null;           // and when meeting it, must help
  }
  const move=p.move,cells=p.cells,{left,q}=toGoal(p,goals.filter(g=>all.dist[g]>=0),all.q);
  if(q.length!==all.q.length)return null;                                         // any gap would be a dead end
  // Fewest detours over all shortest solutions, working outward from the goal.
  const total=a=>Math.min(...pairs.map(o=>a.reduce((t,c,i)=>t+p.solo[o[i]][c],0))),
    detour=(a,b)=>s.shared?total(b)>=total(a):b.some((c,i)=>p.solo[i][c]>p.solo[i][a[i]]),least={};
  for(const u of q){if(left[u]===0){least[u]=0;continue}if(left[u]>s.target)continue;let best=1e9;const a=cells(u);
    for(let m=0;m<4;m++){const v=move(u,m);if(left[v]===left[u]-1)best=Math.min(best,least[v]+(detour(a,cells(v))?1:0))}
    least[u]=best}
  p.detours=least[p.code(p.start)];
  if(p.detours<s.detours)return null;
  p.left=left;p.shortest=s.target;
  p.path=pathOf(p);
  if(twisted||s.brain){
    const limit=limitFor(s.target),set=[s.slide&&p.g.slide,s.warp&&new Set(p.g.warp),s.gate&&p.g.gate].filter(Boolean);
    for(const cells of set)if(shortestWithout(p,cells,limit)<=limit)return null;   // it can be won without its special squares
    if(s.slide>1)for(const c of p.g.slide)if(shortestWithout(p,new Set([c]),s.target)<=s.target)return null; // no square is there for show
    if(s.brain&&unplanned(p,pairs,limit)>s.brain)return null;
  }
  const x=p.path.filter(m=>m%2===0).length;
  if(Math.min(x,p.path.length-x)<Math.max(1,Math.floor(s.target/4)))return null; // neither player just watches
  return p;
}

// ---- Designed puzzles ----
// A puzzle drawn as rows of signs, split by spaces: # rock, A alien and a its target, M mirrored alien and m its target,
// + arrow square, @ spiral (two of them), p plate, g flower gate, . empty.
function fromMap(map){
  const rows=map.trim().split(/\s+/),n=rows.length,all=rows.join(''),find=s=>[...all].flatMap((x,c)=>x===s?[c]:[]),w=new Set(find('#')),kinds='c'.repeat(find('A').length)+'s'.repeat(find('M').length);
  const p={n,kinds,shared:true,size:(n*n)**kinds.length,walls:[...kinds].map(()=>w),start:[...find('A'),...find('M')],goal:[...find('a'),...find('m')],
    g:{n,walls:w,slide:new Set(find('+')),warp:find('@'),plate:new Set(find('p')),gate:new Set(find('g'))}};
  if(rows.some(r=>r.length!==n)||/[^#AaMm+@pg.]/.test(all)||!kinds||find('A').length!==find('a').length||find('M').length!==find('m').length||p.g.warp.length%2||p.g.warp.length>2||p.g.plate.size!==p.g.gate.size)throw new Error('Bad map: '+map);
  dress(p);const goals=pairings(kinds,true).map(o=>p.code(o.map(j=>p.goal[j]))),seen=explore(p,[0,1,2,3]);
  Object.assign(p,toGoal(p,goals.filter(g=>seen.dist[g]>=0),seen.q));delete p.q;
  p.shortest=p.left[p.code(p.start)];p.path=p.shortest>0?pathOf(p):[];
  return p;
}

// An easier puzzle of the same kind for a pair that is stuck: two or three moves on a tiny board. k counts how many they have had.
function backupFor(p,k=0){
  const l=p.g.gate.size?[13,14]:p.kinds.includes('s')?[18,19]:p.g.warp.length?[22,23]:p.g.slide.size?[9,10]:p.kinds.length>1?[3,4,5]:[1,2];
  return {level:l[k%l.length],variant:Math.floor(k/l.length)%4,kind:l[0]};
}

// Same level, mode and variant: same puzzle, on every device.
// SEEDS: puzzles of the paced game chosen beforehand, four per level, three signs each (--- where only fewer good ones were found). They load at once and are the same everywhere.
// Past the end of the list, and in the other modes, puzzles are made on the spot by the same rules.
const SEEDS='00200500800500d00h01e02402f04g04c0030a501f01j01x01304303d02709403005l05u02d08s04904f04x00n01p0000ai1fb1qj2cg09y1qi15x1rp27m0di17i0601k524w1el0fi2nn04o2ii0j017r27b15l239c3qd2yt9tf1y7q2mtga8loui0yk0l407e0320lg3b52md0ah0q906o00z0oc0b900o0cs0fs03o0b105i0hs0op0pf19d0uh02u02209b0410qh0n10n809r0uo0860900jj0qw22e2so1n12i02p24kx5b804n0bs0io01a0kg0531nc1lx0761iz0ha0m12nb2q10nz0ek0b000v00001f00b0jt0c10r606g0fx0j809z08d00p01a01y---4dk2ua2c01fk13p0b90be06303107a01l5p35p5g2ya0c00804d0a80iy0mr0et0il0zj0dm05s01f0700vc10m1bg1432vk2dl01p38m01j05507500243c21b2hm08304r0ck0e60dk0f70hm0cr0f201w09602q00r18l0r718f14c50d5cv2bn67q---06w---0440q50ro1d0053aj3km86l0m5s06v01t05g0ab0ba06g0rh05e0pb06z0zp0in1pl30b2t72al3f44587cd86p00w0210ss0qg0qr---0ed054aoi8pikndj7v07i03f0dq0gh01u0df0j103v2jk3qn02c3220gd04q1as06u0vy21s2f55om06a11p0kp0pi1j21bj0le1jmj5j75ohw06450m60br06c0650440e50hr05e1dg18e0lp37k0as0zv0mb1n702k2yf1lb15d00605v01t02g0s20ab0fk0820a61gm4pj3cl0270b000t0br01v04n08s09q0wf17b2qo2tb0gt17707s1u43124473qe1yz0sr05j019---0de01z---1870q84xs72c5l004w04s02d0bq06004r08f03k0gt0va27u21y20q04l1uo1hq2j34df58c29v0k00q60pg0280kl0ku05w0vkekd8dojhl80f09007c08900c0j606q0ha07y3032r50j623u0l01br1pd1gp1wz0hd1mb1kz04u02h0700ap0j10650wq0ov25312l1bf1pz04u08n00f03f09c00d05b0650ak07b0sn25g1ss1wj0tv1pw18y06i3b72440qo03k0mq06f0dm01z05c13x5ju3410gs0j908d0cv07w04w08t08m03904w26z1ws1yu1cy1u91ws0re05f1ue2hy15h29s07t0fu------05k0al0si0kt1lb2402nm20r01z01l03o06g03704g00o01c0x71ia1ky10s2lw0rj0k02hf00m0hm0tx2ma---0030490190hn0180m50rh0p81uj1dk2b102x01h05s03d07405i03d0991430kf13r17v2op3yu3bv2q40qq15r0ay1ys0di05206y---0ql0g60gk05b2m12ue0ot05d04506205g06507x04m0cm09p1uh0jz0bq1y410k0fl1k11by17t3h230c10s0bn0k00pn08r---04x0xp0fq0s77v57qv49r05i01v06c03z07703y00909f2st0az1q515207m1r41uj08c10r13i02x14c0k208q0p20ki0b80ib08f0r62ro0nh06s1ul04b05l03k02v0420ex07y0162dt01l2011jk---0gk29x2fp1m74d639h3m90i00lc---0b90nk05p05b0bt38g2kr2150xi07003p02l01b05600b00s02401o2ne0j82350qg0b90pv1m12bc2do0px2gx08x0bp---0f40bs0gz0pv03m1xr39d0xn17d07t07802500607u04707601w0db1ad16x0ge77y14x3up14e0280o101n02e03300l0wy05v0xx04y0460ey21c1pu3wq30q07503701s01003c01a0200dn0ri28p1jo02v16v1tj0bh1p71c91a82eo---0sg---09n0dq12a0oh0cp0cg1x102m30p1cy03j06t04o03p01s08807k02s09o27o2fb0je1gx1ek1l069y1ez08a1k919p0nv07r0ur0dt03k01b0n40c93rd0uy10413u02j094---07d05u0d30740340nc16y0o00l616t1ki0g50l50q31sd1mg1790oh08200y0oh0b20dq0nt0do2p80zi3g11wg04003203403601602200e031';
const seeded=(level,variant,k)=>random(level*7919+variant*104729+k*15485863+1000003);
function makeLevel(level,mode='full',variant=0){
  if(/^c\d$/.test(mode)){const p=fromMap(CHAPTERS[mode[1]][level-1]);return Object.assign(p,{level,mode,variant:0,limit:limitFor(p.shortest)})}      // c0 to c3: the chapters
  const s=spec(level,mode),v=[0,1,2,3].map(k=>(variant+k)%4).find(k=>SEEDS[((level-1)*4+k)*3]!=='-'),known=mode==='full'&&SEEDS.substr(((level-1)*4+v)*3,3),done=p=>Object.assign(p,{level,mode,variant,limit:limitFor(p.shortest)});
  if(known){const p=attempt(s,seeded(level,v,parseInt(known,36)));if(p)return done(p)}
  const rand=random(level*7919+variant*104729+(s.shared?1000003:17));
  for(let tries=1;;tries++){
    if(tries%3000===0){if(s.brain<.9)s.brain+=.15;else if(s.detours)s.detours=0;else s.target=s.target%12+1}   // safety net: a level always appears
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
