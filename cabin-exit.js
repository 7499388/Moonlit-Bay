import * as T from 'three';
import {islandKey,focalLength} from './walk-look.js?v=9';

const {smoothstep:step,lerp}=T.MathUtils;
const destination='./?from=cabin';
const doorX=-.71,doorZ=3.905;
const porchX=-5.55,porchZ=3.281,landingZ=5.18;

export function nearDoor({position,rotation}){
  const dz=doorZ-position.z;
  return dz>0&&dz<2.25&&Math.cos(rotation.y)<-.55&&
    Math.abs(position.x-doorX)<1.35&&Math.abs(position.x-doorX-dz*Math.sin(rotation.y))<.95;
}

// The authored leaf has separate panels, mouldings and hardware. Keep their world
// transforms and put only these pieces on the hinge. The frame stays on the wall.
export function installDoor(scene,entry){
  const hinge=new T.Group(),handle=new T.Group();
  hinge.position.set(-1.385,0,doorZ);
  handle.position.set(-.13,1.06,3.76);
  scene.add(hinge,handle);
  scene.updateMatrixWorld(true);
  for(const mesh of entry){
    const name=mesh.userData.name;
    if(name.startsWith('Entry | brass latch lever'))handle.attach(mesh);
    else if(/^Entry \| (closed walnut door|brass |inset panel|raised panel moulding)/.test(name))hinge.attach(mesh);
  }
  hinge.attach(handle);
  hinge.userData.exitDoor=true;
  return {hinge,handle};
}

async function porch(renderer,prefs){
  const [{build},{islandPass,lens},{weather},{height}]=await Promise.all([
    import('./world.js?v=9'),import('./renderer.js?v=9'),import('./weather.js?v=7'),import('./terrain.js')
  ]);
  const {parts,lights}=await build({throughDoor:true});
  const island=islandPass(renderer,parts);
  const sky=document.createElement('canvas'),snow=document.createElement('canvas');
  const paint=weather(sky,snow,lights);
  function map(canvas){
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.minFilter=T.LinearFilter;
    tex.generateMipmaps=false;
    return tex;
  }
  island.scene.background=map(sky);
  const overlay=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:map(snow),transparent:true,depthTest:false,depthWrite:false,toneMapped:false
  }));
  overlay.material.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <project_vertex>','gl_Position=vec4(position.xy,0.,1.);');
  };
  overlay.frustumCulled=false;
  island.scene.add(overlay);
  return (z,bob,p,t)=>{
    const scale=Math.min(1,Math.sqrt(540000/(innerWidth*innerHeight)));
    const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
    const y=height(porchX,Math.max(3.5,z))+1.64+bob;
    const L=lens({x:porchX,y,z,a:Math.PI,p},w,h);
    paint(L,w,h,t,prefs,true);
    island.scene.background.needsUpdate=overlay.material.map.needsUpdate=true;
    const tone=renderer.toneMapping;
    renderer.toneMapping=T.NoToneMapping;
    island.render(L,w,h);
    renderer.toneMapping=tone;
  };
}

export function departure({scene,renderer,door,entryWall,audio,fade,skip,stage,finish}){
  let done=false,elapsed=0,drawYard=null,prevZ=null,staged=false;
  const prefs={snow:true,calm:false};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem(islandKey))?.prefs)}catch{}
  const reduce=prefs.calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camera=new T.PerspectiveCamera(60,1,.045,85);
  function prepareShot(slow){
    stage();
    // Only the entrance can intersect this shot. Keep the existing light rig
    // and materials, but don't submit the tree and collection of toys again.
    camera.layers.set(1);
    scene.traverse(o=>{
      if(o.isLight||/^(Entry|Architecture) \| /.test(o.userData.name))o.layers.enable(1);
    });
    entryWall.root.traverse(o=>o.layers.enable(1));
    if(slow){
      renderer.setPixelRatio(Math.min(renderer.getPixelRatio(),Math.sqrt(320000/(innerWidth*innerHeight))));
    }
  }
  function go(hold=false){
    if(done)return;
    done=true;
    clearTimeout(timeout);
    skip.disabled=true;
    if(hold){
      try{
        const c=document.createElement('canvas'),src=renderer.domElement;
        const scale=Math.min(1,1280/Math.max(src.width,src.height));
        c.width=Math.round(src.width*scale);c.height=Math.round(src.height*scale);
        c.getContext('2d').drawImage(src,0,0,c.width,c.height);
        sessionStorage.setItem('cabin-view',c.toDataURL('image/jpeg',.9));
      }catch{}
    }
    finish();
  }
  const timeout=setTimeout(()=>go(),15000);
  skip.hidden=false;
  skip.onclick=()=>go();
  if(!reduce&&door)porch(renderer,prefs).then(draw=>{drawYard=draw},()=>go());
  return function frame(dt){
    if(done)return;
    elapsed+=Math.min(staged ? .38 : .18,dt);
    if(reduce||!door){
      fade.style.opacity=step(elapsed,0,.22);
      if(elapsed>=.22)go();
      return;
    }
    // Cut under a brief fade so seats, close-ups and distant corners never
    // send the player flying through furniture on the way to the door.
    if(elapsed<.22){fade.style.opacity=step(elapsed,0,.22);return}
    if(!staged){prepareShot(dt>.12);staged=true}
    if(!drawYard)elapsed=Math.min(elapsed,.78);
    const t=Math.min(3.69,elapsed);
    fade.style.opacity=1-step(t,.22,.58);
    door.handle.rotation.z=.35*(step(t,.62,.87)-step(t,.97,1.26));
    door.hinge.rotation.y=-1.56*step(t,.85,1.99);
    const walk=step(t,1.26,3.69);
    const z=lerp(doorZ-1.94,doorZ-1.52,step(t,.22,1.14))+
      (landingZ-porchZ+1.52)*walk;
    const bob=.019*Math.sin((z-doorZ)*Math.PI/.56)*Math.sin(Math.PI*walk);
    const pitch=lerp(-.206,-.045,step(t,1.14,3.57));
    if(prevZ!==null)audio.footstep(z-prevZ,doorX,z);
    prevZ=z;
    // Draw the actual island first, then the interior with its original depth
    // and lighting. The moving leaf and jamb mask the outdoor view naturally.
    const open=t>.84;
    if(open)drawYard(porchZ+z-doorZ,bob,pitch,t-3.69);
    if(z<doorZ+1.47){
      camera.aspect=innerWidth/innerHeight;
      camera.fov=Math.atan(innerHeight*.5/focalLength(innerWidth,innerHeight))*360/Math.PI;
      camera.updateProjectionMatrix();
      camera.position.set(doorX,1.67+bob,z);
      camera.rotation.set(pitch,Math.PI,0,'YXZ');
      if(open){
        scene.background=null;
        renderer.autoClear=false;
        renderer.clearDepth();
      }
      renderer.render(scene,camera);
      renderer.autoClear=true;
      audio.update(camera,true);
    }
    if(t>=3.69)go(true);
  };
}

export function leaveCabin(){location.assign(destination)}
