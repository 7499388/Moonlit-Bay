import * as T from 'three';
import {mergeGeometries} from './utils/BufferGeometryUtils.js';
import {cloth,evergreen,haze,woodUV} from './lodge-craft.js?v=59';

// Preserve every source transform, including the different bauble sizes.
function batchTrim(model){
 const groups=new Map();
 model.traverseVisible(o=>{
  if(!o.isMesh||!/^((Tree \| (ornament |bauble (cap|hanger)))|Window \| arch frame)/.test(o.userData.name||''))return;
  if(!groups.has(o.material))groups.set(o.material,[]);
  groups.get(o.material).push(o);
 });
 const inv=model.matrixWorld.clone().invert();
 for(const [material,parts] of groups){
  if(parts.length<2)continue;
  const source=parts.map(o=>{
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   for(const key of Object.keys(g.attributes))if(key!=='position'&&key!=='normal')g.deleteAttribute(key);
   return g.applyMatrix4(inv.clone().multiply(o.matrixWorld));
  });
  const geometry=mergeGeometries(source);
  for(const g of source)g.dispose();
  if(!geometry)continue;
  const group=new T.Mesh(geometry,material);
  group.name='Fixed trim | '+material.name;
  model.add(group);
  parts.forEach(o=>o.visible=false);
 }
}
function projectedGrain(o,map,scale,bump,shade){
 const geometry=o.geometry=o.geometry.clone(),p=geometry.attributes.position;
 const q=new T.Vector3(),uv=[];
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
  uv.push((q.x+.38*q.z-.084*q.y)*scale,(q.y-q.z*.76)*scale*1.63);
 }
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=o.material=o.material.clone();
 m.map=map;m.bumpMap=map;m.bumpScale=bump;m.color.multiplyScalar(shade);
 o.receiveShadow=true;
}
function mantel(scene){
 const brass=new T.MeshStandardMaterial({color:0xcb944b,metalness:.41,roughness:.38});
 const timber=new T.MeshStandardMaterial({color:0x74482d,map:cloth('old-oak'),roughness:.55});
 function strip(x,y,z,w,h,d,mat){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
  o.position.set(x,y,z);if(mat===timber)woodUV(o,x,y,z);scene.add(o);return o;
 }
 strip(0,1.778,-2.95,2.87,.017,.027,brass);
 strip(0,1.627,-3.08,2.65,.072,.125,timber);
 const positions=[];
 for(const side of [-1,1]){
  const x=1.20*side;
  strip(x,1.477,-3.058,.147,.285,.141,timber);
  strip(x,1.322,-3.048,.166,.053,.175,timber);
  strip(x,1.36,-2.977,.138,.015,.032,brass);
  strip(x,1.528,-2.96,.174,.094,.095,timber);
  strip(x,1.596,-2.977,.205,.032,.179,timber);
  positions.push([x,1.903,-2.93,.36]);
 }
 const curve=u=>[-1.345+u*2.69,1.804-.087*Math.sin(u*4*Math.PI)**2,-2.979];
 evergreen(scene,curve,72,.217);
 const mesh=new T.InstancedMesh(new T.SphereGeometry(.012,8,6),new T.MeshBasicMaterial({color:new T.Color(3,1.9,.65)}),25);
 for(let i=0;i<25;i++){
  const [x,y,z]=curve(i/24);mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y,z+.095));
  positions.push([x,y,z+.097,.207]);
 }
 scene.add(mesh);haze(scene,positions,0xffab50,.44);
 const knob=new T.InstancedMesh(new T.SphereGeometry(.024,12,8),brass,2);
 for(let i=0;i<2;i++){
  const x=1.87+(i-.5)*1.03;
  strip(x,.636,.869,1.01,.117,.073,timber);
  for(let s of [-1,1])strip(x,.637+s*.042,.908,.962,.006,.011,brass);
  knob.setMatrixAt(i,new T.Matrix4().makeTranslation(x,.635,.929));
 }
 scene.add(knob);
 strip(1.87,.721,.938,2.566,.008,.009,brass);
}
function trimTree(scene){
 const pine=new T.Group();
 pine.position.set(-3.45,0,-2.1);
 const material=new T.MeshStandardMaterial({color:0xe5ac46,roughness:.25,metalness:.41});
 const bead=new T.InstancedMesh(new T.SphereGeometry(1,7,5),material,372);
 const wire=[];
 for(let i=0;i<372;i++){
  const f=i/372,angle=f*Math.PI*7.4+.87;
  const y=.52+f*2.43-.16*Math.sin(angle*2.5)**2;
  const radius=1.154*(1-y/3.49)+.042*Math.cos(angle*4.9);
  const x=radius*Math.cos(angle),z=radius*Math.sin(angle),r=i%5?.012:.021;
  bead.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r).setPosition(x,y,z));
  wire.push(new T.Vector3(x,y,z));
 }
 pine.add(bead,new T.Line(new T.BufferGeometry().setFromPoints(wire),new T.LineBasicMaterial({color:0xbd8334})));
 const ribbon=new T.MeshStandardMaterial({color:0xb91a2f,roughness:.62});
 for(const [y,a] of [[2.7,1.53],[2.14,2.13],[1.61,.89],[1.24,1.74],[.87,2.46]]){
  const r=1.15*(1-y/3.47),bow=new T.Group();
  bow.position.set(r*Math.cos(a),y,r*Math.sin(a));bow.rotation.y=Math.PI/2-a;
  for(const s of [-1,1]){
   const loop=new T.Mesh(new T.TorusGeometry(.061,.022,6,16),ribbon);
   loop.position.set(.077*s,.012,0);loop.scale.set(1.23,.63,1);loop.rotation.z=.44*s;
   const tail=new T.Mesh(new T.BoxGeometry(.035,.134,.012),ribbon);
   tail.position.set(.042*s,-.064,0);tail.rotation.z=.46*s;
   bow.add(loop,tail);
  }
  bow.add(new T.Mesh(new T.SphereGeometry(.035,10,7),material));pine.add(bow);
 }
 scene.add(pine);
}
function keepsakes(scene){
 const loader=new T.TextureLoader();let mount;
 scene.traverse(n=>{if(n.userData.name==='Interior | landscape frame 1')mount=n;});
 for(const [x,y,w,h,name] of [[-2.31,2.04,.704,.478,'gate-wide.webp'],[-1.74,2.58,.344,.298,'winter-morning.jpg']]){
  const map=loader.load('./'+name+'?v=59');map.colorSpace=T.SRGBColorSpace;
  map.repeat.x=.8;map.offset.x=.1;
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.9,emissiveMap:map,emissive:0x625c53}));
  o.position.set(x,y,-3.788);scene.add(o);
  if(mount&&name==='gate-wide.webp')mount.attach(o);
 }
}
export function furnish(scene,model){
 model.updateMatrixWorld(true);
 batchTrim(model);
 const masonry=cloth('clinker'),oak=cloth('old-oak'),linen=cloth('flax');
 model.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  const name=o.material.name||'';
  if(/^Hearth \| bark [0-3]/.test(name)){
   projectedGrain(o,cloth('charred'),1.48,.21,1);
   const m=o.material;
   m.roughness=.94;
   m.color.setHex(0x553d32);
   m.emissiveMap=cloth('cinders');m.emissive.setRGB(1.33,.284,.029);
  }else if(/Hearth \| (fired clay|brown lime|soot-dark|slate cap)/.test(name)){
   projectedGrain(o,masonry,1.62,.135,1.04);o.material.roughness=.91;
  }else if(/Warm walnut|Mantel \| polished|Room furniture \| (polished|waxed|dark cabinet)|Furniture \| (satin oiled|burnished edge|dark apron)/.test(name)){
   projectedGrain(o,oak,.69,.08,1.32);
   if(name.includes('satin oiled'))o.material.color.setHex(0xb37d5e);
   o.material.roughness=.495;
  }else if(/Stocking \| .*velvet|Stocking \| .*knit|Gift \| .*wrapping/.test(name)){
   projectedGrain(o,linen,3.78,.078,1.07);
  }
 });
 mantel(scene);trimTree(scene);keepsakes(scene);
}
