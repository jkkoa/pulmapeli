// every stored seed must give a puzzle straight away
const src=require('fs').readFileSync(__dirname+'/../engine.js','utf8');const E=new Function(src+';return {attempt,seeded,spec,SEEDS}')();const bad={};for(let l=1;l<=200;l++)for(let v=0;v<4;v++){const k=E.SEEDS.substr(((l-1)*4+v)*3,3);if(k!=='---'&&!E.attempt(E.spec(l,'full'),E.seeded(l,v,parseInt(k,36))))(bad[l]??=[]).push(v)}
console.log(JSON.stringify(bad));module.exports=bad;
