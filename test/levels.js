// Every puzzle of the chapters: solvable, no dead ends, needs both players, special squares needed, none twice.
const fs=require('fs'),{judge,report}=require('../lab/judge.js');const C=new Function(fs.readFileSync(__dirname+'/../levels.js','utf8')+';return CHAPTERS')();
let bad=0;const seen={};C.forEach((c,i)=>{if(c.length!==15){bad++;console.log('chapter',i+1,'has',c.length)}let lr=0,ud=0;c.forEach((m,k)=>{const j=judge(m,150),id=`${i+1}.${k+1}`;lr+=j.lr;ud+=j.ud;if(seen[j.shape])j.bad.push('same as '+seen[j.shape]);seen[j.shape]=id;if(j.bad.length){bad++;console.log(id,report(j))}});console.log('chapter',i+1,'presses: left/right',lr,'up/down',ud)});
console.log('bad',bad);
