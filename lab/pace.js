const {E}=require('./m.js');
for(const[nm,skill]of[['quick pair, always neat',1],['middling pair',.5],['struggling pair',.15]]){const first={};let runs=40;for(let g=0;g<runs;g++){let l=1;const seen={};for(let k=1;k<=60;k++){const s=E.spec(l,'full');const tag=(t)=>{if(!seen[t]){seen[t]=k;(first[t]??=[]).push(k)}};if(s.slide)tag('slide');if(s.gate)tag('flower');if(/s/.test(s.kinds))tag('mirror');if(s.warp)tag('warp');if(s.n===5)tag('5x5');if(s.kinds.length===3)tag('third');
 let r=0;while(r<3&&Math.random()>(.45+.5*skill))r++;const neat=Math.random()<skill;l=r>=3?E.easier(l,'full'):E.follow(l,'full',s.target,neat?s.target:99,r);if(k===25)(first.at25??=[]).push(l)}}
 console.log(nm,Object.entries(first).map(([t,a])=>t+' '+a.sort((x,y)=>x-y)[a.length>>1]).join(', '))}
