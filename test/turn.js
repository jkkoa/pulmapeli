// Turning the iPad at the portals: the picture must be the same as if it had been opened that way round.
const {open}=require('./film.js');(async()=>{let bad=0;const f=[];
const where=p=>p.evaluate(()=>[...game.A.map(a=>[a.bx|0,a.by|0]),...['p0','p3','d0','d14','go'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.x|0,r.y|0,r.right|0,r.bottom|0]})]);
await Promise.all([[1080,810],[1366,1024],[1180,820],[844,390],[667,375]].map(async([w,h])=>{for(const[a,b]of[[w,h],[h,w]])for(const o of[0,1]){
  const see=async(x,y,turn)=>{const s=await open(turn?y:x,turn?x:y),p=s.p;await p.evaluate(async o=>{await go(120);for(let i=0;i<6;i++)game.book[0].done[i]=1;if(o){document.getElementById('p0').click();await go(60)}},o);if(turn){await p.setViewportSize({width:x,height:y});await p.evaluate(()=>{dispatchEvent(new Event('resize'));return go(60)})}const r=await where(p);
    if(turn){const n=`/tmp/turn-${x}-${o}.png`;await p.screenshot({path:n});f.push(n);const out=r.slice(o?4:2,o?7:4).filter(q=>q[0]<0||q[1]<0||q[2]>x||q[3]>y);if(out.length){bad++;console.log('BAD outside the screen',x,y,o,JSON.stringify(out))}}await s.b.close();return r};
  const[one,two]=[await see(a,b,false),await see(a,b,true)];const far=one.flat().some((v,i)=>Math.abs(v-two.flat()[i])>14);if(far){bad++;console.log('BAD after turning to',a,b,o?'open':'all four',JSON.stringify(one),JSON.stringify(two))}}}));
console.log('bad',bad)})()
