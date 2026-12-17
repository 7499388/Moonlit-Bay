import {gallerySky} from './northern-sky.js?v=7';
import {drawFromTower} from './islets.js?v=11';
import {rng,ground,clamp,smooth} from './terrain.js';
const {sin,cos,PI,abs,hypot,max,min,atan,exp}=Math,tau=PI*2;
function halo(g,x,y,size,col,opacity,sy=size){
 if(size<.33||size>3500||opacity<.002)return;
 g.save();g.globalCompositeOperation='lighter';g.translate(x,y);g.scale(size,sy);
 const q=g.createRadialGradient(0,0,0,0,0,1);
 for(let [s,k] of [[0,1],[.12,.63],[.32,.25],[.63,.068],[1,0]])q.addColorStop(s,'rgba('+col+','+(opacity*k)+')');
 g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore()
}
const gold='255,146,51',ice='146,212,255';
export function weather(back,front,lights,reflections){
 const sky=gallerySky(),g=back.getContext('2d',{alpha:false}),fx=front.getContext('2d'),rand=rng(967);
 if(reflections){
  // Keep a low-resolution strip of the same skyline for the water, without the guard band.
  const c=document.createElement('canvas');c.width=3072;c.height=448;
  const ctx=c.getContext('2d',{alpha:false,willReadFrequently:true});
  ctx.drawImage(sky,0,sky.height-896,sky.period,896,0,0,c.width,c.height);
  Object.assign(reflections,{w:c.width,h:c.height,d:ctx.getImageData(0,0,c.width,c.height).data})
 }
 const mobile=window.isleLite;
 const snow=Array.from({length:430},()=>[rand(),rand(),rand(),rand()]);
 const waves=Array.from({length:11500},()=>[rand(),rand()**2,rand(),rand()]);
 const ripples=mobile?waves.slice(0,540):waves,flakes=mobile?snow.slice(0,100):snow;
 let w,h,lamps=[],waterline=0,moon=0;
 function occluded(x,y,z,L){
  const dx=x-L.x,dy=y-L.y,dz=z-L.z,len=hypot(dx,dz);
  for(let t=.4;t<len-.26;t+=.44){
   let u=t/len,X=L.x+dx*u,Y=L.y+dy*u,Z=L.z+dz*u;
   if(X>-9.68&&X<-.3&&Z<3.15&&Z>-3.6&&Y<7.19-.48*abs(X+5))return true;
   if((X-15)**2+(Z+10)**2<3.68&&Y<13.73)return true;
   if(ground(X,Z)>.03+Y)return true
  }return false
 }
 const colors=["2,10,33","110,201,244"].map(c=>Array.from({length:33},(_,i)=>"rgba("+c+","+i/32+")"));
 function staticSky(L,W,H,underway){
  if(w!==W||h!==H){back.width=front.width=w=W;back.height=front.height=h=H}
  const {cx,cy,f,u,v}=L,a=Math.atan2(L.s,L.c),k=sky.period/tau;
  let hor=waterline=L.horizon;
  g.fillStyle='#03091f';g.fillRect(0,0,w,h);
  const step=mobile?8:underway?3:w>1500?3:2;
  for(let x=0;x<w;x+=step){
   let sx=(x-cx)*v/f,t=atan(sx),scale=f/(max(.09,v*v)*cos(t)),delta=(a+t+PI+tau)%tau;
   const px=delta*k,b=scale/k;
   const span=step/b+.08;
   // The texture carries a wrapped border. Never let drawImage crop the last column.
   if(px+span<=sky.width)g.drawImage(sky,px,0,span,sky.height,x,hor-sky.height*b,step+.04,sky.height*b+1);
   else{
    const s=sky.period-px,dx=step*s/span;
    g.drawImage(sky,px,0,s,sky.height,x,hor-sky.height*b,dx+.15,sky.height*b+1);
    g.drawImage(sky,0,0,span-s,sky.height,x+dx,hor-sky.height*b,step-dx+.1,sky.height*b+1)
   }
  }
  const ang=.125-a;moon=cos(ang)>.1?cx+Math.tan(ang)*f/v:-5*w;
  L.moonX=moon;L.moonR=.062*f/(v*v*cos(ang));L.moonY=hor-.299*f/(v*v*cos(ang));
  if(hor<h){
   const gradient=g.createLinearGradient(0,hor-1,0,hor+f*.76);
   for(const [t,c] of [[0,'#336189'],[.05,'#1a466a'],[.19,'#123556'],[.48,'#0a2642'],[1,'#05162b']])gradient.addColorStop(t,c);
   g.fillStyle=gradient;g.fillRect(0,hor-1,w,h-hor+1);
   if(!underway)for(const [A,B,C,D] of ripples){if(hor+B*f*1.22>h)continue;
    let x=A*w,y=hor+B*f*1.22,s=(.024+B)*f*.057*(.1+C);
    const light=exp(-(((x-moon)/(.041*f+.16*B*f))**2));
    g.fillStyle=mobile?colors[+(D>=.56)][Math.round(32*(D<.56?.18+C*.26:.12*D+.18*C+light*.39))]:D<.56?'rgba(2,10,33,'+(.18+C*.26)+')':'rgba(110,201,244,'+(.12*D+.18*C+light*.39)+')';
    g.fillRect(x,y,s,.49+B*1.46)
   }
  }
  updateLamps(L,underway)
 }
 const hidden=new Map();let eye;
 function blocked(x,y,z,L){
  if(!mobile||reflections)return occluded(x,y,z,L);
  if(!eye||eye.x!==L.x||eye.y!==L.y||eye.z!==L.z){hidden.clear();eye=L}
  const id=x+","+y+","+z;
  if(!hidden.has(id))hidden.set(id,occluded(x,y,z,L));
  return hidden.get(id)
 }
 function updateLamps(L,underway){
  const f=L.f;lamps=[];
  for(let [x,y,z,s,o] of lights){
   const [X,Y,q]=L.point(x,y,z);
   if(q<.25||X<-.12*w||X>1.12*w||Y<-.14*h||Y>1.14*h||underway&&q>48||blocked(x,y,z,L))continue;
   lamps.push([X,Y,max(3,f*s/q*.84),o])
  }
 }
 function animate(L,time,state){
  const {cx,cy,f}=L,t=state.calm?0:time;
  fx.clearRect(0,0,w,h);
  if(waterline<h){
   for(let j=0;j<190;j++){
    let [A,B,C,D]=waves[j],s=B*.53,x=moon+(A-.5)*f*(.08+s*.8)+cos(j+t*.52)*3;
    if(x<0||x>w)continue;
    g.fillStyle='rgba(150,218,255,'+max(.02,.48-s)*(.5+.5*sin(j+t*1.5))+')';
    g.fillRect(x,waterline+s*f,f*(.001+s*.029)*C,.8+s)
   }
  }
  const [tx,ty,td]=L.point(15,15.13,-10);
  if(td>2.4&&tx>-w*.6&&tx<w*1.6){
   let a=t*.48+.18,s=cos(a)*L.c+sin(a)*L.s,dir=sin(a)*L.c-cos(a)*L.s;
   const length=clamp(f*24/td,f*.31,f*1.36),lv=s*length;
   const grad=g.createLinearGradient(tx,ty,tx+lv+.01,ty);
   grad.addColorStop(0,'rgba(255,212,145,.34)');grad.addColorStop(.3,'rgba(255,221,174,.13)');grad.addColorStop(1,'rgba(255,232,199,0)');
   g.fillStyle=grad;g.beginPath();g.moveTo(tx,ty-1);g.lineTo(tx+lv,ty-.116*length);g.lineTo(tx+lv,ty+.083*length);g.lineTo(tx,ty+2);g.fill();
   if(!blocked(15,15.13,-10,L)){
    let radius=f*4.6/td;
    halo(fx,tx,ty,radius,gold,.84+.15*dir);
    halo(fx,tx,ty,radius*1.7,'255,216,159',.38,.027*radius+.84);
    halo(fx,tx,ty,radius*.43,'255,210,135',.85)
   }
  }
  for(const [x,y,size,o] of lamps)halo(fx,x,y,size,gold,o*(.96+.04*sin(t*1.55+x*.1)));
  if(state.constellation!==undefined&&time-state.constellation<9&&moon>0&&moon<w){
   // The whale from the star letter, drawn beside the moon.
   const age=time-state.constellation,pts=[[6,31],[13,21],[26,17],[43,18],[54,24],[70,29],[79,26],[81,17],[78,10],[87,15],[94,6],[94,18],[87,29],[79,34],[66,40],[45,44],[34,40],[26,45],[23,38],[13,36],[6,31]];
   let s=min(w*.00285,h*.0047),xx=clamp(moon-s*60,w*.02,w-100*s),yy=max(7,L.moonY-L.moonR-49*s);
   g.save();g.globalAlpha=clamp((9-age)/2);g.strokeStyle='#a4e7faad';g.lineWidth=1.22;
   g.beginPath();
   for(let i=0;i<pts.length&&i<=(state.calm?pts.length:age*9);i++){
    let [px,py]=pts[i],x=xx+px*s,y=yy+py*s;g.lineTo(x,y);
    halo(g,x,y,9,'180,225,255',.96);g.fillStyle='#fff6d5';g.fillRect(x-1.4,y-1.4,3,3)
   }
   g.stroke();g.restore()
  }
  if(state.ending&&waterline>h*.24){
   for(let j=0;j<3;j++){
    const u=(t*.063+j*.34)%1,x=w*(.08+.94*u),y=h*(.115+.07*j-.19*u),d=sin(u*PI);
    let b=g.createLinearGradient(x-w*.175,y+h*.036,x,y);b.addColorStop(0,'rgba(156,216,255,0)');b.addColorStop(1,'rgba(255,230,177,'+d+')');
    g.strokeStyle=b;g.lineWidth=1.3;g.beginPath();g.moveTo(x-w*.175,y+h*.036);g.lineTo(x,y);g.stroke();halo(g,x,y,13,'255,207,132',d)
   }
  }
  if(state.snow){
   fx.save();fx.globalCompositeOperation='lighter';fx.fillStyle='rgb(235,247,255)';fx.shadowBlur=0;fx.filter='none';
   for(let [a,b,c,d] of flakes){
    let X=(a+t*(.008+.005*d)+.014*sin(t*.37+23*b)-Math.atan2(L.s,L.c)/tau*4+4)%1;
    let Y=(b+t*(.022+c*.064)+L.u*.66+1)%1;
    fx.globalAlpha=(.22+d*.58)*min(1,7*Y,7*(1-Y));
    fx.beginPath();fx.arc(w*X,h*Y,max(.47,(.46+1.41*c**3)*h/844),0,tau);fx.fill()
   }
   fx.restore()
  }
 }
 // Cache the panorama and reflections between camera movements.
 const base=document.createElement('canvas'),bg=base.getContext('2d');
 let prior;
 return (L,W,H,t,state,changed,onTower=false)=>{
  if(changed&&mobile&&!reflections&&!onTower&&prior&&W===w&&H===h&&L.c===prior.c&&L.s===prior.s&&L.u===prior.u){
   g.drawImage(base,0,0);L.moonX=moon;L.moonY=prior.moonY;L.moonR=prior.moonR;updateLamps(L,false)
  }else if(changed){
   prior=onTower?null:L;
   staticSky(L,W,H,state.sailing);
   if(onTower)drawFromTower(g,L);
   if(!state.sailing){if(base.width!==W||base.height!==H){base.width=W;base.height=H}bg.drawImage(back,0,0)}
  }else g.drawImage(base,0,0);
  animate(L,t,state)
 }
}
