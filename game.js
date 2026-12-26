(() => {
'use strict';
// ---------------------------------------------------------------- small tools
const $=id=>document.getElementById(id),TAU=Math.PI*2,{sin,cos,abs,min,max,PI,hypot,exp,floor,round}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b=0)=>b+(a-b)*Math.random();
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const E={line:t=>t,in:t=>t*t,in3:t=>t*t*t,out:t=>1-(1-t)**2,out3:t=>1-(1-t)**3,io:t=>t*t*(3-2*t),
  back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,bounce:t=>1-abs(cos(t*PI*2.5))*(1-t)**2.2};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),cache=new Map(),inner=(m,k)=>{let v=m.get(k);if(!v)m.set(k,v=new Map());return v};
function mix(a,b,t){const step=round(clamp(t)*24);t=step/24;const m=inner(inner(cache,a),b);let v=m.get(step);if(!v){const x=rgb(a),y=rgb(b);v='#'+x.map((c,i)=>round(lerp(c,y[i],t)).toString(16).padStart(2,'0')).join('');m.set(step,v)}return v}
const BG='#0a0a1c',WHITE='#f2fbff',GRID='#4b58ba',CYAN='#25e0ff',ICE='#8fe6ff',PINK='#ff3d9a',ORANGE='#ff9f1c',GOLD='#ffd76a',ROCK='#98a8e0',ROCK_FILL='#282e5c',ROCK_IN='#5a67a6';
// Player role colors and violet mirrored alien colors/silhouettes preserved intentionally.
const LOOK={c:{line:'#b6ff33',fill:'#3f7d08',dark:'#2c5a08'},s:{line:'#b070ff',fill:'#5a24c8',dark:'#411a94'}};
const SKY=['#2f5a98','#6a3f9c','#2b7a86','#9a3f78','#4a55b8'];
const MAX_LEVEL=999,HOLD_MS=850;
// Pure C-major pentatonic note palette (Hz).
const NOTE={C4:262,D4:294,E4:330,G4:392,A4:440,C5:523,D5:587,E5:659,G5:784,A5:880,C6:1047};
const DIR_NAME=['Right','Down','Left','Up'];

// Precomputed constant geometry LUTs (zero Math.pow / Math.sqrt per frame).
const HEAD_X=new Float32Array(23),HEAD_Y=new Float32Array(23);
for(let i=0;i<=22;i++){const t=PI-i/22*PI,c=cos(t),s=sin(t);HEAD_X[i]=18.2*Math.sign(c)*abs(c)**.8;HEAD_Y[i]=13.5+13*s**.8}
const FOOT_X=new Float32Array(31),FOOT_Y=new Float32Array(31),FOOT_F=new Int8Array(31);
for(let i=0;i<=30;i++){const x=16.4-i/30*32.8,l=(x+17.01)/11.34,t=(l%1)*2-1;FOOT_X[i]=x;FOOT_Y[i]=4*(1-Math.sqrt(max(0,1-t*t)));FOOT_F[i]=floor(l)}
const WARP_N=36,WARP_R=new Float32Array(WARP_N+1),WARP_A=new Float32Array(WARP_N+1);
for(let i=0;i<=WARP_N;i++){const t=i/WARP_N;WARP_R[i]=.03+.36*t**.9;WARP_A[i]=t*TAU*1.95}

// Everything runs on one clock. Keyed tweens replace prior tweens on the same channel; scene-bound tweens auto-abort on scene change.
let now=0,scene=0,live=new Set(),activeUntil=0;
function wakeLoop(ms=700){activeUntil=max(activeUntil,now+ms);if(!rafId&&!document.hidden)rafId=requestAnimationFrame(loop)}
function cancelKey(key){for(const t of live)if(t.key===key){live.delete(t);t.r()}}
function clearSceneTweens(){for(const t of live)if(t.sc!==undefined&&t.sc!==scene){live.delete(t);t.r()}}
function tween(ms,f=()=>{},ease=E.line,delay=0,opt){
  if(opt?.key)cancelKey(opt.key);
  if(!opt?.passive)wakeLoop(delay+ms+300);
  return new Promise(r=>live.add({t:now+delay,ms:max(1,ms),f,ease,r,key:opt?.key,sc:opt?.sc,passive:!!opt?.passive}));
}
const stween=(sc,ms,f,ease=E.line,delay=0,key,passive=false)=>tween(ms,f,ease,delay,{sc,key,passive});
const ktween=(key,ms,f,ease=E.line,delay=0)=>tween(ms,f,ease,delay,{key});
const wait=(ms,sc)=>tween(ms,()=>{},E.line,0,sc===undefined?undefined:{sc});
function spring(x=0,k=300,d=18){return {x,v:0,to:x,k,d}}
function run(s,dt){for(let i=0;i<2;i++){const h=dt/2;s.v+=((s.to-s.x)*s.k-s.v*s.d)*h;s.x+=s.v*h}}
const settled=s=>abs(s.v)<.01&&abs(s.x-s.to)<.001;
function compactInPlace(arr,keep){let w=0;for(let i=0;i<arr.length;i++)if(keep(arr[i]))arr[w++]=arr[i];arr.length=w}

// ---------------------------------------------------------------- screen: a small pixel canvas, enlarged, with a soft glow on top
const view=$('view'),glow=$('glow'),big=document.createElement('canvas'),g=big.getContext('2d',{alpha:false}),lo=view.getContext('2d',{alpha:false}),gl=glow.getContext('2d',{alpha:false}),
  half=document.createElement('canvas'),hf=half.getContext('2d',{alpha:false}),
  menuBg=document.createElement('canvas'),mbg=menuBg.getContext('2d',{alpha:false});
let W=432,H=324,S=2.5,safe={t:0,b:0,l:0,r:0};const SS=2;
let menuDirty=true,menuSnap=false,resizeRaf=0;
function readSafe(){
  const cs=getComputedStyle(document.documentElement),px=k=>max(0,parseFloat(cs.getPropertyValue(k))||0);
  safe={t:px('--sat')/S,b:px('--sab')/S,l:px('--sal')/S,r:px('--sar')/S};
}
function fit(){
  const vv=self.visualViewport,vw=vv?vv.width:innerWidth,vh=vv?vv.height:innerHeight;if(!vw||!vh)return;
  S=vw>=vh?min(vw/432,vh/324):min(vw/300,vh/430);W=Math.ceil(vw/S);H=Math.ceil(vh/S);
  readSafe();
  big.width=W*SS;big.height=H*SS;view.width=W;view.height=H;half.width=max(1,W>>1);half.height=max(1,H>>1);glow.width=max(1,W>>2);glow.height=max(1,H>>2);
  menuBg.width=big.width;menuBg.height=big.height;menuSnap=false;menuDirty=true;
  for(const c of[view,glow]){c.style.width=W*S+'px';c.style.height=H*S+'px'}
  g.lineCap=g.lineJoin='round';skyCache.key='';if(L)frame(L.n);place();placeMenu();wakeLoop(300);
}
function onResize(){if(!resizeRaf)resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;fit()})}
// The board leans back. at() turns board squares (and a height) into a point on the screen.
let B={n:4,top:54,bot:252,w:328,k:.85,unit:1,cx:216};
function frame(n){
  const across=on('across'),top=safe.t+(across?88:63),botPad=safe.b+52+13,room=max(100,H-botPad-top);
  let w=min(W-40-safe.l-safe.r,room/.6,440);if(n===3)w*=.92;
  const h=clamp(room*.62,w*.6,w*.84),y=top+(room-h)*.5;B={n,top:y,bot:y+h,w,k:.85,unit:w/n/82,cx:W/2+(safe.l-safe.r)/2};
  skyCache.key='';
}
let bend=null;                                                // while one puzzle turns into the next, this moves every point of the board
function atOut(u,v,z,out,useBend=true){
  let k=1;if(useBend&&bend)[u,v,z,k]=bend(u,v,z);
  const s=1/(1/B.k-(v/B.n)*(1/B.k-1)),y=B.top+(s-B.k)/(1-B.k)*(B.bot-B.top);
  out[0]=B.cx+(u/B.n-.5)*B.w*s;out[1]=y-z*s*B.unit;out[2]=s*B.unit*k;return out;
}
function at(u,v,z=0,useBend=true){return atOut(u,v,z,[0,0,0],useBend)}
const P0=[0,0,0],P1=[0,0,0],P2=[0,0,0];
const cx=c=>c%L.n+.5,cy=c=>floor(c/L.n)+.5;
function trace(p,close){g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],p[i][1]):g.moveTo(p[i][0],p[i][1]);if(close)g.closePath()}
function line(p,col,w=2,close=false){trace(p,close);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function shape(p,fill,col,w=2){trace(p,true);if(fill){g.fillStyle=fill;g.fill()}if(col){g.strokeStyle=col;g.lineWidth=w;g.stroke()}}
const disc=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,max(0,r),0,TAU);g.fill()};
const oval=(u,v,r,k=36)=>Array.from({length:k},(_,i)=>at(u+r*cos(i/k*TAU),v+r*sin(i/k*TAU)));

// ---------------------------------------------------------------- things that float over the board
let waves=[],pulses=[],rings=[],bits=[],ghosts=[];
const wave=(u,v,amp,col,speed=6)=>{if(!calm.matches){waves.push({u,v,amp,col,speed,t:now});if(waves.length>9)waves.shift();wakeLoop(1150)}};
const ring=(u,v,col,r=.9,ms=460,z=0)=>{rings.push({u,v,col,r,ms,z,t:now});wakeLoop(ms+60)};
function burst(x,y,n,col,o={}){
  if(calm.matches)return;wakeLoop((o.ms||520)+60);
  for(let i=0;i<n;i++){const a=o.a===undefined?rnd(TAU):o.a+rnd(o.s||.6,-(o.s||.6)),p=rnd(o.v||90,(o.v||90)*.35);
    bits.push({x,y,vx:cos(a)*p,vy:sin(a)*p*(o.flat||1),g:o.g??160,ms:rnd(o.ms||520,(o.ms||520)*.5),t:now,col:Array.isArray(col)?col[i%col.length]:col,r:o.r||2})}
  if(bits.length>260)bits.splice(0,bits.length-260);
}
// A spark that runs along the dotted lines from one square to another: shows that two things belong together.
function pulse(a,b,col,ms,sc=scene){
  const s=c=>[cx(c),cy(c)],[x0,y0]=s(a),[x1,y1]=s(b),sx=Math.sign(x1-x0)||1,sy=Math.sign(y1-y0)||1,p=[[x0+sx/2,y0+sy/2],[x1-sx/2,y0+sy/2],[x1-sx/2,y1-sy/2]];
  if(calm.matches)return Promise.resolve();
  const q={p,col,x:0};pulses.push(q);
  return stween(sc,ms,t=>q.x=t,E.io).then(()=>scene===sc?stween(sc,160,t=>q.fade=t):0).then(()=>{const idx=pulses.indexOf(q);if(idx>=0)pulses.splice(idx,1)});
}
function along(p,t){let d=p.slice(1).map((q,i)=>abs(q[0]-p[i][0])+abs(q[1]-p[i][1])),s=d.reduce((a,b)=>a+b,0)*clamp(t),i=0;while(i<d.length-1&&s>d[i])s-=d[i++];const k=d[i]?clamp(s/d[i]):0;return [lerp(p[i][0],p[i+1][0],k),lerp(p[i][1],p[i+1][1],k)]}

// ---------------------------------------------------------------- the grid: only dots, but they behave like a stretched net
let net={r:0,ord:null};
const tileOrder=(n,f)=>{const o=Array.from({length:n*n},(_,i)=>i).sort((a,b)=>f(a)-f(b)),r=[];o.forEach((c,i)=>r[c]=i/max(1,n*n-1)*.72);return r};
const tileIn=(c,span=.28)=>net.ord?clamp((net.r-net.ord[c])/span):1;
const coldX=new Float32Array(512),coldY=new Float32Array(512);
function drawNet(){
  if(waves.length)compactInPlace(waves,w=>now-w.t<1100);
  if(!waves.length&&!pulses.length&&!net.ord&&!bend&&net.r>=1){          // at rest: one ready-made shape
    if(net.of!==B){net.of=B;net.path=new Path2D();const n=L.n,sub=n>4?7:9,dot=(u,v)=>{atOut(u,v,0,P0);net.path.rect(round(P0[0])-1,round(P0[1])-1,2,2)};for(let i=0;i<=n;i++)for(let k=0;k<=n*sub;k++){dot(k/sub,i);if(k%sub)dot(i,k/sub)}}
    g.fillStyle=GRID;g.fill(net.path);return;
  }
  const n=L.n,sub=n>4?7:9,hot=[],c=n/2;let cn=0;
  const heads=pulses.length?pulses.map(q=>[0,.07,.14,.21].map(k=>[...along(q.p,q.x-k),(1-k*3.6)*(1-(q.fade||0)),q.col])):null;
  const dot=(u,v)=>{
    let b;
    if(net.ord){
      b=0;const i0=floor(u-.001),i1=floor(u+.001),j0=floor(v-.001),j1=floor(v+.001);
      if(i0>=0&&i0<n){if(j0>=0&&j0<n)b=max(b,tileIn(j0*n+i0));if(j1!==j0&&j1>=0&&j1<n)b=max(b,tileIn(j1*n+i0))}
      if(i1!==i0&&i1>=0&&i1<n){if(j0>=0&&j0<n)b=max(b,tileIn(j0*n+i1));if(j1!==j0&&j1>=0&&j1<n)b=max(b,tileIn(j1*n+i1))}
    }else b=clamp(net.r*1.9-hypot(u-c,v-c)/n*1.25);
    if(b<=0)return;
    let up=(1-E.back(b))*-26,lit=0,col=WHITE;
    for(let wi=0;wi<waves.length;wi++){const w=waves[wi],age=(now-w.t)/1000,d=(hypot(u-w.u,v-w.v)-age*w.speed)/.42;if(d>-3&&d<3){const e=exp(-d*d)*(1-age/1.1)*w.amp;up+=e;if(e/5>lit){lit=e/5;col=w.col}}}
    if(heads)for(let hi=0;hi<heads.length;hi++){const h=heads[hi];for(let qi=0;qi<h.length;qi++){const q=h[qi],d=hypot(u-q[0],v-q[1]);if(d<.3){const e=(1-d/.3)*q[2]*1.6;if(e>lit){lit=e;col=q[3]}}}}
    atOut(u,v,up,P0);
    if(net.ord&&b<1){lit=max(lit,sin(b*PI)*.9);col=ICE}
    if(lit<.06&&b===1){coldX[cn]=round(P0[0])-1;coldY[cn]=round(P0[1])-1;cn++}
    else hot.push([round(P0[0])-1,round(P0[1])-1,mix(b<1?mix(BG,GRID,b):GRID,col,lit*.85),lit>.55?3:2]);
  };
  for(let i=0;i<=n;i++)for(let k=0;k<=n*sub;k++){dot(k/sub,i);if(k%sub)dot(i,k/sub)}
  if(cn){g.fillStyle=GRID;g.beginPath();for(let i=0;i<cn;i++)g.rect(coldX[i],coldY[i],2,2);g.fill()}
  for(let i=0;i<hot.length;i++){const h=hot[i];g.fillStyle=h[2];g.fillRect(h[0],h[1],h[3],h[3])}
}

// ---------------------------------------------------------------- squares
// Each thing has b, how far it has grown in (0 to 1).
const flowerSign=(u,v,r0,r1,w,z,col)=>{for(let j=0;j<5;j++){const a=-PI/2+j*TAU/5,p=[];for(let i=0;i<=12;i++){const t=i/6,s=t<=1?t:2-t,q=w*sin(PI*s**.65)**.8*(t<=1?1:-1),r=lerp(r0,r1,s);p.push(at(u+r*cos(a)-q*sin(a),v+r*sin(a)+q*cos(a),z))}shape(p,col)}};
const things={
  pad(o){
    const u=cx(o.c),v=cy(o.c)+.02,l=o.lit.x,b=clamp(o.b),r=(.33+.075*l)*(l>.5?E.out(b):1),col=o.look.line,p=oval(u,v,r,36),m=round(b*18);
    if(l>.02){g.globalAlpha=clamp(l)*.26;shape(p,col);g.globalAlpha=1}
    const half=[];for(let i=-m;i<=m;i++)half.push(p[(i+27+36)%36]);if(m>0)line(half,col,2+clamp(l)*.8);
    const k=clamp(b*3-2)*(1-clamp(l*1.6)),e=o.eye;if(k<=0)return;
    const wob=calm.matches?0:sin(now/700+o.c)*.012,up=o.hope,dim=mix(BG,col,.72+.28*up);
    for(const s of[-1,1]){atOut(u+s*.13,v-.31,0,P0);atOut(u+s*(.17+.03*up)*k+wob*(1+up),v-.31-(.055+.075*up)*k,0,P1);g.strokeStyle=dim;g.lineWidth=1.6;g.beginPath();g.moveTo(P0[0],P0[1]);g.lineTo(P1[0],P1[1]);g.stroke();disc(P1[0],P1[1],1.6*k*B.unit**.5,dim)}
    for(const s of[-1,1]){atOut(u+s*.09+e.x*.05,v+e.y*.05,0,P0);const h=max(.12,o.open);g.fillStyle=col;g.beginPath();g.ellipse(P0[0],P0[1],(2.3+.5*up)*P0[2]*k,(3.2+1.1*up)*P0[2]*k*h,0,0,TAU);g.fill()}
  },
  slide(o){
    const u=cx(o.c),v=cy(o.c),beat=calm.matches?.25:((now/1900)%1),f=o.fire;
    for(let k=0;k<4;k++){
      const mine=f>0&&o.dir===k,p=calm.matches?0:exp(-(((beat-.25)/.13)**2)),depth=k%2?.115:.085,arm=k%2?.10:.125;
      const caret=(q,col,w)=>line([-1,0,1].map(s=>at(u+DX[k]*(q-abs(s)*depth)+abs(DY[k])*s*arm,v+DY[k]*(q-abs(s)*depth)+abs(DX[k])*s*arm)),col,w);
      if(mine){for(let j=0;j<3;j++){const t=((now-o.t)/260+j/3)%1;g.globalAlpha=sin(t*PI)*clamp(f*1.5);caret(.08+t*.42,mix(ORANGE,'#fff1cf',.4+.5*t),3)}g.globalAlpha=1}
      const q=lerp(.05,.36,clamp(o.b,0,1.3))+(1-f)*.028*p;
      const a=clamp(o.b*2)*(f>0?(mine?1-f:1-.72*f):.82+.18*p);if(a>.02)caret(q,mix(BG,mix(ORANGE,GOLD,p*.5),a),2.6);
    }
  },
  warp(o){
    const u=cx(o.c),v=cy(o.c),b=clamp(o.b,0,1.2);if(b<=.02)return;
    const stop=round(WARP_N*min(1,b)),mul=1+o.kick.x,rot=o.rot;
    g.strokeStyle=mix(CYAN,WHITE,clamp(abs(o.vel)/16-.1)*.6);g.lineWidth=2;g.beginPath();
    for(let i=0;i<=stop;i++){const R=WARP_R[i]*mul,a=WARP_A[i]+rot;atOut(u+R*cos(a),v+R*sin(a),0,P0);i?g.lineTo(P0[0],P0[1]):g.moveTo(P0[0],P0[1])}
    g.stroke();
  },
  plate(o){
    const u=cx(o.c),v=cy(o.c)+.05,h=o.h.x*clamp(o.b,0,1.2),r=.33*clamp(o.b*1.2);if(r<=0)return;
    const loP=oval(u,v,r,30),hiP=loP.map(p=>[p[0],p[1]-h*B.unit]);
    const side=[...loP.slice(0,16),...hiP.slice(0,16).reverse()];shape(loP,'#6a1547',PINK);shape(side,'#6a1547');shape(hiP,mix('#2a1130',PINK,.12+.3*o.on),mix(PINK,'#ffd0e6',o.on*.4));
    line([loP[0],hiP[0]],PINK);line([loP[15],hiP[15]],PINK);flowerSign(u,v,.07+.12*o.on,.25+.06*o.on,.062-.01*o.on,h,mix('#ff9bcd','#fff0f7',o.on));
  },
  rock(o){
    atOut(cx(o.c)+o.j.x*.012,cy(o.c)+.28,o.z,P0);
    const x=P0[0],y=P0[1],s=P0[2]*clamp(o.b,0,1.2);if(s<=0)return;
    const t=o.j.x*.012,ct=cos(t),st=sin(t),sq=o.q.x,sx=1-sq*.6,sy=1+sq;
    const[out,...ins]=ROCKS[o.k];
    g.beginPath();for(let i=0;i<out.length;i++){const a=out[i][0],b=out[i][1],px=x+(a*sx*ct+b*st)*s,py=y-(b*sy*ct-a*st)*s;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();
    g.fillStyle=ROCK_FILL;g.fill();g.strokeStyle=ROCK;g.lineWidth=2;g.stroke();
    g.strokeStyle=ROCK_IN;g.lineWidth=1.2;
    for(let li=0;li<ins.length;li++){const l=ins[li];g.beginPath();for(let i=0;i<l.length;i++){const a=l[i][0],b=l[i][1],px=x+(a*sx*ct+b*st)*s,py=y-(b*sy*ct-a*st)*s;i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()}
  }
};
const ROCKS=[[[[-29,6],[-31,17],[-22,30],[-6,36],[12,34],[26,25],[30,11],[22,0],[-18,-2]],[[-21,29],[-9,22],[13,24],[25,25]],[[-9,22],[-14,7],[-17,-1]],[[13,24],[18,10],[21,0]]],
  [[[-30,8],[-24,23],[-10,32],[8,36],[24,29],[31,15],[26,1],[4,-3],[-20,-1]],[[-23,23],[-4,20],[23,29]],[[-4,20],[4,-2]]],
  [[[-27,3],[-31,16],[-18,33],[4,35],[21,32],[30,18],[27,4],[10,-2],[-14,-2]],[[-30,16],[-12,18],[6,26],[29,18]],[[-12,18],[-14,-1]],[[6,26],[4,34]]]];

// The gate is a flower built in 3D: every petal is hinged at the floor and its tip follows a little later.
function petal(o,j){
  const a=-PI/2+j*TAU/5,ca=cos(a),sa=sin(a),p=o.p[j],u=cx(o.c),v=cy(o.c)+.2-.18*clamp(p.a.x),N=8,Lp=lerp(.255,.33,clamp(p.a.x))*clamp(o.b,0,1.15);let r=lerp(.15,.10,p.a.x),z=0;
  const L1=[],L2=[],sway=calm.matches?0:sin(now/900+j*1.3)*.03;
  for(let i=0;i<=N;i++){
    const s=i/N,op=max(-.03,lerp(p.a.x,p.b.x,s)),shut=.8+s*1.62+sway*s,f=lerp(shut,.10-.12*s,op);
    const w=.165*sin(PI*(.16+.84*s**.85))**.8*clamp(o.b),Z=max(0,z);
    L1.push(at(u+r*ca-w*sa,v+r*sa+w*ca,Z));L2.push(at(u+r*ca+w*sa,v+r*sa-w*ca,Z));
    r+=cos(f)*Lp/N;z+=sin(f)*Lp/N*82;
  }
  const k=clamp(p.a.x),heldDim=o.held&&!(plate&&plate.down)?.65:1;
  shape([...L1,...L2.reverse()],mix('#6a1547','#8c1f5f',k*heldDim),mix(PINK,'#ff86bf',o.zap));
}
function stamens(o){
  const u=cx(o.c),v=cy(o.c)+.2-.1*clamp(o.p[0].a.x),op=clamp(o.p[0].a.x,0,1.2),b=clamp(o.b*1.6-.6)*(1-o.hug);if(b<=.02)return;
  const dimTip=o.held&&!(plate&&plate.down)?'#c89c50':GOLD;
  for(const[i,lean]of[[0,-1],[2,1],[1,0]]){
    const sway=((calm.matches?0:sin(now/620+i*2.1)*.02)+o.shake.x*.012)*(1-op*.5),h=lerp(29-abs(lean)*3,14,op)*b,sp=lerp(.075,.17,op)*lean*b,p=[];
    for(let k=0;k<=6;k++){const s=k/6;p.push(at(u+sp*s*s*(1+op*.2)+sway*s*s,v-.02*op,h*sin(s*PI/2*(1+op*.12))))}
    line(p,'#ffb8da',1.4);const t=p[6];disc(t[0],t[1],b*(2.5+.5*o.zap)*B.unit**.5,dimTip);
  }
}
function flower(o){for(const j of[0,1,4])petal(o,j);if(o.p[0].a.x<.6)stamens(o);for(const j of[2,3])petal(o,j);if(o.p[0].a.x>=.6)stamens(o)}
const setPetal=(o,j,x)=>{o.p[j].a.to=x};

// ---------------------------------------------------------------- aliens (identical green & violet silhouette preserved)
function alien(i){
  const k=L.kinds[i];
  return {isAlien:true,i,k,free:false,rest:0,gold:0,look:LOOK[k],side:k==='s'?-1:1,u:cx(at0[i]),v:cy(at0[i]),z:300,scale:1,q:spring(0,860,23),lean:spring(0,260,15),th:spring(0,190,19),turn:0,ex:spring(0,260,24),ey:spring(0,260,24),
    open:1,mood:'',moodT:0,hot:0,bubble:0,tips:null,walk:0,px:0,py:0,bx:0,by:0,s:1,sx:1,sy:1,ln:0,box:Array.from({length:56},()=>[0,0])};
}
let at0=[];
function aPt(a,x,y,out){const Y=y*a.sy;out[0]=a.bx+(x*a.sx+a.ln*Y)*a.s;out[1]=a.by-Y*a.s;return out}
function body(a){                                            // moves the body on: lean, antennae and feet all lag behind
  atOut(a.u,a.v+.3,a.z,P0,!a.free);a.bx=P0[0];a.by=P0[1];a.s=P0[2]*a.scale;
  const q=clamp(a.q.x+(calm.matches?0:asleep>1?.075*sin(now/900-a.i*.9):.04*a.rest*sin(now/430+a.i*1.3)),-.45,.6);
  a.sy=1+q;a.sx=1-q*.72;a.ln=a.lean.x;
}
function advanceAlien(a,dt){
  a.rest=clamp(a.rest+(busy&&!won?-6:2)*dt);run(a.q,dt);run(a.lean,dt);run(a.th,dt);run(a.ex,dt);run(a.ey,dt);
  atOut(a.u,a.v+.3,a.z,P0,!a.free);const vx=dt?(P0[0]-a.px)/dt:0;a.px=P0[0];
  a.lean.to=abs(vx)<3000?clamp(-vx*.00042,-.42,.42):0;a.walk+=abs(vx)*dt*.09;
  if(a.mood&&now>a.moodT)a.mood='';
  body(a);const c=cos(a.th.x+a.turn);
  if(!a.tips)a.tips=[-1,1].map(m=>{aPt(a,m*12.4*c,34,P1);return {x:P1[0],y:P1[1],vx:0,vy:0}});
  const cl=abs(c)<.25?.25*(c<0?-1:1):c;
  for(let j=0;j<2;j++){
    const t=a.tips[j],m=j?1:-1;aPt(a,m*12.4*cl,34,P1);
    if(calm.matches||hypot(P1[0]-t.x,P1[1]-t.y)>70){t.x=P1[0];t.y=P1[1];t.vx=t.vy=0;continue}
    for(let i=0;i<2;i++){const h=dt/2;t.vx+=((P1[0]-t.x)*820-t.vx*19)*h;t.vy+=((P1[1]-t.y)*820-t.vy*19)*h;t.x+=t.vx*h;t.y+=t.vy*h}
    const d=hypot(t.x-P1[0],t.y-P1[1]),m2=8*a.s;if(d>m2){t.x=P1[0]+(t.x-P1[0])/d*m2;t.y=P1[1]+(t.y-P1[1])/d*m2}
    const loY=P1[1]+3*a.s;if(t.y>loY){t.y=loY;t.vy=min(t.vy,0)}
  }
  a.gold=max(0,a.gold-dt*.5);
}
function fillOutline(a){
  const p=a.box,leanW=min(1,abs(a.lean.x)*9)*2.6;let k=0;
  for(let i=0;i<=22;i++)aPt(a,HEAD_X[i],HEAD_Y[i],p[k++]);
  aPt(a,16.6,7,p[k++]);
  for(let i=0;i<=30;i++){const lift=leanW>.01?max(0,sin(a.walk+FOOT_F[i]*2.1))*leanW:0;aPt(a,FOOT_X[i],FOOT_Y[i]+lift,p[k++])}
  aPt(a,-16.6,7,p[k++]);
  return p;
}
function drawAlien(a){
  if(a.scale<=.02)return;const s=a.s,lk=a.look,th=a.th.x+a.turn,p=fillOutline(a),col=mix(lk.line,WHITE,a.hot);
  const c=cos(th);
  for(let j=0;j<2;j++){
    const m=j?1:-1,t=a.tips[j];aPt(a,m*7.5*c,25.5,P0);aPt(a,m*9.4*c,31,P1);
    g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(P0[0],P0[1]);g.quadraticCurveTo(P1[0],P1[1],t.x,t.y);g.stroke();
    g.beginPath();g.arc(t.x,t.y,2.6*s,0,TAU);g.fillStyle=mix(lk.fill,GOLD,a.gold*1.6);g.fill();g.stroke();
  }
  // dark body, then the lit part: the same outline, held inside an ellipse up on the left
  shape(p,mix(lk.dark,lk.line,a.hot*.6));
  aPt(a,-4,19,P0);const mx=P0[0],my=P0[1],rx=20.5*s,ry=18*s;
  g.beginPath();
  for(let i=0;i<p.length;i++){
    const q=p[i],dx=q[0]-mx,dy=q[1]-my,d=hypot(dx/rx,dy/ry);
    const px=d>1?mx+dx/d:q[0],py=d>1?my+dy/d:q[1];
    i?g.lineTo(px,py):g.moveTo(px,py);
  }
  g.closePath();g.fillStyle=mix(lk.fill,lk.line,a.hot*.6);g.fill();
  line(p,col,2,true);
  const eye=mix(lk.line,WHITE,.76),sq=1+clamp(a.q.x,-.3,.4);
  for(const e of[-1,1]){
    const an=th+e*.5+a.ex.x*.28,w=cos(an);if(w<.12)continue;
    aPt(a,15*sin(an),15.5+a.ey.x*3.4,P0);const x=P0[0],y=P0[1],k=w/.88;g.strokeStyle=g.fillStyle=eye;g.lineWidth=2.1;
    if(a.mood==='happy'){g.beginPath();g.ellipse(x,y+2*s,3.4*s*k,4.4*s,0,PI*1.05,PI*1.95);g.stroke()}
    else if(a.mood==='ouch'){g.beginPath();g.moveTo(x-e*2.4*s*k*-1,y-3*s);g.lineTo(x-e*2.4*s*k,y);g.lineTo(x+e*2.4*s*k,y+3*s);g.stroke()}
    else if(a.mood==='sleepy'){g.beginPath();g.ellipse(x,y,3.2*s*k,3*s,0,.1*PI,.9*PI);g.stroke()}
    else if(a.open<.2){g.beginPath();g.moveTo(x-2.6*s*k,y);g.lineTo(x+2.6*s*k,y);g.stroke()}
    else{g.beginPath();g.ellipse(x,y,2.7*s*k,4.4*s*a.open*sq,0,0,TAU);g.fill()}
  }
  if(a.bubble>.02){aPt(a,0,17,P0);const x=P0[0],y=P0[1],r=27*s*a.bubble;g.globalAlpha=.16;disc(x,y,r,ICE);g.globalAlpha=1;g.strokeStyle=ICE;g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,r*(1+.03*sin(now/90)),r*(1-.03*sin(now/90)),0,0,TAU);g.stroke();g.beginPath();g.arc(x,y,r*.74,PI*1.1,PI*1.4);g.stroke()}
}
const feel=(a,mood,ms)=>{a.mood=mood;a.moodT=now+ms};
function look(a,d,ms=520){a.th.to=[.5,0,-.5,0][d];a.ey.to=[0,-.8,0,1][d];a.until=now+ms}
const foot=a=>at(a.u,a.v+.3);
function land(a,power=1){
  a.q.v=-10.5*power;const[x,y]=foot(a);
  wave(a.u,a.v,2.6*power,a.look.line);burst(x-11*a.s,y,2,mix(GRID,a.look.line,.5),{a:PI*1.08,s:.25,v:70*power,g:120,ms:300});burst(x+11*a.s,y,2,mix(GRID,a.look.line,.5),{a:-PI*.08,s:.25,v:70*power,g:120,ms:300});
}

// ---------------------------------------------------------------- sound: C-major pentatonic tones, iPadOS Safari safe, suspended when idle/muted
let au=null,auIdle=0;
function unlockAudio(){
  if(!on('sound'))return;
  try{
    au=au||new(self.AudioContext||self.webkitAudioContext)();
    if(au.state!=='running')au.resume().catch(()=>{});
  }catch{}
}
function suspendAudio(){
  clearTimeout(auIdle);auIdle=0;
  if(au&&au.state==='running')au.suspend().catch(()=>{});
}
function tone(f,ms=120,o={}){
  if(!on('sound'))return;
  try{
    au=au||new(self.AudioContext||self.webkitAudioContext)();
    if(au.state!=='running'){au.resume().catch(()=>{});if(!o.force)return}
    clearTimeout(auIdle);auIdle=setTimeout(suspendAudio,8000);
    const t=au.currentTime+(o.at||0)/1000,s=au.createOscillator(),v=au.createGain();
    s.type=o.type||'triangle';s.frequency.setValueAtTime(f,t);
    if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+ms/1000);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(o.vol||.12,t+.008);v.gain.exponentialRampToValueAtTime(.0008,t+ms/1000);
    s.connect(v).connect(au.destination);
    s.onended=()=>{try{s.disconnect();v.disconnect()}catch{}};
    s.start(t);s.stop(t+ms/1000+.02);
  }catch{}
}

// ---------------------------------------------------------------- top row, keys, sky
let sky={x:0,v:0,h:0,flash:0,tint:0,from:0},stars=Array.from({length:80},()=>({x:rnd(),y:rnd(),d:rnd(1,.25),p:rnd(TAU)}));
const skyCache={key:'',p:[]};
function drawSky(){
  const base=min(B.top-24,46+safe.t)+sky.h*90,R=W*3.2,col=mix(SKY[sky.from%5],SKY[sky.tint%5],sky.mix??1);
  const horizon=x=>base+R-Math.sqrt(max(0,R*R-(x-W/2)**2)),ew=energyWidth()/2+6,topY=safe.t;
  for(let i=0;i<stars.length;i++){const s=stars[i],x=(((s.x-sky.x*s.d)%1)+1)%1*W,y=4+topY+s.y*(B.top-topY+sky.h*70),len=abs(sky.v)*s.d*46;
    if(y>horizon(x)-4)continue;if(y>topY+6&&y<topY+30&&(x<62+safe.l||abs(x-W/2)<ew||x>W-70-safe.r))continue;
    const b=(.35+.3*s.d+(calm.matches?0:.25*sin(now/900+s.p)))*(1+sky.flash+.7*(sky.night||0));g.fillStyle=mix(BG,ICE,b);g.fillRect(round(x),round(y),max(1,len),1)}
  if(sky.fall){const t=(now-sky.fall.t)/700;if(t>1)sky.fall=null;else{const x=sky.fall.x+t*70,y=sky.fall.y+t*26;g.fillStyle=mix(BG,WHITE,sin(t*PI));for(let i=0;i<12;i++)g.fillRect(round(x-i*2),round(y-i*.75),i<4?2:1,1)}}
  const hk=`${W}:${round(base*4)}`;
  if(skyCache.key!==hk){skyCache.key=hk;skyCache.p=[];for(let i=0;i<=24;i++){const x=i/24*W;skyCache.p.push([x,horizon(x)])}}
  const p=skyCache.p;
  if(sky.flash>.01){const gr=g.createLinearGradient(0,base-26,0,base+4);gr.addColorStop(0,BG);gr.addColorStop(1,mix(BG,col,sky.flash*.75));g.fillStyle=gr;trace([[0,base-60],[W,base-60],...p.slice().reverse()],true);g.globalCompositeOperation='lighten';g.fill();g.globalCompositeOperation='source-over'}
  line(p,mix(col,WHITE,sky.flash*.6),2);
}
const FONT=['01110 11011 11011 11011 11011 11011 01110','00110 01110 00110 00110 00110 00110 01111','11110 00011 00011 00110 01100 11000 11111','11110 00011 00011 01110 00011 00011 11110','11011 11011 11011 11111 00011 00011 00011','11111 11000 11110 00011 00011 11011 01110','01110 11000 11000 11110 11011 11011 01110','11111 00011 00011 00110 00110 01100 01100','01110 11011 11011 01110 11011 11011 01110','01110 11011 11011 01111 00011 00011 01110'].map(r=>r.split(' '));
let title={n:1,q:spring(0,500,16),nudge:spring(0,480,14)};
function drawNumber(){
  const s=String(max(1,floor(title.n)||1)),ox=16+safe.l,oy=11+safe.t;
  [...s].forEach((d,i)=>{const glp=FONT[d];if(!glp)return;glp.forEach((r,j)=>[...r].forEach((b,k)=>{if(b==='1'){g.fillStyle=mix(ICE,WHITE,abs(title.q.x)*2);g.fillRect(ox+i*13+k*2,oy+j*2-title.q.x*14*(1+i*.4),2,2)}}))});
}
let cells=[];
const energyStep=()=>max(2,floor(min(12,(W-200-safe.l-safe.r)/max(1,cells.length)))),energyWidth=()=>cells.length*energyStep();
function drawEnergy(){
  if(!on('limit'))return;const st=energyStep(),x0=round(W/2-(cells.length*st-(st>8?4:st>4?2:1))/2),y0=12+safe.t,left=cells.filter(c=>c.on).length,low=left<=3&&!won;
  cells.forEach((c,i)=>{const w=max(1,st-(st>8?4:st>4?2:1)),h=11,x=x0+i*st,s=c.s.x,beat=low&&c.on&&!calm.matches?.5+.5*sin(now/170-i*.8):0;
    g.fillStyle='#2a4170';cell(x,y0,w,h);if(s>.02){const k=s*(1+beat*.12);g.fillStyle=low?mix(ORANGE,GOLD,beat*.7):mix('#34a9d0',WHITE,clamp(s-1)*3+c.f);if(abs(k-1)<.02)cell(x,y0,w,h);else box(x+w/2*(1-k),y0+h/2*(1-k),w*k,h*k,2)}});
}
const cell=(x,y,w,h)=>{if(w>3){g.fillRect(x+1,y,w-2,h);g.fillRect(x,y+1,w,h-2)}else g.fillRect(x,y,w,h)};
function box(x,y,w,h,r){r=min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill()}
const keys=[0,1,2,3].map(m=>({m,s:spring(0,900,26),a:spring(0,420,15),f:0,hint:0}));
let deck={x:0,rise:1,next:0,q:spring(0,380,14),arc:0};             // x: 0 = left/right pair on the left, 1 = on the right
const KW=()=>floor(min(76,(W-80-safe.l-safe.r)/4)),KH=35;
function keyBox(m){
  const w=KW(),pair=m%2,first=m===2||m===3;
  if(on('across')){
    const onTop=(pair===1)!==(deck.x>.5),x0=round(W/2-w-4)+(first?0:w+8);
    const y=onTop?safe.t+38-(1-deck.rise)*80:H-safe.b-52+(1-deck.rise)*70;
    return [x0,y,w,KH];
  }
  const left=16+safe.l,right=W-16-safe.r-2*w-8,k=pair?1-deck.x:deck.x;
  return [round(lerp(left,right,k))+(first?0:w+8),H-safe.b-52+(1-deck.rise)*70-(pair?6:-34)*deck.arc,w,KH];
}

// ---- setup: big keys + pixel icons over the dimmed board
const LETTERS={
  A:'01110 11011 11011 11111 11011 11011 11011',B:'11110 11011 11011 11110 11011 11011 11110',
  C:'01111 11000 11000 11000 11000 11000 01111',D:'11110 11011 11011 11011 11011 11011 11110',
  E:'11111 11000 11000 11110 11000 11000 11111',F:'11111 11000 11000 11110 11000 11000 11000',
  G:'01111 11000 11000 11011 11011 11011 01111',H:'11011 11011 11011 11111 11011 11011 11011',
  I:'111 010 010 010 010 010 111',J:'00111 00011 00011 00011 11011 11011 01110',
  K:'11011 11011 11110 11100 11110 11011 11011',L:'11000 11000 11000 11000 11000 11000 11111',
  M:'1100011 1110111 1111111 1101011 1100011 1100011 1100011',N:'11001 11001 11101 11111 11111 10111 10011',
  O:FONT[0].join(' '),P:'11110 11011 11011 11110 11000 11000 11000',
  Q:'01110 11011 11011 11011 11111 01110 00011',R:'11110 11011 11011 11110 11110 11011 11011',
  S:'01111 11000 11000 01110 00011 00011 11110',T:'111111 001100 001100 001100 001100 001100 001100',
  U:'11011 11011 11011 11011 11011 11011 01110',V:'11011 11011 11011 11011 11011 01110 00100',
  W:'1100011 1100011 1101011 1101011 1111111 1110111 1100011',X:'11011 11011 01110 00100 01110 11011 11011',
  Y:'110011 110011 011110 001100 001100 001100 001100',Z:'11111 00011 00110 01100 11000 11000 11111',
  '-':'0000 0000 0000 1111 0000 0000 0000','+':'000 010 010 111 010 010 000',
  ':':'00 11 11 00 11 11 00','/':'0001 0011 0010 0110 0100 1100 1000'};
for(const k in LETTERS)LETTERS[k]=LETTERS[k].split(' ');for(let i=0;i<10;i++)LETTERS[i]=FONT[i];
const GLYPH_CANVAS=new Map();
function word(t,x,y,col,k=2){                                 // centred on x, y (cached bitmap)
  const key=t+'|'+col+'|'+k;let c=GLYPH_CANVAS.get(key);
  if(!c){
    let w=-k;for(const ch of t){const glp=LETTERS[ch];w+=ch===' '?k*4:((glp?glp[0].length:4)+1)*k}
    c=document.createElement('canvas');c.width=max(1,w);c.height=7*k;
    const q=c.getContext('2d');q.fillStyle=col;let cx0=0;
    for(const ch of t){if(ch===' '){cx0+=k*4;continue}const glp=LETTERS[ch];if(!glp){cx0+=5*k;continue}
      glp.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='1')q.fillRect(cx0+i*k,j*k,k,k)}));cx0+=(glp[0].length+1)*k}
    if(GLYPH_CANVAS.size>120)GLYPH_CANVAS.clear();
    GLYPH_CANVAS.set(key,c);
  }
  g.imageSmoothingEnabled=false;g.drawImage(c,round(x-c.width/2),round(y-c.height/2));
}
const MICO={
  hint:['..####..','.######.','##.##.##','##.##.##','.######.','..####..','..####..','...##...'],
  soundOn:['...##.#.','..###..#','#####.#.','#####..#','#####.#.','..###..#','...##.#.'],
  soundOff:['...##...','..###...','#####.#.','#####..#','#####.#.','..###...','...##...'],
  fresh:['..####..','.#....#.','#..##..#','#......#','#..##..#','.#....#.','..####..'],
  bye:['..###...','.###....','###.....','###.....','###.....','.####...','..#####.'],
  seatSide:['........','.##..##.','####.###','.##..##.','........','........'],
  seatAcross:['..####..','..####..','........','........','..####..','..####..']
};
function drawMiniIcon(rows,x,y,col,k=2){
  const key='i|'+rows.join('')+'|'+col+'|'+k;let c=GLYPH_CANVAS.get(key);
  if(!c){c=document.createElement('canvas');c.width=rows[0].length*k;c.height=rows.length*k;const q=c.getContext('2d');q.fillStyle=col;rows.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='#')q.fillRect(i*k,j*k,k,k)}));GLYPH_CANVAS.set(key,c)}
  g.imageSmoothingEnabled=false;g.drawImage(c,round(x-c.width/2),round(y-c.height/2));
}
const menu={open:false,x:0,level:1,wait:0,hold:0,q:spring(0,420,17),tok:0},MW=()=>min(144,floor((W-40-safe.l-safe.r)/2)),MY=()=>round(max(safe.t+28,H/2-104));
const slot=(i,j)=>()=>[round(W/2)-MW()-4+i*(MW()+8),MY()+88+j*44,MW(),KH],plain=['#14406e','#0b2340'],other=['#27356f','#151d42'];
const MENU={
  less:{box:()=>[round(W/2)-MW()-4,MY()+24,56,KH],arrow:2,c:plain},
  more:{box:()=>[round(W/2)+MW()+4-56,MY()+24,56,KH],arrow:0,c:plain},
  hint:{box:slot(0,0),text:()=>'HINT',ico:()=>MICO.hint,c:plain},
  sound:{box:slot(1,0),text:()=>opts.sound?'SOUND ON':'SOUND OFF',ico:()=>opts.sound?MICO.soundOn:MICO.soundOff,c:plain,lit:()=>opts.sound},
  fresh:{box:slot(0,1),text:()=>'NEW PAIR',ico:()=>MICO.fresh,c:other},
  bye:{box:slot(1,1),text:()=>'GOODBYE',ico:()=>MICO.bye,c:other},
  across:{box:()=>[round(W/2)-MW()-4,MY()+88+2*44,MW()*2+8,KH],text:()=>opts.across?'ACROSS TABLE':'SIDE BY SIDE',ico:()=>opts.across?MICO.seatAcross:MICO.seatSide,c:other,lit:()=>opts.across},
  close:{box:()=>[W-38-safe.r,max(8,safe.t+6),28,28],c:plain}
};
for(const k in MENU)MENU[k].s=spring(0,900,26);
function drawLevelBadges(lv,y){
  const sp=spec(lv,mode),tags=[];
  tags.push([`${sp.n}X${sp.n}`,'#7d93d6']);
  if(sp.kinds.length>1)tags.push([`${sp.kinds.length}P`,'#b6ff33']);
  if(sp.slide)tags.push(['SLIDE',ORANGE]);
  if(sp.gate)tags.push(['GATE',PINK]);
  if(sp.kinds.includes('s'))tags.push(['MIRROR','#b070ff']);
  if(sp.warp)tags.push(['WARP',CYAN]);
  const gap=6;let tot=-gap;const widths=tags.map(([t])=>t.length*6+6);widths.forEach(w=>tot+=w+gap);
  let x=W/2-tot/2;
  for(let i=0;i<tags.length;i++){const[t,col]=tags[i],w=widths[i];word(t,x+w/2,y,col,1);x+=w+gap}
}
function drawMenu(){
  const t=menu.x;if(t<=.01)return;
  g.globalAlpha=.9*t;g.fillStyle=BG;g.fillRect(0,0,W,H);g.globalAlpha=t;const off=round((1-t)*14);
  word('LEVEL',W/2,MY()+4+off,'#7d93d6');
  word(String(menu.level),W/2+menu.q.x*20,MY()+24+KH/2+off,WHITE,4);
  drawLevelBadges(menu.level,MY()+72+off);
  for(const k in MENU){const m=MENU[k],[x,y0,w,h]=m.box(),y=y0+off,d=m.s.x*4.4;
    if(k==='close'){g.fillStyle=BG;g.fillRect(x,y0,w,h);const c=x+w/2,e=y0+h/2+m.s.x*2;g.fillStyle=ICE;for(let i=-6;i<6;i++){g.fillRect(round(c+i),round(e+i),2,2);g.fillRect(round(c+i),round(e-i-1),2,2)}continue}
    const lit=m.lit?.(),dimmed=(asleep===2&&(k==='hint'||k==='bye'));
    drawKey(x,y,w,h,m.s.x,lit?'#1f86b8':mix(m.c[0],CYAN,m.s.x*.25),lit?'#0f4a6b':m.c[1]);
    const txtCol=dimmed?'#4b5c8a':(m.lit&&!lit?'#8fb4d8':ICE);
    if(m.arrow!==undefined)arrow(x+w/2,y+h/2+d,m.arrow,.85,ICE);
    else if(m.ico){
      drawMiniIcon(m.ico(),x+15,y+h/2+d,txtCol,2);
      word(m.text(),x+20+(w-20)/2,y+h/2+d,txtCol,2);
    }else word(m.text(),x+w/2,y+h/2+d,txtCol,2)}
  g.globalAlpha=1;
}
function drawKey(x,y,w,h,s,face,edge){g.fillStyle=edge;box(x,y+5,w,h,9);g.fillStyle=face;box(x,y+s*4.4,w,h,9)}
const ARROW=[[14,0],[0,-13.500],[0,-4],[-13,-4],[-13,4],[0,4],[0,13.500]];
function arrow(x,y,m,k,col){const r=m*PI/2,c=cos(r),s=sin(r);shape(ARROW.map(([a,b])=>[x+(a*c-b*s)*k,y+(a*s+b*c)*k]),col)}
function drawKeys(){
  for(const k of(deck.arc?[0,2,1,3]:[0,1,2,3]).map(m=>keys[m])){const[x,y,w,h]=keyBox(k.m);if(y>H+4||y<-KH-8)continue;
    const h2=k.hint?(calm.matches?.7:.5+.5*sin(now/140))*(k.hint>1?1:.62):0,d=k.a.x*5;
    // Player role key colors preserved intentionally.
    drawKey(x,y,w,h,k.s.x,mix(k.m%2?mix('#27356f','#4a63cf',k.f):mix('#14406e','#2580cc',k.f),CYAN,h2*.7),k.m%2?'#151d42':'#0b2340');
    arrow(x+w/2+DX[k.m]*d,y+h/2+k.s.x*4.4+DY[k.m]*d,k.m,1,mix(ICE,WHITE,k.f));
  }
  if(deck.next>.01){const[x,y,w,h]=nextBox(),b=calm.matches?0:sin(now/260),s=deck.q.x;drawKey(x,y+(1-deck.next)*80,w,h,s,mix('#5fae12','#8ede2e',.5+.5*b),'#2c5a08');arrow(x+w/2+b*2.4,y+h/2+(1-deck.next)*80+s*4.4,0,1.15,'#f4ffd9')}
}
const nextBox=()=>{const w=min(170,W-60-safe.l-safe.r);return [W/2-w/2,H-safe.b-53,w,37]};
let tools={undo:spring(0,260,13),again:spring(0,120,13),fade:1,undoHint:0};
const ICON={undo:['.....#.........','....##.........','...###.........','..####.........','.###########...','.############..','..####.....###.','...###......###','....##.......##','.....#.......##','............###','...........###.','.....########..','.....#######...'],
  again:['.....#####...##','...#########.##','..###.....#####','.###.......####','###......######','##.......######','##.............','##.............','##...........##','###.........###','.###.......###.','..###.....###..','...#########...','.....#####.....']};
const pics=new Map();
function getIconCanvas(rows){
  let c=pics.get(rows);
  if(!c){c=document.createElement('canvas');c.width=c.height=20;const q=c.getContext('2d');q.fillStyle=ICE;rows.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='#')q.fillRect(i+10-floor(r.length/2),j+10-rows.length/2,1,1)}));pics.set(rows,c)}
  return c;
}
function icon(rows,x,y,a){
  const c=getIconCanvas(rows),o=g.globalAlpha;
  g.imageSmoothingEnabled=false;g.globalAlpha=o*(.25+.75*tools.fade);
  if(abs(a)<.01)g.drawImage(c,round(x-10),round(y-10));
  else{g.save();g.translate(x,y);g.rotate(a);g.drawImage(c,-10,-10);g.restore()}
  g.globalAlpha=o;
}
// Hold progress ring for kid-proof Setup open and Goodbye wake.
let holdUI={kind:null,t0:0,p:0,x:0,y:0,timer:0,ptr:-1};
function drawHoldRing(){
  if(!holdUI.kind||holdUI.p<=.02)return;
  const r=holdUI.kind==='setup'?16:26;
  g.strokeStyle=mix(GRID,CYAN,.5);g.lineWidth=2.4;g.beginPath();g.arc(holdUI.x,holdUI.y,r,0,TAU);g.stroke();
  g.strokeStyle=WHITE;g.lineWidth=3;g.beginPath();g.arc(holdUI.x,holdUI.y,r,-PI/2,-PI/2+TAU*holdUI.p);g.stroke();
}
function drawTools(){
  const ty=18+safe.t,ux=W-76-safe.r,ax=W-24-safe.r;
  if(tools.undoHint>.01){
    const pulseA=calm.matches?.7:.45+.45*sin(now/140);
    g.strokeStyle=mix(CYAN,WHITE,pulseA*.5);g.lineWidth=2.2;g.globalAlpha=pulseA*tools.undoHint;
    g.beginPath();g.arc(ux,ty,15,0,TAU);g.stroke();g.globalAlpha=hud;
  }
  icon(ICON.undo,ux,ty,tools.undo.x);icon(ICON.again,ax,ty,tools.again.x);
  const mx=16+safe.l+String(max(1,floor(title.n)||1)).length*13+10+title.nudge.x*6;
  g.fillStyle=mix('#687ac2',CYAN,clamp(abs(title.nudge.x)*2));
  for(let i=0;i<3;i++)g.fillRect(round(mx+i*5),round(17+safe.t),2,2);
}

// ---------------------------------------------------------------- one frame
let asleep=0,hud=1,invite=0,gone=[],trip=null,moving=false,shared=0,L=null,cellsAt=[],trail=[],won=false,busy=1,mode='full',num=1,turns=0,seen={},count={press:0,moves:0,undo:0,t:0},runs=0,swapped=null,T=[],A=[],gate=null,plate=null,blinkAt=1500,idleAt=0,undoRestart=null;
const uiSprings=[title.q,title.nudge,deck.q,tools.undo,tools.again,menu.q];
const upList=[];
function anyMenuSpringActive(){if(!settled(menu.q))return true;for(const k in MENU)if(!settled(MENU[k].s))return true;return false}
function isActiveMotion(){
  if(waves.length||pulses.length||rings.length||bits.length||ghosts.length||busy||holdUI.kind||now<activeUntil)return true;
  for(const t of live)if(!t.passive)return true;
  if(menu.x>.001&&menu.x<.999)return true;
  for(let i=0;i<uiSprings.length;i++)if(!settled(uiSprings[i]))return true;
  for(let i=0;i<keys.length;i++)if(!settled(keys[i].s)||!settled(keys[i].a)||keys[i].f>.01||keys[i].hint)return true;
  for(let i=0;i<cells.length;i++)if(!settled(cells[i].s)||cells[i].f>.01)return true;
  return false;
}
function advanceAll(dt){
  if(live.size){
    for(const t of Array.from(live)){
      if(!live.has(t))continue;
      if(t.sc!==undefined&&t.sc!==scene){live.delete(t);t.r();continue}
      if(now<t.t)continue;
      const p=clamp((now-t.t)/t.ms);
      if(p>=1)live.delete(t);
      t.f(t.ease(p));
      if(p>=1)t.r();
    }
  }
  if(holdUI.kind){holdUI.p=clamp((now-holdUI.t0)/HOLD_MS);if(holdUI.p>=1)completeHold()}
  for(let i=0;i<keys.length;i++){const k=keys[i];run(k.s,dt);run(k.a,dt);k.f=max(queued?.keep&&queued.m===k.m?.7:0,k.f-dt*5)}
  for(let i=0;i<cells.length;i++){const c=cells[i];run(c.s,dt);c.f=max(0,c.f-dt*4)}
  for(let i=0;i<uiSprings.length;i++)run(uiSprings[i],dt);
  for(const k in MENU){const s=MENU[k].s;const px=s.x;run(s,dt);if(abs(s.x-px)>.0005)menuDirty=true}
  if(abs(menu.q.v)>.01||abs(menu.q.x)>.001)menuDirty=true;
  // Pause background board simulation while Setup fully covers the screen.
  if(menu.x>=.999)return;
  sky.x+=sky.v*dt;
  const kEye=1-exp(-5*dt),kVel=1-exp(-2.6*dt);
  for(let ti=0;ti<T.length;ti++){
    const o=T[ti];
    if(o.type==='pad'){run(o.lit,dt);const a=near(o);o.hope=clamp(o.hope+(a&&!o.was&&abs(a.u-cx(o.c))+abs(a.v-cy(o.c))<1.1?5:-4)*dt);o.eye.x=lerp(o.eye.x,a?clamp((a.u-cx(o.c))*.7,-1,1):0,kEye);o.eye.y=lerp(o.eye.y,a?clamp((a.v-cy(o.c))*.7,-1,1):0,kEye)}
    else if(o.type==='warp'){run(o.kick,dt);o.vel=lerp(o.vel,calm.matches?0:.8,kVel);o.rot+=o.vel*dt}
    else if(o.type==='plate')run(o.h,dt);
    else if(o.type==='rock'){run(o.j,dt);run(o.q,dt)}
    else if(o.type==='gate'){run(o.shake,dt);o.zap=max(0,o.zap-dt*2.2);for(let pi=0;pi<5;pi++){const p=o.p[pi];run(p.a,dt);p.b.to=p.a.x;run(p.b,dt)}}
  }
  for(let i=0;i<A.length;i++){const a=A[i];if(a.until&&now>a.until){a.until=0;a.th.to=0;a.ey.to=0}advanceAlien(a,dt)}
  for(let i=0;i<gone.length;i++)advanceAlien(gone[i],dt);
  if(now>blinkAt&&A.length){const pads=Math.random()<.3,me=A,sc=scene;blinkAt=now+rnd(4200,1900);stween(sc,190,t=>{const o=abs(t*2-1);if(!pads)me.forEach(a=>a.open=o);else T.forEach(q=>{if(q.type==='pad')q.open=o})},E.line,0,undefined,true)}
  if(num===1&&!count.press&&!busy&&!asleep&&now>invite){if(invite){const sc=scene;[2,0,3,1].forEach((m,i)=>stween(sc,1,()=>{if(!busy&&!count.press&&!asleep){keys[m].s.v=17;keys[m].f=.55}},E.line,(i>>1)*650+(i%2)*110))}invite=now+(invite?5200:3800)}
  const gKey=`${turns}:${runs}`;
  if(!busy&&!won&&!asleep&&now-idleAt>400&&guess!==gKey){guess=gKey;prefetchNext()}      // whatever comes next is ready long before it is needed
  if(!busy&&!won&&!asleep&&now-idleAt>6500&&!calm.matches)fidget();
}
function near(o){
  const ox=cx(o.c),oy=cy(o.c);let best=null,bd=1e9;
  for(let i=0;i<A.length;i++){const a=A[i];if(a.k!==o.k||a.z>=60)continue;const d=hypot(a.u-ox,a.v-oy);if(d<bd){bd=d;best=a}}
  return best;
}
function drawBoard(){
  g.setTransform(SS,0,0,SS,0,0);g.globalAlpha=1;g.fillStyle=BG;g.fillRect(0,0,W,H);
  drawSky();
  if(L){
    drawNet();
    const isFlat=o=>o.type!=='rock'&&!(o.type==='gate'&&o.p[2].a.x<.6),shut=o=>o.type==='gate'?clamp(1-o.p[2].a.x/.6):1;
    g.fillStyle='#05050f';
    for(let i=0;i<T.length;i++){const o=T[i];if(o.type!=='rock'&&(o.type!=='gate'||isFlat(o)))continue;
      const z=o.z||0,r=(o.type==='gate'?.3*shut(o):.4)*clamp(1-z/170)*clamp(o.b);if(r<.02||z<0)continue;
      atOut(cx(o.c),cy(o.c)+.27,0,P0);g.beginPath();g.ellipse(P0[0],P0[1],r*82*P0[2],r*28*P0[2],0,0,TAU);g.fill()}
    for(let i=0;i<A.length;i++){const o=A[i],r=.29*clamp(1-o.z/170)*o.scale*(1-.4*max(0,o.q.x));if(r<.02||o.z<0)continue;
      atOut(o.u,o.v+.27,0,P0,!o.free);g.beginPath();g.ellipse(P0[0],P0[1],r*82*P0[2],r*28*P0[2],0,0,TAU);g.fill()}
    for(let i=0;i<T.length;i++){const o=T[i];if(isFlat(o))o.type==='gate'?flower(o):things[o.type](o)}
    if(rings.length){compactInPlace(rings,r=>now-r.t<r.ms);for(let i=0;i<rings.length;i++){const r=rings[i],t=(now-r.t)/r.ms;g.globalAlpha=(1-t)**1.3;const p=oval(r.u,r.v,.2+r.r*E.out3(t),30).map(q=>[q[0],q[1]-r.z*B.unit]);line(p,r.col,2.4*(1-t)+.6,true)}g.globalAlpha=1}
    if(ghosts.length){compactInPlace(ghosts,o=>now-o.t<240);for(let i=0;i<ghosts.length;i++){const o=ghosts[i];g.globalAlpha=(1-(now-o.t)/240)*.55;line(o.p,o.col,1.5,true)}g.globalAlpha=1}
    upList.length=0;
    for(let i=0;i<T.length;i++){const o=T[i];if(!isFlat(o))upList.push([cy(o.c),o])}
    for(let i=0;i<A.length;i++)upList.push([A[i].v+.01,A[i]]);
    for(let i=0;i<gone.length;i++)upList.push([gone[i].v+.01,gone[i]]);
    upList.sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<upList.length;i++){const o=upList[i][1];o.isAlien?drawAlien(o):o.type==='gate'?flower(o):things.rock(o)}
  }
  if(bits.length){compactInPlace(bits,b=>now-b.t<b.ms);for(let i=0;i<bits.length;i++){const b=bits[i],t=(now-b.t)/1000,k=1-(now-b.t)/b.ms;g.fillStyle=mix(BG,b.col,k*1.6);const r=k<.4?1:b.r;g.fillRect(round(b.x+b.vx*t),round(b.y+b.vy*t+b.g*t*t/2),r,r)}}
  if(hud>.01){g.globalAlpha=hud;drawNumber();drawEnergy();drawTools();g.globalAlpha=1}
  drawKeys();drawHoldRing();
}
let lastGlow=-999;
function draw(){
  if(menu.x>=.999){
    if(!menuSnap){drawBoard();mbg.drawImage(big,0,0);menuSnap=true;menuDirty=true}
    if(!menuDirty)return;
    menuDirty=false;
    g.setTransform(1,0,0,1,0,0);g.drawImage(menuBg,0,0);
    g.setTransform(SS,0,0,SS,0,0);drawMenu();
    lo.imageSmoothingEnabled=false;lo.drawImage(big,0,0,W,H);
    hf.imageSmoothingEnabled=gl.imageSmoothingEnabled=true;hf.drawImage(big,0,0,half.width,half.height);gl.drawImage(half,0,0,glow.width,glow.height);
    return;
  }
  menuSnap=false;
  drawBoard();
  if(menu.x>.01)drawMenu();
  lo.imageSmoothingEnabled=false;lo.drawImage(big,0,0,W,H);
  const glowGap=isActiveMotion()?32:95;
  if(now-lastGlow<glowGap)return;                             // time-gated soft glow (~30Hz active, ~10Hz idle)
  lastGlow=now;
  hf.imageSmoothingEnabled=gl.imageSmoothingEnabled=true;hf.drawImage(big,0,0,half.width,half.height);gl.drawImage(half,0,0,glow.width,glow.height);
}
let last=0,lastDraw=0,rafId=0;
function loop(t){
  if(document.hidden){rafId=0;return}
  rafId=requestAnimationFrame(loop);
  let dt=last?clamp((t-last)/1000,0,.034):1/60;last=t;
  for(const f of[1/60,1/120])if(abs(dt-f)<.0026)dt=f;          // browsers round the time: even steps look smoother
  now+=dt*1000;advanceAll(dt);
  const minGap=menu.x>=.999&&!menuDirty?1e9:isActiveMotion()?15:asleep===2?54:40; // 60Hz cap active, 24fps idle, 18fps asleep, 0fps static menu
  if(now-lastDraw>=minGap){lastDraw=now;draw()}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(rafId){cancelAnimationFrame(rafId);rafId=0}suspendAudio();clearTimeout(menu.hold);cancelHold()}
  else{last=performance.now();wakeLoop(300)}
});
addEventListener('blur',()=>{clearTimeout(menu.hold);cancelHold()});

// ---------------------------------------------------------------- moves
function hop(a,c,d,ms=262,h=14,sc=scene){
  const u=a.u,v=a.v,z0=a.z,U=cx(c),V=cy(c);let up=false;look(a,d);a.mood='';a.hot=0;a.q.v=-12;
  const vol=.12/Math.sqrt(max(1,A.length)),delay=a.i*22;
  // Pure C-major pentatonic step cues: violet mirrored L/R glides downward (A4->G4), green glides upward (E4->G4 / D4->E4).
  const stepSound=()=>{
    if(scene!==sc)return;
    if(a.k==='s'&&d%2===0)tone(NOTE.A4,90,{to:NOTE.G4,vol,at:delay});
    else if(a.k==='s')tone(NOTE.G4,90,{to:NOTE.A4,vol,at:delay});
    else tone(d%2?NOTE.E4:NOTE.D4,90,{to:d%2?NOTE.G4:NOTE.E4,vol,at:delay});
  };
  if(calm.matches)return stween(sc,ms,t=>{a.u=lerp(u,U,t);a.v=lerp(v,V,t);a.z=z0*(1-t)},E.io).then(()=>{if(scene!==sc)return;a.z=0;stepSound()});
  return stween(sc,ms,t=>{const p=clamp((t-.2)/.8);if(p>0&&!up){up=true;a.q.v=10}const m=p*.35+E.io(p)*.65;a.u=lerp(u,U,m);a.v=lerp(v,V,m);a.z=z0*(1-clamp(t/.2))+h*4*p*(1-p)}).then(()=>{if(scene!==sc)return;a.z=0;land(a);stepSound()});
}
function bump(a,d,hit,sc=scene){                               // it leans in, squashes against whatever is there and springs back
  const u=a.u,v=a.v,z0=a.z;let done=false;look(a,d,420);const far=d%2?.28:hit.thing?.38:hit.edge?.28:hit.pal?.34:.26;
  const vol=.1/Math.sqrt(max(1,A.length)),delay=a.i*18;
  return stween(sc,calm.matches?150:250,t=>{const p=t<.32?E.in(t/.32):t<.42?1:1-E.out3((t-.42)/.58);a.z=z0*(1-clamp(t/.3));a.u=u+DX[d]*far*p;a.v=v+DY[d]*far*p;
    if(t>=.32&&!done){done=true;a.q.v=d%2?-8:9;a.lean.v+=DX[d]*7;T.some(o=>o.was&&o.c===cellsAt[a.i])?feel(a,'happy',500):feel(a,'ouch',300);
      const o=hit.thing;
      if(o?.type==='rock')tone(NOTE.D4,85,{to:NOTE.C4,vol,at:delay});
      else if(o?.type==='gate')tone(NOTE.A4,75,{to:NOTE.G4,type:'sine',vol,at:delay});
      else if(hit.pal)tone(NOTE.G4,75,{to:NOTE.E4,type:'sine',vol,at:delay});
      else tone(NOTE.E4,80,{to:NOTE.D4,vol,at:delay});
      const[x,y]=at(a.u+DX[d]*.28,a.v+.2+DY[d]*.3,d%2?6:14);burst(x,y,4,[WHITE,a.look.line],{a:d*PI/2+PI,s:1,v:95,g:140,ms:340});
      if(o){if(o.type==='rock'){o.j.v=clamp(o.j.v+(DX[d]||.5)*150,-260,260);o.q.v=-3}if(o.type==='gate'){o.shake.v=clamp(o.shake.v+(DX[d]||.6)*180,-300,300);o.zap=1;o.p.forEach(p=>p.a.v-=1.6)}}
      else if(hit.edge)wave(a.u+DX[d]*.5,a.v+DY[d]*.5,3.6,a.look.line,5)}
  },E.line,hit.pal&&!calm.matches?55:0).then(()=>{if(scene!==sc)return;a.u=u;a.v=v;a.z=0});
}
async function zip(a,from,c,d,lastOne,sc=scene){               // thrown on by a slide square: low, long and fast
  const o=T.find(o=>o.type==='slide'&&o.c===from),u=a.u,v=a.v,U=cx(c),V=cy(c);look(a,d,600);
  if(o){o.dir=d;o.t=now;o.fire=1;stween(sc,620,t=>o.fire=1-E.in3(t));if(!calm.matches){a.q.v=max(a.q.v,-5);await stween(sc,85,t=>{a.u=u-DX[d]*.09*t;a.v=v-DY[d]*.09*t},E.out)}}
  if(scene!==sc)return;
  const[x,y]=foot(a);burst(x,y,6,[ORANGE,GOLD],{a:d*PI/2+PI,s:.7,v:150,g:60,ms:380,flat:.7});tone(NOTE.C5,170,{to:NOTE.A5,type:'sine'});
  a.q.to=d%2?.14:-.11;let g0=0;const u1=a.u,v1=a.v;
  return stween(sc,lastOne?185:140,t=>{a.u=lerp(u1,U,t);a.v=lerp(v1,V,t);a.z=calm.matches?0:2;if(now-g0>26&&!calm.matches){g0=now;ghosts.push({p:a.box.map(q=>[q[0],q[1]]),col:mix(a.look.line,ORANGE,.35),t:now})}},lastOne?E.out:E.line).then(()=>{if(scene!==sc)return;a.z=0;a.q.to=0;if(lastOne){a.q.v=d%2?-7:6;wave(a.u,a.v,3.4,ORANGE)}});
}
async function teleport(a,from,c,sc=scene){                    // twirls down into one spiral and pops out of the other
  const W1=T.find(o=>o.type==='warp'&&o.c===from),W2=T.find(o=>o.type==='warp'&&o.c===c);
  if(calm.matches){
    tone(NOTE.G5,180,{to:NOTE.C5,type:'sine'});
    await stween(sc,140,t=>a.scale=1-t,E.in);if(scene!==sc)return;
    a.u=cx(c);a.v=cy(c);a.tips=null;ring(a.u,a.v,CYAN,.55);tone(NOTE.C5,180,{to:NOTE.G5,type:'sine'});
    await stween(sc,160,t=>a.scale=t,E.out);if(scene!==sc)return;a.scale=1;a.z=0;return;
  }
  W1.vel=W2.vel=17;W1.kick.v=-3;pulse(from,c,CYAN,300,sc);tone(NOTE.G5,240,{to:NOTE.C4,type:'sine'});
  const v0=a.v;await stween(sc,215,t=>{a.v=v0-.26*E.in(t);a.turn=t*t*9;a.scale=1-E.in(t);a.z=9*sin(t*PI)-6*t});
  if(scene!==sc)return;
  a.u=cx(c);a.v=cy(c);a.tips=null;W2.kick.v=5;ring(a.u,a.v,CYAN,.55);const[x,y]=at(a.u,a.v);burst(x,y,10,[CYAN,WHITE],{a:-PI/2,s:1.1,v:150,g:260,ms:520});tone(NOTE.C4,240,{to:NOTE.G5,type:'sine'});a.q.v=6;
  const v2=a.v;await stween(sc,280,t=>{a.v=v2-.26*(1-E.out(t));a.scale=min(1.06,E.out(min(1,t*1.8))*1.06);a.turn=(1-E.out(t))*-7.5;a.z=34*4*t*(1-t)*.9});
  if(scene!==sc)return;
  a.v=v2;a.scale=1;a.turn=0;a.z=0;land(a,1.15);
}
const thingAt=c=>T.find(o=>o.c===c&&(o.type==='rock'||o.type==='gate'));
function hitBy(c,d,open){const x=c%L.n+DX[d],y=floor(c/L.n)+DY[d];if(x<0||y<0||x>=L.n||y>=L.n)return {edge:1};const to=y*L.n+x,o=thingAt(to);return {pal:cellsAt.includes(to),thing:o&&!(o.type==='gate'&&open)?o:null}}
const dirOf=(i,m)=>L.kinds[i]==='s'&&m%2===0?(m+2)%4:m;
const covered=j=>cellsAt.some((c,i)=>c===L.goal[j]&&L.kinds[i]===L.kinds[j]);
const coverIdx=j=>cellsAt.findIndex((c,i)=>c===L.goal[j]&&L.kinds[i]===L.kinds[j]);

function light(o){                                            // a target answers the moment its own alien arrives or leaves
  const idx=coverIdx(o.j),c=idx>=0;
  if(c===o.was&&idx===o.who)return;
  o.was=c;o.who=idx;o.lit.to=c?1:0;
  if(!c){compactInPlace(rings,r=>r.u!==cx(o.c)||r.v!==cy(o.c));return}
  o.lit.v=9;ring(cx(o.c),cy(o.c),o.look.line,.62);const a=A[idx],sc=scene;
  if(a){feel(a,'happy',900);stween(sc,260,t=>a.hot=a.mood==='happy'?.7*(1-t):0);
    if(!won)A.forEach(b=>{if(b!==a&&b.z<2){b.th.to=clamp(a.u-b.u,-.6,.6);b.ey.to=clamp(a.v-b.v,-.8,.8);b.until=now+620}})}
  const vol=.11/Math.sqrt(max(1,A.length));
  tone(NOTE.D5,180,{vol,at:o.j*25});tone(NOTE.A5,240,{vol,at:80+o.j*25});
}
const arrive=i=>{for(const o of T)if(o.type==='pad'&&o.c===cellsAt[i])light(o)};
function settleBoard(quiet){                                  // plates, gates and targets answer to where the aliens now stand
  const sc=scene;
  if(plate){
    const pressed=cellsAt.includes(plate.c),held=cellsAt.includes(gate.c);
    if(pressed!==plate.down){
      plate.down=pressed;plate.h.to=pressed?.6:6;const me=plate,f=me.on;
      ktween('plate-on',180,t=>{if(scene===sc)me.on=lerp(f,pressed?1:0,t)});
      tone(pressed?NOTE.C4:NOTE.G4,140,{to:pressed?NOTE.G4:NOTE.D4});
      if(pressed){ring(cx(plate.c),cy(plate.c),PINK,.5);if(!quiet)pulse(plate.c,gate.c,PINK,170,sc)}
    }
    // Visually distinguish unlocked-by-plate (1.0) from propped-open-only-by-occupant (0.52).
    const want=pressed?1:held?.52:0;
    if(want!==gate.want){
      const was=gate.want,me=gate;gate.want=want;
      [0,1,4,2,3].forEach((j,i)=>stween(sc,1,()=>{if(me.want===want)setPetal(me,j,want)},E.line,(want>was&&!quiet?30:0)+i*20));
      if(want===1&&was<1){
        me.zap=1;
        if(!quiet)tone(NOTE.G5,150,{to:NOTE.C6,type:'sine',vol:.09,at:90});
        stween(sc,1,()=>{const[x,y]=at(cx(me.c),cy(me.c),14);if(was<.5){burst(x,y,9,[GOLD,'#ffb8da'],{a:-PI/2,s:1.2,v:110,g:120,ms:700});ring(cx(me.c),cy(me.c),PINK,.42)}},E.line,110);
      }
    }
    const me=gate,h=me.hug;
    if(held!==me.held){me.held=held;if(!held&&!quiet)me.shake.v=clamp(me.shake.v+230,-300,300);ktween('gate-hug',held?160:320,t=>{if(scene===sc)me.hug=lerp(h,held?1:0,t)},held?E.line:E.back)}
  }
  for(const o of T)if(o.type==='pad')light(o);
}
function spend(){
  const c=cells.slice().reverse().find(c=>c.on);if(!c)return;
  c.on=false;const i=cells.indexOf(c);c.s.to=0;c.s.v=5;
  if(on('limit')){
    burst(W/2-energyWidth()/2+(i+.5)*energyStep(),17+safe.t,4,ICE,{v:60,g:180,ms:360});
    const rem=cells.filter(q=>q.on).length;
    if(rem>0&&rem<=3&&!won)tone([NOTE.C5,NOTE.D5,NOTE.E5][3-rem],95,{type:'sine',vol:.085,at:130}); // soft low-energy tick
  }
}
function refill(k,gap=26){
  const sc=scene;let n=0;
  cells.forEach((c,i)=>{if(!c.on&&i<k){c.on=true;stween(sc,1,()=>{if(c.on){c.s.to=1;c.s.v=9;c.f=.8}},E.line,n++*gap)}});
}

function say(txt){$('say').textContent=txt}
function panelSay(txt){const e=$('panel-say');if(e)e.textContent=txt}

async function press(m){
  if(won||busy||!L||asleep)return false;                        // one press at a time
  const me=L,sc=scene,before=cellsAt,open=!!plate&&before.includes(plate.c),stages=L.stages(before,m),to=stages[stages.length-1];
  busy=1;moving=true;drop();unhint();undoRestart=null;idleAt=now;count.press++;
  const moved=to.some((c,i)=>c!==before[i]);if(moved){trail.push(before);cellsAt=to;spend();count.moves++}
  for(const o of T)if(o.type==='pad'&&o.was)light(o);
  if(gate&&to.includes(gate.c))for(let j=0;j<5;j++)setPetal(gate,j,max(gate.want,.93));
  won=L.goal.every((_,j)=>covered(j));
  A.forEach((a,i)=>{if(gate&&before[i]===gate.c&&to[i]!==gate.c)a.gold=1});
  let was=before;
  for(let k=0;k<stages.length;k++){
    const s=stages[k];
    await Promise.all(s.map((c,i)=>{const a=A[i],d=dirOf(i,m);
      if(c===was[i])return k?0:bump(a,d,hitBy(c,d,open),sc);
      const last=stages.slice(k).every(q=>q[i]===c),end=()=>{if(last&&scene===sc)arrive(i)};
      if(!k)return hop(a,c,d,262,14,sc).then(end);
      if(L.g.warp.includes(was[i])&&L.g.warp.includes(c))return teleport(a,was[i],c,sc).then(end);
      return zip(a,was[i],c,d,!(stages[k+1]&&stages[k+1][i]!==c),sc).then(end)}));
    if(scene!==sc)return true;
    // Feedback when landing on a slide tile whose launch is blocked.
    if(k===0&&L.g.slide.size){
      const nextSt=stages[1];
      s.forEach((c,i)=>{if(c!==was[i]&&L.g.slide.has(c)&&(!nextSt||nextSt[i]===c)){
        const[x,y]=at(cx(c),cy(c),4);burst(x,y,5,[ORANGE,GOLD],{v:85,g:130,ms:280});tone(NOTE.D5,70,{to:NOTE.C5,type:'sine',vol:.07});
      }});
    }
    if(!k&&A.length>1&&!won&&stages.length===1&&s.every((c,i)=>c!==was[i]&&!covered(i))&&++shared%4===2){const[a,b]=A,d=clamp(b.u-a.u,-.45,.45);a.th.to=d;b.th.to=-d;a.until=b.until=now+330}
    was=s;
  }
  // Feedback when an alien stepped onto a warp whose partner exit was occupied (body-blocked).
  if(L.g.warp.length===2){
    const[wa,wb]=L.g.warp;
    for(let i=0;i<to.length;i++){
      if(to[i]!==before[i]&&(to[i]===wa||to[i]===wb)&&!stages.some((st,k)=>k>0&&L.g.warp.includes(stages[k-1][i])&&L.g.warp.includes(st[i])&&st[i]!==stages[k-1][i])){
        for(const w of T)if(w.type==='warp'){w.kick.v=-2.8;w.vel=-6}
        ring(cx(to[i]),cy(to[i]),CYAN,.48,360);tone(NOTE.E5,110,{to:NOTE.D5,type:'sine',vol:.08});
        break;
      }
    }
  }
  moving=false;settleBoard();say(on('limit')?`Moves left: ${L.limit-trail.length}`:'');
  if(won){drop();undos=0;return celebrate(me,sc),true}
  if(on('limit')&&trail.length>=L.limit){drop();undos=0;await runOut(me,sc)}
  if(scene===sc&&!asleep)resume();return true;
}
async function celebrate(me,sc){
  say('Solved');prepare();sync();
  await wait(170,sc);if(scene!==sc||!won||asleep)return;
  const cols=[...new Set(A.map(a=>a.look.line)),GOLD,CYAN],dance=(num+A.length)%3;
  stween(sc,1500,t=>sky.flash=sin(min(1,t*1.4)*PI*.5)*(1-E.in(t)*.6));
  [NOTE.C5,NOTE.E5,NOTE.G5,NOTE.C6].forEach((f,i)=>tone(f,260,{at:i*85}));
  A.forEach(a=>feel(a,'happy',99999));stween(sc,330,t=>deck.rise=1-E.in(t));stween(sc,240,t=>tools.fade=1-t);
  if(calm.matches){danced=true;stween(sc,200,t=>deck.next=t);if(early)return next();return}
  const small=(a,ms,h,turn)=>{a.q.v=-9;return stween(sc,70).then(()=>{if(scene!==sc)return;a.q.v=9;return stween(sc,ms,t=>{a.z=h*4*t*(1-t);a.turn=turn*sin(t*PI)})}).then(()=>{if(scene!==sc)return;a.z=0;a.turn=0;land(a,.7)})};
  stween(sc,420,t=>deck.next=t,E.back,260);
  await Promise.all(A.map((a,i)=>stween(sc,1,()=>{},E.line,i*(dance===1?170:70)).then(()=>scene===sc?small(a,dance===1?200:230,dance===1?22:16,dance===2?a.side*.9:0):0).then(()=>scene===sc&&dance===2?small(a,210,12,-a.side*.9):0)));
  if(scene!==sc||!won||asleep)return;
  if(early){danced=true;return next()}
  A.forEach(a=>a.q.v=-15);await wait(120,sc);if(scene!==sc||!won||asleep)return;
  A.forEach(a=>a.q.v=12);
  await Promise.all(A.map(a=>stween(sc,520,t=>{a.z=(A.some(b=>b!==a&&abs(b.u-a.u)<.1&&abs(a.v-b.v-1)<.1)?20:a.v<1?34:44)*(1-abs(2*t-1)**2.4);a.turn=a.side*TAU*E.io(clamp(t/.58))})));
  if(scene!==sc||!won||asleep)return;
  A.forEach(a=>{a.z=0;a.turn=0;land(a,1.25);wave(a.u,a.v,8,a.look.line,6.5);ring(a.u,a.v,a.look.line,1.5,700);const[x,y]=at(a.u,a.v,20);burst(x,y,22,cols,{a:-PI/2,s:1.3,v:230,g:300,ms:1000})});
  danced=true;if(early)return next();
  for(let r=1;scene===sc&&won&&!asleep;r++){await wait(1500,sc);if(scene!==sc||!won||busy===2||asleep)return;A.forEach(a=>{const s=r%2?a.side:-a.side;a.q.v=-5;stween(sc,300,t=>{if(busy===2)return;a.z=9*4*t*(1-t);a.turn=s*sin(t*PI)*.8}).then(()=>{if(busy===2||scene!==sc)return;a.turn=0;a.z=0;land(a,.6)})})}
}
// Out of moves: nobody lost. The aliens get sleepy, and bubbles carry them back while the energy fills up again.
async function runOut(me,sc){
  say('Out of moves. Back to the start.');A.forEach(a=>{feel(a,'sleepy',99999);a.q.to=-.16;a.th.to=0});tone(NOTE.E4,420,{to:NOTE.C4,type:'sine'});
  await wait(380,sc);if(scene!==sc||asleep)return;runs++;
  if(runs>=TRIES&&on('follow')){const to=easier(L.level,mode);done();await leave(me,sc);if(scene===sc&&!asleep)advance(to);return}
  trail=[];cellsAt=L.start.slice();refill(L.limit,38);tone(NOTE.C4,700,{to:NOTE.C5,type:'sine'});
  if(calm.matches){
    await Promise.all(A.map((a,i)=>{const u=a.u,v=a.v,U=cx(cellsAt[i]),V=cy(cellsAt[i]);a.q.to=0;return stween(sc,280,t=>{a.u=lerp(u,U,t);a.v=lerp(v,V,t);a.z=0},E.io).then(()=>{if(scene===sc){a.mood='';a.turn=0}})}));
  }else{
    await Promise.all(A.map(async(a,i)=>{const u=a.u,v=a.v,U=cx(cellsAt[i]),V=cy(cellsAt[i]);await stween(sc,200,t=>a.bubble=t,E.back,i*70);if(scene!==sc)return;a.q.to=0;
      await stween(sc,660,t=>{const p=E.io(t);a.u=lerp(u,U,p)+sin(t*PI*2)*.05;a.v=lerp(v,V,p);a.z=30*sin(t*PI)**.7;a.turn=sin(t*PI*2)*.3});if(scene!==sc)return;
      const[x,y]=at(a.u,a.v,16);burst(x,y,12,ICE,{v:130,g:90,ms:420});a.bubble=0;a.mood='';a.turn=0;a.z=0;land(a)}));
  }
  if(scene===sc&&!asleep){settleBoard();say(`Back to start. Moves left: ${L.limit}`)}
}
async function rewind(to,all){
  const sc=scene;busy=1;moving=!all;unhint();idleAt=now;lastKey=-1;count.undo++;
  if(all)trail=[];
  cellsAt=to;
  for(const o of T)if(o.type==='pad'&&o.was)light(o);
  // Pre-open gate petals if rewinding an alien onto the gate square.
  if(gate&&to.includes(gate.c))for(let j=0;j<5;j++)setPetal(gate,j,max(gate.want,.93));
  refill(L.limit-trail.length,all?14:0);
  if(all){tone(NOTE.G4,110,{type:'sine'});tone(NOTE.E4,120,{type:'sine',at:65});tone(NOTE.C4,170,{type:'sine',at:130})}
  else tone(NOTE.A4,130,{to:NOTE.E4,type:'sine'});
  await Promise.all(A.map((a,i)=>{const u=a.u,v=a.v,U=cx(to[i]),V=cy(to[i]),z0=a.z;
    if(U===u&&V===v)return stween(sc,80,t=>a.z=z0*(1-t));
    let g0=0;a.mood='';a.hot=0;a.th.to=clamp((u-U)*2,-.5,.5);a.until=now+360;
    return stween(sc,all?330:210,t=>{a.u=lerp(u,U,t);a.v=lerp(v,V,t);a.z=calm.matches?0:z0*(1-t)+8*sin(t*PI);if(now-g0>28&&!calm.matches){g0=now;ghosts.push({p:a.box.map(q=>[q[0],q[1]]),col:a.look.line,t:now})}},E.io).then(()=>{if(scene!==sc)return;a.z=0;land(a,.7)})}));
  if(scene===sc&&!asleep){settleBoard();moving=false;say(all?`Back to start. Moves left: ${L.limit}`:`Undone. Moves left: ${L.limit-trail.length}`);resume()}
}
// The adult ends the session: the board comes apart, the aliens step forward, wave, and fall asleep under the stars.
async function goodbye(){
  if(asleep)return;
  clearTimeout(menu.wait);menu.wait=0;clearTimeout(menu.hold);menu.hold=0;
  // Lock immediately before any await so concurrent coroutines and double-taps cannot race.
  const sc=++scene;clearSceneTweens();
  asleep=1;busy=1;moving=false;won=false;drop();unhint();sync();say('Goodbye');
  const n=L.n,K=A.length,gap=min(n*.36,n/(K+.4)),still=()=>scene===sc&&(asleep===1||asleep===2);
  const rise=deck.rise,fade=tools.fade,nx=deck.next,k=T.map(o=>o.b);
  stween(sc,380,t=>{deck.rise=rise*(1-t);deck.next=nx*(1-t);tools.fade=fade*(1-t)},E.in);
  stween(sc,600,t=>hud=1-t,E.line,250);
  cells.forEach((c,i)=>{c.on=false;stween(sc,1,()=>c.s.to=0,E.line,i*22)});
  rings.length=0;net.r=1;net.ord=tileOrder(n,()=>rnd());tone(NOTE.C5,500,{to:NOTE.G4,type:'sine'});
  stween(sc,calm.matches?300:1100,t=>{net.r=1-t;T.forEach((o,i)=>o.b=(k[i]||0)*tileIn(o.c,.2))},E.line,150).then(()=>{if(still())T.forEach(o=>o.b=0)});
  await wait(350,sc);if(!still())return;
  await Promise.all(A.map((a,i)=>{const u=a.u,v=a.v,z=a.z,U=n/2+(i-(K-1)/2)*gap,V=n*.62,s1=min(2,1.45*n/3);a.mood='';a.q.v=10;a.q.to=0;a.turn=0;a.bubble=0;
    return stween(sc,760,t=>{const p=E.io(t);a.u=lerp(u,U,p);a.v=lerp(v,V,p);a.scale=lerp(1,s1,p);a.z=calm.matches?0:z*(1-t)+30*4*t*(1-t)},E.line,i*130).then(()=>{a.z=0;if(still())land(a,.8)})}));
  if(!still())return;await wait(260,sc);
  const waveNotes=[NOTE.C5,NOTE.D5,NOTE.E5,NOTE.G5,NOTE.A5,NOTE.C6];
  for(let r=0;r<3;r++){
    if(!still())return;
    A.forEach((a,i)=>stween(sc,1,()=>{if(!still())return;feel(a,'happy',900);if(!calm.matches){a.lean.v=(r%2?-1:1)*a.side*8;a.q.v=5;a.th.to=(r%2?-1:1)*a.side*.28;a.until=0}const f=waveNotes[min(waveNotes.length-1,r+i)];tone(f,140,{to:waveNotes[min(waveNotes.length-1,r+i+1)],vol:.1/Math.sqrt(max(1,K))})},E.line,i*110));
    await wait(520,sc);
  }
  if(!still())return;A.forEach((a,i)=>{const nr=A[i?i-1:min(1,K-1)];a.mood='';a.th.to=clamp((nr.u-a.u)*.5,-.5,.5);a.ey.to=0});await wait(650,sc);if(!still())return;
  const lull=[[NOTE.G4,NOTE.C4],[NOTE.E4,NOTE.C4],[NOTE.D4,NOTE.C4]];
  A.forEach((a,i)=>stween(sc,1,()=>{if(still()){a.th.to=0;feel(a,'sleepy',1e9);a.q.to=-.12;const pair=lull[i%lull.length];tone(pair[0],900,{to:pair[1],type:'sine',vol:.09})}},E.line,i*420));
  ktween('sky-night',2200,t=>{if(still())sky.night=t});
  await wait(1500,sc);if(!still())return;asleep=2;sync();
  while(still()){
    const a=A[floor(rnd(K))];atOut(a.u+.12,a.v+.3,0,P0);
    if(!calm.matches)bits.push({x:P0[0]+6*a.s,y:P0[1]-30*a.s,vx:rnd(7,3),vy:-11,g:0,ms:1700,t:now,col:ICE,r:2});
    if(!calm.matches&&rnd()<.22)sky.fall={t:now,x:rnd(W*.8,W*.2),y:rnd(30+safe.t,8+safe.t)};
    await wait(900,sc);
  }
}
async function wake(){                                        // waking restores the exact puzzle, undo stack, energy, and player sides
  if(asleep!==2)return;
  const sc=++scene;clearSceneTweens();cancelKey('sky-night');
  const savedAt=cellsAt.slice(),savedTrail=trail.slice(),savedRuns=runs,savedCount={...count};
  asleep=3;sync();
  A.forEach(a=>{a.mood='';a.q.to=0;a.q.v=11;stween(sc,260,t=>a.z=calm.matches?0:14*4*t*(1-t)).then(()=>{a.z=0;if(scene===sc)land(a,.8)})});
  tone(NOTE.G4,240,{to:NOTE.E5});
  const from=sky.night||0;ktween('sky-night',500,t=>{sky.night=from*(1-t);hud=t});
  await wait(520,sc);if(scene!==sc)return;
  load(L.level,L.variant,savedAt,0,{trail:savedTrail,runs:savedRuns,count:savedCount});
}
function fidget(){                                            // left alone, they get restless together
  const sc=scene,stamp=idleAt=now-rnd(2500),still=()=>scene===sc&&!busy&&!asleep&&idleAt===stamp,w=floor(rnd(3));
  if(w===0){A.forEach(a=>{a.th.to=a.side*.7;a.until=now+1500});stween(sc,1,()=>A.forEach(a=>{if(still())a.th.to=-a.side*.7}),E.line,750)}
  if(w===1)A.forEach(a=>{a.q.v=-5;stween(sc,260,t=>{if(still())a.z=8*4*t*(1-t)},E.line,70).then(()=>{if(still()){a.z=0;land(a,.5)}})});
  if(w===2&&A.length>1){const[a,b]=A,d=Math.sign(b.u-a.u);a.th.to=d*.85;b.th.to=-d*.85;a.until=b.until=now+1300;stween(sc,1,()=>{if(still()){feel(a,'happy',700);feel(b,'happy',700)}},E.line,350)}
}

// ---------------------------------------------------------------- puzzles come and go
// The next puzzles are made by a helper outside the page's own thread, so play never pauses.
const made=new Map(),asked=new Set(),prefetchQ=[],keyOf=(l,m,v)=>m+':'+l+':'+v;
let helper=null,workerBusy=false,guess='';
function pumpWorker(){
  if(!helper||workerBusy||!prefetchQ.length)return;
  const job=prefetchQ.shift();
  const k=keyOf(job[0],job[1],job[2]);
  if(made.has(k)){asked.delete(k);return pumpWorker()}
  workerBusy=true;helper.postMessage(job);
}
try{
  const url=URL.createObjectURL(new Blob([$('engine').textContent+';onmessage=e=>{const[l,m,v]=e.data;const p=undress(makeLevel(l,m,v));postMessage(p,p.left?[p.left.buffer]:[])}'],{type:'text/javascript'}));
  helper=new Worker(url);URL.revokeObjectURL(url);
  helper.onmessage=e=>{workerBusy=false;keep(dress(e.data));pumpWorker()};
  helper.onerror=()=>{helper=null;workerBusy=false;asked.clear();prefetchQ.length=0};
}catch{helper=null}
function keep(p){
  const k=keyOf(p.level,p.mode,p.variant);
  asked.delete(k);
  made.set(k,p);
  if(made.size>8){const old=made.keys().next().value;made.delete(old);asked.delete(old)}
}
function ask(l,v=(seen[mode+l]||0)+(l===L.level?1:0)){
  l=min(MAX_LEVEL,max(1,floor(l)||1));
  const k=keyOf(l,mode,v);if(made.has(k)||asked.has(k))return;asked.add(k);if(asked.size>60)asked.clear();
  if(helper){if(prefetchQ.length>4)prefetchQ.shift();prefetchQ.push([l,mode,v]);pumpWorker()}
  else setTimeout(()=>{if(!made.has(k))keep(makeLevel(l,mode,v))},60);
}
function prefetchNext(){
  if(on('follow'))for(const m of[0,99])ask(follow(L.level,mode,L.shortest,m,runs));else ask(L.level+1);
  if(runs>=TRIES-1)ask(easier(L.level,mode));
}
const nextLevel=()=>min(MAX_LEVEL,on('follow')?follow(L.level,mode,L.shortest,count.moves,runs):L.level+1);
const prepare=()=>ask(nextLevel());
function build(){
  const o=[],add=(type,c,x={})=>o.push({type,c,b:0,z:0,...x});
  L.goal.forEach((c,j)=>add('pad',c,{j,k:L.kinds[j],look:LOOK[L.kinds[j]],lit:spring(0,260,15),hope:0,eye:{x:0,y:0},open:1,was:false,who:-1}));
  let r=L.level;for(const c of L.walls[0])add('rock',c,{k:r++%3,j:spring(0,420,12),q:spring(0,500,14)});
  for(const c of L.g.slide)add('slide',c,{fire:0,dir:0,t:0});for(const c of L.g.warp)add('warp',c,{rot:0,vel:calm.matches?0:.8,kick:spring(0,200,11)});
  for(const c of L.g.plate)add('plate',c,{h:spring(6,520,15),on:0,down:false});
  for(const c of L.g.gate)add('gate',c,{p:[0,1,2,3,4].map(()=>({a:spring(0,250,17),b:spring(0,280,13)})),want:0,zap:0,hug:0,shake:spring(0,260,8)});
  T=o;plate=T.find(o=>o.type==='plate')||null;gate=T.find(o=>o.type==='gate')||null;
}
function load(level,variant=0,where,go,keepState){
  const sc=++scene;clearSceneTweens();cancelKey('sky-night');cancelKey('plate-on');cancelKey('gate-hug');
  if(asleep){asleep=0;hud=1;sky.night=0}
  if(!go)trip=null;
  level=min(MAX_LEVEL,max(1,floor(level)||1));
  if(!keepState)turns++;
  busy=1;won=false;danced=early=false;undos=0;unhint();undoRestart=null;moving=false;drop();lastKey=-1;
  {const k=keyOf(level,mode,variant);L=made.get(k)||makeLevel(level,mode,variant);made.delete(k);asked.delete(k)}
  const oldN=B.n;frame(L.n);
  cellsAt=L.start.slice();
  trail=keepState?keepState.trail.slice():[];
  runs=keepState?keepState.runs:0;
  count=keepState?{...keepState.count}:{press:0,moves:0,undo:0,t:Date.now()};
  if(Array.isArray(where)&&where.length===cellsAt.length&&where.every((c,i)=>Number.isInteger(c)&&c>=0&&c<L.n*L.n&&!L.walls[i].has(c))&&L.left[L.code(where)]>0)cellsAt=where.slice();
  at0=cellsAt;waves.length=0;pulses.length=0;ghosts.length=0;rings.length=0;build();
  {const old=A,was=oldN;A=cellsAt.map((_,i)=>{const a=trip&&trip!=='leap'&&old[i];if(!a||a.k!==L.kinds[i])return alien(i);a.u*=L.n/was;a.v*=L.n/was;a.i=i;a.gold=0;return a});
    gone=trip&&trip!=='leap'?old.filter(a=>!A.includes(a)):[];
    for(const a of gone){a.u*=L.n/was;a.v*=L.n/was;const z=a.z;stween(sc,420,t=>a.z=z+330*t,E.in).then(()=>gone=gone.filter(q=>q!==a))}}
  bend=null;net.ord=null;
  cells=Array.from({length:L.limit},()=>({on:false,s:spring(0,520,17),f:0}));
  if(title.n!==num){title.n=num;title.q.v=9}
  store.set('level-'+mode,level);store.set('num',num);if(!menu.wait&&!menu.open)menu.level=level;
  menuDirty=true;sync();
  intro(L,sc,!!keepState);
}
async function intro(me,sc,resumed){
  const quick=calm.matches?.4:1,mid=L.n/2,how=calm.matches?null:trip;trip=null;net.r=0;
  refill(L.limit-trail.length,22);
  if(swapped===null)side(false);                                // first puzzle: snap sides in place
  if(deck.rise<1){const r=deck.rise;stween(sc,380,t=>deck.rise=lerp(r,1,t),E.back)}
  if(deck.next>0){const r=deck.next;stween(sc,200,t=>deck.next=r*(1-t),E.in)}
  const f=tools.fade;stween(sc,300,t=>tools.fade=lerp(f,1,t));
  if(how&&how!=='leap')await ARRIVE[how](me,sc);
  else{
    A.forEach(a=>{a.z=300});stween(sc,620*quick,t=>net.r=t,E.out);
    T.forEach((o,i)=>{const d=(170+hypot(cx(o.c)-mid,cy(o.c)-mid)*70+i*22)*quick;
      if(o.type==='rock'&&!calm.matches)dropIn(o,sc,d);else grow(o,sc,d)});
    stween(sc,1,()=>{moving=true},E.line,(520+A.length*90)*quick);
    await Promise.all(A.map((a,i)=>fall(a,sc,(520+i*100)*quick,230,330*quick)));
  }
  if(scene!==sc||asleep)return;
  bend=null;net.ord=null;net.r=1;A.forEach(a=>{a.free=false;a.mood='';a.q.to=0;a.turn=0;a.scale=1});
  settleBoard(true);
  // Choreograph role-swap right after landing so both children visibly see their keys trade sides!
  if(!resumed)side(true);
  idleAt=now;moving=false;sync();
  say(`Puzzle ${num}, level ${L.level}. ${L.limit-trail.length} moves.`);
  resume();
}
const grow=(o,sc,d)=>stween(sc,o.type==='pad'?480:560,t=>o.b=t,o.type==='pad'?E.io:E.back,d);
const dropIn=(o,sc,d)=>stween(sc,300,t=>{o.b=1;o.z=130*(1-t)},E.in,d).then(()=>{if(scene===sc){o.q.v=-6;o.j.v=rnd(60,-60);wave(cx(o.c),cy(o.c),2.2,ROCK)}});
const thud=(a,i)=>{land(a,1.35);wave(a.u,a.v,4.5,a.look.line);const vol=.11/Math.sqrt(max(1,A.length));tone([NOTE.C4,NOTE.E4,NOTE.G4][i%3],120,{to:NOTE.C4,vol,at:i*22})};
const fall=(a,sc,d,from,ms)=>stween(sc,ms,t=>a.z=from*(1-t),E.in,d).then(()=>{a.z=0;if(scene===sc)thud(a,a.i)});
// Aliens that came along fly to their new squares; new ones drop in from above.
function carry(me,sc,d,ms,top){
  const ms2=d+ms;stween(sc,1,()=>{moving=true},E.line,max(1,ms2-260));
  return Promise.all(A.map((a,i)=>{
    if(!a.free){a.z=300;return fall(a,sc,ms2-230+i*40,230,300)}
    const u=a.u,v=a.v,z=a.z,U=cx(cellsAt[i]),V=cy(cellsAt[i]);
    return stween(sc,ms,t=>{const p=E.io(t);a.u=lerp(u,U,p);a.v=lerp(v,V,p);a.z=z*(1-t*t*t)+(top+i*7)*sin(t*PI)},E.line,d+i*40).then(()=>{if(scene!==sc)return;a.u=U;a.v=V;a.z=0;a.free=false;a.mood='';if(a.bubble){const[x,y]=at(U,V,16);burst(x,y,12,ICE,{v:130,g:90,ms:420});a.bubble=0}thud(a,i)});
  }));
}
const DEG=PI/180;
const flipped=th=>(u,v,z)=>{const c=B.n/2,d=v-c,k=cos(th);return [u,c+d*k,z*max(0,k)+d*sin(th)*36,max(0,k)]};
const swirled=q=>(u,v,z)=>{const c=B.n/2,x=u-c,y=v-c,k=(1-q)**1.2,a=q*q*5.2+q*(hypot(x,y)/B.n)*3;return [c+(x*cos(a)-y*sin(a))*k,c+(x*sin(a)+y*cos(a))*k,z*k,k]};
const slid=(x,dir)=>(u,v,z)=>[u+dir*x*B.n*2.1*(1+(v/B.n-.5)*.35*(1-x)),v,z,1];
const LEAVE={
  async tiles(me,sc){
    const n=L.n,k=T.map(o=>o.b);net.ord=tileOrder(n,()=>rnd());
    A.forEach((a,i)=>{const z=a.z;stween(sc,220,t=>a.bubble=t,E.back,i*60);stween(sc,520,t=>a.z=lerp(z,30,t),E.io,i*60)});
    tone(NOTE.E4,500,{to:NOTE.E5,type:'sine'});
    await stween(sc,620,t=>{net.r=1-t;T.forEach((o,i)=>o.b=(k[i]||0)*tileIn(o.c,.2))},E.line,60);
  },
  async flip(me,sc){
    A.forEach((a,i)=>{const z=a.z;stween(sc,1,()=>{a.q.v=14},E.line,i*30);stween(sc,330,t=>a.z=lerp(z,40,t),E.out,i*30)});
    tone(NOTE.C4,300,{to:NOTE.G4,type:'sine'});
    await stween(sc,250,t=>bend=flipped(41*DEG*t),E.in,90);
  },
  async spiral(me,sc){
    A.forEach(a=>{a.free=false});tone(NOTE.G5,520,{to:NOTE.C4,type:'sine'});
    await stween(sc,520,t=>{bend=swirled(t);A.forEach(a=>a.turn=t*t*7*a.side)},E.in);
    if(scene===sc){const c=L.n/2;ring(c,c,CYAN,.9,520)}
  },
  async pass(me,sc){
    A.forEach((a,i)=>{const z=a.z;a.th.to=.5;a.until=now+900;stween(sc,1,()=>{a.q.v=12},E.line,i*45);stween(sc,330,t=>a.z=lerp(z,40,t),E.out,i*45)});
    tone(NOTE.C4,420,{to:NOTE.C5,type:'sine'});
    stween(sc,900,t=>sky.v=sin(t*PI)*1.1).then(()=>{if(scene===sc)sky.v=0});
    await stween(sc,330,t=>bend=slid(t,-1),E.in,70);
  }
};
const ARRIVE={
  async tiles(me,sc){
    const n=L.n;net.ord=tileOrder(n,c=>{const y=floor(c/n);return y*n+(y%2?n-1-c%n:c%n)});
    stween(sc,620,t=>net.r=t);T.forEach(o=>{const d=net.ord[o.c]*620+40;grow(o,sc,d)});
    await carry(me,sc,80,700,8);
  },
  async flip(me,sc){
    net.r=1;T.forEach(o=>o.b=1);bend=flipped(-139*DEG);
    stween(sc,430,t=>bend=flipped(-139*DEG*(1-t)),E.in).then(()=>{if(scene!==sc)return;bend=null;const n=L.n;for(const[u,v]of[[0,n],[n,n]])wave(u,v,5,ICE,7);tone(NOTE.C4,160,{to:NOTE.D4,vol:.12});for(const o of T)if(o.type==='rock'){o.q.v=-5;o.j.v=rnd(60,-60);const h=rnd(16,9);stween(sc,240,t=>o.z=h*4*t*(1-t))}});
    await carry(me,sc,60,640,6);
  },
  async spiral(me,sc){
    net.r=1;const c=L.n/2;bend=swirled(1);A.forEach((a,i)=>{const came=a.z<200;a.u=cx(cellsAt[i]);a.v=cy(cellsAt[i]);a.z=0;a.free=false;a.tips=null;if(came)feel(a,'happy',900)});
    T.forEach(o=>{o.b=1;if(o.type==='warp')o.vel=9});tone(NOTE.C4,560,{to:NOTE.G5,type:'sine'});ring(c,c,CYAN,1.4,620);wave(c,c,4,CYAN,5);
    stween(sc,1,()=>{moving=true},E.line,560);
    await stween(sc,700,t=>{bend=swirled(1-t);A.forEach(a=>a.turn=-7*(1-t)**2*a.side)},E.out3);if(scene!==sc)return;bend=null;
    await Promise.all(A.map((a,i)=>{a.q.v=7;return stween(sc,190,t=>a.z=12*4*t*(1-t),E.line,i*50).then(()=>{a.z=0;if(scene===sc)thud(a,i)})}));
  },
  async pass(me,sc){
    net.r=1;T.forEach(o=>o.b=1);bend=slid(1,1);
    stween(sc,520,t=>bend=slid(1-t,1),E.out3).then(()=>{if(scene===sc)bend=null});
    await carry(me,sc,0,600,8);
  }
};
const TRIPS=['leap','flip','tiles','spiral','pass'];
async function leave(me,sc=scene){                             // how they travel on: another way after every puzzle (time-based for 30/60/120Hz consistency)
  busy=2;sky.from=sky.tint;const how=calm.matches?'leap':TRIPS[(num-2+TRIPS.length)%TRIPS.length];trip=how;
  const f0=sky.flash;
  A.forEach(a=>{a.q.v=-9;a.bubble=0;a.mood='happy';a.moodT=now+9999;a.q.to=0});if(how==='leap')tone(NOTE.C4,420,{to:NOTE.C6,type:'sine'});
  stween(sc,280,t=>deck.next=1-t,E.in);await wait(calm.matches?1:110,sc);if(scene!==sc||asleep)return;
  sky.tint=num%5;
  if(how!=='leap'){stween(sc,900,t=>{sky.mix=t;sky.flash=f0*(1-t)**2});A.forEach(a=>a.free=true);rings.length=0;return LEAVE[how](me,sc)}
  T.forEach((o,i)=>{const b=o.b;stween(sc,230,t=>o.b=b*(1-t),E.in,60+i*18)});stween(sc,340,t=>net.r=1-t,E.in,90);
  if(calm.matches){stween(sc,300,t=>{sky.mix=t;sky.flash=f0*(1-t)});await wait(240,sc);return}
  stween(sc,950,t=>{sky.v=sin(t*PI)*1.5;sky.h=sin(t*PI)*.75;sky.mix=clamp(t*2-.5);sky.flash=f0*(1-t)**2},E.line).then(()=>{if(scene===sc){sky.v=sky.h=0}});
  A.forEach((a,i)=>stween(sc,1,()=>{a.q.v=12;a.q.to=.2},E.line,i*60));
  const z0=A.map(a=>a.z),t0=A.map(a=>a.turn),emitAt=A.map(()=>0);
  await Promise.all(A.map((a,i)=>stween(sc,400,t=>{a.z=z0[i]*(1-t)+330*t;a.turn=t0[i]*(1-t);if(now-emitAt[i]>=28){emitAt[i]=now;const[x,y]=at(a.u,a.v+.2,a.z);burst(x,y,1,a.look.line,{a:PI/2,s:.3,v:60,g:0,ms:420})}},E.in,i*60)));
}
function advance(level){const k=mode+level;load(level,seen[k]||0,null,1)}
function done(){const k=mode+L.level;seen[k]=(seen[k]||0)+1;num++}
async function next(){
  if(!won||busy===2)return;deck.q.v=14;if(!danced){early=true;return}      // early taps always queued, never ignored
  busy=2;early=false;const me=L,sc=scene,to=nextLevel();done();sync();await leave(me,sc);if(scene===sc&&!asleep)advance(to);
}
function side(move){                                          // the two pairs of keys trade places after every puzzle
  const to=on('swap')&&turns%2===0?1:0;if(to===swapped)return;const first=swapped===null;swapped=to;
  if(first||!move){cancelKey('side-swap');deck.x=to;deck.arc=0;place();return}
  const f=deck.x;
  ktween('side-swap',calm.matches?1:460,t=>{deck.x=lerp(f,to,E.io(t));deck.arc=calm.matches?0:sin(t*PI)},E.line,calm.matches?0:60).then(()=>{
    if(swapped!==to)return;
    deck.x=to;deck.arc=0;place();
    if(!calm.matches){[2,0,3,1].forEach((m,i)=>tween(1,()=>{keys[m].s.v=16;keys[m].f=.45},E.line,i*38));tone(NOTE.E5,110,{to:NOTE.G5,type:'sine',vol:.065})}
  });
  place(to);
}

// ---------------------------------------------------------------- real buttons lie over the drawn ones, for touch, keyboard and screen readers
function reorderKeyTabOrder(x){
  const parent=$('game'),anchor=$('next');
  const order=x?[3,1,2,0]:[2,0,3,1];                          // always matches visual left-to-right Tab order
  for(const m of order)parent.insertBefore($('k'+m),anchor);
}
function place(x=swapped||0){
  const k=deck.x,r=deck.rise,a=deck.arc;deck.x=x;deck.rise=1;deck.arc=0;
  // p=2 creates a clean ~10px neutral gap between paired arrow hitboxes and more clearance below the board.
  const put=(id,[ax,ay,aw,ah],p=2)=>{
    const lx=max(0,(ax-p)*S),ty=max(0,(ay-p)*S),rw=min(W*S-lx,(aw+2*p)*S),rh=min(H*S-ty,(ah+2*p)*S);
    $(id).style.cssText=`left:${lx}px;top:${ty}px;width:${max(1,rw)}px;height:${max(1,rh)}px`;
  };
  for(let m=0;m<4;m++)put('k'+m,keyBox(m),2);deck.x=k;deck.rise=r;deck.arc=a;
  reorderKeyTabOrder(x);
  put('next',nextBox(),2);
  put('undo',[W-96-safe.r,safe.t,42,40],0);
  put('again',[W-44-safe.r,safe.t,42,40],0);
  put('setup',[2+safe.l,2+safe.t,String(max(1,floor(title.n)||1)).length*13+36,30],0);
  put('wake',[0,0,W,H],0);
}
const store={get(k){try{return localStorage.getItem('neon2-'+k)}catch{return null}},set(k,v){try{localStorage.setItem('neon2-'+k,v)}catch{}}};
const opts={swap:true,follow:true,limit:true,sound:false,across:false},on=id=>opts[id],saved=()=>min(MAX_LEVEL,max(1,floor(+store.get('level-'+mode))||1));
function sync(){
  $('next').hidden=!won||busy===2||!!asleep;
  for(let m=0;m<4;m++)$('k'+m).hidden=won||!!asleep;
  $('undo').hidden=$('again').hidden=won||!!asleep;
  $('setup').hidden=asleep===1||asleep===3;
  $('wake').hidden=asleep!==2;
  place();
}
let danced=false,early=false,undos=0,queued=null,lastKey=-1,hintId=0,hintState={u:-1,tier:0};
function unhint(){hintId++;tools.undoHint=0;hintState={u:-1,tier:0};keys.forEach(k=>k.hint=0)}
function drop(){if(queued){keys[queued.m].s.to=0;queued=null}}
function resume(){busy=0;if(undos){undos--;drop();if(trail.length)return stepBack();undos=0}const q=queued;drop();if(q&&(q.keep||now-q.t<90))hit(q.m)}
function hit(m){
  const k=keys[m];
  if(won||asleep)return;
  unlockAudio();wakeLoop(600);
  if(busy){                                                   // the partner's press waits its turn, half down and lit; the same pair of keys counts only just before landing, so mashing stays harmless
    k.s.v=14;if(moving&&(lastKey<0||lastKey%2!==m%2)){drop();queued={m,t:now,keep:1};k.s.to=.6;return}
    k.s.to=.6;tween(80).then(()=>{if(!queued?.keep||queued.m!==m)k.s.to=0});if(moving&&!queued?.keep)queued={m,t:now};return}
  lastKey=m;
  k.s.v=26;k.s.to=1;k.a.v=15;k.f=1;k.hint=0;tween(90).then(()=>k.s.to=0);press(m);
}
// Assistive-tech double-fire guard: suppress synthetic click(detail===0) within 350ms of pointerdown on the same control.
const ptrStamp=new WeakMap();
const tap=(id,f)=>{
  const b=$(id);
  b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();unlockAudio();ptrStamp.set(b,performance.now());f(e)});
  b.addEventListener('click',e=>{if(e.detail===0&&performance.now()-(ptrStamp.get(b)||0)>350){unlockAudio();f(e)}});
};
for(let m=0;m<4;m++)tap('k'+m,()=>hit(m));
for(const e of['gesturestart','dblclick','contextmenu'])document.addEventListener(e,e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(menu.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(asleep===2&&(e.key===' '||e.key==='Enter')){e.preventDefault();unlockAudio();wake();return}
  if(asleep)return;
  const m=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key);
  if(m>=0){e.preventDefault();hit(m)}
});
function stepBack(){tools.undo.v=-9;rewind(trail.pop(),false)}
tap('undo',()=>{
  if(busy){tools.undo.v=-6;if(moving&&undos<3)undos++}
  else if(trail.length){undoRestart=null;stepBack()}
  else if(undoRestart){const s=undoRestart;undoRestart=null;trail=s.trail.slice();tools.undo.v=-9;rewind(s.at.slice(),false)}
  else tools.undo.v=-3.5;
});
tap('again',()=>{
  if(busy||!trail.length)tools.again.v=-3.5;
  else{undoRestart={trail:trail.slice(),at:cellsAt.slice()};tools.again.x=-TAU;rewind(L.start.slice(),true)}
});
tap('next',next);

// Hold-to-open Setup and Hold-to-wake Goodbye (prevents accidental child taps while keyboard/click remains instant).
function startHold(kind,x,y,ptrId){
  cancelHold();
  holdUI={kind,t0:now,p:.02,x,y,ptr:ptrId};
  wakeLoop(HOLD_MS+200);
}
function cancelHold(shortTap=false){
  const was=holdUI.kind;
  holdUI.kind=null;holdUI.p=0;holdUI.ptr=-1;
  if(shortTap&&was==='setup'){title.nudge.v=12;wakeLoop(400)}
  if(shortTap&&was==='wake'&&asleep===2){
    // Child patting sleeping alien gets a cozy wiggle/snore without waking!
    A.forEach(a=>{a.q.v=-6;const[x,y]=at(a.u+.12,a.v+.3,0);burst(x+6*a.s,y-26*a.s,3,ICE,{a:-PI/2,s:.5,v:35,g:0,ms:500})});
    tone(NOTE.C4,140,{to:NOTE.D4,type:'sine',vol:.06});
  }
}
function completeHold(){
  const kind=holdUI.kind;holdUI.kind=null;holdUI.p=0;holdUI.ptr=-1;
  if(kind==='setup'){tone(NOTE.G5,90,{type:'sine',vol:.07});openMenu(true)}
  else if(kind==='wake'&&asleep===2)wake();
}
const setupBtn=$('setup');
setupBtn.addEventListener('pointerdown',e=>{
  if(e.button>0||menu.open)return;e.preventDefault();unlockAudio();ptrStamp.set(setupBtn,performance.now());
  startHold('setup',22+safe.l+String(max(1,floor(title.n)||1)).length*6,17+safe.t,e.pointerId);
});
setupBtn.addEventListener('pointerleave',()=>{if(holdUI.kind==='setup')cancelHold(true)});
setupBtn.addEventListener('click',e=>{if(e.detail===0&&performance.now()-(ptrStamp.get(setupBtn)||0)>350){unlockAudio();openMenu(true)}});

const wakeBtn=$('wake');
wakeBtn.addEventListener('pointerdown',e=>{
  if(e.button>0||asleep!==2)return;e.preventDefault();unlockAudio();ptrStamp.set(wakeBtn,performance.now());
  startHold('wake',e.clientX/S,e.clientY/S,e.pointerId);
});
wakeBtn.addEventListener('click',e=>{if(e.detail===0&&asleep===2&&performance.now()-(ptrStamp.get(wakeBtn)||0)>350){unlockAudio();wake()}});

// Everything on the board answers a fingertip, though only the keys play.
$('game').addEventListener('pointerdown',e=>{
  if(asleep===2&&!e.target.closest('button')){e.preventDefault();unlockAudio();startHold('wake',e.clientX/S,e.clientY/S,e.pointerId);return}
  if(e.target.closest('button')||!L||busy===2||asleep)return;
  unlockAudio();wakeLoop(500);
  const x=e.clientX/S,y=e.clientY/S;let best=30,who=null;
  for(const o of[...T,...A]){const p=at(o.isAlien?o.u:cx(o.c),o.isAlien?o.v:cy(o.c),o.isAlien?14+o.z:6),d=hypot(p[0]-x,p[1]-y)/B.unit**.5-(o.isAlien?4:0);if(d<best){best=d;who=o}}
  if(who?.isAlien){if(!busy||won){who.q.v=-11;if(!won)feel(who,'happy',650);tone(NOTE.C5,90,{to:NOTE.E5})}}
  else if(who?.type==='pad')stween(scene,230,t=>who.open=abs(t*2-1));
  else if(who?.type==='rock'){who.j.v=clamp(who.j.v+120,-240,240);who.q.v=-4}
  else if(who?.type==='gate')who.shake.v=clamp(who.shake.v+220,-280,280);
  else if(who?.type==='warp'){who.kick.v=3;who.vel=9}
  const s=B.k+(y-B.top)/(B.bot-B.top)*(1-B.k),v=(1/B.k-1/s)/(1/B.k-1)*B.n,u=((x-B.cx)/(B.w*s)+.5)*B.n;
  if(u>-.3&&v>-.3&&u<B.n+.3&&v<B.n+.3)wave(u,v,who?1.8:3.4,who?.look?.line||ICE,4.5);
});

// ---------------------------------------------------------------- setup, for the adult
// Drawn like the rest of the game; the dialog only holds see-through buttons over the drawing.
function openMenu(f=true,discardPending=false){
  if(menu.open===f)return;
  cancelHold();
  menu.open=f;menuDirty=true;
  if(f){
    if(!menu.wait)menu.level=L.level;
    menuSnap=false;
  }else{
    clearTimeout(menu.hold);menu.hold=0;
    if(menu.wait){
      clearTimeout(menu.wait);menu.wait=0;
      if(!discardPending&&(menu.level!==L.level||won||asleep))load(menu.level);
    }
  }
  const x=menu.x;
  ktween('menu-fade',calm.matches?1:f?260:180,t=>{menu.x=lerp(x,f?1:0,t);menuDirty=true},f?E.out3:E.in);
  const dlg=$('panel');
  if(f){
    placeMenu();
    if(typeof dlg.showModal==='function'){if(!dlg.open)dlg.showModal()}
    else{dlg.setAttribute('open','');dlg.dataset.fallback='1'}
    dlg.focus();panelSay(`Setup open. Level ${menu.level}.`);
  }else{
    if(typeof dlg.close==='function'){if(dlg.open)dlg.close()}
    else{dlg.removeAttribute('open');delete dlg.dataset.fallback}
  }
}
function placeMenu(){
  for(const k in MENU){
    const[ax,ay,aw,ah]=MENU[k].box(),p=k==='close'?5:3;
    const lx=max(0,(ax-p)*S),ty=max(0,(ay-p)*S),rw=min(W*S-lx,(aw+2*p)*S),rh=min(H*S-ty,(ah+2*p)*S);
    $(k).style.cssText=`left:${lx}px;top:${ty}px;width:${max(1,rw)}px;height:${max(1,rh)}px`;
  }
}
const dip=k=>{const q=MENU[k].s;q.v=26;q.to=1;menuDirty=true;ktween('dip-'+k,90,()=>{},E.line).then(()=>{q.to=0;menuDirty=true})};
const menuTap=(id,f)=>tap(id,e=>{if(!menu.open)return;dip(id);f(e)});
function turn(d,e){                                           // hold to run through the levels; the puzzle follows when the finger rests
  if(e?.pointerId!==undefined)try{e.currentTarget?.setPointerCapture?.(e.pointerId)}catch{}
  const go=()=>{
    if(!menu.open)return;
    menu.level=clamp(menu.level+d,1,MAX_LEVEL);menu.q.v=d*7;menuDirty=true;panelSay(`Level ${menu.level}`);
    clearTimeout(menu.wait);
    menu.wait=setTimeout(()=>{menu.wait=0;if(menu.level!==L.level||won||asleep)load(menu.level)},280);
  };
  go();clearTimeout(menu.hold);
  if(e?.type==='pointerdown'){const again=()=>{if(!menu.open){clearTimeout(menu.hold);menu.hold=0;return}go();menu.hold=setTimeout(again,70)};menu.hold=setTimeout(again,420)}
}
for(const ev of['pointerup','pointercancel'])addEventListener(ev,e=>{
  clearTimeout(menu.hold);menu.hold=0;
  if(holdUI.kind&&(holdUI.ptr<0||holdUI.ptr===e.pointerId))cancelHold(ev==='pointerup');
});
menuTap('close',()=>openMenu(false));
menuTap('less',e=>turn(-1,e));menuTap('more',e=>turn(1,e));
for(const k of['less','more']){
  const el=$(k);
  el.addEventListener('pointerleave',()=>{clearTimeout(menu.hold);menu.hold=0});
  el.addEventListener('click',()=>{clearTimeout(menu.hold);menu.hold=0});
}
menuTap('hint',()=>{
  const sc=scene;
  clearTimeout(menu.wait);menu.wait=0;
  openMenu(false,true);
  if(won||busy||asleep)return;
  const u=L.code(cellsAt),rem=L.limit-trail.length;
  const myId=++hintId;
  // If remaining energy is less than optimal distance, guide toward Undo instead of marching into runout.
  if(on('limit')&&L.left[u]>rem){
    stween(sc,1,()=>{if(hintId!==myId)return;tools.undoHint=1;say('Not enough moves left. Try Undo.');
      stween(sc,4000,()=>{},E.line).then(()=>{if(hintId===myId)tools.undoHint=0})},E.line,200);
    return;
  }
  // Pick optimal move, breaking ties toward the player who moved less recently.
  const wantAx=lastKey>=0?1-(lastKey&1):-1;
  const optsM=[0,1,2,3].filter(m=>L.left[L.move(u,m)]===L.left[u]-1);
  if(!optsM.length)return;
  const m=optsM.find(q=>(q&1)===wantAx)??optsM[0];
  const tier=hintState.u===u?hintState.tier+1:1;
  hintState={u,tier};
  stween(sc,1,()=>{
    if(hintId!==myId||won||busy||asleep)return;
    if(tier===1){
      // Tier 1: scaffold collaboration by highlighting the acting player's pair first.
      const pair=m%2?[1,3]:[0,2];
      pair.forEach(q=>keys[q].hint=1);
      say(m%2?'Hint: Up or Down':'Hint: Left or Right');
      stween(sc,4500,()=>{},E.line).then(()=>{if(hintId===myId)pair.forEach(q=>keys[q].hint=0)});
    }else{
      // Tier 2: highlight exact direction button.
      keys[m].hint=2;
      say(`Hint: ${DIR_NAME[m]}`);
      stween(sc,4500,()=>{},E.line).then(()=>{if(hintId===myId)keys[m].hint=0});
    }
  },E.line,200);
});
menuTap('sound',()=>{
  opts.sound=!opts.sound;store.set('sound',opts.sound?1:0);menuDirty=true;
  $('sound').setAttribute('aria-pressed',opts.sound);
  panelSay(opts.sound?'Sound on':'Sound off');
  if(opts.sound){unlockAudio();tone(NOTE.C5,160,{force:true});tone(NOTE.G5,220,{at:90,force:true})}
  else suspendAudio();
});
menuTap('across',()=>{
  opts.across=!opts.across;store.set('across',opts.across?1:0);menuDirty=true;
  $('across').setAttribute('aria-pressed',opts.across);
  panelSay(opts.across?'Across table controls':'Side by side controls');
  if(L)frame(L.n);place();
});
menuTap('fresh',()=>{clearTimeout(menu.wait);menu.wait=0;openMenu(false,true);num=1;turns=0;seen={};invite=0;swapped=null;load(1)});
menuTap('bye',()=>{clearTimeout(menu.wait);menu.wait=0;openMenu(false,true);if(asleep===2)return;goodbye()});
$('panel').addEventListener('pointerdown',e=>{if(e.target===$('panel')){e.preventDefault();openMenu(false)}});
$('panel').addEventListener('close',()=>openMenu(false));

const begin=()=>{
  opts.sound=store.get('sound')==='1';$('sound').setAttribute('aria-pressed',opts.sound);
  opts.across=store.get('across')==='1';$('across').setAttribute('aria-pressed',opts.across);
  const m=store.get('mode');if(m&&Object.hasOwn(MODES,m))mode=m;
  num=max(1,floor(+store.get('num'))||1);
  fit();load(saved(),0);sync();rafId=requestAnimationFrame(loop);
};
addEventListener('resize',onResize);
self.visualViewport?.addEventListener('resize',onResize);
begin();
self.game={opts,setMode(m){if(Object.hasOwn(MODES,m))mode=m},menu,set num(n){num=max(1,floor(n)||1);title.n=num;store.set('num',num)},get L(){return L},get busy(){return busy},get won(){return won},get at(){return cellsAt},get trail(){return trail},get asleep(){return asleep},load,press,hit,next,wake,get A(){return A},get T(){return T}};
})();
