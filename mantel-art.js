import * as THREE from 'three';

const shade=new THREE.Color(0xeada_c4);

function applyCanvasUV(geometry){
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const position=geometry.getAttribute('position');
  const uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    uv[i*2]=(position.getX(i)-min.x)/(max.x-min.x);
    uv[i*2+1]=(position.getY(i)-min.y)/(max.y-min.y);
  }
  geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
}

export function makeMantelArt(room){
  const nodes=new Map();
  room.traverse(node=>{
    const name=node.userData.name;
    if(name?.startsWith('Painting | ')||name?.startsWith('Clock | '))nodes.set(name,node);
  });
  const canvas=nodes.get('Painting | canvas');
  const picks=[canvas,nodes.get('Painting | carved frame'),nodes.get('Painting | brass dots')]
    .filter(Boolean);
  for(const target of picks)target.userData.paintingAction=true;
  const hour=nodes.get('Clock | hour pivot');
  const minute=nodes.get('Clock | minute pivot');
  const second=nodes.get('Clock | second pivot');
  const ready=canvas?loadPaintings(canvas):Promise.resolve(null);
  let paintings=null;
  ready.then(result=>{paintings=result;});
  let previousSecond=-1;
  let morning=false;

  return {
    picks,
    ready,
    toggle(){
      if(!paintings)return null;
      morning=!morning;
      return morning;
    },
    update(dt){
      if(paintings){
        const opacity=paintings.opacity;
        const target=morning?1:0;
        const fade=THREE.MathUtils.lerp(opacity,target,1-Math.exp(-dt*7.4));
        paintings.opacity=Math.abs(target-fade)<.004?target:fade;
      }
      const tick=Math.floor(Date.now()/1000);
      if(tick===previousSecond)return;
      previousSecond=tick;
      const date=new Date(tick*1000);
      const seconds=date.getSeconds();
      const minutes=date.getMinutes()+seconds/60;
      if(hour)hour.rotation.z=-Math.PI/6*(date.getHours()%12+minutes/60);
      if(minute)minute.rotation.z=-Math.PI/30*minutes;
      if(second)second.rotation.z=-Math.PI/30*seconds;
    },
  };
}

async function loadPaintings(canvas){
  try{
    const loader=new THREE.TextureLoader();
    const loadTexture=async filename=>{
      const texture=await loader.loadAsync(new URL(filename,import.meta.url).href);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.anisotropy=4;
      return texture;
    };
    const [night,morning]=await Promise.all([
      loadTexture('winter-nocturne.jpg'),
      loadTexture('winter-morning.jpg'),
    ]);
    applyCanvasUV(canvas.geometry);
    canvas.material=new THREE.MeshBasicMaterial({map:night,color:shade,toneMapped:false});
    const front=new THREE.MeshBasicMaterial({map:morning,color:shade,toneMapped:false,
      transparent:true,opacity:0,depthWrite:false});
    const overlay=new THREE.Mesh(canvas.geometry,front);
    overlay.position.z=.001;
    overlay.raycast=()=>{};
    canvas.add(overlay);
    return front;
  }catch(error){
    console.warn('Winter painting textures could not be loaded',error);
    return null;
  }
}
