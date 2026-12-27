{
// ---------------------------------------------------------------- small tools
const $=id=>document.getElementById(id),TAU=Math.PI*2,{sin,cos,abs,min,max,PI,hypot,exp,floor,round}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b=0)=>b+(a-b)*Math.random();
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const E={line:t=>t,in:t=>t*t,in3:t=>t*t*t,out:t=>1-(1-t)**2,out3:t=>1-(1-t)**3,io:t=>t*t*(3-2*t),
  back:t=>1+2.7*(t-1)**3+1.7*(t-1)**2,bounce:t=>1-abs(cos(t*PI*2.5))*(1-t)**2.2};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),cache=new Map(),inner=(m,k)=>{let v=m.get(k);if(!v)m.set(k,v=new Map());return v};
function mix(a,b,t){const step=round(clamp(t)*24);t=step/24;const m=inner(inner(cache,a),b);let v=m.get(step);if(!v){const x=rgb(a),y=rgb(b);v='#'+x.map((c,i)=>round(lerp(c,y[i],t)).toString(16).padStart(2,'0')).join('');m.set(step,v)}return v}
const BG='#0a0a1c',WHITE='#f2fbff',GRID='#4b58ba',CYAN='#25e0ff',ICE='#8fe6ff',PINK='#ff3d9a',ORANGE='#ff9f1c',GOLD='#ffd76a',ROCK='#7886bd';
const LOOK={c:{line:'#b6ff33',fill:'#3f7d08',dark:'#2c5a08'},s:{line:'#b070ff',fill:'#5a24c8',dark:'#411a94'}};
const SKY=['#2f5a98','#6a3f9c','#2b7a86','#9a3f78','#4a55b8'];

// Everything runs on one clock. A tween calls f(0..1) every frame and resolves when it is done.
let now=0,live=new Set();
const tween=(ms,f=()=>{},ease=E.line,delay=0)=>new Promise(r=>live.add({t:now+delay,ms:max(1,ms),f,ease,r}));
const wait=ms=>tween(ms);
function spring(x=0,k=300,d=18){return {x,v:0,to:x,k,d}}
function run(s,dt){for(let i=0;i<2;i++){const h=dt/2;s.v+=((s.to-s.x)*s.k-s.v*s.d)*h;s.x+=s.v*h}}

// ---------------------------------------------------------------- screen: a small pixel canvas, enlarged, with a soft glow on top
const view=$('view'),glow=$('glow'),big=document.createElement('canvas'),g=big.getContext('2d',{alpha:false}),lo=view.getContext('2d',{alpha:false}),gl=glow.getContext('2d',{alpha:false}),
  half=document.createElement('canvas'),hf=half.getContext('2d',{alpha:false});
let W=432,H=324,S=2.5;const SS=2;
function fit(){
  const vw=innerWidth,vh=innerHeight;if(!vw||!vh)return;
  S=vw>=vh?min(vw/432,vh/324):min(vw/300,vh/430);W=Math.ceil(vw/S);H=Math.ceil(vh/S);
  big.width=W*SS;big.height=H*SS;view.width=W;view.height=H;half.width=W>>1;half.height=H>>1;glow.width=W>>2;glow.height=H>>2;
  for(const c of[view,glow]){c.style.width=W*S+'px';c.style.height=H*S+'px'}
  g.lineCap=g.lineJoin='round';frame(L?L.n:B.n);if(home.on&&!asleep&&busy===3)reseat();place();placeMenu();
}
// The board leans back. at() turns board squares (and a height) into a point on the screen.
let B={n:4,top:54,bot:252,w:328,k:.85,unit:1,cx:216};
function frame(n){
  const top=63,room=H-52-13-top;let w=min(W-40,room/.6,440);if(n===3)w*=.92;
  const h=clamp(room*.62,w*.6,w*.84),y=top+(room-h)*.5;B={n,top:y,bot:y+h,w,k:.85,unit:w/n/82,cx:W/2};
}
let bend=null;                                                // while one puzzle turns into the next, this moves every point of the board
function at(u,v,z=0){
  let k=1;if(bend)[u,v,z,k]=bend(u,v,z);
  const s=1/(1/B.k-(v/B.n)*(1/B.k-1)),y=B.top+(s-B.k)/(1-B.k)*(B.bot-B.top);
  return [B.cx+(u/B.n-.5)*B.w*s,y-z*s*B.unit,s*B.unit*k];
}
// The other way round: which spot of the board is drawn here.
function boardAt(x,y){const s=B.k+(y-B.top)/(B.bot-B.top)*(1-B.k);return [((x-B.cx)/(B.w*s)+.5)*B.n,(1/B.k-1/s)/(1/B.k-1)*B.n]}
const cx=c=>c%L.n+.5,cy=c=>floor(c/L.n)+.5;
function trace(p,close){g.beginPath();for(let i=0;i<p.length;i++)i?g.lineTo(p[i][0],p[i][1]):g.moveTo(p[i][0],p[i][1]);if(close)g.closePath()}
function line(p,col,w=2,close=false){trace(p,close);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function shape(p,fill,col,w=2){trace(p,true);if(fill){g.fillStyle=fill;g.fill()}if(col){g.strokeStyle=col;g.lineWidth=w;g.stroke()}}
const disc=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,max(0,r),0,TAU);g.fill()};
const oval=(u,v,r,k=36)=>Array.from({length:k},(_,i)=>at(u+r*cos(i/k*TAU),v+r*sin(i/k*TAU)));

// ---------------------------------------------------------------- things that float over the board
let waves=[],pulses=[],rings=[],bits=[],ghosts=[];
const wave=(u,v,amp,col,speed=6)=>{if(!calm.matches){waves.push({u,v,amp,col,speed,t:now});if(waves.length>9)waves.shift()}};
const ring=(u,v,col,r=.9,ms=460,z=0)=>rings.push({u,v,col,r,ms,z,t:now});
function burst(x,y,n,col,o={}){
  if(calm.matches)return;
  for(let i=0;i<n;i++){const a=o.a===undefined?rnd(TAU):o.a+rnd(o.s||.6,-(o.s||.6)),p=rnd(o.v||90,(o.v||90)*.35);
    bits.push({x,y,vx:cos(a)*p,vy:sin(a)*p*(o.flat||1),g:o.g??160,ms:rnd(o.ms||520,(o.ms||520)*.5),t:now,col:Array.isArray(col)?col[i%col.length]:col,r:o.r||2})}
  if(bits.length>260)bits.splice(0,bits.length-260);
}
// A spark that runs along the dotted lines from one square to another: shows that two things belong together.
function pulse(a,b,col,ms){
  const s=c=>[cx(c),cy(c)],[x0,y0]=s(a),[x1,y1]=s(b),sx=Math.sign(x1-x0)||1,sy=Math.sign(y1-y0)||1,p=[[x0+sx/2,y0+sy/2],[x1-sx/2,y0+sy/2],[x1-sx/2,y1-sy/2]];
  if(calm.matches)return Promise.resolve();
  const q={p,col,x:0};pulses.push(q);return tween(ms,t=>q.x=t,E.io).then(()=>tween(160,t=>q.fade=t)).then(()=>{pulses=pulses.filter(o=>o!==q)});
}
function along(p,t){let d=p.slice(1).map((q,i)=>abs(q[0]-p[i][0])+abs(q[1]-p[i][1])),s=d.reduce((a,b)=>a+b,0)*clamp(t),i=0;while(i<d.length-1&&s>d[i])s-=d[i++];const k=d[i]?clamp(s/d[i]):0;return [lerp(p[i][0],p[i+1][0],k),lerp(p[i][1],p[i+1][1],k)]}

// ---------------------------------------------------------------- the grid: only dots, but they behave like a stretched net
let net={r:0,ord:null};
const tileOrder=(n,f)=>{const o=Array.from({length:n*n},(_,i)=>i).sort((a,b)=>f(a)-f(b)),r=[];o.forEach((c,i)=>r[c]=i/max(1,n*n-1)*.72);return r};
const tileIn=(c,span=.28)=>net.ord?clamp((net.r-net.ord[c])/span):1;
function drawNet(){
  waves=waves.filter(w=>now-w.t<1100);
  if(!waves.length&&!pulses.length&&!net.ord&&!bend&&net.r>=1){          // at rest: one ready-made shape
    if(net.of!==B){net.of=B;net.path=new Path2D();const n=L.n,sub=n>4?7:9,dot=(u,v)=>{const p=at(u,v);net.path.rect(round(p[0])-1,round(p[1])-1,2,2)};for(let i=0;i<=n;i++)for(let k=0;k<=n*sub;k++){dot(k/sub,i);if(k%sub)dot(i,k/sub)}}
    g.fillStyle=GRID;g.fill(net.path);return;
  }
  const n=L.n,sub=n>4?7:9,cold=[],hot=[],c=n/2,heads=pulses.map(q=>[0,.07,.14,.21].map(k=>[...along(q.p,q.x-k),(1-k*3.6)*(1-(q.fade||0)),q.col]));
  const dot=(u,v)=>{
    let b;if(net.ord){b=0;for(const i of new Set([floor(u-.001),floor(u+.001)]))for(const j of new Set([floor(v-.001),floor(v+.001)]))if(i>=0&&j>=0&&i<n&&j<n)b=max(b,tileIn(j*n+i))}else b=clamp(net.r*1.9-hypot(u-c,v-c)/n*1.25);if(b<=0)return;
    let up=(1-E.back(b))*-26,lit=0,col=WHITE;
    for(const w of waves){const age=(now-w.t)/1000,d=(hypot(u-w.u,v-w.v)-age*w.speed)/.42;if(d>-3&&d<3){const e=exp(-d*d)*(1-age/1.1)*w.amp;up+=e;if(e/5>lit){lit=e/5;col=w.col}}}
    for(const h of heads)for(const q of h){const d=hypot(u-q[0],v-q[1]);if(d<.3){const e=(1-d/.3)*q[2]*1.6;if(e>lit){lit=e;col=q[3];}}}
    const p=at(u,v,up);
    if(net.ord&&b<1){lit=max(lit,sin(b*PI)*.9);col=ICE}
    if(lit<.06&&b===1)cold.push(p);else hot.push([p,mix(b<1?mix(BG,GRID,b):GRID,col,lit*.85),lit]);
  };
  for(let i=0;i<=n;i++)for(let k=0;k<=n*sub;k++){dot(k/sub,i);if(k%sub)dot(i,k/sub)}
  g.fillStyle=GRID;for(const p of cold)g.fillRect(round(p[0])-1,round(p[1])-1,2,2);
  for(const[p,col,l]of hot){const r=l>.55?3:2;g.fillStyle=col;g.fillRect(round(p[0])-1,round(p[1])-1,r,r)}
}

// ---------------------------------------------------------------- squares
// Each thing has b, how far it has grown in (0 to 1).
const flowerSign=(u,v,r0,r1,w,z,col)=>{for(let j=0;j<5;j++){const a=-PI/2+j*TAU/5,p=[];for(let i=0;i<=12;i++){const t=i/6,s=t<=1?t:2-t,q=w*sin(PI*s**.65)**.8*(t<=1?1:-1),r=lerp(r0,r1,s);p.push(at(u+r*cos(a)-q*sin(a),v+r*sin(a)+q*cos(a),z))}shape(p,col)}};
const things={
  pad(o){
    const u=cx(o.c),v=cy(o.c)+.02,l=o.lit.x,b=clamp(o.b),r=(.33+.075*l)*(l>.5?E.out(b):1),col=o.look.line,p=oval(u,v,r,40),m=round(b*20);
    if(l>.02){g.globalAlpha=clamp(l)*.26;shape(p,col);g.globalAlpha=1}
    const half=[];for(let i=-m;i<=m;i++)half.push(p[(i+30+40)%40]);if(m>0)line(half,col,2+clamp(l)*.8);
    const k=clamp(b*3-2)*(1-clamp(l*1.6)),e=o.eye;if(k<=0)return;
    const wob=sin(now/700+o.c)*.012,up=o.hope,dim=mix(BG,col,.72+.28*up);
    for(const s of[-1,1]){const tip=at(u+s*(.17+.03*up)*k+wob*(1+up),v-.31-(.055+.075*up)*k);line([at(u+s*.13,v-.31),tip],dim,1.6);disc(tip[0],tip[1],1.6*k*B.unit**.5,dim)}
    for(const s of[-1,1]){const q=at(u+s*.09+e.x*.05,v+e.y*.05),h=max(.12,o.open);g.fillStyle=col;g.beginPath();g.ellipse(q[0],q[1],(2.3+.5*up)*q[2]*k,(3.2+1.1*up)*q[2]*k*h,0,0,TAU);g.fill()}
  },
  slide(o){
    const u=cx(o.c),v=cy(o.c),beat=((now/1900)%1),f=o.fire;
    for(let k=0;k<4;k++){
      const mine=f>0&&o.dir===k,p=exp(-(((beat-.25)/.13)**2)),depth=k%2?.115:.085,arm=k%2?.10:.125;
      const caret=(q,col,w)=>line([-1,0,1].map(s=>at(u+DX[k]*(q-abs(s)*depth)+abs(DY[k])*s*arm,v+DY[k]*(q-abs(s)*depth)+abs(DX[k])*s*arm)),col,w);
      if(mine){for(let j=0;j<3;j++){const t=((now-o.t)/260+j/3)%1;g.globalAlpha=sin(t*PI)*clamp(f*1.5);caret(.08+t*.42,mix(ORANGE,'#fff1cf',.4+.5*t),3)}g.globalAlpha=1}
      const q=lerp(.05,.36,clamp(o.b,0,1.3))+(1-f)*.028*p;
      const a=clamp(o.b*2)*(f>0?(mine?1-f:1-.72*f):.82+.18*p);if(a>.02)caret(q,mix(BG,mix(ORANGE,GOLD,p*.5),a),2.6);
    }
  },
  warp(o){
    const u=cx(o.c),v=cy(o.c),b=clamp(o.b,0,1.2),p=[];for(let i=0;i<=70;i++){const t=i/70*min(1,b),R=(.03+.36*t**.9)*(1+o.kick.x),a=t*TAU*1.95+o.rot;p.push(at(u+R*cos(a),v+R*sin(a)))}
    if(b>.02)line(p,mix(CYAN,WHITE,clamp(abs(o.vel)/16-.1)*.6),2);
  },
  plate(o){
    const u=cx(o.c),v=cy(o.c)+.05,h=o.h.x*clamp(o.b,0,1.2),r=.33*clamp(o.b*1.2),lo=oval(u,v,r),hi=lo.map(p=>[p[0],p[1]-h*B.unit]);
    if(r<=0)return;
    const side=[...lo.slice(0,19),...hi.slice(0,19).reverse()];shape(lo,'#6a1547',PINK);shape(side,'#6a1547');shape(hi,mix('#2a1130',PINK,.12+.3*o.on),mix(PINK,'#ffd0e6',o.on*.4));
    line([lo[0],hi[0]],PINK);line([lo[18],hi[18]],PINK);flowerSign(u,v,.07+.12*o.on,.25+.06*o.on,.062-.01*o.on,h,mix('#ff9bcd','#fff0f7',o.on));
  },
  rock(o){
    const[x,y,s0]=at(cx(o.c)+o.j.x*.012,cy(o.c)+.28,o.z),s=s0*clamp(o.b,0,1.2),t=o.j.x*.012,sq=o.q.x,P=([a,b])=>[x+(a*(1-sq*.6)*cos(t)+b*sin(t))*s,y-(b*(1+sq)*cos(t)-a*sin(t))*s];
    if(s<=0)return;const[out,...ins]=ROCKS[o.k];shape(out.map(P),'#1d2145',ROCK);for(const l of ins)line(l.map(P),'#454f86',1.2);
  }
};
const ROCKS=[[[[-29,6],[-31,17],[-22,30],[-6,36],[12,34],[26,25],[30,11],[22,0],[-18,-2]],[[-21,29],[-9,22],[13,24],[25,25]],[[-9,22],[-14,7],[-17,-1]],[[13,24],[18,10],[21,0]]],
  [[[-30,8],[-24,23],[-10,32],[8,36],[24,29],[31,15],[26,1],[4,-3],[-20,-1]],[[-23,23],[-4,20],[23,29]],[[-4,20],[4,-2]]],
  [[[-27,3],[-31,16],[-18,33],[4,35],[21,32],[30,18],[27,4],[10,-2],[-14,-2]],[[-30,16],[-12,18],[6,26],[29,18]],[[-12,18],[-14,-1]],[[6,26],[4,34]]]];

// The gate is a flower built in 3D: every petal is hinged at the floor and its tip follows a little later.
function petal(o,j){
  const a=-PI/2+j*TAU/5,p=o.p[j],u=cx(o.c),v=cy(o.c)+.2-.18*clamp(p.a.x),N=9,Lp=lerp(.255,.33,clamp(p.a.x))*clamp(o.b,0,1.15);let r=lerp(.15,.10,p.a.x),z=0;const sp=[];
  for(let i=0;i<=N;i++){const s=i/N,op=max(-.03,lerp(p.a.x,p.b.x,s)),shut=.8+s*1.62+sin(now/900+j*1.3)*.03*s,f=lerp(shut,.10-.12*s,op);sp.push([r,z,.165*sin(PI*(.16+.84*s**.85))**.8*clamp(o.b)]);r+=cos(f)*Lp/N;z+=sin(f)*Lp/N*82}
  const L1=[],L2=[];for(const[R,Z,w]of sp){L1.push(at(u+R*cos(a)-w*sin(a),v+R*sin(a)+w*cos(a),max(0,Z)));L2.push(at(u+R*cos(a)+w*sin(a),v+R*sin(a)-w*cos(a),max(0,Z)))}
  const k=clamp(p.a.x);shape([...L1,...L2.reverse()],mix('#6a1547','#8c1f5f',k),mix(PINK,'#ff86bf',o.zap));
}
function stamens(o){
  const u=cx(o.c),v=cy(o.c)+.2-.1*clamp(o.p[0].a.x),op=clamp(o.p[0].a.x,0,1.2),b=clamp(o.b*1.6-.6)*(1-o.hug);if(b<=.02)return;
  for(const[i,lean]of[[0,-1],[2,1],[1,0]]){
    const sway=(sin(now/620+i*2.1)*.02+o.shake.x*.012)*(1-op*.5),h=lerp(29-abs(lean)*3,14,op)*b,sp=lerp(.075,.17,op)*lean*b,p=[];
    for(let k=0;k<=6;k++){const s=k/6;p.push(at(u+sp*s*s*(1+op*.2)+sway*s*s,v-.02*op,h*sin(s*PI/2*(1+op*.12))))}
    line(p,'#ffb8da',1.4);const t=p[6];disc(t[0],t[1],b*(2.5+.5*o.zap)*B.unit**.5,GOLD);
  }
}
function flower(o){for(const j of[0,1,4])petal(o,j);if(o.p[0].a.x<.6)stamens(o);for(const j of[2,3])petal(o,j);if(o.p[0].a.x>=.6)stamens(o)}
const setPetal=(o,j,x)=>{const p=o.p[j];p.a.to=x};

// ---------------------------------------------------------------- aliens
function alien(i,k=L.kinds[i],u=cx(at0[i]),v=cy(at0[i])){
  return {i,k,free:false,rest:0,gold:0,look:LOOK[k],side:k==='s'?-1:1,u,v,z:300,scale:1,q:spring(0,860,23),lean:spring(0,260,15),th:spring(0,190,19),turn:0,ex:spring(0,260,24),ey:spring(0,260,24),
    open:1,mood:'',moodT:0,hot:0,bubble:0,tips:null,walk:0,px:0,py:0,box:[]};
}
let at0=[];
const free=(a,f)=>{if(!a.free||!bend)return f();const b=bend;bend=null;const r=f();bend=b;return r};
function body(a){                                            // moves the body on: lean, antennae and feet all lag behind
  const[bx,by,s]=free(a,()=>at(a.u,a.v+.3,a.z));a.bx=bx;a.by=by;a.s=s*a.scale;
  const q=clamp(a.q.x+(calm.matches?0:asleep>1?.075*sin(now/900-a.i*.9):.04*a.rest*sin(now/430+a.i*1.3)),-.45,.6),sy=1+q,sx=1-q*.72,ln=a.lean.x;
  return a.P=(x,y)=>{const Y=y*sy;return [bx+(x*sx+ln*Y)*a.s,by-Y*a.s]};
}
function advanceAlien(a,dt){
  a.rest=clamp(a.rest+(busy&&!won?-6:2)*dt);run(a.q,dt);run(a.lean,dt);run(a.th,dt);run(a.ex,dt);run(a.ey,dt);
  const[x]=free(a,()=>at(a.u,a.v+.3,a.z)),vx=dt?(x-a.px)/dt:0;a.px=x;
  a.lean.to=abs(vx)<3000?clamp(-vx*.00042,-.42,.42):0;a.walk+=abs(vx)*dt*.09;
  if(a.mood&&now>a.moodT)a.mood='';
  const P=body(a),c=cos(a.th.x+a.turn);
  if(!a.tips)a.tips=[-1,1].map(m=>{const t=P(m*12.4*c,34);return {x:t[0],y:t[1],vx:0,vy:0}});
  a.tips.forEach((t,j)=>{const m=j?1:-1,r=P(m*12.4*(abs(c)<.25?.25*(c<0?-1:1):c),34);
    if(calm.matches||hypot(r[0]-t.x,r[1]-t.y)>70){t.x=r[0];t.y=r[1];t.vx=t.vy=0;return}
    for(let i=0;i<2;i++){const h=dt/2;t.vx+=((r[0]-t.x)*820-t.vx*19)*h;t.vy+=((r[1]-t.y)*820-t.vy*19)*h;t.x+=t.vx*h;t.y+=t.vy*h}
    const d=hypot(t.x-r[0],t.y-r[1]),m2=8*a.s;if(d>m2){t.x=r[0]+(t.x-r[0])/d*m2;t.y=r[1]+(t.y-r[1])/d*m2}const lo=r[1]+3*a.s;if(t.y>lo){t.y=lo;t.vy=min(t.vy,0)}});a.gold=max(0,a.gold-dt*.5);
}
function outline(a){
  const p=[],P=a.P;for(let i=0;i<=22;i++){const t=PI-i/22*PI,c=cos(t),s=sin(t);p.push(P(18.2*Math.sign(c)*abs(c)**.8,13.5+13*s**.8))}
  p.push(P(16.6,7));for(let i=0;i<=30;i++){const x=16.4-i/30*32.8,l=(x+17.01)/11.34,t=(l%1)*2-1,f=floor(l);p.push(P(x,4*(1-Math.sqrt(max(0,1-t*t)))+max(0,sin(a.walk+f*2.1))*min(1,abs(a.lean.x)*9)*2.6))}
  p.push(P(-16.6,7));return p;
}
function drawAlien(a){
  if(a.scale<=.02)return;const P=a.P,s=a.s,lk=a.look,th=a.th.x+a.turn,p=outline(a),col=mix(lk.line,WHITE,a.hot);a.box=p;
  const c=cos(th);[-1,1].forEach((m,j)=>{const t=a.tips[j],b=P(m*7.5*c,25.5),q=P(m*9.4*c,31);g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(b[0],b[1]);g.quadraticCurveTo(q[0],q[1],t.x,t.y);g.stroke();
    g.beginPath();g.arc(t.x,t.y,2.6*s,0,TAU);g.fillStyle=mix(lk.fill,GOLD,a.gold*1.6);g.fill();g.stroke()});
  // dark body, then the lit part: the same outline, held inside an ellipse up on the left
  shape(p,mix(lk.dark,lk.line,a.hot*.6));const m=P(-4,19),rx=20.5*s,ry=18*s;
  shape(p.map(q=>{const x=q[0]-m[0],y=q[1]-m[1],d=hypot(x/rx,y/ry);return d>1?[m[0]+x/d,m[1]+y/d]:q}),mix(lk.fill,lk.line,a.hot*.6));
  line(p,col,2,true);
  const eye=mix(lk.line,WHITE,.76),sq=1+clamp(a.q.x,-.3,.4);
  for(const e of[-1,1]){
    const an=th+e*.5+a.ex.x*.28,w=cos(an);if(w<.12)continue;
    const[x,y]=P(15*sin(an),15.5+a.ey.x*3.4),k=w/.88;g.strokeStyle=g.fillStyle=eye;g.lineWidth=2.1;
    if(a.mood==='happy'){g.beginPath();g.ellipse(x,y+2*s,3.4*s*k,4.4*s,0,PI*1.05,PI*1.95);g.stroke()}
    else if(a.mood==='ouch'){g.beginPath();g.moveTo(x-e*2.4*s*k*-1,y-3*s);g.lineTo(x-e*2.4*s*k,y);g.lineTo(x+e*2.4*s*k,y+3*s);g.stroke()}
    else if(a.mood==='sleepy'){g.beginPath();g.ellipse(x,y,3.2*s*k,3*s,0,.1*PI,.9*PI);g.stroke()}
    else if(a.open<.2){g.beginPath();g.moveTo(x-2.6*s*k,y);g.lineTo(x+2.6*s*k,y);g.stroke()}
    else{g.beginPath();g.ellipse(x,y,2.7*s*k,4.4*s*a.open*sq,0,0,TAU);g.fill()}
  }
  if(a.bubble>.02){const[x,y]=P(0,17),r=27*s*a.bubble;g.globalAlpha=.16;disc(x,y,r,ICE);g.globalAlpha=1;g.strokeStyle=ICE;g.lineWidth=1.6;g.beginPath();g.ellipse(x,y,r*(1+.03*sin(now/90)),r*(1-.03*sin(now/90)),0,0,TAU);g.stroke();g.beginPath();g.arc(x,y,r*.74,PI*1.1,PI*1.4);g.stroke()}
}
const feel=(a,mood,ms)=>{a.mood=mood;a.moodT=now+ms};
function look(a,d,ms=520){a.th.to=[.5,0,-.5,0][d];a.ey.to=[0,-.8,0,1][d];a.until=now+ms}
const foot=a=>at(a.u,a.v+.3);
function land(a,power=1){
  a.q.v=-10.5*power;const[x,y]=foot(a);
  wave(a.u,a.v,2.6*power,a.look.line);burst(x-11*a.s,y,2,mix(GRID,a.look.line,.5),{a:PI*1.08,s:.25,v:70*power,g:120,ms:300});burst(x+11*a.s,y,2,mix(GRID,a.look.line,.5),{a:-PI*.08,s:.25,v:70*power,g:120,ms:300});
}

// ---------------------------------------------------------------- sound: a few soft tones, off until the adult turns them on
let au=null;
function tone(f,ms=120,o={}){
  if(!on('sound'))return;try{au=au||new(self.AudioContext||self.webkitAudioContext)();if(au.state==='suspended')au.resume();
    const t=au.currentTime+(o.at||0)/1000,s=au.createOscillator(),v=au.createGain();s.type=o.type||'triangle';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+ms/1000);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(o.vol||.12,t+.008);v.gain.exponentialRampToValueAtTime(.0008,t+ms/1000);s.connect(v).connect(au.destination);s.start(t);s.stop(t+ms/1000+.02)}catch{}
}

// ---------------------------------------------------------------- top row, keys, sky
let sky={x:0,v:0,h:0,flash:0,tint:0,from:0},stars=Array.from({length:80},()=>({x:rnd(),y:rnd(),d:rnd(1,.25),p:rnd(TAU)}));
function drawSky(){
  const base=lerp(min(B.top-24,46)+sky.h*90,H+40,E.io(home.x)),R=W*3.2,col=mix(SKY[sky.from%5],SKY[sky.tint%5],sky.mix??1);
  const horizon=x=>base+R-Math.sqrt(max(0,R*R-(x-W/2)**2));
  for(const s of stars){const x=(((s.x-sky.x*s.d)%1)+1)%1*W,y=4+s.y*lerp(B.top+sky.h*70,H-8,home.x),len=abs(sky.v)*s.d*46;if(y>horizon(x)-4)continue;if(y>6&&y<30&&(x<96||abs(x-W/2)<energyWidth()/2+6||x>W-60))continue;
    const b=(.35+.3*s.d+.25*sin(now/900+s.p))*(1+sky.flash+.7*(sky.night||0));g.fillStyle=mix(BG,ICE,b);g.fillRect(round(x),round(y),max(1,len),1)}
  if(sky.fall){const t=(now-sky.fall.t)/700;if(t>1)sky.fall=null;else{const x=sky.fall.x+t*70,y=sky.fall.y+t*26;g.fillStyle=mix(BG,WHITE,sin(t*PI));for(let i=0;i<12;i++)g.fillRect(round(x-i*2),round(y-i*.75),i<4?2:1,1)}}
  const p=[];for(let i=0;i<=24;i++){const x=i/24*W;p.push([x,horizon(x)])}
  if(sky.flash>.01){const gr=g.createLinearGradient(0,base-26,0,base+4);gr.addColorStop(0,BG);gr.addColorStop(1,mix(BG,col,sky.flash*.75));g.fillStyle=gr;trace([[0,base-60],[W,base-60],...p.slice().reverse()],true);g.globalCompositeOperation='lighten';g.fill();g.globalCompositeOperation='source-over'}
  line(p,mix(col,WHITE,sky.flash*.6),2);
}
const FONT=['01110 11011 11011 11011 11011 11011 01110','00110 01110 00110 00110 00110 00110 01111','11110 00011 00011 00110 01100 11000 11111','11110 00011 00011 01110 00011 00011 11110','11011 11011 11011 11111 00011 00011 00011','11111 11000 11110 00011 00011 11011 01110','01110 11000 11000 11110 11011 11011 01110','11111 00011 00011 00110 00110 01100 01100','01110 11011 11011 01110 11011 11011 01110','01110 11011 11011 01111 00011 00011 01110'].map(r=>r.split(' '));
const NX=42;let title={n:1,q:spring(0,500,16)};
function drawNumber(){const s=String(title.n);[...s].forEach((d,i)=>FONT[d].forEach((r,j)=>[...r].forEach((b,k)=>{if(b==='1'){g.fillStyle=mix(ICE,WHITE,abs(title.q.x)*2);g.fillRect(NX+i*13+k*2,11+j*2-title.q.x*14*(1+i*.4),2,2)}})))}
let cells=[];
const energyStep=()=>max(2,floor(min(12,(W-190)/max(1,cells.length)))),energyWidth=()=>cells.length*energyStep();
function drawEnergy(){
  if(!on('limit'))return;const st=energyStep(),x0=round(W/2-(cells.length*st-(st>8?4:st>4?2:1))/2),left=cells.filter(c=>c.on).length,low=left<=3&&!won;
  cells.forEach((c,i)=>{const w=max(1,st-(st>8?4:st>4?2:1)),h=11,x=x0+i*st,s=c.s.x,beat=low&&c.on?.5+.5*sin(now/170-i*.8):0;
    g.fillStyle='#2a4170';cell(x,12,w,h);if(s>.02){const k=s*(1+beat*.12);g.fillStyle=low?mix(ORANGE,GOLD,beat*.7):mix('#34a9d0',WHITE,clamp(s-1)*3+c.f);if(abs(k-1)<.02)cell(x,12,w,h);else box(x+w/2*(1-k),12+h/2*(1-k),w*k,h*k,2)}});
}
const cell=(x,y,w,h)=>{if(w>3){g.fillRect(x+1,y,w-2,h);g.fillRect(x,y+1,w,h-2)}else g.fillRect(x,y,w,h)};
function box(x,y,w,h,r){r=min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fill()}
const keys=[0,1,2,3].map(m=>({m,s:spring(0,900,26),a:spring(0,420,15),f:0,hint:0}));
let deck={x:0,rise:1,next:0,q:spring(0,380,14),arc:0};             // x: 0 = left/right pair on the left, 1 = on the right
const KW=()=>floor(min(76,(W-80)/4)),KH=35;
function keyBox(m){const w=KW(),pair=m%2,first=m===2||m===3,left=16,right=W-16-2*w-8,k=pair?1-deck.x:deck.x;return [round(lerp(left,right,k))+(first?0:w+8),H-52+(1-deck.rise)*70-(pair?6:-34)*deck.arc,w,KH]}
// ---- setup: a few big keys over the dimmed board
const LETTERS={A:'01110 11011 11011 11111 11011 11011 11011',B:'11110 11011 11011 11110 11011 11011 11110',D:'11110 11011 11011 11011 11011 11011 11110',E:'11111 11000 11000 11110 11000 11000 11111',F:'11111 11000 11000 11110 11000 11000 11000',G:'01111 11000 11000 11011 11011 11011 01111',H:'11011 11011 11011 11111 11011 11011 11011',I:'111 010 010 010 010 010 111',L:'11000 11000 11000 11000 11000 11000 11111',N:'11001 11001 11101 11111 11111 10111 10011',O:FONT[0].join(' '),P:'11110 11011 11011 11110 11000 11000 11000',R:'11110 11011 11011 11110 11110 11011 11011',S:'01111 11000 11000 01110 00011 00011 11110',T:'111111 001100 001100 001100 001100 001100 001100',U:'11011 11011 11011 11011 11011 11011 01110',V:'11011 11011 11011 11011 11011 01110 00100',W:'1100011 1100011 1101011 1101011 1111111 1110111 1100011',Y:'110011 110011 011110 001100 001100 001100 001100'};
for(const k in LETTERS)LETTERS[k]=LETTERS[k].split(' ');for(let i=0;i<10;i++)LETTERS[i]=FONT[i];
function word(t,x,y,col,k=2){                                 // centred on x, y
  let w=-k;for(const c of t)w+=c===' '?k*4:(LETTERS[c][0].length+1)*k;g.fillStyle=col;x=round(x-w/2);y=round(y-3.5*k);
  for(const c of t){if(c===' '){x+=k*4;continue}LETTERS[c].forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='1')g.fillRect(x+i*k,y+j*k,k,k)}));x+=(LETTERS[c][0].length+1)*k}
}
const menu={open:false,x:0,dots:0,shut:-1e9},MW=()=>min(140,floor((W-40)/2)),MY=()=>round(H/2-41);
const slot=(i,j)=>()=>[round(W/2)-MW()-4+i*(MW()+8),MY()+j*48,MW(),KH],plain=['#14406e','#0b2340'],other=['#27356f','#151d42'];
const MENU={
  hint:{box:slot(0,0),text:()=>'HINT',c:plain},sound:{box:slot(1,0),text:()=>opts.sound?'SOUND ON':'SOUND OFF',c:plain,lit:()=>opts.sound},
  fresh:{box:slot(0,1),text:()=>'NEW PAIR',c:other},bye:{box:slot(1,1),text:()=>'GOODBYE',c:other},close:{box:()=>[W-38,4,28,28],c:plain}};
for(const k in MENU)MENU[k].s=spring(0,900,26);
function drawMenu(){
  const t=menu.x;if(t<=.01)return;g.globalAlpha=.9*t;g.fillStyle=BG;g.fillRect(0,0,W,H);g.globalAlpha=t;const off=round((1-t)*14);
  for(const k in MENU){const m=MENU[k],[x,y0,w,h]=m.box(),y=y0+off,d=m.s.x*4.4;
    if(k==='close'){g.fillStyle=BG;g.fillRect(x,y0,w,h);const c=x+w/2,e=y0+h/2+m.s.x*2;g.fillStyle=ICE;for(let i=-6;i<6;i++){g.fillRect(round(c+i),round(e+i),2,2);g.fillRect(round(c+i),round(e-i-1),2,2)}continue}
    const lit=m.lit?.();drawKey(x,y,w,h,m.s.x,lit?'#1f86b8':mix(m.c[0],CYAN,m.s.x*.25),lit?'#0f4a6b':m.c[1]);
    {if(m.held>0){g.save();g.beginPath();g.rect(x,y,w*m.held,h+6);g.clip();drawKey(x,y,w,h,m.s.x,'#2580cc','#14406e');g.restore()}
      word(m.tell>now?'HOLD':m.text(),x+w/2,y+h/2+d,m.lit&&!lit||k==='hint'&&!L?'#8fb4d8':ICE)}}
  g.globalAlpha=1;
}
function drawKey(x,y,w,h,s,face,edge){g.fillStyle=edge;box(x,y+5,w,h,9);g.fillStyle=face;box(x,y+s*4.4,w,h,9)}
const ARROW=[[14,0],[0,-13.500],[0,-4],[-13,-4],[-13,4],[0,4],[0,13.500]];
function arrow(x,y,m,k,col){const r=m*PI/2,c=cos(r),s=sin(r);shape(ARROW.map(([a,b])=>[x+(a*c-b*s)*k,y+(a*s+b*c)*k]),col)}
function drawKeys(){
  for(const k of(deck.arc?[0,2,1,3]:[0,1,2,3]).map(m=>keys[m])){const[x,y,w,h]=keyBox(k.m);if(y>H+4)continue;const h2=k.hint?.5+.5*sin(now/140):0,d=k.a.x*5;
    drawKey(x,y,w,h,k.s.x,mix(k.m%2?mix('#27356f','#4a63cf',k.f):mix('#14406e','#2580cc',k.f),CYAN,h2*.7),k.m%2?'#151d42':'#0b2340');arrow(x+w/2+DX[k.m]*d,y+h/2+k.s.x*4.4+DY[k.m]*d,k.m,1,mix(ICE,WHITE,k.f))}
  if(deck.next>.01){const[x,y,w,h]=nextBox(),b=sin(now/260),s=deck.q.x;drawKey(x,y+(1-deck.next)*80,w,h,s,mix('#5fae12','#8ede2e',.5+.5*b),'#2c5a08');arrow(x+w/2+b*2.4,y+h/2+(1-deck.next)*80+s*4.4,0,1.15,'#f4ffd9')}
}
const nextBox=()=>{const w=min(170,W-60);return [W/2-w/2,H-53,w,37]};
let tools={undo:spring(0,260,13),again:spring(0,120,13),fade:1};
const ICON={undo:['.....#.........','....##.........','...###.........','..####.........','.###########...','.############..','..####.....###.','...###......###','....##.......##','.....#.......##','............###','...........###.','.....########..','.....#######...'],
  again:['.....#####...##','...#########.##','..###.....#####','.###.......####','###......######','##.......######','##.............','##.............','##...........##','###.........###','.###.......###.','..###.....###..','...#########...','.....#####.....']};
const pics=new Map();
function icon(rows,x,y,a){
  if(abs(a)<.01){let c=pics.get(rows);if(!c){c=document.createElement('canvas');c.width=c.height=20;const q=c.getContext('2d');q.fillStyle=ICE;rows.forEach((r,j)=>[...r].forEach((b,i)=>{if(b==='#')q.fillRect(i+10-floor(r.length/2)-r.length%2+(r.length%2),j+10-rows.length/2,1,1)}));pics.set(rows,c)}
    g.imageSmoothingEnabled=false;const o=g.globalAlpha;g.globalAlpha=o*(.25+.75*tools.fade);g.drawImage(c,x-10,y-10);g.globalAlpha=o;return}
  const c=cos(a),s=sin(a),n=rows.length,m=rows[0].length;for(let j=-10;j<10;j++)for(let i=-10;i<10;i++){const u=i+.5,v=j+.5,p=floor(u*c+v*s+m/2+.001),q=floor(v*c-u*s+n/2+.001);if(rows[q]?.[p]==='#')g.fillRect(x+i,y+j,1,1)}}
function drawTools(){
  g.fillStyle=mix(BG,ICE,.25+.75*tools.fade);icon(ICON.undo,W-64,18,tools.undo.x);icon(ICON.again,W-24,18,tools.again.x);
  drawDots(NX+String(title.n).length*13+10);
  portal(20,18,9,HUE[ch],{spin:now/1500,plain:1,thin:1.6});
}
function drawDots(mx){for(let i=0;i<3;i++){const k=clamp(menu.dots*3-i);g.fillStyle=mix('#4a5a9a',WHITE,k);const r=k>.5?4:2;g.fillRect(mx+i*5-(r>>2),17-(r>>2),r,r)}}      // they fill up while the adult holds them

// ---------------------------------------------------------------- one frame
const HUE=[CYAN,PINK,'#b070ff',GOLD],home={on:false,x:0,z:0,pick:-1,dive:0,glow:0,at:0,q:[0,1,2,3].map(()=>spring(0,420,15)),dot:-1};      // the four portals; pick: the one that is open
let asleep=0,hud=1,invite=0,gone=[],trip=null,moving=false,shared=0,L=null,cellsAt=[],trail=[],won=false,busy=1,mode='full',ch=0,num=1,turns=1,trips=0,seen={},count={press:0,moves:0,undo:0,t:0},runs=0,swapped=null,T=[],A=[],gate=null,plate=null,blinkAt=1500,idleAt=0,ghostT=0;
function advanceAll(dt){
  for(const t of[...live]){if(now<t.t)continue;const p=clamp((now-t.t)/t.ms);if(p>=1)live.delete(t);t.f(t.ease(p));if(p>=1)t.r()}
  for(const k of keys){run(k.s,dt);run(k.a,dt);k.f=max(queued?.keep&&queued.m===k.m?.7:0,k.f-dt*5)}
  for(const c of cells){run(c.s,dt);c.f=max(0,c.f-dt*4)}
  for(const s of[title.q,deck.q,tools.undo,tools.again])run(s,dt);for(const k in MENU)run(MENU[k].s,dt);for(const q of home.q)run(q,dt);
  sky.x+=sky.v*dt;
  for(const o of T){
    if(o.type==='pad'){run(o.lit,dt);const a=near(o);o.hope=clamp(o.hope+(a&&!o.was&&abs(a.u-cx(o.c))+abs(a.v-cy(o.c))<1.1?5:-4)*dt);o.eye.x=lerp(o.eye.x,a?clamp((a.u-cx(o.c))*.7,-1,1):0,dt*5);o.eye.y=lerp(o.eye.y,a?clamp((a.v-cy(o.c))*.7,-1,1):0,dt*5)}
    if(o.type==='warp'){run(o.kick,dt);o.vel=lerp(o.vel,.8,dt*2.6);o.rot+=o.vel*dt}
    if(o.type==='plate')run(o.h,dt);
    if(o.type==='rock'){run(o.j,dt);run(o.q,dt)}
    if(o.type==='gate'){run(o.shake,dt);o.zap=max(0,o.zap-dt*2.2);for(const p of o.p){run(p.a,dt);p.b.to=p.a.x;run(p.b,dt)}}
  }
  for(const a of A){if(a.until&&now>a.until){a.until=0;a.th.to=0;a.ey.to=0}advanceAlien(a,dt)}for(const a of gone)advanceAlien(a,dt);
  if(now>blinkAt&&A.length){const pads=Math.random()<.3,me=A;blinkAt=now+rnd(4200,1900);tween(190,t=>{const o=abs(t*2-1);if(!pads)me.forEach(a=>a.open=o);else T.forEach(q=>{if(q.type==='pad')q.open=o})})}
  if(num===1&&!count.press&&!busy&&now>invite){if(invite)[2,0,3,1].forEach((m,i)=>tween(1,()=>{if(!busy&&!count.press){keys[m].s.v=17;keys[m].f=.55}},E.line,(i>>1)*650+(i%2)*110));invite=now+(invite?5200:3800)}
  const tired=runs>=TRIES-1||!!L&&count.moves>=(TRIES-1)*L.limit;
  if(!busy&&!won&&now-idleAt>400&&guess!==1+tired){guess=1+tired;prepare();if(tired&&on('follow')){const b=backup();ask(b.level,'full',b.variant)}}      // whatever comes next is ready long before it is needed
  if(!busy&&!won&&now-idleAt>6500&&!calm.matches)fidget();
}
const near=o=>A.filter(a=>a.k===o.k&&a.z<60).sort((a,b)=>hypot(a.u-cx(o.c),a.v-cy(o.c))-hypot(b.u-cx(o.c),b.v-cy(o.c)))[0];
function draw(){
  g.setTransform(SS,0,0,SS,0,0);g.globalAlpha=1;g.fillStyle=BG;g.fillRect(0,0,W,H);
  drawSky();
  if(home.on)drawHome();
  if(L){
    drawNet();
    const flat=o=>o.type!=='rock'&&!(o.type==='gate'&&o.p[2].a.x<.6),shut=o=>o.type==='gate'?clamp(1-o.p[2].a.x/.6):1;
    g.fillStyle='#05050f';for(const o of[...T.filter(o=>o.type==='rock'||(o.type==='gate'&&!flat(o))),...A]){const al=o.P,u=al?o.u:cx(o.c),v=al?o.v:cy(o.c),z=al?o.z:(o.z||0),r=(al?.29:o.type==='gate'?.3*shut(o):.4)*clamp(1-z/170)*(al?o.scale:clamp(o.b))*(al?1-.4*max(0,o.q.x):1);if(r<.02||z<0)continue;const[x,y,s]=al?free(o,()=>at(u,v+.27)):at(u,v+.27);g.beginPath();g.ellipse(x,y,r*82*s,r*28*s,0,0,TAU);g.fill()}
    for(const o of T)if(flat(o))o.type==='gate'?flower(o):things[o.type](o);
    rings=rings.filter(r=>now-r.t<r.ms);for(const r of rings){const t=(now-r.t)/r.ms;g.globalAlpha=(1-t)**1.3;const p=oval(r.u,r.v,.2+r.r*E.out3(t)).map(q=>[q[0],q[1]-r.z*B.unit]);line(p,r.col,2.4*(1-t)+.6,true)}g.globalAlpha=1;
    ghosts=ghosts.filter(o=>now-o.t<240);for(const o of ghosts){g.globalAlpha=(1-(now-o.t)/240)*.55;line(o.p,o.col,1.5,true)}g.globalAlpha=1;
    const up=[...T.filter(o=>!flat(o)).map(o=>[cy(o.c),o]),...[...A,...gone].map(a=>[a.v+.01,a])].sort((a,b)=>a[0]-b[0]);
    for(const[,o]of up)o.P?drawAlien(o):o.type==='gate'?flower(o):things.rock(o);
  }
  bits=bits.filter(b=>now-b.t<b.ms);for(const b of bits){const t=(now-b.t)/1000,k=1-(now-b.t)/b.ms;g.fillStyle=mix(BG,b.col,k*1.6);const r=k<.4?1:b.r;g.fillRect(round(b.x+b.vx*t),round(b.y+b.vy*t+b.g*t*t/2),r,r)}
  if(home.on&&!asleep){g.globalAlpha=home.x;drawHomeTools();g.globalAlpha=1}
  if(hud>.01){g.globalAlpha=hud;drawNumber();drawEnergy();drawTools();g.globalAlpha=1}drawKeys();drawMenu();
  lo.imageSmoothingEnabled=false;lo.drawImage(big,0,0,W,H);
  if((odd=!odd))return;                                       // the soft glow is fine at half the pace
  hf.imageSmoothingEnabled=gl.imageSmoothingEnabled=true;hf.drawImage(view,0,0,half.width,half.height);gl.drawImage(half,0,0,glow.width,glow.height);
}
let last=0,odd=false;
function loop(t){
  requestAnimationFrame(loop);let dt=clamp((t-last)/1000,0,.1);last=t;
  for(const f of[1/60,1/120])if(abs(dt-f)<.0026)dt=f;            // browsers round the time: even steps look smoother
  const n=max(1,Math.ceil(dt/.034-.01));for(let i=0;i<n;i++){now+=dt*1000/n;advanceAll(dt/n)}draw();      // a slow iPad skips pictures, but the game keeps its speed
}

// ---------------------------------------------------------------- moves
function hop(a,c,d,ms=262,h=14){
  const u=a.u,v=a.v,z0=a.z,U=cx(c),V=cy(c);let up=false;look(a,d);a.mood='';a.hot=0;a.q.v=-12;
  if(calm.matches)return tween(ms,t=>{a.u=lerp(u,U,t);a.v=lerp(v,V,t)},E.io);
  return tween(ms,t=>{const p=clamp((t-.2)/.8);if(p>0&&!up){up=true;a.q.v=10}const m=p*.35+E.io(p)*.65;a.u=lerp(u,U,m);a.v=lerp(v,V,m);a.z=z0*(1-clamp(t/.2))+h*4*p*(1-p)}).then(()=>{a.z=0;land(a);tone(a.k==='s'?392:330,90,{to:a.k==='s'?440:370})});
}
function bump(a,d,hit){                                       // it leans in, squashes against whatever is there and springs back
  const u=a.u,v=a.v,z0=a.z;let done=false;look(a,d,420);const far=d%2?.28:hit.thing?.38:hit.edge?.28:hit.pal?.34:.26;
  return tween(calm.matches?150:250,t=>{const p=t<.32?E.in(t/.32):t<.42?1:1-E.out3((t-.42)/.58);a.z=z0*(1-clamp(t/.3));a.u=u+DX[d]*far*p;a.v=v+DY[d]*far*p;
    if(t>=.32&&!done){done=true;a.q.v=d%2?-8:9;a.lean.v+=DX[d]*7;T.some(o=>o.was&&o.c===cellsAt[a.i])?feel(a,'happy',500):feel(a,'ouch',300);tone(300,90,{to:220,vol:.1});
      const[x,y]=at(a.u+DX[d]*.28,a.v+.2+DY[d]*.3,d%2?6:14);burst(x,y,4,[WHITE,a.look.line],{a:d*PI/2+PI,s:1,v:95,g:140,ms:340});
      const o=hit.thing;if(o){if(o.type==='rock'){o.j.v+=(DX[d]||.5)*150;o.q.v=-3}if(o.type==='gate'){o.shake.v+=(DX[d]||.6)*180;o.zap=1;o.p.forEach(p=>p.a.v-=1.6)}}
      else if(hit.edge)wave(a.u+DX[d]*.5,a.v+DY[d]*.5,3.6,a.look.line,5)}
  },E.line,hit.pal&&!calm.matches?55:0).then(()=>{a.u=u;a.v=v;a.z=0});
}
async function zip(a,from,c,d,lastOne){                             // thrown on by a slide square: low, long and fast
  const o=T.find(o=>o.type==='slide'&&o.c===from),u=a.u,v=a.v,U=cx(c),V=cy(c);look(a,d,600);
  if(o){o.dir=d;o.t=now;o.fire=1;tween(620,t=>o.fire=1-E.in3(t));if(!calm.matches){a.q.v=max(a.q.v,-5);await tween(85,t=>{a.u=u-DX[d]*.09*t;a.v=v-DY[d]*.09*t},E.out)}}      // drawn back like a slingshot, then let go
  const[x,y]=foot(a);burst(x,y,6,[ORANGE,GOLD],{a:d*PI/2+PI,s:.7,v:150,g:60,ms:380,flat:.7});tone(520,170,{to:900,type:'sine'});
  a.q.to=d%2?.14:-.11;let g0=0;const u1=a.u,v1=a.v;
  return tween(lastOne?185:140,t=>{a.u=lerp(u1,U,t);a.v=lerp(v1,V,t);a.z=2;if(now-g0>26&&!calm.matches&&a.box.length){g0=now;ghosts.push({p:a.box,col:mix(a.look.line,ORANGE,.35),t:now})}},lastOne?E.out:E.line).then(()=>{a.z=0;a.q.to=0;if(lastOne){a.q.v=d%2?-7:6;wave(a.u,a.v,3.4,ORANGE)}});
}
async function teleport(a,from,c){                            // twirls down into one spiral and pops out of the other
  const W1=T.find(o=>o.type==='warp'&&o.c===from),W2=T.find(o=>o.type==='warp'&&o.c===c);
  W1.vel=W2.vel=17;W1.kick.v=-3;pulse(from,c,CYAN,300);tone(700,260,{to:160,type:'sine'});
  const v0=a.v;await tween(215,t=>{a.v=v0-.26*E.in(t);a.turn=t*t*9;a.scale=1-E.in(t);a.z=9*sin(t*PI)-6*t});
  a.u=cx(c);a.v=cy(c);a.tips=null;W2.kick.v=5;ring(a.u,a.v,CYAN,.55);const[x,y]=at(a.u,a.v);burst(x,y,10,[CYAN,WHITE],{a:-PI/2,s:1.1,v:150,g:260,ms:520});tone(220,240,{to:760,type:'sine'});a.q.v=6;
  const v2=a.v;await tween(280,t=>{a.v=v2-.26*(1-E.out(t));a.scale=min(1.06,E.out(min(1,t*1.8))*1.06);a.turn=(1-E.out(t))*-7.5;a.z=34*4*t*(1-t)*.9});
  a.v=v2;a.scale=1;a.turn=0;a.z=0;land(a,1.15);
}
const thingAt=c=>T.find(o=>o.c===c&&(o.type==='rock'||o.type==='gate'));
function hitBy(c,d,open){const x=c%L.n+DX[d],y=floor(c/L.n)+DY[d];if(x<0||y<0||x>=L.n||y>=L.n)return {edge:1};const to=y*L.n+x,o=thingAt(to);return {pal:cellsAt.includes(to),thing:o&&!(o.type==='gate'&&open)?o:null}}
const dirOf=(i,m)=>L.kinds[i]==='s'&&m%2===0?(m+2)%4:m;
const covered=j=>cellsAt.some((c,i)=>c===L.goal[j]&&L.kinds[i]===L.kinds[j]);

function light(o){                                            // a target answers the moment its own alien arrives or leaves
  const c=covered(o.j);if(c===o.was)return;o.was=c;o.lit.to=c?1:0;if(!c){rings=rings.filter(r=>r.u!==cx(o.c)||r.v!==cy(o.c));return}
  o.lit.v=9;ring(cx(o.c),cy(o.c),o.look.line,.62);const i=cellsAt.findIndex((q,i)=>q===o.c&&L.kinds[i]===o.k),a=A[i];
  if(a){feel(a,'happy',900);tween(260,t=>a.hot=a.mood==='happy'?.7*(1-t):0);
    if(!won)A.forEach(b=>{if(b!==a&&b.z<2){b.th.to=clamp(a.u-b.u,-.6,.6);b.ey.to=clamp(a.v-b.v,-.8,.8);b.until=now+620}})}            // the others look: one home, not all yet
  tone(587,200);tone(880,260,{at:80});
}
const arrive=i=>{for(const o of T)if(o.type==='pad'&&o.c===cellsAt[i])light(o)};
function settleBoard(quiet){                                  // plates, gates and targets answer to where the aliens now stand
  if(plate){
    const pressed=cellsAt.includes(plate.c),held=cellsAt.includes(gate.c);
    if(pressed!==plate.down){plate.down=pressed;plate.h.to=pressed?.6:6;const me=plate,f=me.on;tween(180,t=>me.on=lerp(f,pressed?1:0,t));tone(pressed?262:196,140,{to:pressed?392:147});
      if(pressed){ring(cx(plate.c),cy(plate.c),PINK,.5);if(!quiet)pulse(plate.c,gate.c,PINK,170)}}
    const want=pressed?1:held?.93:0;
    if(want!==gate.want){const was=gate.want,me=gate;gate.want=want;[0,1,4,2,3].forEach((j,i)=>tween(1,()=>{if(me.want===want)setPetal(me,j,want)},E.line,(want>was&&!quiet?30:0)+i*20));if(want===1&&was<1){me.zap=1;tween(1,()=>{const[x,y]=at(cx(me.c),cy(me.c),14);if(was<.5){burst(x,y,9,[GOLD,'#ffb8da'],{a:-PI/2,s:1.2,v:110,g:120,ms:700});ring(cx(me.c),cy(me.c),PINK,.42)}},E.line,110)}}
    const me=gate,h=me.hug;if(held!==me.held){me.held=held;if(!held&&!quiet)me.shake.v=230;tween(held?160:320,t=>me.hug=lerp(h,held?1:0,t),held?E.line:E.back)}
  }
  for(const o of T)if(o.type==='pad')light(o);
}
function spend(){const c=cells.slice().reverse().find(c=>c.on);if(!c)return;c.on=false;const i=cells.indexOf(c);c.s.to=0;c.s.v=5;if(on('limit'))burst(W/2-energyWidth()/2+(i+.5)*energyStep(),17,4,ICE,{v:60,g:180,ms:360})}
function refill(k,gap=26){let n=0;cells.forEach((c,i)=>{if(!c.on&&i<k){c.on=true;tween(1,()=>{c.s.to=1;c.s.v=9;c.f=.8},E.line,n++*gap)}})}

async function press(m){
  if(won||busy||!L)return false;                              // one press at a time
  const me=L,before=cellsAt,open=!!plate&&before.includes(plate.c),stages=L.stages(before,m),to=stages[stages.length-1];
  busy=1;moving=true;drop();unhint();idleAt=now;count.press++;
  const moved=to.some((c,i)=>c!==before[i]);if(moved){trail.push(before);cellsAt=to;spend();count.moves++}
  for(const o of T)if(o.type==='pad'&&o.was)light(o);if(gate&&to.includes(gate.c))for(let j=0;j<5;j++)setPetal(gate,j,max(gate.want,.93));
  won=L.goal.every((_,j)=>covered(j));
  A.forEach((a,i)=>{if(gate&&before[i]===gate.c&&to[i]!==gate.c)a.gold=1});                      // a little pollen comes along
  let was=before;
  for(let k=0;k<stages.length;k++){
    const s=stages[k];
    await Promise.all(s.map((c,i)=>{const a=A[i],d=dirOf(i,m);
      if(c===was[i])return k?0:bump(a,d,hitBy(c,d,open));
      const last=stages.slice(k).every(q=>q[i]===c),end=()=>{if(last&&L===me)arrive(i)};
      if(!k)return hop(a,c,d).then(end);
      if(L.g.warp.includes(was[i])&&L.g.warp.includes(c))return teleport(a,was[i],c).then(end);
      return zip(a,was[i],c,d,!(stages[k+1]&&stages[k+1][i]!==c)).then(end)}));
    if(L!==me){moving=false;return true}
    if(!k&&A.length>1&&!won&&stages.length===1&&s.every((c,i)=>c!==was[i]&&!covered(i))&&++shared%4===2){const[a,b]=A,d=clamp(b.u-a.u,-.45,.45);a.th.to=d;b.th.to=-d;a.until=b.until=now+330}      // now and then: we did that together
    was=s;
  }
  moving=false;settleBoard();$('say').textContent=on('limit')?`Moves left: ${L.limit-trail.length}`:'';
  if(won){drop();undos=0;return celebrate(me),true}
  if(on('limit')&&trail.length>=L.limit){drop();undos=0;await runOut(me)}
  if(L===me)resume();return true;
}
async function celebrate(me){
  $('say').textContent='Solved';prepare();sync();save();
  await wait(170);if(L!==me)return;
  const cols=[...new Set(A.map(a=>a.look.line)),GOLD,CYAN],dance=(num+A.length)%3;tween(1500,t=>sky.flash=sin(min(1,t*1.4)*PI*.5)*(1-E.in(t)*.6));
  [523,659,784,1047].forEach((f,i)=>tone(f,260,{at:i*85}));
  A.forEach(a=>feel(a,'happy',99999));const mine=()=>L===me&&won,ready=()=>{danced=true;sync()};tween(330,t=>{if(mine())deck.rise=1-E.in(t)});tween(240,t=>{if(mine())tools.fade=1-t});
  if(calm.matches){tween(200,t=>{if(mine())deck.next=t},E.line,900).then(()=>{if(mine())ready()});return}
  // First small hops in a pattern that changes from puzzle to puzzle, then one big jump that lands together.
  const small=(a,ms,h,turn)=>{a.q.v=-9;return tween(70).then(()=>{a.q.v=9;return tween(ms,t=>{a.z=h*4*t*(1-t);a.turn=turn*sin(t*PI)})}).then(()=>{a.z=0;a.turn=0;land(a,.7)})};
  await Promise.all(A.map((a,i)=>tween(1,()=>{},E.line,i*(dance===1?170:70)).then(()=>small(a,dance===1?200:230,dance===1?22:16,dance===2?a.side*.9:0)).then(()=>dance===2?small(a,210,12,-a.side*.9):0)));if(L!==me)return;
  tween(420,t=>{if(mine())deck.next=t},E.back,220);               // the big button arrives with the landing, so a leftover tap on the keys can't skip the party
  A.forEach(a=>a.q.v=-15);await wait(120);if(L!==me)return;
  A.forEach(a=>a.q.v=12);await Promise.all(A.map(a=>tween(520,t=>{a.z=(A.some(b=>b!==a&&abs(b.u-a.u)<.1&&abs(a.v-b.v-1)<.1)?20:a.v<1?34:44)*(1-abs(2*t-1)**2.4);a.turn=a.side*TAU*E.io(clamp(t/.58))})));if(L!==me)return;
  A.forEach(a=>{a.z=0;a.turn=0;land(a,1.25);wave(a.u,a.v,8,a.look.line,6.5);ring(a.u,a.v,a.look.line,1.5,700);const[x,y]=at(a.u,a.v,20);burst(x,y,22,cols,{a:-PI/2,s:1.3,v:230,g:300,ms:1000})});
  if(!mine())return;ready();
  for(let r=1;L===me&&won;r++){await wait(1500);if(L!==me||!won||busy===2)return;A.forEach(a=>{const s=r%2?a.side:-a.side;a.q.v=-5;tween(300,t=>{if(busy===2||L!==me)return;a.z=9*4*t*(1-t);a.turn=s*sin(t*PI)*.8}).then(()=>{if(busy===2||L!==me)return;a.turn=0;a.z=0;if(L===me)land(a,.6)})})}
}
// Out of moves: nobody lost. The aliens get sleepy, and bubbles carry them back while the energy fills up again.
async function runOut(me){
  $('say').textContent='Out of moves. Back to the start.';A.forEach(a=>{feel(a,'sleepy',99999);a.q.to=-.16;a.th.to=0});tone(330,420,{to:165,type:'sine'});
  await wait(380);if(L!==me)return;runs++;
  if(stuck())return swap(me);
  trail=[];cellsAt=L.start.slice();refill(L.limit,38);tone(196,700,{to:523,type:'sine'});
  await Promise.all(A.map(async(a,i)=>{const u=a.u,v=a.v,U=cx(cellsAt[i]),V=cy(cellsAt[i]);await tween(200,t=>a.bubble=t,E.back,i*70);a.q.to=0;
    await tween(660,t=>{const p=E.io(t);a.u=lerp(u,U,p)+sin(t*PI*2)*.05;a.v=lerp(v,V,p);a.z=30*sin(t*PI)**.7;a.turn=sin(t*PI*2)*.3});
    const[x,y]=at(a.u,a.v,16);burst(x,y,12,ICE,{v:130,g:90,ms:420});a.bubble=0;a.mood='';a.turn=0;a.z=0;land(a)}));
  if(L===me)settleBoard();
}
// Every move counts here, also those taken back: a pair that keeps starting over gets the same help as one that runs out.
const stuck=()=>on('follow')&&(runs>=TRIES||count.moves>=TRIES*L.limit);
async function swap(me){                                      // an easier puzzle; the number stays, and the dot of this puzzle stays open
  const b=backup();seen[b.kind]=(seen[b.kind]||0)+1;drop();undos=0;await leave(me);if(L!==me)return;mode='full';load(b.level,b.variant,null,1);
}
const backup=()=>backupFor(L,seen[backupFor(L).kind]||0);
async function rewind(to,all){
  busy=1;moving=!all;unhint();idleAt=now;const me=L,n=all?trail.length:1;count.undo++;if(all)trail=[];cellsAt=to;for(const o of T)if(o.type==='pad'&&o.was)light(o);refill(L.limit-trail.length,all?14:0);tone(440,130,{to:294,type:'sine'});
  await Promise.all(A.map((a,i)=>{const u=a.u,v=a.v,U=cx(to[i]),V=cy(to[i]);const z0=a.z;if(U===u&&V===v)return tween(80,t=>a.z=z0*(1-t));let g0=0;a.mood='';a.hot=0;a.th.to=clamp((u-U)*2,-.5,.5);a.until=now+360;
    return tween(all?330:210,t=>{a.u=lerp(u,U,t);a.v=lerp(v,V,t);a.z=z0*(1-t)+8*sin(t*PI);if(now-g0>28&&!calm.matches){g0=now;ghosts.push({p:a.box,col:a.look.line,t:now})}},E.io).then(()=>{a.z=0;land(a,.7)})}));
  if(L===me){settleBoard();moving=false;if(!trail.length&&stuck())return swap(me);resume()}
}
// The adult ends the session: the board comes apart, the aliens step forward, wave, and fall asleep under the stars.
const quiet=async()=>{for(let i=0;i<120&&(busy===2||moving||(busy===1&&!won&&!asleep));i++)await wait(50)};      // let a move, an arrival or a trip finish first
async function goodbye(){
  await quiet();
  if(asleep)return;finished=won;stayAwake(false);
  const me=L,n=B.n,K=A.length,gap=min(n*.36,n/(K+.4)),still=()=>L===me&&asleep;busy=1;asleep=1;won=false;drop();unhint();sync();$('say').textContent='Goodbye';
  const rise=deck.rise,fade=tools.fade,nx=deck.next,k=T.map(o=>o.b),f0=sky.flash;tween(380,t=>{if(still()){deck.rise=rise*(1-t);deck.next=nx*(1-t);tools.fade=fade*(1-t)}},E.in);tween(600,t=>{if(still())hud=1-t},E.line,250);
  const hx=home.x,dim=()=>tween(500,t=>{if(still())home.x=hx*(1-t)});if(!me)dim();
  cells.forEach((c,i)=>{c.on=false;tween(1,()=>c.s.to=0,E.line,i*22)});rings=[];net.r=1;net.ord=tileOrder(n,()=>rnd());tone(523,500,{to:392,type:'sine'});
  tween(calm.matches?300:1100,t=>{net.r=1-t;T.forEach((o,i)=>o.b=k[i]*tileIn(o.c,.2))},E.line,150).then(()=>{if(still())T.forEach(o=>o.b=0)});
  await wait(350);if(!still())return;
  await Promise.all(A.map((a,i)=>{const u=a.u,v=a.v,z=a.z,U=n/2+(i-(K-1)/2)*gap,V=n*.62,s1=min(2,1.45*n/3);a.mood='';a.q.v=10;a.q.to=0;a.turn=0;
    return tween(760,t=>{const p=E.io(t);a.u=lerp(u,U,p);a.v=lerp(v,V,p);a.scale=lerp(1,s1,p);a.z=calm.matches?0:z*(1-t)+30*4*t*(1-t)},E.line,i*130).then(()=>{a.z=0;if(still())land(a,.8)})}));
  if(!still())return;await wait(260);
  for(let r=0;r<3;r++){if(!still())return;A.forEach((a,i)=>tween(1,()=>{if(!still())return;feel(a,'happy',900);if(!calm.matches){a.lean.v=(r%2?-1:1)*a.side*8;a.q.v=5;a.th.to=(r%2?-1:1)*a.side*.28;a.until=0}tone(523+i*131+r*66,140,{to:587+i*131+r*66})},E.line,i*110));await wait(520)}
  if(!still())return;A.forEach((a,i)=>{const near=A[i?i-1:min(1,K-1)];a.mood='';a.th.to=clamp((near.u-a.u)*.5,-.5,.5);a.ey.to=0});await wait(650);if(!still())return;
  A.forEach((a,i)=>tween(1,()=>{if(still()){a.th.to=0;feel(a,'sleepy',1e9);a.q.to=-.12;tone(330-i*40,900,{to:196-i*20,type:'sine'})}},E.line,i*420));
  tween(2200,t=>{if(still()&&asleep<3)sky.night=t});await wait(1500);if(!still())return;asleep=2;sync();
  while(still()){                                             // small breaths drift up, and now and then a star falls
    const a=A[floor(rnd(K))],[x,y]=at(a.u+.12,a.v+.3,0);if(!calm.matches)bits.push({x:x+6*a.s,y:y-30*a.s,vx:rnd(7,3),vy:-11,g:0,ms:1700,t:now,col:ICE,r:2});
    if(!calm.matches&&rnd()<.22)sky.fall={t:now,x:rnd(W*.8,W*.2),y:rnd(30,8)};await wait(900)}
}
async function wake(){                                        // a touch wakes them, and the puzzle they left comes back
  const me=L,where=L&&state();asleep=3;A.forEach(a=>{a.mood='';a.q.to=0;a.q.v=11;tween(260,t=>a.z=14*4*t*(1-t)).then(()=>{a.z=0;if(L===me)land(a,.8)})});tone(392,240,{to:659});
  const from=sky.night||0;tween(500,t=>{sky.night=from*(1-t);hud=t});await wait(520);if(L!==me)return;if(!me)return goHome();if(finished){book=solvedIn();if(num>=LAST)return goHome(ch,{party:1});start(ch,num+1)}else load(L.level,L.variant,where)
}
function fidget(){                                            // left alone, they get restless together
  const me=L,stamp=idleAt=now-rnd(2500),still=()=>L===me&&!busy&&idleAt===stamp,w=floor(rnd(3));
  if(w===0){A.forEach(a=>{a.th.to=a.side*.7;a.until=now+1500});tween(1,()=>A.forEach(a=>{if(still())a.th.to=-a.side*.7}),E.line,750)}
  if(w===1)A.forEach(a=>{a.q.v=-5;tween(260,t=>{if(still())a.z=8*4*t*(1-t)},E.line,70).then(()=>{if(still()){a.z=0;land(a,.5)}})});
  if(w===2&&A.length>1){const[a,b]=A,d=Math.sign(b.u-a.u);a.th.to=d*.85;b.th.to=-d*.85;a.until=b.until=now+1300;tween(1,()=>{if(still()){feel(a,'happy',700);feel(b,'happy',700)}},E.line,350)}
}

// ---------------------------------------------------------------- puzzles come and go
// The next puzzles are made by a helper outside the page's own thread, so play never pauses. Without a helper: during quiet moments.
const made=new Map(),asked=new Set(),keyOf=(l,m,v)=>m+':'+l+':'+v;let helper=null,guess=0;
try{
  helper=new Worker(URL.createObjectURL(new Blob([$('engine').textContent+';onmessage=e=>{const[l,m,v]=e.data;postMessage(undress(makeLevel(l,m,v)))}'],{type:'text/javascript'})));
  helper.onmessage=e=>keep(dress(e.data));helper.onerror=()=>{helper=null;asked.clear()};
}catch{helper=null}
function keep(p){made.set(keyOf(p.level,p.mode,p.variant),p);if(made.size>8)made.delete(made.keys().next().value)}
function ask(l,m,v=0){
  const k=keyOf(l,m,v);if(made.has(k)||asked.has(k))return;asked.add(k);if(asked.size>60)asked.clear();
  if(helper)helper.postMessage([l,m,v]);else setTimeout(()=>{if(!made.has(k))keep(makeLevel(l,m,v))},60);
}
const prepare=()=>{if(num<LAST)ask(num+1,'c'+ch)};
function build(){
  const o=[],add=(type,c,x={})=>o.push({type,c,b:0,z:0,...x});
  L.goal.forEach((c,j)=>add('pad',c,{j,k:L.kinds[j],look:LOOK[L.kinds[j]],lit:spring(0,260,15),hope:0,eye:{x:0,y:0},open:1,was:false}));
  let r=L.level;for(const c of L.walls[0])add('rock',c,{k:r++%3,j:spring(0,420,12),q:spring(0,500,14)});
  for(const c of L.g.slide)add('slide',c,{fire:0,dir:0,t:0});for(const c of L.g.warp)add('warp',c,{rot:0,vel:.8,kick:spring(0,200,11)});
  for(const c of L.g.plate)add('plate',c,{h:spring(6,520,15),on:0,down:false});
  for(const c of L.g.gate)add('gate',c,{p:[0,1,2,3,4].map(()=>({a:spring(0,250,17),b:spring(0,280,13)})),want:0,zap:0,hug:0,shake:spring(0,260,8)});
  T=o;plate=T.find(o=>o.type==='plate')||null;gate=T.find(o=>o.type==='gate')||null;
}
function load(level,variant=0,where,go){
  if(asleep){asleep=0;hud=1;sky.night=0}
  if(home.on){home.on=false;home.x=0;home.pick=-1}
  if(!go)trip=null;
  level=min(9999,max(1,floor(level)||1));if(go)turns++;guess=-1;busy=1;won=finished=danced=false;undos=0;unhint();moving=false;drop();lastKey=-1;
  {const k=keyOf(level,mode,variant);L=made.get(k)||makeLevel(level,mode,variant);made.delete(k);asked.delete(k)}
  const oldN=B.n;frame(L.n);cellsAt=L.start.slice();trail=[];runs=0;count={press:0,moves:0,undo:0,t:Date.now()};
  const fits=a=>Array.isArray(a)&&a.length===cellsAt.length&&a.every(c=>Number.isInteger(c)&&c>=0&&c<L.n*L.n)&&L.left[L.code(a)]>0;
  if(where?.of===print()&&Array.isArray(where.trail)&&where.trail.length<L.limit&&[...where.trail,where.at].every(fits)){cellsAt=where.at.slice();trail=where.trail.slice();runs=whole(where.runs,0);count.moves=whole(where.moves,0)}
  at0=cellsAt;waves=[];pulses=[];ghosts=[];build();{const old=A,was=oldN;A=cellsAt.map((_,i)=>{const a=trip&&trip!=='leap'&&old[i];if(!a||a.k!==L.kinds[i])return alien(i);a.u*=L.n/was;a.v*=L.n/was;a.i=i;a.gold=0;return a});gone=trip&&trip!=='leap'?old.filter(a=>!A.includes(a)):[];for(const a of gone){a.u*=L.n/was;a.v*=L.n/was;const z=a.z;tween(420,t=>a.z=z+330*t,E.in).then(()=>gone=gone.filter(q=>q!==a))}}bend=null;net.ord=null;
  hud=max(hud,.01);if(hud<1){const h=hud,me=L;tween(400,t=>{if(L===me&&!asleep)hud=lerp(h,1,t)})}
  cells=Array.from({length:L.limit},()=>({on:false,s:spring(0,520,17),f:0}));if(title.n!==num){title.n=num;title.q.v=9}
  save();
  intro(L);
}
async function intro(me){
  const quick=calm.matches?.4:1,mid=L.n/2,how=calm.matches?null:trip;trip=null;net.r=0;refill(L.limit-trail.length,22);side(true);
  if(deck.rise<1){const r=deck.rise;tween(380,t=>deck.rise=lerp(r,1,t),E.back)}if(deck.next>0){const r=deck.next;tween(200,t=>deck.next=r*(1-t),E.in)}const f=tools.fade;tween(300,t=>tools.fade=lerp(f,1,t));
  if(how&&how!=='leap')await ARRIVE[how](me);
  else{
    A.forEach(a=>{a.z=300});tween(620*quick,t=>net.r=t,E.out);
    T.forEach((o,i)=>{const d=(170+hypot(cx(o.c)-mid,cy(o.c)-mid)*70+i*22)*quick;
      if(o.type==='rock'&&!calm.matches)dropIn(o,me,d);else grow(o,d)});
    tween(1,()=>{if(L===me)moving=true},E.line,(520+A.length*90)*quick);
    await Promise.all(A.map((a,i)=>fall(a,me,(520+i*100)*quick,230,330*quick)));
  }
  if(L!==me)return;bend=null;net.ord=null;net.r=1;A.forEach(a=>{a.free=false;a.mood='';a.q.to=0;a.turn=0;a.scale=1});settleBoard(true);idleAt=now;moving=false;sync();resume();
}
const grow=(o,d)=>tween(o.type==='pad'?480:560,t=>o.b=t,o.type==='pad'?E.io:E.back,d);
const dropIn=(o,me,d)=>tween(300,t=>{o.b=1;o.z=130*(1-t)},E.in,d).then(()=>{if(L===me){o.q.v=-6;o.j.v=rnd(60,-60);wave(cx(o.c),cy(o.c),2.2,ROCK)}});
const thud=(a,i)=>{land(a,1.35);wave(a.u,a.v,4.5,a.look.line);tone(262+i*66,120,{to:220+i*60})};
const fall=(a,me,d,from,ms)=>tween(ms,t=>a.z=from*(1-t),E.in,d).then(()=>{a.z=0;if(L===me)thud(a,a.i)});
// Aliens that came along fly to their new squares; new ones drop in from above.
function carry(me,d,ms,top){
  const ms2=d+ms;tween(1,()=>{if(L===me)moving=true},E.line,max(1,ms2-260));
  return Promise.all(A.map((a,i)=>{
    if(!a.free){a.z=300;return fall(a,me,ms2-230+i*40,230,300)}
    const u=a.u,v=a.v,z=a.z,U=cx(cellsAt[i]),V=cy(cellsAt[i]);
    return tween(ms,t=>{const p=E.io(t);a.u=lerp(u,U,p);a.v=lerp(v,V,p);a.z=z*(1-t*t*t)+(top+i*7)*sin(t*PI)},E.line,d+i*40).then(()=>{a.u=U;a.v=V;a.z=0;a.free=false;a.mood='';if(a.bubble){const[x,y]=at(U,V,16);burst(x,y,12,ICE,{v:130,g:90,ms:420});a.bubble=0}if(L===me)thud(a,i)});
  }));
}
const DEG=PI/180;
// The board swings round its middle line. Edge-on is where the old puzzle can be swapped for the new one on its other side.
const flipped=th=>(u,v,z)=>{const c=B.n/2,d=v-c,k=cos(th);return [u,c+d*k,z*max(0,k)+d*sin(th)*36,max(0,k)]};
const swirled=q=>(u,v,z)=>{const c=B.n/2,x=u-c,y=v-c,k=(1-q)**1.2,a=q*q*5.2+q*(hypot(x,y)/B.n)*3;return [c+(x*cos(a)-y*sin(a))*k,c+(x*sin(a)+y*cos(a))*k,z*k,k]};
const slid=(x,dir)=>(u,v,z)=>[u+dir*x*B.n*2.1*(1+(v/B.n-.5)*.35*(1-x)),v,z,1];
const LEAVE={
  async tiles(me){                                            // the aliens float in bubbles while the board comes apart tile by tile
    const n=L.n,k=T.map(o=>o.b);net.ord=tileOrder(n,()=>rnd());A.forEach((a,i)=>{const z=a.z;tween(220,t=>a.bubble=t,E.back,i*60);tween(520,t=>a.z=lerp(z,30,t),E.io,i*60)});tone(330,500,{to:660,type:'sine'});
    await tween(620,t=>{net.r=1-t;T.forEach((o,i)=>o.b=k[i]*tileIn(o.c,.2))},E.line,60);
  },
  async flip(me){                                             // one big jump, and the board turns over underneath them
    A.forEach((a,i)=>{const z=a.z;tween(1,()=>{a.q.v=14},E.line,i*30);tween(330,t=>a.z=lerp(z,40,t),E.out,i*30)});tone(220,300,{to:440,type:'sine'});
    await tween(250,t=>bend=flipped(41*DEG*t),E.in,90);
  },
  async spiral(me){                                           // everything twirls down into the middle, like a warp
    A.forEach(a=>{a.free=false});tone(700,520,{to:160,type:'sine'});
    await tween(520,t=>{bend=swirled(t);A.forEach(a=>a.turn=t*t*7*a.side)},E.in);
    const c=L.n/2;ring(c,c,CYAN,.9,520);
  },
  async pass(me){                                             // a long jump from this board to the next one sliding in
    A.forEach((a,i)=>{const z=a.z;a.th.to=.5;a.until=now+900;tween(1,()=>{a.q.v=12},E.line,i*45);tween(330,t=>a.z=lerp(z,40,t),E.out,i*45)});tone(262,420,{to:523,type:'sine'});
    tween(900,t=>sky.v=sin(t*PI)*1.1).then(()=>sky.v=0);
    await tween(330,t=>bend=slid(t,-1),E.in,70);
  }
};
const ARRIVE={
  async tiles(me){                                            // and a pen of light draws the next one, tile after tile
    const n=L.n;net.ord=tileOrder(n,c=>{const y=floor(c/n);return y*n+(y%2?n-1-c%n:c%n)});
    tween(620,t=>net.r=t);T.forEach(o=>{const d=net.ord[o.c]*620+40;grow(o,d)});
    await carry(me,80,700,8);
  },
  async flip(me){
    net.r=1;T.forEach(o=>o.b=1);bend=flipped(-139*DEG);
    tween(430,t=>bend=flipped(-139*DEG*(1-t)),E.in).then(()=>{if(L!==me)return;bend=null;const n=L.n;for(const[u,v]of[[0,n],[n,n]])wave(u,v,5,ICE,7);tone(260,160,{to:196,vol:.12});for(const o of T)if(o.type==='rock'){o.q.v=-5;o.j.v=rnd(60,-60);const h=rnd(16,9);tween(240,t=>o.z=h*4*t*(1-t))}});
    await carry(me,60,640,6);
  },
  async spiral(me){
    net.r=1;const c=L.n/2;bend=swirled(1);A.forEach((a,i)=>{const came=a.z<200;a.u=cx(cellsAt[i]);a.v=cy(cellsAt[i]);a.z=0;a.free=false;a.tips=null;if(came)feel(a,'happy',900)});
    T.forEach(o=>{o.b=1;if(o.type==='warp')o.vel=9});tone(180,560,{to:720,type:'sine'});ring(c,c,CYAN,1.4,620);wave(c,c,4,CYAN,5);
    tween(1,()=>{if(L===me)moving=true},E.line,560);
    await tween(700,t=>{bend=swirled(1-t);A.forEach(a=>a.turn=-7*(1-t)**2*a.side)},E.out3);if(L!==me)return;bend=null;
    await Promise.all(A.map((a,i)=>{a.q.v=7;return tween(190,t=>a.z=12*4*t*(1-t),E.line,i*50).then(()=>{a.z=0;if(L===me)thud(a,i)})}));
  },
  async pass(me){
    net.r=1;T.forEach(o=>o.b=1);bend=slid(1,1);
    tween(520,t=>bend=slid(1-t,1),E.out3).then(()=>{if(L===me)bend=null});
    await carry(me,0,600,8);
  }
};
const TRIPS=['leap','flip','tiles','spiral','pass'];
async function leave(me){                                     // how they travel on: another way after every puzzle
  busy=2;sky.from=sky.tint;const how=calm.matches?'leap':TRIPS[trips++%TRIPS.length];trip=how;
  A.forEach(a=>{a.q.v=-9;a.bubble=0;a.mood='happy';a.moodT=now+9999;a.q.to=0});if(how==='leap')tone(262,420,{to:1047,type:'sine'});
  tween(280,t=>deck.next=1-t,E.in);await wait(calm.matches?1:110);if(L!==me)return;
  sky.tint=num%5;if(how!=='leap'){tween(900,t=>{sky.mix=t;sky.flash*=.94});A.forEach(a=>a.free=true);rings=[];return LEAVE[how](me)}
  T.forEach((o,i)=>{const b=o.b;tween(230,t=>o.b=b*(1-t),E.in,60+i*18)});tween(340,t=>net.r=1-t,E.in,90);
  tween(950,t=>{sky.v=sin(t*PI)*1.5;sky.h=sin(t*PI)*.75;sky.mix=clamp(t*2-.5);sky.flash*=.94},E.line).then(()=>{sky.v=sky.h=0});
  A.forEach((a,i)=>tween(1,()=>{a.q.v=12;a.q.to=.2},E.line,i*60));
  const z0=A.map(a=>a.z);await Promise.all(A.map((a,i)=>tween(400,t=>{a.z=z0[i]*(1-t)+330*t;a.turn*=.8;if(!calm.matches&&Math.random()<.6){const[x,y]=at(a.u,a.v+.2,a.z);burst(x,y,1,a.look.line,{a:PI/2,s:.3,v:60,g:0,ms:420})}},E.in,i*60)));
}
// A chapter is played from the first puzzle to the last. Only a solved puzzle of its own lights its dot.
const LAST=15,blank=()=>CHAPTERS.map(()=>({at:1,done:Array(LAST).fill(0)})),solvedIn=(b=book,c=ch,n=num)=>mode==='full'?b:b.map((x,i)=>i===c?{...x,done:x.done.map((d,j)=>j===n-1?1:d)}:x);
let book=blank(),spot=null;                                     // spot: the puzzle a pair left half way
function start(c,n,where){ch=c;num=n;mode='c'+c;if(where?.mode==='full'){mode='full';load(where.level,where.variant,where,1)}else load(n,0,where,1);book[c].at=n;save()}
async function next(){
  if(!won||busy===2||!danced)return;deck.q.v=14;
  const me=L;book=solvedIn();spot=null;if(num>=LAST)return goHome(ch,{party:1});
  busy=2;sync();await leave(me);if(L===me)start(ch,num+1)}
function side(move){                                          // the two pairs of keys trade places after every puzzle
  const to=on('swap')&&turns%2===0?1:0;if(to===swapped)return;const first=swapped===null;swapped=to;
  if(first||!move){deck.x=to;place();return}
  const f=deck.x;tween(500,t=>{deck.x=lerp(f,to,E.io(t));deck.arc=sin(t*PI)},E.line,calm.matches?0:110).then(()=>{deck.x=to;deck.arc=0;place();[2,0,3,1].forEach((m,i)=>tween(1,()=>{keys[m].s.v=15},E.line,i*35))});place(to);
}

// ---------------------------------------------------------------- the four portals: where every session starts and every chapter ends
// Closed, a portal shows only its number. The open one has its fifteen puzzles beside it; a dot lights up for each one solved.
// Lying down, the dots stand beside the portal; upright, below it. The green key is at the bottom, where Next is.
function openPlan(){
  const wide=W>H,top=36,room=H-56-top,dot=10;
  if(wide){const r=min(room*.33,W*.165,84),d=36,gap=W*.12,x0=(W-(2*r+gap+4*d+2*dot))/2,y=top+room/2;return {r,x:x0+r,y,d,u:x0+2*r+gap+dot,v:y-42,gap:42}}
  const r=min(room*.215,W*.25,84),d=min(44,(W-70)/4),gap=38,deep=2*r+2*gap+2*dot,air=min(52,(room-deep)/3),y0=top+(room-deep-air)/2;      // the same air above, between and below
  return {r,x:W/2,y:y0+r,d,u:W/2-2*d,v:y0+2*r+air+dot,gap};
}
const goBox=()=>[round(W/2)-50,H-52,100,33];
const dotAt=(k,p=openPlan())=>[p.u+k%5*p.d,p.v+floor(k/5)*p.gap];
function portal(x,y,r,col,o={}){
  if(r<=1)return;const n=o.plain?26:44,turns=o.plain?1.6:1.15,out=o.plain?1:.92;
  if(!o.plain)disc(x,y,r,mix(BG,col,.13));
  for(const arm of o.plain?[0]:[0,1]){const p=[];for(let i=0;i<=n;i++){const t=i/n,q=r*out*(.08+.92*t**.8),a=t*TAU*turns+arm*PI+o.spin;p.push([x+q*cos(a),y+q*sin(a)])}line(p,o.plain?col:mix(BG,col,.68+.3*(o.hot||0)),o.thin||2)}
  if(o.full)glimmer(x,y,r,col);
}
// A finished portal glimmers: now and then a small star lights up on it, each time in another place.
function glimmer(x,y,r,col){
  for(let k=0;k<4;k++){const c=now/1900+k*.27,t=calm.matches?.5:c%1,i=calm.matches?0:floor(c),a=(i*2.4+k*1.7)%TAU,q=r*(.72+.3*((i*.37+k*.61)%1)),l=round(sin(t*PI)*min(6,r*.12)),u=round(x+q*cos(a)),v=round(y+q*sin(a));if(l<1)continue;
    g.fillStyle=mix(col,WHITE,.7);g.fillRect(u-l,v,2*l+1,1);g.fillRect(u,v-l,1,2*l+1);g.fillRect(u-1,v-1,3,3)}
}
// Where portal i is drawn now. The open one comes to the middle and grows; the others make room.
function spotOf(i){
  const wide=W>H,r0=wide?min(38,W/11,H*.15):min(52,W*.17),x0=wide?W/2+(i-1.5)*W*.232:W/2+(i%2-.5)*W*.46,y0=wide?H*.42:H*.25+(i>>1)*r0*2.7,mine=i===home.pick,z=E.io(home.z),p=openPlan(),bob=calm.matches?0:sin(now/1300+i*1.4)*2.5*(1-z);
  if(!mine)return [x0,y0+bob,r0*(1-z)*(1+home.q[i].x*.15)];
  return [lerp(x0,p.x,z),lerp(y0,p.y,z)+bob,lerp(r0,p.r,z)*(1+home.q[i].x*.12)*(1+E.in(home.dive)*3)];
}
// The puzzle a chapter goes on with: where they stopped, or the first one that is still open. A finished chapter starts over.
function goesOn(c){const b=book[c],k=[...Array(LAST).keys()].map(i=>(b.at-1+i)%LAST).find(i=>!b.done[i]);return k===undefined?1:k+1}
function drawHome(){
  const fade=home.x*(1-E.in(home.dive)*.9);
  for(let i=0;i<4;i++){
    const[x,y,r]=spotOf(i),mine=i===home.pick,b=book[i],z=mine?home.z:0,col=HUE[i];if(r<2)continue;g.globalAlpha=fade;
    portal(x,y,r,col,{spin:now/2600*(i%2?-1:1)+home.dive**2*9+home.glow*3,full:b.done.every(d=>d),hot:home.glow*mine});
    if(z<1){g.globalAlpha=fade*(1-z)**2;const k=r>42?5:4,back=mix(BG,col,.13);for(const[a,c]of[[-3,0],[3,0],[0,-3],[0,3],[-2,-2],[2,-2],[-2,2],[2,2]])word(String(i+1),x+1+a,y+c,back,k);word(String(i+1),x+1,y,mix(col,WHITE,.6),k)}      // a dark edge keeps the number clear of the swirl
    if(mine&&z>.5){
      const on=goesOn(i);g.globalAlpha=fade*clamp(z*2-1)*(1-clamp(home.dive*3));
      b.done.forEach((d,k)=>{const[u,v]=dotAt(k),hot=k===home.dot?1:0,beat=k+1===on&&!home.party?.5+.5*sin(now/260):0,q=10+beat*.8+hot*2;
        disc(u,v,q,d?mix(col,WHITE,hot*.6):BG);g.strokeStyle=mix(d?col:mix(BG,col,.6),WHITE,beat*.7+hot*.3);g.lineWidth=2;g.beginPath();g.arc(u,v,q,0,TAU);g.stroke();word(String(k+1),round(u)+.5,round(v)+.5,d?BG:mix(col,WHITE,.6),1)});
      if(!home.party){const[u,v,w,h]=goBox(),s=deck.q.x,p=.5+.5*sin(now/260);drawKey(u,v,w,h,s,mix('#5fae12','#8ede2e',p),'#2c5a08');arrow(u+w/2+sin(now/260)*2,v+h/2+s*4.4,0,.9,'#f4ffd9')}
    }
  }
  g.globalAlpha=1;
  for(const a of A)drawAlien(a);
}
function drawHomeTools(){                                     // top left: back to all four. Top right: three dots for the adult
  if(home.pick>=0&&!home.party){g.globalAlpha=home.x*home.z;arrow(20,18,2,.75,ICE)}g.globalAlpha=home.x;drawDots(W-24);
}
// The two aliens float in front, or wait inside the open portal.
const seat=(i,open,p=openPlan())=>open?[p.x+(i?1:-1)*p.r*.31,p.y+16]:[W/2+(i?1:-1)*36,W>H?H*.86:H*.94];
function drift(open,ms=520){
  A.forEach((a,i)=>{const[x,y]=seat(i,open),[u1,w]=boardAt(x,y),v1=w-.3,u=a.u,v=a.v,s=a.scale,me=a.trip=(a.trip||0)+1;a.q.v=8;a.until=0;a.th.to=clamp((u1-u)*.6,-.6,.6);
    tween(calm.matches?1:ms,t=>{if(a.trip!==me)return;a.u=lerp(u,u1,t);a.v=lerp(v,v1,t);a.scale=lerp(s,open?1:1.25,t);a.z=16*sin(t*PI)},E.io,i*60).then(()=>{if(a.trip===me)a.th.to=0})});
}
// The screen was turned or resized: the aliens find their places again.
function reseat(){A.forEach((a,i)=>{const[x,y]=seat(i,home.pick>=0),[u,v]=boardAt(x,y);a.trip=(a.trip||0)+1;a.u=u;a.v=v-.3;a.z=0;a.tips=null;a.scale=home.pick>=0?1:1.25})}
function placeHome(put){
  if(!home.on)return;const big=home.pick>=0;
  if(!big)for(let i=0;i<4;i++){const[x,y,r]=spotOf(i);put('p'+i,[x-r-6,y-r-6,2*r+12,2*r+12],0)}
  else{const w=openPlan().d;for(let k=0;k<LAST;k++){const[x,y]=dotAt(k);put('d'+k,[x-w/2,y-18,w,36],0)}put('go',goBox(),8)}
}
function syncHome(){
  const ready=home.on&&busy===3&&!asleep,big=home.pick>=0;
  for(let i=0;i<4;i++){$('p'+i).hidden=!ready||big;$('p'+i).setAttribute('aria-label',`Portal ${i+1}, ${book[i].done.filter(d=>d).length} of ${LAST} solved`)}
  for(let k=0;k<LAST;k++){$('d'+k).hidden=!ready||!big||!!home.party;if(big)$('d'+k).setAttribute('aria-label',`Puzzle ${k+1}${book[home.pick].done[k]?', solved':''}`)}
  $('go').hidden=!ready||!big||!!home.party;$('home').hidden=home.on?!ready||!big:!!asleep;
}
// The board twirls away and the portals come out. pick: open this one at once, as after the last puzzle of a chapter.
async function goHome(pick=-1,{party,fresh}={}){
  const me=L;if(me&&!won&&!fresh)spot=state();
  busy=2;drop();unhint();undos=0;moving=false;sync();
  if(me){const d=deck.rise,n=deck.next,h=hud;tween(300,t=>{deck.rise=d*(1-t);deck.next=n*(1-t);hud=h*(1-t)});rings=[];ghosts=[];A.forEach(a=>{a.mood='';a.bubble=0;a.q.to=0});
    if(!calm.matches)await LEAVE.spiral(me);else await wait(300);if(L!==me)return}
  L=null;won=false;danced=false;finished=false;asleep=0;bend=null;net.ord=null;T=[];gone=[];gate=plate=null;waves=[];pulses=[];rings=[];ghosts=[];hud=0;deck.rise=0;deck.next=0;sky.night=0;sky.h=sky.v=0;frame(4);
  Object.assign(home,{on:true,pick,z:pick<0?0:1,dive:0,glow:0,dot:-1,party:!!party&&book[pick].done.every(d=>d)});
  A=['c','s'].map((k,i)=>{const[x,y]=seat(i,pick>=0),[u,v]=boardAt(x,y);return Object.assign(alien(i,k,u,v-.3),{z:0,scale:0})});
  if(pick>=0){ch=pick;book[pick].at=goesOn(pick)}save();
  A.forEach((a,i)=>tween(calm.matches?1:420,t=>a.scale=t*(pick<0?1.25:1),E.back,260+i*110));tone(262,420,{to:523,type:'sine'});
  if(pick<0)home.q.forEach((q,i)=>tween(1,()=>q.v=7,E.line,120+i*90));
  await tween(calm.matches?1:520,t=>home.x=t,E.out);if(!home.on)return;
  busy=3;home.at=now;sync();if(home.party)celebrateChapter(pick);
}
// All fifteen: the dots light up one after the other, the aliens dance, and then all four portals are there to choose from.
async function celebrateChapter(c){
  const here=()=>home.on&&home.pick===c&&home.party&&!asleep;$('say').textContent='Chapter complete';A.forEach(a=>feel(a,'happy',99999));
  for(let k=0;k<LAST;k++){tween(1,()=>{if(!here())return;home.dot=k;const[x,y]=dotAt(k);burst(x,y,6,[HUE[c],WHITE],{v:80,g:60,ms:600});tone(392*2**(k/12),160)},E.line,k*75)}
  await wait(LAST*75+80);if(!here())return;home.dot=-1;tween(1400,t=>{if(here())home.glow=sin(t*PI)});[523,659,784,1047].forEach((f,i)=>tone(f,300,{at:i*90}));
  for(let r=0;r<3;r++){if(!here())return;await Promise.all(A.map((a,i)=>{a.q.v=10;return tween(calm.matches?1:480,t=>{if(here()){a.z=34*4*t*(1-t);a.turn=a.side*TAU*E.io(t)}},E.line,i*90).then(()=>{a.z=0;a.turn=0;a.q.v=-9})}));
    if(here()&&!r)burst(openPlan().x,openPlan().y,26,[HUE[c],GOLD,WHITE],{v:200,g:120,ms:1100})}
  await wait(500);A.forEach(a=>a.mood='');if(here())openPortal(-1);
}
async function openPortal(i){
  if(busy!==3)return;const from=home.z;busy=2;sync();
  if(i>=0){home.pick=i;home.q[i].v=9;tone(330,300,{to:660,type:'sine'})}else tone(523,260,{to:330,type:'sine'});
  drift(i>=0);await tween(calm.matches?1:420,t=>home.z=lerp(from,i>=0?1:0,t));if(!home.on)return;
  if(i<0)home.pick=-1;home.party=false;busy=3;sync();
}
async function dive(n){                                       // the aliens twirl into the portal and come out on the board
  if(busy!==3||home.pick<0||!n)return;const c=home.pick,me=home.at;busy=2;deck.q.v=14;home.dot=n-1;sync();tone(300,620,{to:1200,type:'sine'});
  const from=A.map(a=>[a.u,a.v,a.scale]),[u1,w]=boardAt(openPlan().x,openPlan().y+10);
  if(!calm.matches)await tween(300,t=>A.forEach((a,i)=>a.z=20*4*t*(1-t)));
  await tween(calm.matches?1:560,t=>{home.dive=t;A.forEach((a,i)=>{a.u=lerp(from[i][0],u1,t);a.v=lerp(from[i][1],w-.3,t);a.scale=from[i][2]*(1-t);a.turn=t*t*8*a.side})},E.in);
  if(!home.on||home.at!==me)return;A=[];trip=calm.matches?null:'spiral';home.on=false;home.x=home.z=home.dive=0;home.pick=-1;home.dot=-1;
  const where=spot&&spot.ch===c&&spot.num===n?spot:null;spot=null;start(c,n,where);sync();
}
for(let k=0;k<LAST;k++){const b=document.createElement('button');b.id='d'+k;b.type='button';b.hidden=true;$('dots').append(b)}

// ---------------------------------------------------------------- real buttons lie over the drawn ones, for touch, keyboard and screen readers
function place(x=swapped||0){
  const k=deck.x,r=deck.rise,a=deck.arc;deck.x=x;deck.rise=1;deck.arc=0;const put=(id,[a,b,w,h],p=4)=>{const e=$(id);e.style.cssText=`left:${(a-p)*S}px;top:${(b-p)*S}px;width:${(w+2*p)*S}px;height:${(h+2*p)*S}px`};
  for(let m=0;m<4;m++)put('k'+m,keyBox(m));deck.x=k;deck.rise=r;deck.arc=a;
  put('next',nextBox());put('home',[0,0,38,40],0);put('undo',[W-86,0,42,40],0);put('again',[W-38,0,38,40],0);put('setup',home.on?[W-62,0,62,42]:[NX-3,0,String(title.n).length*13+34,34],0);placeHome(put);
}
const store={get(k){try{return localStorage.getItem('neon2-'+k)}catch{return null}},set(k,v){try{localStorage.setItem('neon2-'+k,v)}catch{}}};
const opts={swap:true,follow:true,limit:true,sound:false},on=id=>opts[id],whole=(x,least)=>Number.isInteger(x)&&x>=least?x:least;
// Where the pair is, kept after every move: if the page closes or reloads, they carry on from the same spot.
const print=()=>[L.start,L.goal,[...L.walls[0]]].join('|');         // tells whether a stored position belongs to this very puzzle
let finished=false,kept=null;
function state(){
  const base={v:3,ch,num,turns,seen,book};
  if(!L)return {...base,home:1,spot};
  if(won){const b=solvedIn();return num<LAST?{...base,book:b,turns:turns+1,mode:'c'+ch,num:num+1,level:num+1,variant:0}:{...base,book:b,home:1}}
  return {...base,mode,level:L.level,variant:L.variant,at:cellsAt,trail,runs,moves:count.moves,of:print()};
}
function save(){kept=state();store.set('session',JSON.stringify(kept))}
function sync(){syncHome();$('next').hidden=!won||!danced||busy===2;for(let m=0;m<4;m++)$('k'+m).hidden=won||!!asleep||home.on;$('undo').hidden=$('again').hidden=won||!!asleep||home.on;$('setup').hidden=asleep===1;place()}
let danced=false,undos=0,queued=null,lastKey=-1;
const unhint=()=>keys.forEach(k=>k.hint=0);
function drop(){if(queued){keys[queued.m].s.to=0;queued=null}}
function resume(){busy=0;save();if(undos){undos--;drop();if(trail.length)return stepBack();undos=0}const q=queued;drop();if(q&&(q.keep||now-q.t<90))hit(q.m)}
function hit(m){const k=keys[m];
  if(won||home.on)return;
  if(busy){                                                   // the partner's press waits its turn, half down and lit; the same pair of keys counts only just before landing, so mashing stays harmless
    k.s.v=14;if(moving&&(lastKey<0||lastKey%2!==m%2)){drop();queued={m,t:now,keep:1};k.s.to=.6;return}
    k.s.to=.6;tween(80).then(()=>{if(!queued?.keep||queued.m!==m)k.s.to=0});if(moving&&!queued?.keep)queued={m,t:now};return}
  lastKey=m;
  k.s.v=26;k.s.to=1;k.a.v=15;k.f=1;k.hint=0;tween(90).then(()=>k.s.to=0);press(m)}
for(let m=0;m<4;m++){const b=$('k'+m);b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();hit(m)});b.addEventListener('click',e=>{if(e.detail===0)hit(m)})}
for(const e of['gesturestart','dblclick','contextmenu'])document.addEventListener(e,e=>e.preventDefault());
addEventListener('keydown',e=>{if(menu.open||e.repeat)return;const m=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key);if(m>=0){e.preventDefault();hit(m)}});
const tap=(id,f)=>{const b=$(id);b.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();f()});b.addEventListener('click',e=>{if(e.detail===0)f()})};
function stepBack(){tools.undo.v=-9;rewind(trail.pop())}
tap('undo',()=>{if(!L)return;if(busy){tools.undo.v=-6;if(moving&&undos<3)undos++}else if(trail.length)stepBack();else tools.undo.v=-3.5});
tap('again',()=>{if(now-menu.shut<500||!L)return;if(busy||!trail.length)tools.again.v=-3.5;else{tools.again.x=-TAU;rewind(L.start.slice(),true)}});
tap('next',next);
for(let i=0;i<4;i++)tap('p'+i,()=>openPortal(i));
for(let k=0;k<LAST;k++)tap('d'+k,()=>dive(k+1));
tap('go',()=>dive(goesOn(home.pick)));
tap('home',()=>{if(home.on)return openPortal(-1);if(won?!danced||busy===2:busy)return;if(won){book=solvedIn();spot=null;book[ch].at=min(num+1,LAST)}goHome()});
// Everything on the board answers a fingertip, though only the keys play.
$('game').addEventListener('pointerdown',e=>{
  if(asleep===2&&!e.target.closest('button'))return void wake();
  if(e.target.closest('button')||!L||busy===2||asleep)return;const x=e.clientX/S,y=e.clientY/S;let best=30,who=null;
  for(const o of[...T,...A]){const p=at(o.P?o.u:cx(o.c),o.P?o.v:cy(o.c),o.P?14+o.z:6),d=hypot(p[0]-x,p[1]-y)/B.unit**.5-(o.P?4:0);if(d<best){best=d;who=o}}
  if(who?.P){if(!busy||won){who.q.v=-11;if(!won)feel(who,'happy',650);tone(523,90,{to:659})}}
  else if(who?.type==='pad')tween(230,t=>who.open=abs(t*2-1));else if(who?.type==='rock'){who.j.v+=120;who.q.v=-4}
  else if(who?.type==='gate')who.shake.v+=220;else if(who?.type==='warp'){who.kick.v=3;who.vel=9}
  const[u,v]=boardAt(x,y);
  if(u>-.3&&v>-.3&&u<B.n+.3&&v<B.n+.3)wave(u,v,who?1.8:3.4,who?.look?.line||ICE,4.5);
});

// ---------------------------------------------------------------- setup, for the adult
// Drawn like the rest of the game; the dialog only holds see-through buttons over the drawing.
function openMenu(f=true){
  if(menu.open===f)return;menu.open=f;const x=menu.x,p=$('panel');tween(calm.matches?1:f?260:180,t=>{if(menu.open===f)menu.x=lerp(x,f?1:0,t)},f?E.out3:E.in);
  if(f){placeMenu();if(p.showModal)p.showModal();else p.setAttribute('open','');p.focus()}else{menu.shut=now;if(!p.close)p.removeAttribute('open');else if(p.open)p.close()}      // iPads before iPadOS 15.4 have no dialogs
}
function placeMenu(){for(const k in MENU){const[x,y,w,h]=MENU[k].box(),p=k==='close'?6:3;$(k).style.cssText=`left:${(x-p)*S}px;top:${(y-p)*S}px;width:${(w+2*p)*S}px;height:${(h+2*p)*S}px`}}
const dip=k=>{const q=MENU[k].s;q.v=26;q.to=1;tween(90).then(()=>q.to=0)};
const menuTap=(id,f)=>tap(id,()=>{if(!menu.open)return;dip(id);f()});
// Some keys must be held, so that a curious child does not open Setup or wipe the pair's progress. show(0..1) draws how far the hold has come.
const HOLD=900;
function holdTap(id,f,show,short=()=>{}){
  let turn=0,finger=null;const b=$(id),end=()=>{finger=null;turn++;show(0)};
  b.addEventListener('pointerdown',e=>{if(e.button>0||finger!==null)return;e.preventDefault();finger=e.pointerId;const mine=++turn;tween(HOLD,t=>{if(turn===mine)show(t)}).then(()=>{if(turn===mine){end();f()}})});
  for(const e of['pointerup','pointercancel'])addEventListener(e,e=>{if(finger!==null&&e.pointerId===finger){end();short()}});
  b.addEventListener('click',e=>{if(e.detail===0)f()});       // keyboard and screen readers
}
const menuHold=(id,f)=>holdTap(id,()=>{if(menu.open){dip(id);openMenu(false);f()}},t=>MENU[id].held=t,()=>MENU[id].tell=now+1400);
holdTap('setup',()=>openMenu(),t=>menu.dots=t);
menuTap('close',()=>openMenu(false));
menuTap('hint',()=>{openMenu(false);if(!L||won||busy)return;const u=L.code(cellsAt),m=[0,1,2,3].find(m=>L.left[L.move(u,m)]===L.left[u]-1),k=keys[m];tween(1,()=>{k.hint=1;tween(2600).then(()=>k.hint=0)},E.line,200)});
menuTap('sound',()=>{opts.sound=!opts.sound;store.set('sound',opts.sound?1:0);$('sound').setAttribute('aria-pressed',opts.sound);tone(523,160);tone(784,220,{at:90})});
menuHold('fresh',async()=>{await quiet();if(asleep)return;turns=1;trips=0;seen={};invite=0;book=blank();spot=null;goHome(-1,{fresh:1})});
menuHold('bye',goodbye);
$('panel').addEventListener('pointerdown',e=>{if(e.target===$('panel'))openMenu(false)});$('panel').addEventListener('close',()=>openMenu(false));

const begin=d=>{
  opts.sound=store.get('sound')==='1';$('sound').setAttribute('aria-pressed',opts.sound);
  let s=d;if(s?.v!==3)try{s=JSON.parse(store.get('session'))}catch{s=null}
  const fine=q=>q&&whole(q.ch,-1)>=0&&q.ch<CHAPTERS.length&&whole(q.num,0)>0&&q.num<=LAST&&(q.mode==='full'?q.level<=23:q.mode==='c'+q.ch&&q.level===q.num);
  if(s?.v!==3||!Array.isArray(s.book))s=null;
  if(s){turns=whole(s.turns,1);for(const k in s.seen)seen[k]=whole(s.seen[k],0);
    book=book.map((b,i)=>{const o=s.book[i];return {at:clamp(whole(o?.at,1),1,LAST),done:b.done.map((_,j)=>o?.done?.[j]?1:0)}});if(fine(s.spot))spot=s.spot}
  fit();if(!s?.home&&fine(s)){turns--;start(s.ch,s.num,s)}else goHome();sync();requestAnimationFrame(loop)};
addEventListener('resize',()=>{fit();for(const a of A)advanceAlien(a,0);draw()});      // drawn at once: a new size empties the picture
// The screen stays on while a pair is thinking: until five minutes after the last touch, or goodbye. Safari wants a finished tap first.
let lock=null,rest=0,wanted=false;
async function stayAwake(yes=true){
  wanted=yes;clearTimeout(rest);if(yes)rest=setTimeout(()=>stayAwake(false),300000);
  if(!yes){lock?.release().catch(()=>{});lock=null;return}
  if(lock&&!lock.released||!navigator.wakeLock)return;
  try{const l=await navigator.wakeLock.request('screen');if(wanted&&(!lock||lock.released))lock=l;else l.release().catch(()=>{})}catch{}
}
addEventListener('pointerup',()=>{if(asleep!==1&&asleep!==2)stayAwake()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wanted)stayAwake()});
const hot=self.claude?.hot;hot?.snapshot(()=>kept);
hot?.ready?hot.ready(begin):begin(hot?.data);
self.game={opts,setMode(m){mode=m},menu,home,start,goHome,get ch(){return ch},get num(){return num},set num(n){num=n},get book(){return book},set trips(n){trips=n},get L(){return L},get busy(){return busy},get won(){return won},get at(){return cellsAt},get trail(){return trail},load,press,hit,next,get A(){return A},get T(){return T}};
}
