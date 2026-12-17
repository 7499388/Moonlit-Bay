import * as T from 'three';
const cache=new Map();
export function cloth(name,tile=true){
 if(cache.has(name))return cache.get(name);
 const map=new T.TextureLoader().load('./'+name+'.webp?v=59');
 map.colorSpace=T.SRGBColorSpace;
 if(tile)map.wrapS=map.wrapT=T.RepeatWrapping;
 map.anisotropy=2;cache.set(name,map);return map;
}
export function randomSeries(seed){
 return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}
export function woodUV(o,x,y,z){
 const {position:p,uv}=o.geometry.attributes;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i)+p.getZ(i),v=p.getY(i)-p.getZ(i)*.78;
   uv.setXY(i,(x+u+z)*.68,(v+y+z)*1.53);
 }
}
export function haze(scene,points,color,opacity){
 const map=document.createElement('canvas');map.width=map.height=64;
 const ctx=map.getContext('2d'),rad=ctx.createRadialGradient(32,32,0,32,32,32);
 for(const [t,a] of [[0,.93],[.16,.61],[.34,.24],[.73,.04],[1,0]])rad.addColorStop(t,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=rad;ctx.fillRect(0,0,64,64);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(map),color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true});
 const group=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,points.length);
 points.forEach(([x,y,z,w],i)=>group.setMatrixAt(i,new T.Matrix4().makeScale(w,w,1).setPosition(x,y,z)));
 scene.add(group);
}
// Needle fans with individually tilted stems, and berries on the face of the garland.
export function evergreen(scene,curve,count,radius,ring=false){
 const rng=randomSeries(43775),stem=new T.PlaneGeometry(1,1);
 const mat=new T.MeshLambertMaterial({map:cloth('fir-sprig',false),alphaTest:.4,side:T.DoubleSide});
 const group=new T.InstancedMesh(stem,mat,count*4),berries=new T.InstancedMesh(new T.SphereGeometry(.021,8,6),new T.MeshStandardMaterial({color:0xbb1626,roughness:.39}),count);
 for(let i=0;i<count;i++){
   const [x,y,z]=curve(i/count),a=ring?i/count*Math.PI*2:Math.PI/2;
   for(let j=0;j<4;j++){
     const r=(rng()-.5)*radius*.47,s=radius*(.72+.64*rng());
     const u=new T.Object3D();u.position.set(x+r*Math.cos(a),y+r*Math.sin(a),z+rng()*.062);
     u.rotation.set(rng()-.5,rng()-.5,a+1.53+(rng()-.5)*1.84+(j%2)*Math.PI);
     u.scale.set(s,s*.76,1);u.updateMatrix();
     group.setMatrixAt(i*4+j,u.matrix);
   }
   const r=(rng()-.5)*radius*.59;
   berries.setMatrixAt(i,new T.Matrix4().makeTranslation(x+r*Math.cos(a),y+r*Math.sin(a),z+.086));
 }
 scene.add(group,berries);
}
