// Steps the page's own clock and takes JPEG frames. Usage: node film.js out.json-less name mode level "script" [w h]
const {chromium}=require('playwright');const fs=require('fs');
exports.open=async(w=1080,h=810,o={})=>{
  const b=await chromium.launch({args:['--no-sandbox']}),p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,...o})).newPage();
  p.on('pageerror',e=>console.log('PAGE ERROR',e.stack));p.on('console',m=>{if(m.type()==='error')console.log('console:',m.text())});
  await p.addInitScript(()=>{let q=[],t=0;window.requestAnimationFrame=f=>{q.push(f);return q.length};window.tick=async(ms=1000/60)=>{t+=ms;const r=q;q=[];for(const f of r)f(t);for(let i=0;i<6;i++)await null};window.go=async(n)=>{for(let i=0;i<n;i++)await tick()};
    let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647}});
  await p.goto('file://'+__dirname+'/../index.html');await p.evaluate(()=>game.setMode('full'));return {b,p};
};
