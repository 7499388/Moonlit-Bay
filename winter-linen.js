import * as T from 'three';
import {cloth} from './lodge-craft.js?v=59';
const {sin,cos,exp,abs,pow}=Math;
function woven(color,plaid=false){
 const map=cloth(plaid?'highland':'flax');
 return new T.MeshStandardMaterial({map,color,roughness:.94,side:T.DoubleSide,vertexColors:true});
}
function fabric(parent,name,material,w,h,shape,repeatX,repeatY){
 const positions=[],uv=[],colors=[],index=[];
 for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
   const a=x/w,b=y/h,[u,v,z,c=1]=shape(a,b);
   positions.push(u,v,z);uv.push(a*repeatX,b*repeatY);colors.push(c,c,c);
   if(x<w&&y<h){
     const i=y*(w+1)+x;
     index.push(i,i+w+1,i+1,i+1,i+w+1,i+w+2);
   }
 }
 const g=new T.BufferGeometry();
 for(const [attr,arr,dim] of [['position',positions,3],['uv',uv,2],['color',colors,3]])g.setAttribute(attr,new T.Float32BufferAttribute(arr,dim));
 g.setIndex(index);g.computeVertexNormals();
 const mesh=new T.Mesh(g,material);
 mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
}
function piping(group,points,color,width){
 const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),72,width,5,true);
 group.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.8})));
}
function pillow(parent,x,y,z,w,h,d,mat,theta,tilt,angle,thread){
 const group=new T.Group();group.position.set(x,y,z);parent.add(group);group.rotation.set(tilt,theta,angle,'YXZ');
 const seam=[];
 const shape=(u,v,s)=>{
   const a=2*u-1,b=2*v-1,c=Math.max(0,(1-a*a)*(1-b*b)),e=Math.min(u,1-u,v,1-v);
   const wrinkle=.021*(sin(a*23+b*6)+.49*sin(b*31-a*7))*exp(-e*10);
   const q=.5*d*pow(c,.46)*(1+wrinkle*12-.12*exp(-6*c));
   return [a*w*.5*(1-.14*b*b)+.006*sin(b*7)+.002*cos(b*24),b*h*.5*(1-.12*a*a)+.007*cos(4*a)+.002*sin(19*a),
           s*(q+.002)+.019*b*b+.009*sin(5*a+1)*b,.63+.37*pow(c,.38)+wrinkle*4];
 };
 for(let s of [-1,1])fabric(group,'Down cushion',mat,32,26,(u,v)=>shape(u,s>0?1-v:v,s),1.5,1.46);
 for(let i=0;i<64;i++){
   let a=(i%16)/16;
   const [u,v]=[[a,0],[1,a],[1-a,1],[0,1-a]][i>>4];
   seam.push(new T.Vector3(...shape(u,v,0).slice(0,3)));
 }
 piping(group,seam,thread,.0042);
}
function tuft(x,z){
 const sx=abs(sin(x*Math.PI*7)),sz=abs(sin(z*Math.PI*7));
 return Math.pow(sx*sz,.41);
}
export function bedding(bed){
 const white=woven(0xffecd1),glen=woven(0x427263),berry=woven(0xffffff,true);
 pillow(bed,-.018,.618,.591,1.07,.46,.221,white,0,1.29,.017,0xe9d7b7);
 pillow(bed,.116,.666,.452,.57,.308,.162,berry,.09,.57,.074,0xd5ac77);
 const drape=(a,b)=>{
   const x=a-.5,edge=Math.max(0,(abs(x)-.405)/.095),foot=Math.max(0,(.055-b)/.055);
   const drop=Math.max(edge,foot);
   const crease=.015*sin(35*b+4*a)+.007*cos(71*b-4*a);
   const puff=tuft(a,b);
   return [1.5*x-Math.sign(x)*.103*edge*edge+crease*edge,
           .564+.041*puff+.012*sin(17*a+b*6)+.005*sin(42*a+2*b)-.246*drop**1.32,
           -.994+b*1.339+.017*foot*foot+.011*sin(a*12.6)+.006*cos(a*17.5),
           (.55+.45*puff)*(1-.27*drop)];
 };
 fabric(bed,'Pine green channel quilt',glen,84,77,drape,4.2,4.2);
 fabric(bed,'Folded linen',white,56,10,(a,b)=>{
   const p=drape(a,.87+b*.128);
   p[1]=.626+.011*sin(a*18)+.013*sin(b*Math.PI)-.232*Math.max(0,(abs(a-.5)-.405)/.095)**1.3;
   p[3]=.79+.21*Math.sin(b*Math.PI);return p;
 },3,.4);
 fabric(bed,'Tartan at foot',berry,64,20,(a,b)=>{
   const t=abs(2*a-1),bend=Math.max(0,(t-.76)/.24);
   return [(a-.5)*1.62-Math.sign(a-.5)*.139*bend**1.5,
      .641+.014*Math.sin(b*12+a*7)+.009*sin(43*a+3*b)+.008*sin(28*b)-.308*bend**1.42,
      -.806+b*.42+.034*sin(6*a+b*1.8),.90+.1*sin(9*b+1)];
 },4.5,1.12);
}
export function tailoring(sofa){
 const needle=woven(0x36594c),red=woven(0xffffee,true),cream=woven(0xffdeaf);
 sofa.traverse(n=>{
   if(!n.isMesh)return;
   const name=n.material.name||'';
   if(/woven plaid|linen cushion|herringbone cushion|linen contrast/.test(name))n.visible=false;
   if(!/leather|hand-rolled welt/.test(name))return;
   const geo=n.geometry=n.geometry.clone(),p=geo.attributes.position,uv=[];
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
     uv.push((x+.32*z)*1.94,(y-.82*z)*2.14);
   }
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   const m=n.material=n.material.clone();
   m.map=cloth('flax');m.bumpMap=m.map;m.bumpScale=.022;
   m.color.setHex(name.includes('welt')?0x56291c:name.includes('cognac')?0x98482e:0x803a23);
   m.roughness=.58;
 });
 const surface=new T.CatmullRomCurve3([
   [-.195,.626],[-.102,.602],[.014,.594],[.220,.594],[.35,.587],
   [.407,.57],[.45,.524],[.476,.425],[.521,.375],[.544,.267],[.562,.154]
 ].map(([z,y])=>new T.Vector3(0,y,z)));
 const throwAt=(u,v)=>{
   const p=surface.getPointAt(v);
   const swing=.011*sin(24*u+3*v)+.009*sin(42*u-v)+.005*sin(65*u);
   const drop=T.MathUtils.smoothstep(v,.49,.69);
   const x=.47+(u-.5)*.563+.033*sin(4*v)-.036*v;
   const level=p.y+swing*(1-drop)+.006*cos(10*v+3*u)+.022*sin(9*u)*drop;
   return [x,level,p.z+.022*cos(7*u+1)+swing*drop,.86+swing*4];
 };
 fabric(sofa,'Fringed tartan',red,56,44,throwAt,1.76,3.32);
 const fringe=new T.InstancedMesh(new T.CylinderGeometry(.0023,.0035,1,5,1,true),new T.MeshStandardMaterial({color:0xf2d19c,roughness:.89}),80);
 const thread=new T.Object3D();
 for(let i=0;i<80;i++){
   const [x,y,z]=throwAt(i/79,1);
   const len=.045+.013*sin(i*3.8)+.005*cos(i*3);
   thread.position.set(x,y-len*.49,z);thread.rotation.set(-.075+.15*sin(i*1.9),0,.11*sin(i));
   thread.scale.y=len;thread.updateMatrix();fringe.setMatrixAt(i,thread.matrix);
 }
 sofa.add(fringe);
 pillow(sofa,-.564,.82,-.118,.506,.54,.192,needle,.17,-.23,-.135,0xc79956);
 pillow(sofa,-.417,.715,.056,.465,.342,.202,cream,.12,-.38,.13,0xd0a276);
 pillow(sofa,.576,.803,-.076,.417,.49,.20,red,-.195,-.32,.193,0xb78353);
}
