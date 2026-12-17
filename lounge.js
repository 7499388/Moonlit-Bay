import {cloth} from './lodge-craft.js?v=59';
import {tailoring} from './winter-linen.js?v=59';
import * as THREE from 'three';

function dressRug(surface){
  const geometry=surface.geometry;
  surface.updateWorldMatrix(true,false);
  const {min,max}=new THREE.Box3().setFromObject(surface,true);
  const position=geometry.attributes.position;
  const uv=new Float32Array(position.count*2);
  const world=new THREE.Vector3();
  for(let i=0;i<position.count;i++){
    world.fromBufferAttribute(position,i).applyMatrix4(surface.matrixWorld);
    uv[i*2]=(world.x-min.x)/(max.x-min.x);
    uv[i*2+1]=(world.z-min.z)/(max.z-min.z);
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  surface.material=new THREE.MeshStandardMaterial({color:0xb8aa9a,map:cloth('tabriz',false),roughness:.98});
}

function addContactShadow(scene,object){
  const box=new THREE.Box3().setFromObject(object);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const context=canvas.getContext('2d');
  const falloff=context.createRadialGradient(32,32,5,32,32,30);
  falloff.addColorStop(0,'rgba(16,8,5,.64)');
  falloff.addColorStop(.53,'rgba(16,8,5,.40)');
  falloff.addColorStop(1,'rgba(16,8,5,0)');
  context.fillStyle=falloff;
  context.fillRect(0,0,64,64);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(box.max.x-box.min.x+.50,box.max.z-box.min.z+.42),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,toneMapped:false}));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set((box.min.x+box.max.x)/2,.003,(box.min.z+box.max.z)/2);
  scene.add(shadow);
}

export function makeLounge(scene,model,{lampOn=false,contactShadow=true}={}){
  const nodes=new Map();
  model.traverse(object=>{
    const name=object.userData.name;
    if(name)nodes.set(name,object);
  });
  const lamp=nodes.get('Lounge | floor lamp');
  const sofa=nodes.get('Lounge | sofa');
  const bulb=nodes.get('Lamp | bulb');
  const shade=nodes.get('Lamp | pleated linen shade');
  dressRug(nodes.get('Rug | woven surface'));
  if(contactShadow)addContactShadow(scene,sofa);
  lamp.userData.lampAction=true;
  sofa.userData.sofaAction=true;

  tailoring(sofa);
  const fabrics=[];
  shade.traverse(part=>{
    if(!part.isMesh||!part.material.name.includes('linen'))return;
    part.material=part.material.clone();
    part.material.emissive.setHex(0xf09c49);
    part.material.emissiveIntensity=0;
    fabrics.push(part.material);
  });
  bulb.material=bulb.material.clone();
  bulb.material.emissive.setHex(0xffa951);
  bulb.material.emissiveIntensity=0;
  const warmLight=new THREE.PointLight(0xffba7c,0,3.5,2);
  bulb.getWorldPosition(warmLight.position);
  warmLight.position.y-=.18;
  const readingLight=new THREE.SpotLight(0xffc896,0,3.4,.68,.94,2);
  readingLight.position.copy(warmLight.position);
  readingLight.position.y-=.04;
  sofa.getWorldPosition(readingLight.target.position);
  readingLight.target.position.x+=.28;
  readingLight.target.position.y+=.55;
  scene.add(warmLight,readingLight,readingLight.target);
  let on=lampOn,level=Number(lampOn);
  return {
    lamp,
    sofa,
    blockers:[sofa,lamp],
    toggle(){
      on=!on;
      return on;
    },
    update(dt){
      const target=on?1:0;
      level=THREE.MathUtils.lerp(level,target,1-Math.exp(-dt*10));
      if(Math.abs(level-target)<.001)level=target;
      warmLight.intensity=level*2.55;
      readingLight.intensity=level*8.6;
      bulb.material.emissiveIntensity=level*2.3;
      for(const material of fabrics)material.emissiveIntensity=level*.49;
    },
  };
}
