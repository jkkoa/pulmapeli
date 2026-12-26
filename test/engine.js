const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../engine.js','utf8')+';module.exports={makeLevel,attempt,buildKnown,seeded,SEEDS,spec,MODES,play,easier,follow,pairings,limitFor}';
const m={exports:{}};new Function('module',src)(m);
const {makeLevel,attempt,SEEDS,spec,MODES,play,easier,follow,pairings,limitFor}=m.exports;

let errors=0;
const fail=(...a)=>{errors++;console.error('FAIL:',...a)};

console.log('SEEDS length:',SEEDS.length,'gaps:',(SEEDS.match(/---/g)||[]).length);
if(SEEDS.length!==2400)fail('Expected 2400-char SEEDS');

// 1. Edge inputs & prototype-pollution mode guard
for(const bad of[0,-1,-100,NaN,Infinity,-Infinity]){
  const p=makeLevel(bad,'full',0);
  if(!p||p.level!==1)fail('Bad edge level',bad,p?.level);
}
const pm=makeLevel(1,'toString',-5);
if(pm.mode!=='full'||pm.variant!==0)fail('Bad mode/variant guard',pm.mode,pm.variant);

// 2. All 200 levels x 4 variants: speed, distinctness, independent play() verification, no adjacent warps
let worst=[];
for(let l=1;l<=200;l++){
  const seenStarts=new Set();
  for(let v=0;v<4;v++){
    const t=performance.now(),p=makeLevel(l,'full',v),d=performance.now()-t;
    worst.push([d,l,v]);
    const sig=p.start.join(',')+'|'+p.goal.join(',')+'|'+[...p.walls[0]].join(',');
    if(seenStarts.has(sig))fail('Duplicate variant',l,v);
    seenStarts.add(sig);
    // Independent replay via play()
    let at=p.start.slice();
    for(const k of p.path){
      const st=play(p.g,p.kinds,at,k);
      at=st[st.length-1];
    }
    const goals=pairings(p.kinds,true).map(o=>p.code(o.map(j=>p.goal[j])));
    if(!goals.includes(p.code(at))||p.left[p.code(at)]!==0)fail('Invalid path',l,v);
    if(p.path.length!==p.shortest)fail('Path length mismatch',l,v,p.path.length,p.shortest);
    // Adjacent warp guard
    if(p.g.warp.length===2){
      const [a,b]=p.g.warp,dist=Math.abs(a%p.n-b%p.n)+Math.abs(Math.floor(a/p.n)-Math.floor(b/p.n));
      if(dist<=1)fail('Adjacent warp',l,v,p.g.warp);
    }
  }
}

// 3. Parity lock check: neat +2 solves must visit ALL mix (L26-33) and endless (L50+) archetypes
const mixSeen=new Set();
for(let l=26;l<=33;l+=2)mixSeen.add(JSON.stringify(spec(l,'full')));
if(mixSeen.size<4)fail('L26-33 neat-pair parity lock',mixSeen.size);
const endSeen=new Set();
for(let l=50;l<50+18;l+=2){const s=spec(l,'full');endSeen.add(`${s.n}:${s.walls}:${s.kinds}:${s.slide}:${s.warp}:${s.gate}:${s.detours}`)}
if(endSeen.size!==MODES.full.endless.length)fail('Endless neat-pair parity lock',endSeen.size,MODES.full.endless.length);

// 4. detours:2 preserved on endless[6]
if(spec(56,'full').detours!==2)fail('endless[6] detours overwritten',spec(56,'full').detours);

// 5. easier() never stuck on target>2 and never jumps to more aliens
for(let l=1;l<=200;l++){
  const cur=spec(l,'full'),el=easier(l,'full'),es=spec(el,'full');
  if(cur.target>2&&el===l)fail('easier() stuck',l);
  if(es.kinds.length>cur.kinds.length)fail('easier() added aliens',l,'->',el);
}

// 6. All 6 modes smoke test
for(const mode of Object.keys(MODES)){
  for(const l of[1,5,15,30]){
    const p=makeLevel(l,mode,0);
    let at=p.start.slice();
    for(const k of p.path)at=play(p.g,p.kinds,at,k).pop();
    if(p.left[p.code(at)]!==0)fail('Mode replay failed',mode,l);
  }
}

worst.sort((a,b)=>b[0]-a[0]);
console.log('Top 8 slowest seeded loads (ms:level:var):',worst.slice(0,8).map(([d,l,v])=>`${d.toFixed(2)}ms@L${l}v${v}`).join(' | '));
if(errors){console.error('TOTAL ERRORS:',errors);process.exit(1)}
console.log('ALL ENGINE CHECKS PASSED (800 seeded + 6 modes + invariants)');
