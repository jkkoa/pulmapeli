// node strip.js name level "moves" from count every [crop x y w h]   moves: R D L U, n = next, z = undo, a = again, . = wait 20 frames
const {open}=require('./film.js');(async()=>{
 const [,,name,level,moves,from,count,every,...cr]=process.argv;const {b,p}=await open();
 await p.evaluate(async l=>{await go(130);game.load(+l);await go(130)},level);
 const files=[];let f=0;const crop=cr.length?{x:+cr[0],y:+cr[1],width:+cr[2],height:+cr[3]}:undefined;
 const step=async n=>{for(let i=0;i<n;i++){await p.evaluate(()=>tick());if(f>=+from&&files.length<+count&&(f-from)%every===0){const q=`/tmp/${name}-${String(files.length).padStart(3,'0')}.jpg`;await p.screenshot({path:q,type:'jpeg',quality:88,clip:crop});files.push(q)}f++}};
 for(const m of moves){
  if(m==='.'){await step(20);continue}
  for(let i=0;i<90&&m!=='n'&&await p.evaluate(()=>game.busy);i++)await step(1);
  const k='RDLU'.indexOf(m);if(k>=0)await p.evaluate(k=>{game.hit(k)},k);if(m==='z')await p.evaluate(()=>document.getElementById('undo').click());if(m==='a')await p.evaluate(()=>document.getElementById('again').click());if(m==='n')await p.evaluate(()=>{document.getElementById("next").click()});
 }
 while(files.length<+count)await step(1);
 console.log(files.join(' '),'\n',await p.evaluate(()=>JSON.stringify([game.at,game.won,game.L.path])));await b.close()})();
