const fs=require('fs');const o={...JSON.parse(fs.readFileSync('found.json')),...JSON.parse(fs.readFileSync('b.json')),...JSON.parse(fs.readFileSync('c.json')),...JSON.parse(fs.readFileSync('d.json'))};let s='',low=[];
for(let l=1;l<=200;l++){const k=[...o[l].pick];const ok=k.filter(x=>x.e>.4);if(ok.length<4)low.push(l+':'+ok.length);const g=(ok.length?ok:k);for(let v=0;v<4;v++)s+=(k[v]&&k[v].e>.4?k[v].k.toString(36).padStart(3,'0'):'---')}
console.log(s.length,'gaps',low.join(' '));fs.writeFileSync('seeds.txt',s)
