import * as T from 'three';
import {makeCabinExterior} from './cabin-exterior.js?v=60';
import {rng,ground,trail,coast,lake,smooth,trees,lamps,rocks} from './terrain.js';
import {cutter} from './cutter.js?v=10';
const {PI,sin,cos,min,max,exp,hypot,abs}=Math,tau=PI*2;
const r=rng(12677);
function spruce(seed,sprig){
 const c=document.createElement('canvas');c.width=432;c.height=850;
 const g=c.getContext('2d'),rnd=rng(seed);
 g.fillStyle='#322932';g.fillRect(208,68,17,782);
 for(let i=0;i<42;i++){
  let t=(i+.6)/43,u=215+6*sin(i*.12),v=771-t*738,w=(.96-t)*167+26;
  for(let j=0;j<9;j++){
   let a=j*2.4+i*5.43,b=cos(a),len=w*(.5+.55*rnd()),slope=(.26+.13*rnd())*(1-t)-t*.24,
    l=b*len,y=v+len*(slope+sin(a)*.18);
   g.strokeStyle='#122633';g.lineWidth=2+4*(1-t);
   g.beginPath();g.moveTo(u,v-17);g.quadraticCurveTo(u+l*.5,y-10,u+l,y);g.stroke();
   for(let k=1;k<=5;k++){
    let f=k/5,x=u+l*f,Y=v-14+f*(y-v+14),s=(.68+rnd()*.55)*(1-.66*t)*(1.15-.42*f);
    g.save();g.translate(x,Y);g.scale(b>0?1:-1,1);g.rotate(slope-.19+rnd()*.3);
    g.fillStyle=['#173343','#153044','#1c3649'][i%3];g.beginPath();g.ellipse(0,5,31*s,13*s,.1,0,tau);g.fill();
    if(sprig)g.drawImage(sprig,-29*s,-17*s,69*s,41*s);
    const e=rnd()*.55+.2+.21*f;
    g.fillStyle='rgba(142,177,210,'+e+')';
    for(let p=0;p<6;p++){g.beginPath();g.ellipse((p*8-18)*s,(-6+rnd()*7)*s,(7+rnd()*8)*s,(3+7*rnd())*s,.16,0,tau);g.fill()}
    g.restore()
   }
  }
 }
 g.globalCompositeOperation='source-atop';
 const tint=g.createLinearGradient(0,0,0,850);
 for(const [t,x] of [[0,'#7bc5ff22'],[.5,'#07214936'],[1,'#02152d9e']])tint.addColorStop(t,x);
 g.fillStyle=tint;g.fillRect(0,0,432,850);
 return c
}
const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
export async function build({throughDoor=false}={}){
 const home=makeCabinExterior(true,throughDoor),images={};
 await Promise.all(['powder','snow-sprig','old-oak','honey-glass','fir-sprig','threshold'].map(async n=>{
  const a=new Image();a.src='./'+n+'.webp?v=59';try{await a.decode();images[n]=a}catch{}
 }));
 const textures=[12,67,102].map(n=>spruce(n,images['snow-sprig']));
 const batches=new Map(),parts=[],lights=[];
 function layer(key='plain',src){
  if(!batches.has(key))batches.set(key,{pos:[],uv:[],color:[],idx:[],src});
  return batches.get(key)
 }
 function vert(l,x,y,z,c,u=0,v=0){l.pos.push(x,y,z);l.color.push(...c);l.uv.push(u,v)}
 function quad(l,a,b,c,d,color){
  const k=l.pos.length/3;
  vert(l,...a,color,0,0);vert(l,...b,color,1,0);vert(l,...c,color,1,1);vert(l,...d,color,0,1);
  l.idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 const grain=document.createElement('canvas');grain.width=1024;grain.height=128;
 const pen=grain.getContext('2d'),gn=rng(24);
 pen.fillStyle='#d7cbc5';pen.fillRect(0,0,1024,128);
 for(let i=0;i<730;i++){
  let a=gn()*1200-220,b=gn()*128,len=15+gn()*536;
  pen.strokeStyle=i%3?'rgba(63,34,23,'+gn()*.47+')':'rgba(255,248,226,'+gn()*.74+')';pen.lineWidth=.28+gn()*1.56;
  pen.beginPath();pen.moveTo(a,b);
  for(let j=0;j<=30;j++){let x=a+j*len/30;pen.lineTo(x,b+1.3*sin(x*.021+b*.15)+sin(x*.035+b*.22))}
  pen.stroke()
 }
 const grad=pen.createLinearGradient(0,0,0,128);
 for(let [t,c] of [[0,'#18132ec4'],[.09,'#2b1c370a'],[.95,'#32201e00'],[1,'#f6dbbcac']])grad.addColorStop(t,c);
 pen.fillStyle=grad;pen.fillRect(0,0,1024,128);
 const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0);
 const dark=0x24202a,wood=0x7f5141,snow=0xbdd9f5,brass=0xdd9444,copper=0x793c35,shine=0xffdea0;
 function add(g,m,color,group='props',lit=false,map,house=false){
  let l=layer(group,map),k=l.pos.length/3,idx=g.index?.array;
  const {position:P,normal:N,uv:U}=g.attributes;
  const n=new T.Vector3(),p=new T.Vector3(),basis=new T.Matrix3().getNormalMatrix(m);
  const direct=rgb(color);
  for(let j=0;j<P.count;j++){
   p.fromBufferAttribute(P,j).applyMatrix4(m);n.fromBufferAttribute(N,j).applyMatrix3(basis).normalize();
   const {x,y,z}=p;
   let light=.5+.18*n.y+.27*max(0,-.55*n.x+.7*n.y+.42*n.z)+.12*max(0,.5*n.x-.7*n.z);
   let warmth=0;
   if(house){
    warmth=.82*exp(-((z-3.8)**2+(y-3.1)**2)*.36)+.48*exp(-((z-7.6)**2+(x+5.5)**2)*.37)+.23*exp(-((x+.3)**2+(y-3)**2+(z+.6)**2)*.32);
    if(n.y>.7)warmth*=.35;
   }
   if(group==='pier')warmth=.27+.4*(.5+.5*cos((z-14)*1.31));
   let col=lit?direct:[direct[0]*(light*.77+warmth),direct[1]*(light*.93+warmth*.58),direct[2]*(light*1.22+warmth*.27)];
   if(house&&map&&!lit)col=col.map(t=>t*1.41);
   if(house&&lit&&map)col=[1.6,1.16,.65];
   if(group==='planks'){
    const bright=.16+.65*(.5+.5*cos((z-17.45)*1.12));
    col=[direct[0]*(.72+bright),direct[1]*(.96+bright*.57),direct[2]*(1.21+bright*.19)]
   }
   vert(l,x,y,z,col,U?.getX(j)||0,U?.getY(j)||0);
   if(!idx)l.idx.push(k+j)
  }
  if(idx)for(let j=0;j<idx.length;j++)l.idx.push(k+idx[j])
 }
 function shape(geo,x,y,z,w,h,d,col,group,lit=false,rot=[0,0,0]){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot));
  m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
  add(geo,m,col,group,lit)
 }
 const block=(...a)=>shape(cube,...a),orb=(...a)=>shape(ball,...a);
 function cyl(x,y,z,top,base,h,c,group,n=16,lit=false){
  shape(new T.CylinderGeometry(top,base,h,n),x,y,z,1,1,1,c,group,lit)
 }
 function beam(a,b,rad,c,group='props'){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start),mid=start.add(end).multiplyScalar(.5);
  const mat=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize()));
  add(new T.CylinderGeometry(rad,rad,axis.length(),5),mat.setPosition(mid),c,group)
 }
 function lamp(x,y,z,s=1,group='props'){
  cyl(x,y+.544*s,z,.066*s,.093*s,1.16*s,wood,group,8);
  cyl(x,y+1.13*s,z,.205*s,.155*s,.105*s,dark,group,8);
  cyl(x,y+1.35*s,z,.154*s,.128*s,.37*s,shine,group,8,true);
  for(let a of [-1,1])for(let b of [-1,1])block(x+a*.105*s,y+1.35*s,z+b*.104*s,.023*s,.39*s,.023*s,dark,group);
  cyl(x,y+1.6*s,z,.034*s,.251*s,.17*s,dark,group,8);
  cyl(x,y+1.65*s,z,.026*s,.211*s,.137*s,snow,group,8);
  orb(x,y+1.76*s,z,.043*s,.075*s,.043*s,brass,group);
  lights.push([x,y+1.35*s,z,1.18*s,.84])
 }
 // Keep the cabin's authored plankwork, door, lanterns, ornament and textures.
 home.scene.position.set(-5,1.24,0);home.scene.updateMatrixWorld(true);
 home.scene.traverse(o=>{
  if(!o.isMesh||!o.visible||o.material.transparent)return;
  const mat=o.material,lit=mat.emissive?.getHex()>0;
  const map=mat.map?.image?.width?mat.map.image:null;
  let color=lit?(mat.emissiveIntensity>1.8?0xffebac:0xffc56d):mat.color.getHex();
  if(o.isInstancedMesh){
   for(let i=0;i<o.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);
    add(o.geometry,m,color,'cabin'+(map?.src||''),lit,map,true)
   }
  }else add(o.geometry,o.matrixWorld,color,'cabin'+(map?.src||''),lit,map,true)
 });
 for(let i=0;i<34*3;i+=3)lights.push([home.bulbs[i]-5,home.bulbs[i+1]+1.24,home.bulbs[i+2],.49,.72]);
 for(let x of [-6.58,-4.51])lights.push([x,2.65,7.81,1.45,.94]);
 for(let x of [-6.61,-4.45])lights.push([x,3.5,3.59,1.14,.78]);
 for(const [x,y,z,w] of [[-7.74,3.27,3.49,3],[-2.55,3.35,3.49,3.8],[-5,5.7,3.48,1.6],[-.05,3.37,-.72,2.75]])lights.push([x,y,z,w,.42]);
 // Warm contact light on blue snow and long shadows beneath the spruces.
 const glows=[...lamps,[-6.58,7.82],[-4.51,7.82],[-7.74,3.6],[-2.55,3.6],[-5.55,4.4],[15,-7.75],[-21.7,-7.1]];
 for(let a=-40;a<32;a+=8)for(let b=-48;b<16;b+=8){
  const group=layer('field'+a+','+b,images.powder),n=window.isleLite?12:20;
  const nearby=trees.filter(([x,z])=>abs(x-a-4)<10&&abs(z-b-4)<10);
  const warm=glows.filter(([x,z])=>abs(x-a-4)<8&&abs(z-b-4)<8);
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const x=a+8*i/n,z=b+8*j/n,y=ground(x,z),d=coast(x,z),ice=lake(x,z),path=trail(x,z);
   let shadow=1,w=0;
   for(const [u,v,h] of nearby)shadow*=1-.73*exp(-((x-u)**2+(z-v)**2)/(h*h*.083));
   for(const [u,v] of warm)w+=exp(-((x-u)**2+(z-v)**2)*.52);
   shadow*=1-.59*exp(-max(0,abs(x+5)-4.55,abs(z)-3.3)*1.8);
   shadow*=1-.63*exp(-max(0,hypot(x-15,z+10)-2.1)*1.9);
   shadow*=1-.28*exp(-((abs(z-7.72)*2.9)**2))*smooth(7,6,abs(x+5))*smooth(.78,1.18,abs(x+5.55));
   let c=shadow*(.93+.07*r()+.07*sin(x+z)+.28*(ground(x+.4,z)-ground(x-.4,z))+.24*(ground(x,z-.4)-ground(x,z+.4)));
   c*=1-.27*smooth(1.24,.85,path);
   c*=.37+.63*smooth(.2,1.4,d);
   let col=[.535*c+w*.98,.748*c+w*.54,1.04*c+w*.135];
   if(ice<1)col=[.16+r()*.06,.43+.04*cos(z*6),.65+.05*sin(x+z*.5)];
   vert(group,x,y,z,col,x*.48,z*.48);
   if(i&&j){
    const k=j*(n+1)+i;
    if(d>-.53)group.idx.push(k,k-1,k-n-1,k-1,k-n-2,k-n-1)
   }
  }
 }
 for(let j=0;j<trees.length;j++){
  const [x,z,h]=trees[j],y=ground(x,z);
  cyl(x,y+.34*h,z,.049,.021*h,.74*h,0x473b40,'trunks',6);
  const key=j%3,l=layer('pine'+key,textures[key]);
  for(let i=0;i<3;i++){
   const a=i*PI/3+j*3.81,dx=cos(a)*h*.268,dz=sin(a)*h*.268,s=.78+r()*.24;
   quad(l,[x-dx,y-.09,z-dz],[x+dx,y-.09,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz],[s,s,1.1*s])
  }
 }
 for(const [x,z,s] of rocks){
  let y=max(-.19,ground(x,z)-.30*s);
  orb(x,y,z,s,s*.82,s*.88,0x47576b,'granite',false,[0,r()*PI,.23]);
  orb(x,y+.38*s,z,.86*s,s*.55,s*.78,0xbfdbfe,'granite')
 }
 for(const [x,z] of lamps)lamp(x,ground(x,z)-.075,z,.92);
 // Planked landing with snowy bollards, rope rails and lamps.
 for(let i=0;i<59;i++){
  let z=10.45+i*.271,shade=round(r()*20);
  const m=new T.Matrix4().makeScale(3.42+r()*.072,.193,.263).setPosition(0,.944,z);
  const board=cube.clone(),uv=board.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)+i*.381);
  add(board,m,0x8c7064+shade*0x010101,'planks',false,grain)
  for(let s of [-1,1]){
   if(i%2===0)block(s*1.49,1.043,z,.037,.009,.037,dark,'pier');
   block(s*1.633,1.045,z,.141+r()*.14,.037,.268,snow,'pier')
  }
 }
 function round(t){return Math.round(t)}
 for(const x of [-1.61,1.61]){
  block(x,.67,18,.24,.37,15.7,wood,'pier');
  for(let i=0;i<6;i++){
   let z=11.85+2.8*i;
   cyl(x,.7,z,.108,.16,2.32,0x624239,'pier',12);
   if(i===0||i===2||i===5)lamp(x,.86,z,.985,'pier');
   else cyl(x,1.88,z,.099,.153,.092,snow,'pier',10);
   for(let j=0;j<4;j++)cyl(x,1.49+.045*j,z,.142,.142,.039,0xbba47f,'pier',9);
   if(i===5||x<0&&i===4)continue;
   let last=[x,1.61,z];
   for(let j=1;j<=12;j++){
    const next=[x,1.61-.294*sin(j*PI/12),z+2.8*j/12];
    beam(last,next,.027,0xa2835f,'pier');last=next
   }
  }
 }
 // The arriving cutter stays at the same berth when the visitor steps ashore.
 const boat=cutter();
 parts.push(boat.part);
 // The lighthouse is built in rings so the taper is continuous at the bands.
 const tx=15,tz=-10,base=3.97;
 const ring=(y,t,b,h,c,n=32,lit=false)=>cyl(tx,base+y,tz,t,b,h,c,'tower',n,lit);
 ring(.14,2.21,2.32,.45,0x676476);
 for(let i=0;i<5;i++)ring(.29+(i+.5)*1.78,2.04-(i+1)*.123,2.04-i*.123,1.783,i%2?0xc5382f:0xe7e5dd);
 ring(9.22,2,1.46,.5,dark);ring(9.56,2.26,2.26,.22,0x262537);ring(9.7,2.23,2.25,.09,snow);
 ring(10.03,1.28,1.34,.63,copper);ring(11.13,1.245,1.245,1.59,0xffdb83,18,true);
 for(let i=0;i<24;i++){
  let a=i*tau/24,x=sin(a),z=cos(a);
  cyl(tx+2.14*x,base+10.17,tz+2.14*z,.028,.028,.9,dark,'tower',6);
  for(let y of [10.12,10.61])beam([tx+2.14*x,base+y,tz+2.14*z],[tx+2.14*sin(a+tau/24),base+y,tz+2.14*cos(a+tau/24)],.035,dark,'tower');
  if(i%2===0)cyl(tx+1.25*x,base+11.18,tz+1.25*z,.055,.055,1.79,dark,'tower',6)
 }
 ring(11.97,1.62,1.58,.18,dark);ring(12.61,.12,1.64,1.2,0xb72f28);ring(13.41,.033,.087,.68,dark);
 orb(15,base+13.81,-10,.145,.145,.145,brass,'tower');
 for(let i=0;i<3;i++)for(let a of [0,-1.57,1.57,PI]){
  let radius=1.82-.14*i;
  for(const [d,w,h,c] of [[0,.53,1.12,dark],[.06,.345,.82,shine],[.085,.37,.068,dark]])
   block(15+(radius+d)*sin(a),base+3.4+i*2.19,-10+(radius+d)*cos(a),w,h,.11,c,'tower',c===shine,[0,a,0])
 }
 block(15,base+1.34,-7.99,1.48,2.54,.236,dark,'tower');
 block(15,base+1.31,-7.85,1.17,2.35,.085,0xab4027,'tower');
 for(let i=0;i<6;i++)block(14.53+i*.19,base+1.29,-7.78,.016,2.26,.026,copper,'tower');
 orb(15.35,base+1.27,-7.71,.075,.075,.075,brass,'tower');
 lamp(13.85,base,-8.11,.95,'tower');
 for(let i=0;i<5;i++)block(15,base+.24-i*.106,-7.74+i*.33,2.04,.22,.37,0xa5aab7,'tower');
 // A letterbox, a bench with a wind-up box, and a ridge bell.
 let y=ground(-3.35,8.19);
 cyl(-3.35,y+.61,8.19,.075,.1,1.28,wood,'mail');
 block(-3.35,y+1.21,8.19,.64,.54,.47,0xd33129,'mail');
 block(-3.35,y+1.5,8.19,.71,.099,.54,snow,'mail');
 block(-3.35,y+1.33,8.435,.42,.051,.026,dark,'mail');
 block(-3.35,y+1.19,8.44,.21,.093,.02,brass,'mail');
 for(let dz of [-1,1]){
  block(-3.35,y+1.245,8.19+dz*.257,.296,.154,.014,0xffe1a8,'mail');
  for(let a of [-1,1])beam([-3.35+a*.15,y+1.316,8.19+dz*.27],[-3.35,y+1.235,8.19+dz*.27],.009,copper,'mail')
 }
 block(-3.012,y+1.38,8.19,.04,.498,.025,brass,'mail');
 block(-2.925,y+1.623,8.19,.21,.136,.036,0xff4124,'mail');
 for(let i=0;i<2;i++)beam([-3.33+i*.06,y+1.12,8.45],[-3.42+i*.11,y+.83,8.44],.019,0xf5332a,'mail');
 y=ground(-21.7,-7.12);
 for(let x of [-22.7,-20.7]){
  for(let z of [-7.43,-6.84])block(x,y+.22,z,.117,.6,.117,wood);
  block(x,y+.77,-6.82,.115,.86,.113,wood)
 }
 for(let j=0;j<4;j++)block(-21.7,y+.51,-7.43+j*.18,2.67,.143,.166,0x994927);
 for(let j=0;j<3;j++)block(-21.7,y+.68+j*.21,-6.82,2.67,.18,.121,0x96412b);
 block(-21.7,y+1.22,-6.82,2.72,.1,.15,snow);
 block(-21.7,y+.706,-7.15,.54,.26,.4,0x88432a);
 block(-21.7,y+.845,-7.15,.56,.043,.43,brass);
 orb(-21.7,y+.95,-7.15,.094,.096,.094,shine,'props',true);
 lights.push([-21.7,y+.98,-7.15,1.2,.8]);
 y=ground(-3,-37.5);
 for(let x of [-4,-2])block(x,y+1.3,-37.5,.17,2.9,.17,wood);
 block(-3,y+2.64,-37.5,2.58,.2,.24,wood);
 block(-3,y+2.78,-37.5,2.59,.11,.25,snow);
 cyl(-3,y+2.25,-37.5,.04,.03,.56,dark,'props');
 cyl(-3,y+1.78,-37.5,.18,.395,.55,brass,'props');
 cyl(-3,y+1.51,-37.5,.44,.46,.09,brass,'props');
 orb(-3,y+1.36,-37.5,.11,.163,.11,brass);
 for(let i=0;i<2;i++)beam([-2.35+i*.06,y+2.65,-37.34],[-2.16+i*.19,y+1.91-.18*i,-37.23],.037,0xfc3b34);
 for(let i=0;i<50;i++){
  const a=r()*tau,x=-21+cos(a)*r()*5,z=-14+sin(a)*r()*3.3;
  beam([x,.848,z],[x+.12+r()*.6,.848,z+.2-r()*.6],.009,0xa3e2f3,'ice')
 }
 for(const [key,item] of batches){
  if(!item.idx.length)continue;
  const geo=new T.BufferGeometry();
  for(const [name,data,n] of [['position',item.pos,3],['uv',item.uv,2],['tint',item.color,3]])geo.setAttribute(name,new T.Float32BufferAttribute(data,n));
  geo.setIndex(item.idx);parts.push({geo,src:item.src,key})
 }
 return {parts,lights,boat}
}
