const fs=require('fs');const src=fs.readFileSync(__dirname+'/../engine.js','utf8')+';module.exports={makeLevel,SEEDS,spec,MODES}';
const m={exports:{}};new Function('module',src)(m);const {makeLevel,SEEDS}=m.exports;
console.log('SEEDS',SEEDS.length);let worst=[];
for(let l=1;l<=150;l++){const t=performance.now(),p=makeLevel(l);const d=performance.now()-t;worst.push([Math.round(d),l]);let at=p.start,ok;for(const k of p.path)at=p.stages(at,k).pop();if(p.left[p.code(at)]!==0)console.log('BAD',l)}
worst.sort((a,b)=>b[0]-a[0]);console.log(worst.slice(0,8).join(' | '));
for(const l of[21,37,59,83,112])console.log(l,JSON.stringify([makeLevel(l).start,makeLevel(l).goal,makeLevel(l).path]));
