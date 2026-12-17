import {build} from './world.js?v=16';
import {berth} from './cutter.js?v=10';
import {weather} from './weather.js?v=17';
import {createRenderer,lens} from './renderer.js?v=15';
import {createScope} from './spyglass.js?v=11';
import {stampHorizon,shoreMask} from './islets.js?v=11';
const {min,max,sin,cos,PI,atan2,hypot}=Math;
const sat=t=>min(1,max(0,t)),lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>(t=sat(t),t*t*(3-2*t));
const turn=(from,to,t)=>from+atan2(sin(to-from),cos(to-from))*t;

// Once a surfacing begins, freeze its course in island coordinates, even if the
// helm turns or the boat stops. The whole run is south of the outer pier (z=26).
export function surfacing(v,pose,aspect=1.6){
 const epoch=Math.floor(v.t/30),phase=(v.t-epoch*30-2)/1.56;
 if(phase<=-.4||phase>=3.04)return null;
 if(v.encounter?.epoch!==epoch){
  const lateral=4.15*sat((1.2-aspect)/.74);
  v.encounter={epoch,clear:v.distance<=.14,x:pose.x-lateral,z:max(38,pose.z-36.25)};
 }
 const path=v.encounter;
 if(!path.clear)return null;
 const k=sat((phase+.4)/3.44);
 const x=path.x+6.25+15.7*k,z=path.z-2.25*sin(PI*k);
 const y=.18*sin(.58*x+.23*z-1.61*v.t)+.14*sin(.19*x-.77*z+1.7*v.t);
 return {x,y,z,phase};
}
export function mooring(seconds){
 const ramp=(start,duration)=>ease((seconds-start)/duration);
 return {tied:ramp(0,.57),gateOpen:ramp(.58,.81),step:ramp(1.41,1.04)};
}

// Timed Hermite track (fraction of passage, x, z, dx/du, dz/du).
// The last few metres run parallel to the fenders. Both derivatives go to zero.
const track=[
 [0,-10,88,-10,-50],[.29,-14.7,62,2,-98],[.62,-7.25,33.6,25,-62],
 [.79,-4.11,25.55,10.8,-32],[.94,-3.29,21.76,2.6,-13],[1,berth.x,berth.z,0,0]
];
export function position(u){
 let j=1;while(j<track.length-1&&u>track[j][0])j++;
 const a=track[j-1],b=track[j],d=b[0]-a[0],t=sat((u-a[0])/d),q=t*t;
 function axis(k){
  const v=a[k+2]*d,w=b[k+2]*d,delta=b[k]-a[k];
  const A=3*delta-2*v-w,B=-2*delta+v+w;
  return [a[k]+v*t+A*q+B*q*t,(v+2*A*t+3*B*q)/d]
 }
 const [x,dx]=axis(1),[z,dz]=axis(2);
 return {x,z,a:atan2(dx,-dz)*(1-ease((u-.76)/.22)),speed:hypot(dx,dz)}
}

function camera(v,boat,pose,ar,calm){
 const {t,orbit}=v;
 const walk=v.walkAt==null?0:calm?1:sat((t-v.walkAt)/4.55);
 const yaw=turn(v.yaw+pose.a,.84,ease(walk/.195)*orbit);
 const eye=boat.at(.55,1.51,2.49);
 let x=eye[0],y=eye[1],z=eye[2],a=yaw,p=v.look-.098+.52*pose.pitch;
 // Back away on the sight line, then climb. Rotation is unbounded in both modes.
 // Fit both the masthead and the full length, including when the sails come down.
 const focal=max(.36,min(.855,.825*ar));
 const radius=max(11.25*focal/(.825*ar),16.55*focal/.855);
 let depression=.31+.21*pose.reef+min(.055,max(0,ar-1.2)*.05)-v.elevation;
 depression=max(.075,min(1.18,depression));
 const range=cos(depression)*radius,aimY=4.74;
 x=lerp(x,pose.x-range*sin(yaw),orbit);
 z=lerp(z,pose.z+range*cos(yaw),orbit);
 y=lerp(y,aimY+radius*sin(depression),orbit);
 p=lerp(p,-depression,orbit);
 if(v.walkAt!=null){
  const s=walk;
  const settle=ease(s/.265),step=ease((s-.255)/.44),exit=ease((s-.61)/.39);
  const bob=sin(12*PI*s)*.041*sin(PI*s)**2;
  const X=lerp(eye[0],-.23,step),Z=lerp(eye[2],berth.z+berth.gate,settle);
  x=lerp(x,lerp(X,0,exit),settle);z=lerp(z,lerp(Z,22.32,exit),settle);
  y=lerp(y,lerp(eye[1],2.68,ease((s-.21)/.37))+.11*sin(step*PI)+bob,settle);
  a=turn(a,lerp(1.49,0,ease((s-.47)/.47)),settle);
  p=lerp(p,lerp(-.975,.053,ease((s-.37)/.59)),settle)
 }
 return {x,y,z,a,p}
}

export async function harbourView(){
 const {parts,boat,lights}=await build();
 const canvas=()=>document.createElement('canvas'),back=canvas(),front=canvas(),world=canvas();
 const reflections={},sky=weather(back,front,lights,reflections),renderer=createRenderer(world,parts,144);
 function draw(env){
  const {v,S,ctx,W,H,quality,calm,water,visitor,bottle,glow}=env;
  const {t,distance:u}=v,approach=ease((u-.65)/.35),settled=u>=1;
  const reef=ease((u-.62)/.32);
  const pose=position(u),drift=calm?0:1-.89*approach;
  pose.y=S.y*.82*drift;pose.pitch=S.pitch*.84*drift;pose.roll=S.roll*.79*drift;
  pose.reef=reef;pose.t=t;pose.wind=v.wind;
  Object.assign(pose,mooring(settled?(calm?3:t-v.tied):0));
  pose.x+=sin(t*.67)*.013*approach;pose.z+=cos(t*.51)*.019*approach;
  boat.update(pose);
  const eye=camera(v,boat,pose,W/H,calm),L=lens(eye,W,H);
  const low=quality===1||(window.isleLite&&!quality)||!renderer.gpu;
  const ratio=min(1,Math.sqrt((renderer.gpu?(low?(window.isleLite?174000:385000):quality===2?1450000:940000):295000)/(W*H)));
  const w=Math.round(W*ratio),h=Math.round(H*ratio),K=lens(eye,w,h);
  const nearing=v.walkAt==null?0:ease((t-v.walkAt-3.25)/1.2);
  sky(K,w,h,t,{calm,snow:u>.68||nearing>0,sailing:nearing<.96},true);
  ctx.drawImage(back,0,0,W,H);
  const hz=L.horizon,f=L.f;
  if(hz<H&&nearing<1){
   ctx.save();ctx.globalAlpha=.86*(1-nearing);
   water(hz,K.moonX/ratio,K.moonY/ratio,K.moonR/ratio,atan2(L.s,L.c),W*L.v/L.f,reflections);
   ctx.restore()
  }
  // Contact shadow, the disturbed water behind the transom and pier reflections
  // are projected on the same water plane as the vessel.
  const fwd=cos(pose.a),side=sin(pose.a);
  const project=(x,z)=>L.point(pose.x+x*fwd-z*side,.004,pose.z+x*side+z*fwd);
  function ripple(q,length,alpha,col,thickness=.075){
   if(q[2]<.38||q[0]<-50||q[0]>W+50||q[1]<hz||q[1]>H+3)return;
   const r=f/q[2];
   ctx.globalAlpha=alpha;ctx.fillStyle=col;
   ctx.beginPath();ctx.ellipse(q[0],q[1],length*r,max(.48,thickness*r),0,0,PI*2);ctx.fill()
  }
  ctx.save();
  for(let i=0;i<48;i++){
   const z=i*.18-4.23;
   ripple(project(0,z),.35+1.26*max(0,1-(z/4.6)**2)**.4,.21,'#010d22',.185)
  }
  let pace=min(1,pose.speed/72)*(v.moving?1:0);
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<(low?90:200);i++){
   const side=i%2?1:-1,q=(i*.61732+t*(.075+.125*pace))%1;
   const z=-4.12+q*(9.2+pace*12),x=side*(1.13+max(z,0)*.157-.056*min(z,0)**2+.23*sin(i*8.7+3*t)+q*.38*cos(i*14));
   ripple(project(x,z),.045+q*.086,(.09+.51*pace)*sin(PI*q)**.7,i%5?'#28bcc6':'#9cfcff',.011+.009*q)
  }
  for(const [x,y,z,r] of lights){
   if(z<7||r<.8)continue;
   for(let i=0;i<16;i++){
    const a=(i*.32476+t*.084)%1;
    ripple(L.point(x+.19*sin(i*56+3*t),.014,z+a*2.78),.01+.128*a,(1-a)*.56,'#ef8c39',.016)
   }
  }
  for(const [x,y,z] of boat.lamps){
   for(let i=0;i<28;i++){
    const a=(i*.618+.1*t)%1;
    ripple(project(x+Math.sign(x)*(.31+a*1.34),z+.46*cos(i*3+t)),.03+.085*a,.335*(1-a),'#ff9b49',.022)
   }
  }
  ctx.restore();
  const animal=surfacing(v,pose,W/H);
  const split=animal&&v.orbit<.72&&v.walkAt==null;
  if(split){
   // The whale is nearer than the island, but behind the deck, sails and rigging.
   renderer.render(K,w,h,1);
   ctx.drawImage(world,0,0,W,H);
   visitor(animal,L,1-ease((v.orbit-.32)/.4));
  }
  bottle(L,pose,project);
  renderer.render(K,w,h,split?2:0);
  ctx.drawImage(world,0,0,W,H);ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(front,0,0,W,H);ctx.restore();
  for(const lamp of boat.lamps){
   const [x,y,d]=L.point(...boat.at(...lamp));
   if(d>.23&&x>-W*.1&&x<W*1.1&&y>-H*.1&&y<H*1.1){
    glow(x,y,min(.45*H,.75*f/d),'255,145,48',.54);
    glow(x,y,min(.18*H,.29*f/d),'255,200,101',.38)
   }
  }
 }
 return {draw,stampHorizon,shoreMask,scope:createScope(),gpu:renderer.gpu}
}
