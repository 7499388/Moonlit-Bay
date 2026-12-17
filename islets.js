import {fishingPort,starPalace,coastMotion} from './far-coasts.js?v=11';
import {rng} from './terrain.js';
const {sin,cos,exp,PI,abs,min,max}=Math;
const rad=PI/180;
// One draw from the three unobstructed sea sectors. Shared by all clients,
// both approaches to the lantern and the telescope, in metres from its axis.
export const isles=[
 {name:'霜湾岛',az:64,d:399,size:77},
 {name:'松冠岛',az:282,d:622,size:94},
 {name:'星岬岛',az:169,d:750,size:122}
];
export function shoreMask(a){
 let gap=PI;
 for(const {az,size,d} of isles){
  const u=a-az*rad;
  gap=min(gap,abs(Math.atan2(sin(u),cos(u)))-.55*size/d)
 }
 const k=min(1,max(0,gap/.17));
 return k*k*(3-2*k)
}
const cache=[];
function plate(i){
 if(cache[i])return cache[i];
 const c=document.createElement('canvas');
 c.width=1536;c.height=792;
 const g=c.getContext('2d'),r=rng(7293+i*3141),lights=[];
 g.scale(1.5,1.5);
 // Long-lens silhouettes. Work in a 1024 unit frame with the waterline at 522.
 function path(p,fill,stroke,w=1){
  g.beginPath();g.moveTo(...p[0]);for(let k=1;k<p.length;k++)g.lineTo(...p[k]);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function rect(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
 function gradient(a,b,c,d,stops){
  const f=g.createLinearGradient(a,b,c,d);
  stops.forEach((s,j)=>f.addColorStop(j/(stops.length-1),s));return f
 }
 function haze(x,y,w,h,col,power=1){
  g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='lighter';
  const f=g.createRadialGradient(0,0,0,0,0,1);
  for(const [b,a] of [[0,.95],[.16,.5],[.39,.19],[1,0]])f.addColorStop(b,'rgba('+col+','+a*power+')');
  rect(-1,-1,2,2,f);g.restore()
 }
 function lantern(x,y,k=1){
  haze(x,y,33*k,28*k,'255,111,30',.44);
  haze(x,y,7*k,9*k,'255,186,73',.95);
  rect(x-1.5*k,y-2*k,3*k,4*k,'#fff4cd');
  lights.push([x,y,k]);
 }
 function spruce(x,y,h,snow=true,dark=false){
  const slope=(r()-.5)*.095;
  g.save();g.translate(x,y);g.transform(1,0,slope,1,0,0);
  const col=dark?'#07172a':r()>.4?'#102840':'#0d233b';
  const rad=h*(.103+.089*r());
  rect(-h*.012,-h,h*.024,h,col);
  for(let row=0;row<10;row++){
   const v=(row+1)/10,tip=-h*(1-.83*(v-.1)),len=rad*(.09+.91*v);
   for(let s of [-1,1]){
    const b=s*len*(.83+.34*r()),d=h*(.12+.03*r());
    path([[0,tip],[b,tip+d],[b*.5,tip+d*.91],[b*.77,tip+d*1.04],[0,tip+d*.898]],col);
    if(snow){
     const layer=s===-1?(dark?'#496585':'#7199c3'):(dark?'#223a51':'#3b5876');
     path([[0,tip-1],[b*.88,tip+d*.86],[b*.46,tip+d*.71],[b*.67,tip+d*.76],[0,tip+d*(.18+r()*.33)]],layer);
    }
   }
  }
  g.restore()
 }
 function forestIsle(){
 const peaks=[[505,218,129],[316,105,125],[738,115,158]];
 const hill=(x,j=0)=>{
  const u=x-j*32;
  let b=0;
  for(const [cx,h,w] of peaks)b=max(b,h*exp(-((u-cx)**2)/(w*w*1.15)));
  const weight=max(0,min(1,(x-36)/187,(979-x)/173));
  return 523-weight*(18+max(0,b*(1-j*.28))+12*sin(x*.017+j*2)+5*cos(x*.069-j)+3*sin(x*.146))
 };
 for(let j=0;j<3;j++){
  const edge=[];
  for(let x=32;x<996;x+=4)edge.push([x,hill(x,j)+(r()-.5)*5]);
  path([...edge,[995,522],[32,522]],gradient(0,297,0,525,['#728cb1','#2c4266','#162b4d']));
  for(let k=1;k<edge.length;k++){
   const [x,y]=edge[k];
   const off=(r()-.6)*34;
   path([edge[k-1],[x,y],[x+off,min(521,y+24+72*r())]],k%2?'#b5d9ff28':'#13223a50')
  }
  for(let k=0;k<130-j*29;k++){
   const x=88+842*r(),y=hill(x,j);
   if(y<477)swath(x,y,12+(20+17*j)*r(),j);
  }
 }
 function swath(x,y,h,j){spruce(x,y+5,h,j!==0,j===2)}
 // Snow mantle, fractured basalt and an irregular edge, broken into small skerries.
 const bank=x=>min(522,503+8*sin(.021*x)-17*sin(.004*x)+7*cos(.008*x+2*i)+.0011*max(0,abs(x-520)-310)**2);
 for(let k=0;k<125;k++){
  const x=34+964*r();
  rock(x,522,8+25*r(),(522-bank(x))*(.65+.5*r()))
 }
 for(let x=35;x<990;x+=3){
  const y=bank(x);rect(x,y,3.3,min(522-y,1+6*r()),'#9bbbdb');
 }
 for(let n=0;n<32;n++){
  let x=118+780*r(),y=hill(x,2);
  if(y<463)spruce(x,y+20*r(),52+r()*75,true,true);
 }
  stronghold(bank)
 }
 function drift(x,y,w){
  path([[x-w,y+6],[x-w*.53,y-3],[x+w*.53,y-2],[x+w,y+4],[x+w*.57,y+10],[x-w*.48,y+8]],'#6e91b7');
  path([[x-w,y+6],[x-w*.47,y-5],[x+w*.67,y-3],[x+w,y+4]],'#bed7ef');
 }
 function rock(x,y,w,h){
  const f=gradient(x-w,y-h,x+w*.25,y,['#617895','#182d47','#08162c']);
  const p=[[x-w,y],[x-w*.86,y-h*.49],[x-w*.47,y-h*.92],[x+w*.27,y-h],[x+w*.81,y-h*.64],[x+w,y]];
  path(p,f);path([p[2],p[3],p[4],[x+w*.43,y]],'#0b1b33aa');
  path([p[1],p[2],p[3],p[4],[x+w*.4,y-h*.61],[x-w*.12,y-h*.71]],'#678cb6');
  path([p[1],[x-w*.42,y-h*.99],[x+w*.23,y-h*1.04],[x+w*.64,y-h*.8],[x-w*.31,y-h*.78]],'#b5d4ef')
 }
 const slate='#21304a',trim='#f1e8ce',ice='#cddef2';
 function arch(x,y,w,h,c){
  g.beginPath();g.arc(x,y-h+w/2,w/2,PI,2*PI);
  g.lineTo(x+w/2,y);g.lineTo(x-w/2,y);g.closePath();g.fillStyle=c;g.fill();
 }
 function windowAt(x,y,w,h,lit=true,round=false){
  if(round)arch(x,y,w,h,'#1a2a41');else rect(x-w/2,y-h,w,h,'#192735');
  const a=lit?'#ffd888':'#52728c';
  if(round)arch(x,y-1,w*.76,h*.87,a);else rect(x-.38*w,y-.89*h,.76*w,.8*h,a);
  rect(x-.52,y-.89*h,1,h*.92,'#763e2d');rect(x-w*.47,y-.48*h,w*.94,1,'#824f39');
  rect(x-w*.57,y,w*1.15,1.7,ice);
  if(lit)haze(x,y-.5*h,2.4*w,h*1.4,'255,151,48',.5)
 }
 function spire(x,y,w,h,color){
  path([[x-w,y],[x,y-h],[x+w,y]],color);
  path([[x-w,y],[x,y-h],[x-.24*w,y]],'#899fbc');
  path([[x+w,y],[x,y-h],[x+.22*w,y]],'#0e2037aa');
  rect(x-w-2,y-2,2*w+4,3,'#aec6dc');
  rect(x-1,y-h-13,2,17,'#e6c187')
 }
 function home(x,y,w,h,c,roof=slate,chapel=false){
  const a=w*.31,b=w*.36,top=y-h,peak=top-.32*w;
  rect(x-a,top,a*2,h,c);
  rect(x+a,top,b,h,'#182333');rect(x+a,top,b,h,c+'88');
  for(let j=3;j<h;j+=4)rect(x-a,top+j,a*2+b,.85,'#0b182641');
  path([[x-a,top],[x,peak],[x+a,top]],c);
  const slope=[[x-1,peak],[x+b,peak],[x+a+b+6,top+3],[x+a+4,top+3]];
  path(slope,roof);path([slope[0],slope[1],slope[2],[x+a+3,top-1]],'#99b6d5');
  for(let j=0;j<5;j++){
   const t=j/5;
   path([[x+t*b,peak],[x+t*b+a+5,top]],null,'#6e92b446',2)
  }
  path([[x-a-4,top+4],[x,peak],[x+a+5,top+4]],null,slate,7);
  path([[x-a-5,top],[x,peak-4],[x+b+2,peak-4],[x+a+b+7,top]],null,ice,4);
  path([[x,peak-4],[x+a+6,top],[x+a+b+7,top]],null,'#c7d9ed',3);
  for(const side of [-1,1])rect(x+a*side-1.5,top,3,h,trim);
  rect(x-a,y-4,a*2+b,4,'#293249');
  if(!chapel){
   rect(x+w*.34,peak-.02*w,w*.074,w*.22,'#633c39');rect(x+w*.33,peak-.04*w,w*.09,2.5,ice)
  }
  windowAt(x,top-3,w*.088,w*.13,true,true);
  const floors=h>60?2:1;
  for(let j=0;j<floors;j++){
   const z=top+h*(j+.68)/floors;
   for(const u of [-.165,.165,.427,.571])windowAt(x+u*w,z,w*.074,h*.34/floors,r()>.23,chapel)
  }
  arch(x,y,w*.119,h*.53/floors,'#341e23');
  rect(x-.035*w,y-.38*h/floors,w*.07,h*.15/floors,'#fec16d');
  lantern(x-.1*w,y-h*.43/floors,.57);
  drift(x+5,y,w*.61)
 }
 function turret(x,y,w,h,c,roof){
  const t=y-h;
  rect(x-w*.5,t,w,h,c);rect(x+w*.21,t,w*.29,h,'#09214366');
  for(let v of [0,.31,.89])rect(x-w*.59,t+h*v-3,w*1.18,6,ice);
  for(let v of [-.245,0,.245])windowAt(x+v*w,t+.25*h,.131*w,.18*h,true,true);
  for(let v of [-.2,.2])windowAt(x+v*w,t+.78*h,.18*w,.3*h,true,true);
  spire(x,t-4,w*.686,w*1.75,roof);
  rect(x-6,t-4-w*1.75-8,12,2,'#f4d798')
 }
 function cobble(x,y,w,h,color){
  rect(x,y-h,w,h,color);
  for(let j=0;j<h;j+=8)for(let k=j%16?0:7;k+10<w;k+=14)
   rect(x+k,y-h+j,13,7,r()<.5?'#a3b1bf27':'#08152729');
  rect(x,y-h,w,3,'#aac5db');
 }
 function fort(x,y,w,h){
  const t=y-h;
  cobble(x-w/2,y,w,h,'#495671');
  rect(x+w*.18,t,.32*w,h,'#08132973');
  for(let a=0;a<6;a++)if(r()>.25)cobble(x-w/2+a*w/6,t,w/10,9+r()*6,'#68778d');
  for(let j=0;j<3;j++)for(let k of [-.32,0,.32])arch(x+k*w,t+(.24+.29*j)*h,6,17,r()<.18?'#ffcc76':'#132038');
  path([[x-w/2,y],[x-w*.32,y-34],[x-w*.1,y-9],[x+w*.5,y-18],[x+w*.54,y]],'#2d3951')
 }
 function stronghold(bank){
  // Crumbling stronghold, moonlit cloister and one inhabited forester's house.
  fort(421,318,69,110);fort(475,331,80,83);
  cobble(237,390,200,82,'#516080');
  for(let j=0;j<8;j++)cobble(240+j*24,310,12,10,'#7e89a0');
  arch(331,390,38,62,'#121a29');
  fort(245,403,65,135);fort(408,399,78,153);
  for(let k=0;k<18;k++)rock(202+r()*252,411+13*r(),13+r()*23,8+30*r());
  home(675,378,158,79,'#a79b8b',slate,true);
  turret(664,321,45,98,'#9e978d','#354457');
  cobble(587,418,212,46,'#796e67');
  for(let j=0;j<10;j++){arch(598+21*j,418,15,30,'#182435');if(j%3===0)lantern(598+21*j,400,.62)}
  for(let n=0;n<21;n++)spruce(305+r()*425,438+30*r(),44+r()*52,true,true);
  home(501,480,121,58,'#854732');
  for(let j=0;j<7;j++)lantern(437+j*21,489+sin(j)*7,.78);
 for(let k=0;k<8;k++)lantern(178+91*k,bank(178+91*k)-6,.66+r()*.52);
 for(let n=0;n<44;n++){
  let x=r()>.5?95+r()*176:761+r()*154;
  const y=bank(x)+3;
  spruce(x,y,24+89*r(),true,true);
 }
 for(let n=0;n<69;n++){
  const x=10+r()*1003;rock(x,522,5+28*r(),4+r()*(x<57||x>966?10:18))
 }
 }
 const kit={g,r,path,rect,gradient,haze,lantern,rock,spruce,arch,windowAt,lights};
 if(i===0)fishingPort(kit);
 else if(i===2)starPalace(kit);
 else forestIsle();
 // Catch blue moonlight on the snow without lifting the blacks in the coves.
 g.globalCompositeOperation='source-atop';
 rect(0,0,1024,522,gradient(0,210,0,522,['#659bd025','#1a528017','#101f3d21']));
 g.globalCompositeOperation='source-over';
 g.clearRect(0,522,1024,6);
 return cache[i]={c,lights};
}

export function drawIsle(g,i,x,y,w,air=1,t=0){
 const {c,lights}=plate(i);
 g.save();
 g.globalAlpha=air;
 g.drawImage(c,x-w*.5,y-w*522/1024,w,w*528/1024);
 if(i!==1&&w>165){
  g.save();g.translate(x-w*.5,y-w*522/1024);g.scale(w/1024,w/1024);
  coastMotion(g,i,t);g.restore()
 }
 if(w<230)for(const [a,b,p] of lights){
  g.fillStyle='#ffd796';g.fillRect(x+(a/1024-.5)*w,y+(b-522)*w/1024,max(.75,p),1)
 }
 g.restore();
 return {c,lights}
}
export function drawFromTower(g,L){
 isles.forEach(({az,d,size},i)=>{
  const a=az*rad;
  const [x,y,z]=L.point(15+sin(a)*d,0,-10-cos(a)*d);
  if(z<d*.38)return;
  const w=size*L.f/z*d/z;
  if(x<-.5*w||x>L.cx*2+.5*w)return;
  drawIsle(g,i,x,y,w,.71);
 })
}
export function stampHorizon(g,w,h){
 isles.forEach(({az,d,size},i)=>{
  drawIsle(g,i,az*w/360,h-1,w*size/(d*2*PI),.76)
 })
}
