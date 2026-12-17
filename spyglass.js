import {isles,drawIsle} from './islets.js?v=11';
import {rng,clamp} from './terrain.js';
const {sin,cos,tan,PI,min,max,abs,exp,round}=Math,rad=PI/180;
const compass=['北','北偏东','东北','东偏北','东','东偏南','东南','南偏东','南','南偏西','西南','西偏南','西','西偏北','西北','北偏西'];
export const wrap=a=>(a%360+360)%360;
export const offset=(a,b)=>wrap(b-a+180)-180;
export const nearest=a=>isles.reduce((best,obj,i)=>abs(offset(a,obj.az))<abs(offset(a,isles[best].az))?i:best,0);
export function nextBearing(angle,sign){
 let step=360;
 for(const obj of isles){
  const delta=wrap((obj.az-angle)*sign);
  if(delta>.05&&delta<step)step=delta
 }
 return angle+step*sign
}
function readout(a){
 const d=wrap(round(a));
 return String(d).padStart(3,'0')+'°  ·  '+compass[round(d/22.5)%16]
}
function rim(g,n,az){
 g.save();g.translate(n*.5,n*.5);
 g.save();g.rotate(-az*rad);
 g.lineWidth=max(1,n*.0012);g.strokeStyle='#ecdfb6ba';g.beginPath();
 for(let k=0;k<120;k++){
  g.moveTo(0,-.474*n);g.lineTo(0,-n*(k%5?.465:.448));g.rotate(PI/60)
 }
 g.stroke();g.restore();
 g.textAlign='center';g.textBaseline='middle';
 g.font='bold '+round(n*.028)+'px Georgia,serif';
 g.shadowColor='#000d';g.shadowBlur=n*.007;
 for(let k=0;k<4;k++){
  const a=rad*(k*90-az);
  g.fillStyle=k?'#eee6cc':'#ffc989';
  g.fillText('NESW'[k],.409*n*sin(a),-.409*n*cos(a))
 }
 for(const obj of isles){
  g.save();g.rotate(offset(az,obj.az)*rad);g.translate(0,-n*.452);
  g.fillStyle='#ffdb8a';g.strokeStyle='#8c5d32';g.lineWidth=n*.002;
  g.beginPath();g.moveTo(0,-.018*n);g.lineTo(.011*n,0);g.lineTo(0,.018*n);g.lineTo(-.011*n,0);g.closePath();
  g.stroke();g.fill();g.restore()
 }
 g.fillStyle='#fff3ca';g.beginPath();g.moveTo(-.011*n,-.489*n);g.lineTo(.011*n,-.489*n);g.lineTo(0,-.474*n);
 g.closePath();g.fill();g.restore()
}
// Keep the scenery periodic across north. Distances determine angular size.
function scenery(g,n,horizon,drift,F,t){
 const r=rng(173);
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const grad=(y,h,stops)=>{
  const b=g.createLinearGradient(0,y,0,h);
  stops.forEach((s,i)=>b.addColorStop(i/(stops.length-1),s));return b
 };
 const direction=drift/F,glow=max(0,cos(direction+.12))**8;
 const warm=glow>.001;
 fill(0,0,n,n,grad(0,max(1,horizon),['#081635','#214578','#477bb3','#a3ccdf']));
 if(warm){
  g.globalAlpha=.74*glow;
  fill(0,0,n,n,grad(0,max(1,horizon),['#181033','#332c64','#ab6694','#f7bf99']));
  g.globalAlpha=1
 }
 const cycle=2*PI*F/n;
 for(let k=0;k<190;k++){
  const x=((r()*n-round(.12*cycle)*direction*n/(2*PI))%n+n)%n,y=r()*horizon,s=.55+1.15*r();
  fill(x,y,s,s,'rgba(217,240,255,'+(.2+.49*r())+')')
 }
 g.save();g.globalCompositeOperation='lighter';
 for(let k=0;k<250;k++){
  const x=k*n/250,q=x/n;
  const y=horizon-n*(.41+.039*sin(q*7+direction*9)+.06*sin(q*3+t*.17+direction*4));
  const a=y-n*(.28+.035*sin(k*27.4)+.07*cos(k*.17));
  const b=g.createLinearGradient(0,a,0,y);
  b.addColorStop(0,'#2188fa00');b.addColorStop(.72,'#1691ae32');b.addColorStop(.88,'#32de963d');b.addColorStop(1,'#09846200');
  fill(x,a,n/250+.4,y-a,b)
 }
 g.restore();
 // Successive snow ridges are fixed in world angles as the lens pans.
 for(let j=0;j<4;j++){
  g.beginPath();g.moveTo(0,horizon+1);
  const p=[];
  for(let x=0;x<=n+2;x+=2){
   const q=(x+drift)/F+4.7*j;
   const b=.48+.21*sin(q*39+j*.77)+.18*sin(q*79+j*5.1)+.06*sin(q*164)+.017*sin(q*760)+.006*sin(q*2923);
   const y=horizon-F*(.071-j*.016)*b;
   p.push([x,y]);g.lineTo(x,y)
  }
  g.lineTo(n,horizon+1);g.closePath();g.fillStyle=['#7094bb','#466993','#34517c','#254064'][j];g.fill();
  if(j<3)for(let k=2;k<p.length;k++){
   const [x,y]=p[k],slope=clamp((p[k-2][1]-y)/4,0,1.4);
   const h=(horizon-y)*(.052+.09*sin(x*.055+j)+.08*r())*slope;
   if(h<=0)continue;
   g.beginPath();g.moveTo(x-4,p[k-2][1]);g.lineTo(x,y);g.lineTo(x-h*.6,y+h);g.fillStyle='#c8e4ff2d';g.fill()
  }
 }
 fill(0,horizon,n,n-horizon,grad(horizon,n+1,['#49799f','#265582','#14385c','#071f3a']));
 for(let j=0;j<1900;j++){
  const x=((r()*n-round(.6*cycle)*direction*n/(2*PI))%n+n)%n,y=horizon+r()*(n-horizon);
  fill(x,y,n*(.002+.05*r()**2),r()*.002*n,j%2?'#b6e6ff24':'#041d382e');
 }
}
function field(g,n,az,tilt,zoom,t,back){
 const F=n*.78*zoom,cy=n*(.64+tilt),drift=(az-176)*rad*F;
 const waterline=d=>cy+F*15*(1/d-1/540);
 const r=rng(431),fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 // Reuse the ridges and ocean between slow aurora updates. Keep moving
 // lights, snow, reflections and the armillary on their own faster clock.
 if(back.width!==n)back.width=back.height=n;
 const key=[n,az,tilt,zoom,Math.floor(t*6)].join('/');
 if(back.sky!==key){
  scenery(back.getContext('2d',{alpha:false}),n,waterline(1800),drift,F,t);
  back.sky=key
 }
 g.drawImage(back,0,0);
 for(const [i,obj] of isles.entries()){
  const d=offset(az,obj.az)*rad;
  // The tangent projection alone would mirror each island 180° behind it.
  if(abs(d)>.48)continue;
  const w=F*obj.size/obj.d/cos(d)**2,x=n*.5+F*tan(d),y=waterline(obj.d);
  if(x+w*.52<0||x-w*.52>n)continue;
  const {c,lights}=drawIsle(g,i,x,y,w,1,t);
  const cols=ceilRows(w);
  for(let k=0;k<cols;k++){
   const a=k/cols,dx=w*(.003+.019*a)*sin(7*k+t*1.3+sin(k*2.5+t*.77));
   g.globalAlpha=.54*(1-a)**1.62;
   g.drawImage(c,0,max(0,778-a*657),1536,4,x-w*.5+dx,y-1+k*1.9,w,2.7)
  }
  g.globalAlpha=1;
  g.save();g.globalCompositeOperation='lighter';
  for(const [sx,sy,power] of lights){
   const X=x+(sx/1024-.5)*w;
   for(let k=0;k<28;k++){
    const a=(r()+t*.15)%1,y0=y+w*a*(.07+.3*(522-sy)/522);
    const dx=w*(r()-.5)*(.008+.022*a)+sin(k*6+t*.99)*w*.003;
    g.globalAlpha=(1-a)*power*.59;
    fill(X+dx,y0,w*(.001+.011*r()),max(1,n*.0017),'#ff9d49')
   }
  }
  g.restore();
 }
 for(let k=0;k<90;k++){
  const x=((r()+t*.013+sin(k+1.8*t)*.01-round(2*PI*F/n)*(az-176)/360)%1+1)%1;
  const y=(r()+t*(.014+.04*r()))%1;
  g.fillStyle='rgba(221,244,255,'+(.22+r()*.58)+')';g.beginPath();g.arc(n*x,n*y,n*(.0007+.0019*r()),0,PI*2);g.fill()
 }
 const v=g.createRadialGradient(n*.5,n*.5,n*.2,n*.5,n*.5,n*.52);
 v.addColorStop(0,'#01142700');v.addColorStop(.72,'#03172933');v.addColorStop(.92,'#0013277e');v.addColorStop(1,'#000617eb');
 fill(0,0,n,n,v);
 rim(g,n,az);
 g.strokeStyle='#f8e7b98c';g.beginPath();
 for(let k=-12;k<=12;k++){
  const x=n*(.5+k*.011),y=n*.796,d=n*(k%4?.004:.009);
  g.moveTo(x,y-d);g.lineTo(x,y+d)
 }
 g.moveTo(.368*n,.796*n);g.lineTo(.632*n,.796*n);g.stroke()
}
const ceilRows=w=>min(108,Math.ceil(w*.16));
export function createScope(){
 let ui,ctx,target=0,az=0,zoom=5.5,goal=5.5,tilt=0,calm=false,last=0,raf=0,n=0;
 let backing,stillFrame;
 const pointers=new Map(),q=s=>ui.querySelector(s);
 function sync(){
  q('.mag').textContent=goal+'×';
  q('.plus').disabled=goal>=10;q('.minus').disabled=goal<=3;
 }
 function shift(k){
  target=nextBearing(target,k);tilt=0
 }
 function magnify(d){goal=clamp(round((goal+d)*2)/2,3,10);sync()}
 function tick(now){
  if(!ui.open)return;
  raf=requestAnimationFrame(tick);
  if(document.hidden||now-last<30)return;
  const dt=min(.065,(now-last)*.001);last=now;
  const u=calm||pointers.size?1:1-exp(-dt*8);
  az+=(target-az)*u;zoom+=(goal-zoom)*u;
  if(abs(az-target)<.001)az=target;
  if(abs(zoom-goal)<.001)zoom=goal;
  const b=q('canvas'),size=min(1280,round(b.clientWidth*min(2,devicePixelRatio||1)));
  if(!size)return;
  if(n!==size)b.width=b.height=n=size;
  const label=readout(az),obj=isles[nearest(az)];
  const onIsland=abs(offset(az,obj.az))*rad<=Math.atan(.5/(.78*zoom))+.36*obj.size/obj.d;
  const name=onIsland?obj.name:'远海';
  const info='白夜灯塔 · '+(onIsland?obj.d+' 米':'环海眺望');
  for(const [sel,value] of [['.bearing-text',label],['.glass-info',info],['.glass-name',name]]){
   const el=q(sel);if(el.textContent!==value)el.textContent=value
  }
  if(calm){
   const key=[n,az,tilt,zoom].join('/');
   if(key===stillFrame)return;
   stillFrame=key
  }
  field(ctx,n,az,tilt,zoom,calm?0:now*.001,backing)
 }
 function setup(){
  ui=document.createElement('dialog');ui.id='spyglass';ui.setAttribute('aria-label','白夜灯塔望远镜');
  ui.innerHTML=`<div class="instrument"><canvas aria-label="转动外圈环顾，点金色菱形找岛，滚轮或双指缩放"></canvas></div>
   <div class="readout"><div class="bearing-text"></div><div class="glass-info">白夜灯塔 · 环海眺望</div></div>
   <button class="glass-close" aria-label="收起望远镜">收起望远镜</button>
   <div class="glass-hint">转动外圈 · 点金标寻岛</div>
   <div class="glass-controls">
    <div class="glass-targets"><button class="prev" aria-label="上一座岛">‹</button><span class="glass-name" aria-live="polite"></span><button class="next" aria-label="下一座岛">›</button></div>
    <div class="glass-zoom"><button class="minus" aria-label="缩小">−</button><span class="mag"></span><button class="plus" aria-label="放大">+</button></div>
   </div>`;
  document.body.append(ui);
  const canvas=q('canvas');ctx=canvas.getContext('2d',{alpha:false});
  backing=document.createElement('canvas');
  q('.prev').onclick=()=>shift(-1);q('.next').onclick=()=>shift(1);
  q('.plus').onclick=()=>magnify(1);q('.minus').onclick=()=>magnify(-1);
  q('.glass-close').onclick=()=>ui.close();
  ui.onclose=()=>{if(!ui.open){pointers.clear();cancelAnimationFrame(raf);backing.width=0;stillFrame=null}};
  ui.onkeydown=e=>{
   e.stopPropagation();
   if(e.code==='KeyB'&&!e.repeat||e.code==='Escape'){e.preventDefault();ui.close()}
   else if(e.key==='ArrowLeft'||e.key==='ArrowRight')shift(e.key==='ArrowLeft'?-1:1);
   else if(e.key==='ArrowUp'||e.key==='+')magnify(1);
   else if(e.key==='ArrowDown'||e.key==='-')magnify(-1);
   else return;
   e.preventDefault()
  };
  ui.addEventListener('wheel',e=>{e.preventDefault();magnify(-Math.sign(e.deltaY)*.5)},{passive:false});
  const span=()=>{
   const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)
  };
  let pinch=0;
  function point(e){
   const box=canvas.getBoundingClientRect();
   const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
   return {x,y,dir:Math.atan2(x,-y)/rad,distance:Math.hypot(x,y)}
  }
  canvas.onpointerdown=e=>{
   if(e.button!==0||pointers.size>=2)return;
   const p=point(e);
   canvas.setPointerCapture(e.pointerId);
   // The moving compass ring allows a full sweep without dozens of swipes.
   if(!pointers.size)target=az;
   pointers.set(e.pointerId,{...p,ring:p.distance>.395,travel:0});
   if(pointers.size===2){
    for(const item of pointers.values()){item.ring=false;item.travel=1}
    pinch=goal/max(.001,span())
   }
  };
  canvas.onpointermove=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   const b=point(e),dx=b.x-p.x,dy=b.y-p.y;
   p.travel+=Math.hypot(dx,dy);
   if(pointers.size===1){
    if(p.ring){
     if(b.distance>.15&&p.distance>.15)target-=offset(p.dir,b.dir)
    }else{
     target-=dx/(.78*zoom*rad);
     tilt=clamp(tilt+dy,-.23,.24)
    }
   }
   Object.assign(p,b);
   if(pointers.size===2)magnify(pinch*span()-goal)
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
   const p=pointers.get(e.pointerId);if(!p)return;
   pointers.delete(e.pointerId);
   if(e.type==='pointerup'&&p.ring&&p.travel<.018){
    const bearing=target+p.dir,aim=isles[nearest(bearing)].az;
    target+=abs(offset(bearing,aim))<8?offset(target,aim):p.dir;
    tilt=0
   }
  };
 }
 return {
  get active(){return !!ui?.open},
  open(angle,reduce=false){
   if(ui?.open)return;
   pointers.clear();cancelAnimationFrame(raf);
   if(!ui)setup();
   target=az=isles[nearest(angle/rad)].az;tilt=0;goal=zoom=5.5;last=0;stillFrame=null;
   calm=reduce;sync();ui.showModal();tick(performance.now())
  }
 }
}
