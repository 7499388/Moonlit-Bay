import {woodland,snowfield,skyBackdrop} from './forest.js?v=59';
import {evergreen,cloth,haze,woodUV} from './lodge-craft.js?v=59';
import * as THREE from 'three';
import {mergeGeometries} from './utils/BufferGeometryUtils.js';

function batch(group,scene){
  group.updateMatrixWorld(true);
  const surfaces=new Map();
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geometry.applyMatrix4(mesh.matrixWorld);
    if(!surfaces.has(mesh.material))surfaces.set(mesh.material,[]);
    surfaces.get(mesh.material).push(geometry);
    mesh.geometry.dispose();
  });
  for(const [material,geometries] of surfaces){
    const merged=new THREE.Mesh(mergeGeometries(geometries),material);
    merged.castShadow=true;
    merged.receiveShadow=true;
    scene.add(merged);
    for(const geometry of geometries)geometry.dispose();
  }
}

export function makeCabinExterior(island=false,throughDoor=false){
  const scene=new THREE.Scene();
  const sky=0x162b46;
  const drawSky=island?null:skyBackdrop(scene);
  scene.fog=new THREE.Fog(sky,15,47);
  const camera=new THREE.PerspectiveCamera(34,1,.06,146);
  const start=new THREE.Vector3(10.48,4.61,19.47), aim=new THREE.Vector3(-.18,2.49,.83);
  camera.position.copy(start);
  camera.lookAt(aim);
  const doorX=-.55;
  const entryPath=new THREE.CatmullRomCurve3([
    start,new THREE.Vector3(2.35,2.65,11.85),new THREE.Vector3(doorX+.03,2.11,8.20),
    new THREE.Vector3(doorX,1.79,5.34),new THREE.Vector3(doorX,1.72,3.62),
  ]);
  const structure=new THREE.Group(), ground=new THREE.Group();
  let seed=78527;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const material=(color,roughness=.87)=>new THREE.MeshStandardMaterial({color,roughness});
  const glow=(color,emissive,intensity)=>new THREE.MeshStandardMaterial({
    color,emissive,emissiveIntensity:intensity,roughness:.63,
  });
  const boards=[0x74462f,0x825335,0x6c432d,0x8f5a39,0x77462e].map(color=>material(color));
  const trim=material(0x70492e), paleTrim=material(0xb4804f), oak=material(0x955c39);
  const coal=material(0x442a1e), pine=material(0x2e563e), red=material(0x8b3930);
  const stone=material(0x58535d), slate=material(0x33313b);
  const snow=material(0xd6e6f5),packed=material(0xbecfe0);
  const brass=material(0xe2af5d,.42);

  const glass=glow(0xf7ae55,0xff8f34,.94);

  const flame=glow(0xffd598,0xffab50,1.9);

  const wood=new Set([...boards,trim,paleTrim,oak]);
  for(const surface of wood){
    surface.map=cloth('old-oak');surface.color.multiplyScalar(1.22);surface.roughness=.7;
  }
  glass.map=glass.emissiveMap=cloth('honey-glass',false);
  glass.emissiveIntensity=1.5;
  function put(group,geometry,surface,x,y,z){
    const mesh=new THREE.Mesh(geometry,surface);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function box(group,x,y,z,w,h,d,surface){
    const o=put(group,new THREE.BoxGeometry(w,h,d),surface,x,y,z);
    if(wood.has(surface))woodUV(o,x,y,z);
    return o;
  }
  function oval(group,x,y,z,w,h,d,surface){
    const mesh=put(group,new THREE.SphereGeometry(1,10,6),surface,x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  function pipe(group,x,y,z,r1,r2,length,surface){
    return put(group,new THREE.CylinderGeometry(r1,r2,length,12),surface,x,y,z);
  }
  function hangingRing(group,x,y,z,r,surface){
    return put(group,new THREE.TorusGeometry(r,.046,8,28),surface,x,y,z);
  }
  function frame(group,x,y,w,h){
    box(group,x,y,.040,w+.24,h+.25,.12,trim);
    box(group,x,y,.110,w,h,.025,glass);
    for(const sign of [-1,1]){
      if(w>1)box(group,x+sign*w*.25,y,.163,.028,h,.045,trim);
      box(group,x,y+sign*h*.25,.161,w,.029,.045,trim);
      box(group,x+sign*(w*.5+.117),y,.135,.047,h+.32,.10,coal);
    }
    box(group,x,y+h/2+.103,.19,w+.39,.068,.19,oak);
    box(group,x,y+h/2+.161,.19,w+.41,.062,.22,snow);
    for(const edge of [-1,1]){
      box(group,x+edge*(w/2+.040),y,.15,.081,h+.14,.108,paleTrim);
      box(group,x+edge*w*.371,y,.138,w*.139,h,.021,red);
    }
    box(group,x,y+h*.5+.039,.15,w+.15,.091,.107,paleTrim);
    box(group,x,y-h*.5-.040,.20,w+.26,.089,.267,paleTrim);
    box(group,x,y,.187,w+.07,.050,.057,trim);
    box(group,x,y,.188,.051,h,.059,trim);
    box(group,x,y-h*.5+.013,.238,w+.24,.050,.177,snow);
  }

  box(structure,0,.155,-.18,9.34,.33,6.51,stone);
  if(!throughDoor)box(structure,0,1.97,-.43,9.19,3.31,5.88,coal);
  const openingLeft=doorX-.75, openingRight=doorX+.75;
  for(let i=0;i<15;i++){
    const y=.434+i*.219;
    const surface=boards[i%boards.length];
    if(y<2.63){
      box(structure,(openingLeft-4.68)/2,y,2.986,openingLeft+4.68,.196,.215,surface);
      box(structure,(openingRight+4.68)/2,y,2.986,4.68-openingRight,.196,.215,surface);
    }else box(structure,0,y,2.986,9.36,.196,.215,surface);
    box(structure,0,y,-3.351,9.36,.196,.215,surface);
    for(const x of [-4.60,4.60]){
      box(structure,x,y,-.180,.223,.193,6.39,surface);
      for(const z of [3.07,-3.43]){
        const end=pipe(structure,x,y,z,.106,.106,.27,boards[(i+2)%boards.length]);
        end.rotation.x=Math.PI/2;
      }
    }
  }
  const rim=3.60, peak=5.98, halfRoof=4.97;
  for(let i=0;i<11;i++){
    const y=rim+.104+i*.21, width=9.3*(peak-y)/(peak-rim);
    for(const z of [3.002,-3.377])box(structure,0,y,z,width,.212,.223,boards[(i+3)%boards.length]);
  }
  const angle=Math.atan2(peak-rim,halfRoof), slope=Math.hypot(halfRoof,peak-rim);
  for(const side of [-1,1]){
    const roof=new THREE.Group();
    roof.position.set(side*halfRoof*.5,(peak+rim)*.5,-.183);
    roof.rotation.z=-side*angle;
    structure.add(roof);
    box(roof,0,0,0,slope+.08,.20,7.44,slate);
    box(roof,0,.138,0,slope+.09,.165,7.47,snow);
    for(let i=0;i<12;i++){
      const z=-3.40+i*.618;
      oval(roof,side*(slope*.50-.118),.143,z,.19+random()*.10,.106,.51,snow);
    }
    box(roof,0,-.056,3.77,slope+.16,.166,.124,oak);
    box(roof,0,.05,3.77,slope+.18,.076,.13,snow);
    for(let i=0;i<13;i++){
      const x=-slope*.47+i*slope*.078;
      if(random()>.68)continue;
      const icicle=pipe(roof,x,-.095,3.80,.034,0,.09+random()*.14,packed);
      icicle.rotation.z=side*angle;
    }
  }
  box(structure,2.70,5.01,-1.37,.78,1.58,.70,stone);
  for(let i=0;i<5;i++)box(structure,2.70,4.52+i*.23,-1.01,.76,.022,.022,slate);
  box(structure,2.70,5.83,-1.37,.91,.14,.84,slate);
  box(structure,2.70,5.93,-1.37,.93,.09,.86,snow);

  const front=new THREE.Group();
  front.position.z=3.125;
  structure.add(front);
  frame(front,-2.74,2.03,1.43,1.26);
  frame(front,2.45,2.11,1.80,1.53);
  const sideWindow=new THREE.Group();
  sideWindow.position.set(4.72,0,-.72);
  sideWindow.rotation.y=Math.PI*.5;
  structure.add(sideWindow);
  frame(sideWindow,0,2.13,1.43,1.21);
  frame(front,0,4.46,.65,.61);

  const leafParts=new THREE.Group(), doorLeaf=new THREE.Group();
  const leafCenter=.689;
  // An anonymised doorway view keeps the room visible during loading.
  const threshold=new THREE.Mesh(new THREE.PlaneGeometry(1.63,2.21),
    new THREE.MeshBasicMaterial({map:cloth('threshold',false),color:0xffe2bf,toneMapped:false}));
  threshold.position.set(doorX,1.46,2.825);
  threshold.visible=false;
  scene.add(threshold);
  box(structure,doorX,.371,2.92,1.57,.054,.75,paleTrim);
  box(leafParts,leafCenter,1.46,0,1.38,2.18,.11,oak);
  for(let i=0;i<6;i++){
    box(leafParts,leafCenter-.57+i*.228,1.45,.060,.216,2.13,.025,boards[(i+1)%boards.length]);
  }
  box(front,doorX,2.52,.229,1.70,.14,.118,paleTrim);
  for(const side of [-1,1])box(front,doorX+side*.784,1.46,.223,.110,2.23,.135,paleTrim);
  box(leafParts,leafCenter,1.08,.086,1.34,.085,.053,paleTrim);
  box(leafParts,leafCenter+.50,1.34,.098,.106,.190,.034,brass);
  oval(leafParts,leafCenter+.50,1.36,.137,.039,.039,.047,brass);
  hangingRing(leafParts,leafCenter,1.94,.122,.267,pine);
  evergreen(doorLeaf,t=>[leafCenter+.259*Math.cos(t*6.283),1.94+.259*Math.sin(t*6.283),.177],38,.205,true);
  for(const s of [-1,1]){
    const loop=oval(leafParts,leafCenter+s*.092,1.683,.241,.114,.048,.042,red);loop.rotation.z=s*.38;
    const tail=box(leafParts,leafCenter+s*.057,1.592,.219,.047,.207,.017,red);tail.rotation.z=s*.32;
  }
  oval(leafParts,leafCenter,1.688,.262,.054,.046,.034,brass);
  batch(leafParts,doorLeaf);
  doorLeaf.position.set(doorX-leafCenter,0,3.281);
  if(!throughDoor)scene.add(doorLeaf);
  for(const x of [-1.61,.55]){
    box(front,x,2.27,.166,.109,.238,.135,coal);
    box(front,x,2.26,.295,.148,.193,.161,flame);
    for(const y of [2.144,2.373])box(front,x,y,.277,.207,.053,.233,trim);
    const sconce=new THREE.PointLight(0xffa65a,4.8,3.5,2);
    sconce.position.set(x,2.24,3.55);
    scene.add(sconce);
  }

  box(structure,doorX,.208,3.63,2.40,.37,1.23,boards[2]);
  for(let i=0;i<8;i++)box(structure,doorX-1.07+i*.305,.402,3.67,.294,.050,1.21,oak);
  box(structure,doorX,.135,4.41,2.45,.22,.45,trim);
  box(structure,doorX,.061,4.78,2.58,.131,.38,boards[0]);
  for(const x of [doorX-1.03,doorX+1.03]){
    box(structure,x,1.525,4.10,.155,2.30,.160,paleTrim);
    box(structure,x,2.502,4.10,.24,.107,.24,trim);
  }
  const porch=new THREE.Group();
  porch.position.set(doorX,2.82,3.73);
  porch.rotation.x=.12;
  structure.add(porch);
  box(porch,0,0,0,2.72,.183,1.65,slate);
  box(porch,0,.134,0,2.77,.115,1.69,snow);
  box(porch,0,.020,.867,2.77,.09,.097,paleTrim);
  function post(x,z,gate=false){
    const height=gate?1.14:.93;
    box(structure,x,height*.5,z,.148,height,.157,oak);
    box(structure,x,height+.017,z,.226,.062,.220,trim);
    oval(structure,x,height+.065,z,.121,.047,.121,snow);
    if(gate)box(structure,x,height-.20,z+.086,.077,.124,.022,brass);
  }
  for(const [start,end] of [[-6.35,-1.58],[.49,6.19]]){
    for(const y of [.293,.666]){
      box(structure,(start+end)*.5,y,7.72,end-start,.089,.074,trim);
    }
    post(start,7.72,start===.49);
    post(end,7.72,end===-1.58);
    for(let x=start+.26;x<end-.15;x+=.357){
      const h=.80+(random()-.5)*.052;
      box(structure,x,h*.5,7.769,.109,h,.062,oak);
      oval(structure,x,h+.012,7.77,.061,.035,.045,snow);
    }
  }
  for(const x of [-6.35,6.19]){
    for(const y of [.293,.666])box(structure,x,y,6.30,.075,.089,2.83,trim);
    for(let z=5.03;z<7.50;z+=.359)box(structure,x,.405,z,.070,.81,.113,oak);
    post(x,4.86);
  }
  for(const [x,y,z] of [[-1.69,.39,4.42],[.59,.39,4.42]]){
    pipe(structure,x,y,z,.146,.103,.25,red);
    for(let i=0;i<5;i++){
      const a=i*2.4;
      const foliage=oval(structure,x+Math.cos(a)*.126,y+.18,z+Math.sin(a)*.126,.18,.055,.077,pine);
      foliage.rotation.y=-a;
    }
  }

  const trees=[
    [-7.0,2.86,3.4],[-7.66,-.09,5.75],[-6.42,-2.36,4.35],[-9.1,-3.40,6.3],
    [6.71,2.10,3.9],[6.89,-1.14,5.32],[8.76,-3.65,6.41],[5.59,-4.08,5.85],
    [-6.72,-8.2,7.40],[-3.96,-7.7,5.8],[-1.4,-9.0,6.75],[2.2,-9.6,7.3],[4.4,-9.1,5.55],
  ];
  trees.push([7.77,4.35,5.7],[-8,5.67,4.2],[-9.3,7.2,5.6],[8.6,7.14,4.8]);
  for(let i=0;i<46;i++)trees.push([(random()-.5)*67,-11-random()*25,4+random()*7,true]);
  for(let i=0;i<18;i++)trees.push([-11-random()*10,random()*22-11,4.2+random()*5.6,true]);
  if(!island){snowfield(scene,trees);woodland(scene,trees);}
  for(let row=0;row<5;row++){
    for(let i=0;i<7-row;i++){
      const x=2.77+(i+row*.5)*.217,y=.11+.187*row,z=3.50+random()*.053;
      pipe(structure,x,y,z,.113,.102,.719,coal).rotation.x=Math.PI/2;
      pipe(structure,x,y,z+.367,.088,.088,.023,boards[row]).rotation.x=Math.PI/2;
      if(!i||i===6-row||row===4)oval(structure,x,y+.082,z,.12,.063,.385,snow);
    }
  }
  const gateLights=[];
  for(const x of [-1.58,.49]){
    box(structure,x,1.39,7.72,.19,.315,.19,flame);
    for(const y of [1.202,1.576])box(structure,x,y,7.72,.299,.057,.29,coal);
    for(const a of [-.107,.107])for(const b of [-.107,.107])box(structure,x+a,1.39,7.72+b,.019,.353,.019,trim);
    pipe(structure,x,1.661,7.72,.025,.217,.125,coal);
    oval(structure,x,1.73,7.72,.04,.058,.04,brass);
    const light=new THREE.PointLight(0xffad59,5.8,3.98,2);
    light.position.set(x,1.35,7.92);scene.add(light);
    gateLights.push([x,1.39,7.9,1.12]);
  }
  evergreen(scene,t=>[doorX+(t-.5)*2.62,2.695-.10*Math.sin(t*Math.PI*2)**2,4.601],58,.257);
  haze(scene,[...gateLights,[-1.61,2.26,3.61,.89],[.55,2.26,3.61,.89],[-2.74,2.03,3.42,2.7],[2.45,2.11,3.42,3.34]],0xffa342,.49);
  // Follow the roof edges with two strings of tiny bulbs and one shared halo texture.
  const bulbs=[],wire=material(0x543222),bulb=glow(0xffdb8c,0xffb536,3.5);
  function garland(x,y,z){
    bulbs.push(x,y,z);
    oval(structure,x,y,z,.037,.049,.037,bulb);
    pipe(structure,x,y+.057,z,.015,.019,.061,wire);
  }
  for(const side of [-1,1])for(let i=0;i<17;i++){
    const x=(i+.5)/17;
    garland(side*halfRoof*x,peak-(peak-rim)*x-.18-.052*Math.sin(Math.PI*x*3)**2,3.665);
  }
  for(let i=0;i<22;i++)garland(5.04,3.43-.081*Math.sin(i*.46)**2,3.445-i*.328);
  const lantern=document.createElement('canvas');lantern.width=lantern.height=64;
  const pen=lantern.getContext('2d'),glowStop=pen.createRadialGradient(32,32,0,32,32,32);
  for(const [p,a] of [[0,1],[.14,.68],[.35,.24],[.7,.058],[1,0]])glowStop.addColorStop(p,'rgba(255,202,111,'+a+')');
  pen.fillStyle=glowStop;pen.fillRect(0,0,64,64);
  const stars=new THREE.BufferGeometry();
  stars.setAttribute('position',new THREE.Float32BufferAttribute(bulbs,3));
  const spark=new THREE.PointsMaterial({map:new THREE.CanvasTexture(lantern),size:26,sizeAttenuation:false,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,opacity:.73});
  scene.add(new THREE.Points(stars,spark));
  batch(ground,scene);
  batch(structure,scene);

  if(island)return {scene,bulbs,doorLeaf};
  const fill=new THREE.HemisphereLight(0x90b5f4,0x645b67,.84);
  const moon=new THREE.DirectionalLight(0x93baff,1.46);
  moon.position.set(-7,11,5);
  moon.castShadow=true;
  Object.assign(moon.shadow.camera,{left:-11,right:11,top:10,bottom:-10,near:1,far:39});
  moon.shadow.camera.updateProjectionMatrix();
  moon.shadow.mapSize.set(1024,1024);
  moon.shadow.normalBias=.04;
  const porchGlow=new THREE.PointLight(0xffb16a,12,6.4,2);
  porchGlow.position.set(doorX,2.41,4.15);
  const windowGlow=new THREE.PointLight(0xffa350,7,4.1,2);
  windowGlow.position.set(2.50,1.55,3.57);
  const thresholdGlow=new THREE.PointLight(0xffbd76,2,4.6,2);
  thresholdGlow.position.set(doorX,1.21,2.92);
  const rimLight=new THREE.DirectionalLight(0x86bdff,.9);
  rimLight.position.set(6,5,-8);
  const sideGlow=new THREE.PointLight(0xffaf5b,6.8,4.9,2);
  sideGlow.position.set(5.44,1.88,-.62);scene.add(sideGlow);
  const westGlow=new THREE.PointLight(0xffaf5b,3.8,4.9,2);
  westGlow.position.set(-2.85,1.56,3.81);scene.add(westGlow);
  scene.add(fill,moon,porchGlow,windowGlow,thresholdGlow,rimLight);

  const pick=new THREE.Mesh(new THREE.BoxGeometry(2.58,2.94,1.38),new THREE.MeshBasicMaterial());
  pick.position.set(doorX,1.37,3.76);
  pick.updateMatrixWorld(true);
  const snowCoords=new Float32Array(450*3);
  const snowStart=Array.from({length:450},()=>[(random()-.5)*29,random()*16,(random()-.5)*27,.32+random()*.54]);
  const snowGeometry=new THREE.BufferGeometry();
  snowGeometry.setAttribute('position',new THREE.BufferAttribute(snowCoords,3));
  const flakes=new THREE.Points(snowGeometry,new THREE.PointsMaterial({
    blending:THREE.AdditiveBlending,toneMapped:false,fog:false,color:0xebf5ff,size:1.85,sizeAttenuation:false,transparent:true,opacity:.61,depthWrite:false,
  }));
  flakes.frustumCulled=false;
  scene.add(flakes);
  const pointer=new THREE.Raycaster();
  function approach(ratio){
    const eased=THREE.MathUtils.smootherstep(ratio,0,1);
    entryPath.getPoint(eased,camera.position);
    const look=THREE.MathUtils.smoothstep(ratio,0,.75);
    camera.lookAt(THREE.MathUtils.lerp(aim.x,doorX,look),THREE.MathUtils.lerp(aim.y,1.59,look),
      THREE.MathUtils.lerp(aim.z,2.76,look));
    const target=Math.max(30.2,THREE.MathUtils.radToDeg(2*Math.atan(.343/camera.aspect)));
    camera.fov=THREE.MathUtils.lerp(target,Math.max(target,57),THREE.MathUtils.smoothstep(ratio,.15,.85));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const opening=THREE.MathUtils.smoothstep(ratio,.58,.94);
    doorLeaf.rotation.y=1.30*opening;
    threshold.visible=opening>0;
    thresholdGlow.intensity=2+5*opening;
  }
  return {
    scene,camera,door:pick,approach,
    resize(aspect){
      drawSky(aspect);
      aim.y=2.71+.31*THREE.MathUtils.smoothstep(aspect,.6,1.62);
      camera.aspect=aspect;
      camera.updateProjectionMatrix();
    },
    hitDoor(point){
      pointer.setFromCamera(point,camera);
      return pointer.intersectObject(pick).length>0;
    },
    update(time,profile){
      spark.size=Math.min(82,Math.max(13,innerHeight*.034));
      spark.opacity=.53+.08*Math.sin(time*1.4);
      const count=profile==='high'?snowStart.length:255;
      for(let i=0;i<count;i++){
        const [x,y,z,fall]=snowStart[i], k=i*3;
        snowCoords[k]=x+Math.sin(time*.42+i)*.44;
        snowCoords[k+1]=THREE.MathUtils.euclideanModulo(y-time*fall,16);
        snowCoords[k+2]=z;
      }
      snowGeometry.setDrawRange(0,count);
      snowGeometry.attributes.position.needsUpdate=true;
    },
  };
}
