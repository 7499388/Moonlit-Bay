import * as THREE from 'three';

function loadImage(blob) {
  const src=URL.createObjectURL(blob);
  const img=new Image();
  return new Promise((resolve,reject)=>{
    img.onload=()=>{URL.revokeObjectURL(src);resolve(img);};
    img.onerror=()=>{URL.revokeObjectURL(src);reject(new Error('Unreadable photo'));};
    img.src=src;
  });
}

const mounts={
  wall:{position:[-2.31,2.03,-3.725],rotation:[0,0,0],maxWidth:.81,maxHeight:.64,frame:0xa7824e},
  tree:{position:[-3.23,1.78,-1.19],rotation:[0,-.13,-.06],maxWidth:.392,maxHeight:.431,frame:0xc29a57,top:.2165},
};

function solid(group, width, height, depth, color, y=0, z=0) {
  const material=new THREE.MeshStandardMaterial({color,roughness:.60});
  const object=new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
  object.position.set(0,y,z);
  group.add(object);
}

export function framePhoto(slot,img,renderer) {
  const {position,rotation,maxWidth,maxHeight,frame,top}=mounts[slot];
  const pixelWidth=img.naturalWidth,pixelHeight=img.naturalHeight;
  const frameScale=Math.min(maxWidth/pixelWidth,maxHeight/pixelHeight);
  const width=pixelWidth*frameScale,height=pixelHeight*frameScale;
  const group=new THREE.Group();
  group.userData.photoSlot=slot;
  group.position.set(...position);
  group.rotation.set(...rotation);
  const y=top===undefined?0:top-height*.5;
  solid(group,width,height,.024,frame,y,-.012);
  solid(group,width*.956,height*.956,.006,0xe2ccb0,y,.002);
  if(top!==undefined){
    solid(group,.014,.092,.012,frame,top+.041,-.003);
    const eye=new THREE.Mesh(new THREE.TorusGeometry(.017,.004,6,16),
      new THREE.MeshStandardMaterial({color:frame,metalness:.46,roughness:.54}));
    eye.position.set(0,top+.088,0);
    group.add(eye);
  }
  const scale=frameScale*.925;
  const tile=Math.min(renderer.capabilities.maxTextureSize,4096);
  const oneTile=pixelWidth<=tile && pixelHeight<=tile;
  const anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  for(let top=0;top<pixelHeight;top+=tile)for(let left=0;left<pixelWidth;left+=tile){
    const w=Math.min(tile,pixelWidth-left),h=Math.min(tile,pixelHeight-top);
    let texture;
    if(oneTile){texture=new THREE.Texture(img);texture.needsUpdate=true;}
    else {
      const crop=document.createElement('canvas');
      crop.width=w;crop.height=h;
      crop.getContext('2d').drawImage(img,left,top,w,h,0,0,w,h);
      texture=new THREE.CanvasTexture(crop);
    }
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=anisotropy;
    const photo=new THREE.Mesh(new THREE.PlaneGeometry(w*scale,h*scale),
      new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
    photo.position.set((left+w*.5-pixelWidth*.5)*scale,
      y+(pixelHeight*.5-top-h*.5)*scale,.006);
    group.add(photo);
  }
  return group;
}

function dispose(group) {
  group.removeFromParent();
  group.traverse(object=>{
    if(!object.isMesh)return;
    object.geometry.dispose();
    object.material.map?.dispose();
    object.material.dispose();
  });
}

export function makePhotoPanels(room, renderer, clickable) {
  const active=new Map(), requested=new Map();
  let wallPainting;
  room.traverse(node=>{
    if(node.userData.name==='Interior | landscape frame 1')wallPainting=node;
  });
  function clear(slot){
    const group=active.get(slot);
    if(group){
      active.delete(slot);
      const index=clickable.indexOf(group);
      if(index>=0)clickable.splice(index,1);
      dispose(group);
    }
    if(slot==='wall'&&wallPainting)wallPainting.visible=true;
  }
  return photos=>{
    for(const slot of Object.keys(mounts)){
      const blob=photos.get(slot)?.blob;
      if(requested.get(slot)===blob)continue;
      requested.set(slot,blob);
      if(!blob){clear(slot);continue;}
      loadImage(blob).then(img=>{
        if(requested.get(slot)!==blob)return;
        const group=framePhoto(slot,img,renderer);
        clear(slot);
        if(slot==='wall'&&wallPainting)wallPainting.visible=false;
        room.add(group);
        active.set(slot,group);
        clickable.push(group);
      }).catch(error=>console.warn('Photo could not be rendered',error));
    }
  };
}
