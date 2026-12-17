import * as T from 'three';
const {sin,cos,PI,min,max,exp,hypot}=Math,TAU=2*PI;
export const berth={x:-3.2,z:21.28,gate:3.06,deck:.79};
const rgb=hex=>[(hex>>16)/255,(hex>>8&255)/255,(hex&255)/255];
const scale=(c,k)=>c.map(v=>v*k);
const clamp=x=>min(1,max(0,x));
const blend=(a,b,t)=>a+(b-a)*t;
const width=z=>z<0?1.3*(1-(-z/4.25)**2.16):1.3-.42*(z/4.25)**2;
const sheer=z=>.008*z*z+.062*max(0,-z-3)**2;
const xyz=(side,z,dy=0)=>[side*width(z),sheer(z)+dy,z];

// Boat axes: +x starboard, +z astern. All hardware shares the hull's rigid pose.
export function cutter(){
 const coords=[],colors=[],idx=[],sails=[],cube=new T.BoxGeometry(),rod=new Map();
 function point(p,c){coords.push(...p);colors.push(...c);return coords.length/3-1}
 function face(a,b,c,d,color){
  const col=typeof color==='number'?rgb(color):color;
  const k=point(a,col);point(b,col);point(c,col);point(d,col);
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 function solid(g,m,color,lit=false){
  const k=coords.length/3,vec=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(m);
  const c=rgb(color),a=g.attributes;
  for(let j=0;j<a.position.count;j++){
   vec.fromBufferAttribute(a.position,j).applyMatrix4(m);
   n.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize();
   const f=.55+.21*n.y+.34*max(0,.53*n.x+.51*n.y+.67*n.z);
   point([vec.x,vec.y,vec.z],lit?c:[c[0]*f,c[1]*(f+.018),c[2]*(f+.106)])
  }
  for(const i of g.index.array)idx.push(k+i)
 }
 function block(x,y,z,w,h,d,col,lit=false){solid(cube,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),col,lit)}
 function tube(a,b,r,c,sides=7,lit=false){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),len=d.length();
  if(len<.00001)return;
  if(!rod.has(sides))rod.set(sides,new T.CylinderGeometry(1,1,1,sides));
  const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
  solid(rod.get(sides),m.scale(new T.Vector3(r,len,r)).setPosition(A.lerp(B,.5)),c,lit)
 }
 const post=(x,z,y,h,r,col,n,lit)=>tube([x,y,z],[x,y+h,z],r,col,n,lit);
 function wire(a,b,sag,r,col,N=6){
  for(let i=1,p=a;i<=N;i++){
   const t=i/N,q=a.map((x,k)=>blend(x,b[k],t));q[1]-=4*t*(1-t)*sag;
   tube(p,q,r,col,5);p=q
  }
 }
 const brass=0xf1b966,oak=0x864325,black=0x252332,cream=0xffebba;
 // Carvel planking, painted boot stripe, bronze rubbing strake.
 const profile=[[-1.35,.22],[-.82,.77],[-.64,.90],[-.58,.92],[-.07,.996],[.06,1],[.109,1],[.247,1]];
 for(let s of [-1,1]){
  for(let i=0;i<40;i++){
   const z=-4.25+8.5*i/40,q=z+8.5/40;
   for(let j=0;j<profile.length-1;j++){
    const at=(t,i)=>xyz(s*profile[i][1],t,s>0&&z>=2.4&&z<3.5&&i===7?.138:profile[i][0]);
    const col=rgb([0x122338,0x284159,0xebbd73,0x144262,0x205170,0xf9d89b,0x6d3021][j]);
    face(at(z,j),at(q,j),at(q,j+1),at(z,j+1),scale(col,.72+.22*cos(z*.96)+.15*s+.06*j))
   }
   const gate=s>0&&z>=2.4&&z<3.5;
   const top=gate?.138:.244,inner=.961*s;
   face(xyz(inner,z,-.018),xyz(inner,q,-.018),xyz(inner,q,top),xyz(inner,z,top),0x63352e);
   face(xyz(s,z,top),xyz(s,q,top),xyz(inner,q,top),xyz(inner,z,top),0xb56c36);
   if(gate)continue;
   tube(xyz(s,z,.238),xyz(s,q,.238),.042,oak);
   tube(xyz(s,z,.27),xyz(s,q,.27),.012,brass,5,true);
   tube(xyz(s,z,.735),xyz(s,q,.735),.023,brass);
   tube(xyz(s,z,.489),xyz(s,q,.489),.009,0xcdd6e3,5)
  }
  for(let i=0;i<=8;i++){
   const z=-4.25+8.5*i/8;
   if(s>0&&z>2.4&&z<3.5)continue;
   tube(xyz(s,z,.244),xyz(s,z,.74),.022,0x88765a);
   tube(xyz(s,z,.729),xyz(s,z,.77),.033,brass)
  }
  if(s>0)for(const z of [2.55,3.6125]){
   tube(xyz(1,z,.138),xyz(1,z,.757),.029,brass,10);
   for(const h of [.22,.482,.735])post(width(z),z,sheer(z)+h-.026,.052,.041,0x9c6937,10);
   post(width(z),z,sheer(z)+.747,.025,.037,cream,10);
  }
 }
 // Rope-bound fenders hang outside the starboard rail.
 for(const z of [-1.24,.98]){
  const x=width(z)+.097;
  tube(xyz(1,z,.72),[x,.145,z],.012,cream);
  post(x,z,-.48,.595,.095,0xdccdb1,10);
  for(const h of [-.5,.052])post(x,z,h,.067,.098,0x234058,10)
 }
 // Transom, taffrail and aft seat. Keep a clear gate to the landing.
 for(const [a,b,c] of [[-1.25,-.55,0x12293a],[-.55,-.06,0x164263],[-.06,.1,0xe0b06a],[.1,.27,oak]]){
  face(xyz(-1,4.25,a),xyz(1,4.25,a),xyz(1,4.25,b),xyz(-1,4.25,b),c)
 }
 for(const y of [.245,.489,.735])tube(xyz(-1,4.25,y),xyz(1,4.25,y),y>.25? .021:.042,y>.25?brass:oak);
 block(0,.268,3.97,1.72,.32,.44,0x51302b);
 for(let i=0;i<5;i++)block(0,.445,3.78+.083*i,1.76,.042,.079,i%2?0xad6439:0x955433);
 block(-.908,.235,2.78,.346,.313,1.45,0x42232a);
 block(-.908,.405,2.78,.38,.068,1.45,0xab6949);
 for(const z of [1.69,3.68])for(const s of [-1,1]){
  const x=s*(width(z)-.184),y=sheer(z);
  for(let [h,r,col] of [[0,.096,black],[.045,.067,brass],[.09,.063,0x3b3a4d],[.135,.084,brass]])post(x,z,y+h,.05,r,col,12)
 }
 // Deck boards with caulking, staggered butts, fastenings and lantern light.
 const N=24;
 for(let i=0;i<N;i++){
  let a=2*i/N-1,b=a+2/N-.004,stain=.92+.105*sin(i*7.17);
  for(let j=0;j<32;j++){
   let z=-4.25+j*8.5/32,q=z+8.5/32,x=width(z)*a;
   const glow=.69*exp(-((x-.76)**2+(z+1.44)**2)*1.8)+.73*exp(-((x+.75)**2+(z-3.7)**2)*1.2);
   const f=stain*(.75+.19*cos(z*2+i*.04))+.97*glow;
   const p=xyz(a,z),u=xyz(a,q);
   face(p,u,xyz(b,q),xyz(b,z),[.478*f,.30*f+.017,.202*f+.067]);
   face(xyz(b,z),xyz(b,q),xyz(b+.0041,q),xyz(b+.0041,z),0x211725);
   if((j+i*3)%8===2){
    face(p,xyz(b,z,.002),xyz(b,z+.009,.002),xyz(a,z+.009,.002),0x362025);
    block(x+.017,sheer(z)+.002,z+.026,.009,.005,.009,brass)
   }
  }
 }
 // Mast, shrouds, curved panels and stitched leeches.
 const mast=-.86,peak=9.71;
 post(0,mast,0,peak,.082,0xba6c32,14);
 for(const y of [.08,.22,.9,1.36,1.41,2.02,3.74,6.75,9.56])post(0,mast,y,.047,.097,y===.9?black:brass,12);
 post(0,mast,peak,.125,.059,cream,8,true);
 tube([-.91,5.65,mast],[.91,5.65,mast],.038,oak);
 wire([0,9.49,mast],[0,.56,-4.25],.012,.013,cream);
 for(let s of [-1,1]){
  wire([s*.029,9.5,mast],[s*.9,5.65,mast],.012,.011,cream);
  wire([s*.9,5.65,mast],xyz(.96*s,-.18,.27),.02,.012,brass);
  wire([s*.029,7.36,mast],xyz(.96*s,-1.86,.27),.027,.01,0xc4c9d8);
  wire([s*.081,6.7,mast],[s*.11,.24,mast],.012,.009,brass);
  wire([s*.012,9.62,mast],xyz(.98*s,4.25,.26),.051,.012,0xc8b899)
 }
 tube([0,1.95,mast],[-1.04,2.06,2.96],.054,0xa06942,9);
 wire([-1.04,2.06,2.96],[-.81,.42,3.53],.073,.019,0xe9bf86);
 wire([-1.33,1.12,-.38],[-1.13,.28,1.15],.048,.016,brass);
 for(let sail=0;sail<2;sail++){
  const nu=18,nv=20,k=coords.length/3;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   const u=i/nu,v=j/nv,arch=sin(PI*u)*(1-v),height=sail?2+.11*u:1.12+.25*u;
   const flat=[sail?-1.04*u:-1.33*(1-u),height,sail?blend(mast+.024,2.96,u):blend(-.38,-4.23,u)];
   const x=flat[0]*(1-v),y=blend(height,sail?9.45:7.35,v),z=blend(flat[2],mast,v);
   const r=.68+.14*sin(4*u+.48)+.075*cos(5*u+v)+.062*cos(12*u+v)-.06*v;
   const border=i===0||i===nu||j===0;
   const col=border?[1,.81,.52]:[r+.22*(1-v),r+.097*(1-v),r+.08*v];
   point([x-.45*arch,y,z],col);
   sails.push([coords.length-3,x,y,z,arch,sail,v]);
   if(i&&j){const n=k+j*(nu+1)+i;idx.push(n,n-1,n-nu-2,n,n-nu-2,n-nu-1)}
  }
 }
 // Laminated helm, turned spokes and brass bolts.
 const hub=[.48,.724,1.01];
 const wheel=(a,r,d=0)=>[hub[0]+r*cos(a+.13),hub[1]+r*sin(a+.13),hub[2]+d];
 post(.48,.86,0,.74,.075,0x75442e,10);
 tube(wheel(0,0,-.23),wheel(0,0,.068),.126,0x462727,20);
 tube(wheel(0,0,.068),wheel(0,0,.084),.097,brass,20);
 tube(wheel(0,0,.084),wheel(0,0,.09),.064,black,20);
 for(let i=0;i<10;i++){
  const a=i*TAU/10;
  for(const [r,p,d,c] of [[.104,.517,.021,oak],[.18,.21,.029,brass],[.437,.503,.029,0xa55c2e],[.5,.52,.031,brass]])
   tube(wheel(a,r),wheel(a,p),d,c);
  tube(wheel(a,.079,.082),wheel(a,.079,.09),.009,cream);
 }
 for(let i=0;i<52;i++){
  const a=i*TAU/52,b=a+TAU/52;
  for(const [r,d,c,z] of [[.405,.038,0x83421d,0],[.42,.006,brass,.033],[.388,.005,brass,.033]])
   tube(wheel(a,r,z),wheel(b,r,z),d,c,8)
 }
 block(-.56,.112,.87,.76,.19,.98,0x4c2925);
 block(-.56,.223,.87,.81,.05,1.03,0xbd7c4c);
 block(-.56,.255,.87,.715,.031,.93,0x173044);
 for(let i=-2;i<=2;i++)block(-.56,.28,.87+i*.174,.73,.032,.034,brass);
 const lamps=[[-.75,.55,3.63],[.81,.43,-1.48],[-.31,.25,-.12]];
 for(const [x,y,z] of lamps){
  post(x,z,sheer(z),y-.11,.078,oak);
  post(x,z,y-.14,.29,.105,0xffe7a1,10,true);
  for(const d of [-.159,.149])post(x,z,y+d,.043,.132,0x935022,10);
  post(x,z,y+.196,.063,.066,brass);
  for(let i=0;i<5;i++)post(x+.102*cos(i*TAU/5),z+.102*sin(i*TAU/5),y-.125,.29,.009,0x563126)
 }
 // Sliding starboard gate. The carriage runs inboard, forward along the rail.
 // Fixed brass sockets meet the stanchions on either side of the boarding step.
 const front=2.55,aft=3.6125;
 for(const z of [front,aft]){
  for(const y of [.488,.735])tube(xyz(1,z,y),[width(z)-.081,sheer(z)+y,z],.022,brass,9);
 }
 const sliding=coords.length;
 const rail=(z,h)=>[width(z)-.079,sheer(z)+h,z];
 for(const z of [front,aft]){
  tube(rail(z,.243),rail(z,.744),.022,brass,10);
  for(const h of [.245,.489,.735])post(width(z)-.079,z,sheer(z)+h-.024,.048,.035,brass,10);
 }
 for(const [h,r,c] of [[.247,.021,brass],[.489,.012,0xd7e3ed],[.735,.026,brass],[.761,.011,0xffdb91]]){
  tube(rail(front,h),rail(aft,h),r,c,10)
 }
 // Leather grip with bronze ferrules and a thumb latch at the trailing end.
 for(const [a,b,r,col] of [[2.867,3.29,.032,0x793c25],[2.846,2.878,.035,brass],[3.282,3.314,.035,brass]]){
  const grip=z=>[blend(width(front),width(aft),(z-front)/(aft-front))-.079,blend(sheer(front),sheer(aft),(z-front)/(aft-front))+.735,z];
  tube(grip(a),grip(b),r,col,12);
 }
 block(width(aft)-.076,sheer(aft)+.728,aft-.032,.082,.082,.116,0x794728);
 block(width(aft)-.119,sheer(aft)+.748,aft-.077,.025,.024,.162,brass);
 const fixed=coords.length;
 // The step folds flat inboard. Its outboard end rests on the pier.
 const gate=berth.gate;
 for(let j=0;j<8;j++)block(.84+.127*j,.274,gate,.123,.074,.84,0xbc7e4f);
 for(const dz of [-.397,.397])block(1.28,.319,gate+dz,1.025,.024,.029,0xffd58c);
 const lines=coords.length;
 for(const [z,d] of [[-2.98,17.45],[3.62,25.85]])
  wire(xyz(.99,z,.25),[1.59,.83,d-berth.z],.135,.024,0xd8ad75,9);
 const base=new Float32Array(coords),pos=base.slice(),geo=new T.BufferGeometry();
 const attr=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',attr);
 geo.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(coords.length/3*2),2));geo.setIndex(idx);
 const part={geo,key:'cutter',dynamic:true};
 let frame;
 function update(pose){
  const {x,z,a,y,pitch,roll,step,reef,t,wind}=pose;
  const c=cos(a),s=sin(a),cp=cos(pitch),sp=sin(pitch),cr=cos(roll),sr=sin(roll);
  const m0=c*cr-s*sp*sr,m1=cp*sr,m2=s*cr+c*sp*sr;
  const m3=-c*sr-s*sp*cr,m4=cp*cr,m5=-s*sr+c*sp*cr;
  const m6=-s*cp,m7=-sp,m8=c*cp;
  const Y=berth.deck+y;
  frame=(X,H,Z)=>[x+X*m0+H*m3+Z*m6,Y+X*m1+H*m4+Z*m7,z+X*m2+H*m5+Z*m8];
  // Foresail rolls onto its stay, main gathers in folds along the boom.
  for(const [i,X,H,Z,q,main,v] of sails){
   const belly=q*(.34+.133*wind+.033*sin(2.3*t+v*9)+.018*sin(t*5+Z*6));
   base[i]=main?X-belly*(1-reef):blend(X-belly,0,reef);
   base[i+1]=main?blend(H,2.056-X*.1+.035*sin(v*54)+v*.15,reef):H;
   base[i+2]=main?Z:blend(Z,blend(-4.23,mast,clamp((H-1.37)/5.98)),reef)
  }
  const theta=PI*(1-step),ct=cos(theta),st=sin(theta);
   const slide=1.145*(pose.gateOpen??step);
   const tieAmount=pose.tied??clamp((step-.1)/.7);
  for(let i=0;i<pos.length;i+=3){
   let X=base[i],H=base[i+1],Z=base[i+2];
   if(i>=sliding&&i<fixed){
    // Follow the hull curvature without shearing the tubular cross section.
    const k=clamp((Z-front)/(aft-front));
    X+=blend(width(front-slide)-width(front),width(aft-slide)-width(aft),k);
    H+=blend(sheer(front-slide)-sheer(front),sheer(aft-slide)-sheer(aft),k);
    Z-=slide;
   }else if(i>=fixed&&i<lines){
    const d=X-.78,dh=H-.274;
    X=.78+d*ct-dh*st;H=.163+.111*step+d*st+dh*ct
   }
   const tie=i>=lines;
   pos[i]=x+X*m0+H*m3+Z*m6;
   pos[i+1]=max(-.009,Y+X*m1+H*m4+Z*m7);
   pos[i+2]=z+X*m2+H*m5+Z*m8;
   if(tie){
    const u=tieAmount,k=clamp((X-(Z<0?.81:.98))/(Z<0?.78:.61));
    const stretch=u*u*(3-2*u);
    pos[i]=blend(x+(Z<0?.81:.98),pos[i]+(berth.x-x)*k,stretch);
    pos[i+1]=blend(Y+.32,pos[i+1]-(y+X*m1+Z*m7)*k,stretch);
    pos[i+2]=blend(z+(Z<0?-2.98:3.62),pos[i+2]+(berth.z-z)*k,stretch)
   }
  }
  attr.needsUpdate=true;
  if(!geo.boundingSphere)geo.boundingSphere=new T.Sphere();
  geo.boundingSphere.center.set(x,5,z);geo.boundingSphere.radius=8.4
 }
 update({...berth,a:0,y:0,pitch:0,roll:0,step:1,reef:1,t:0,wind:0});
 return {part,update,at:(...p)=>frame(...p),lamps}
}
