import * as THREE from 'three';

export const tableOffset = new THREE.Vector3(-.38, 0, -.24);
const giftOffset = new THREE.Vector3(.22, 0, -1.68);
const musicOffset = new THREE.Vector3(.31, 0, 1.37);
export const firewoodPlacement = {width:.82, lift:.0265};

function nameOf(object) { return object.userData.name || object.name; }

export function rearrangeLivingRoom(model) {
  const bounds = new THREE.Box3();
  const center = new THREE.Vector3();
  for (const object of [...model.children]) {
    const name = nameOf(object);
    if (/^(Foreground \| table |Book \| winter story$|Jack \| box$|Tea \| )/.test(name)) {
      object.position.add(tableOffset);
    } else if (/^(Foreground \| gift console |Gift \| parcel 0[678]$)/.test(name)) {
      object.position.add(giftOffset);
    } else if (name==='Music | side cabinet') {
      object.position.add(musicOffset);
    } else if (name.startsWith('Furniture | ')) {
      bounds.setFromObject(object).getCenter(center);
      object.position.add(center.x<3.80 ? tableOffset : giftOffset);
    } else if (name==='Interior | bay tree') {
      object.visible=false;
    }
  }
  const plant=makeWindowPlant();
  model.add(plant);
  model.updateMatrixWorld(true);
  return plant;
}

export function seatFirewood(model) {
  const stack=new THREE.Group();
  stack.name='Hearth | seated firewood stack';
  const parts=model.children.filter(object=>/^Hearth \| (firewood [1-4]|bark and end checks [1-4]|glowing wood splits)$/.test(nameOf(object)));
  if(!parts.length)return;
  stack.scale.x=firewoodPlacement.width;
  stack.position.y=firewoodPlacement.lift;
  model.add(stack);
  stack.add(...parts);
  model.updateMatrixWorld(true);
}

function mesh(parent, geometry, color, properties = {}) {
  const object = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,...properties}));
  parent.add(object);
  return object;
}

function turned(parent, points, color, material) {
  return mesh(parent,new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),32),color,material);
}

function makeWindowPlant() {
  const root = new THREE.Group();
  root.name = root.userData.name = 'Living layout | window plant';
  root.position.set(-5.15, 0, 2.86);
  turned(root,[[0,.007],[.14,.007],[.19,.024],[.218,.088],[.242,.276],
    [.263,.286],[.261,.329],[.245,.333],[.225,.310],[.201,.092],[0,.088]],
  0xa85640,{roughness:.63});
  turned(root,[[.143,.013],[.149,.032],[.143,.043]],0xc59671,{roughness:.57});
  const soil=mesh(root,new THREE.CylinderGeometry(.214,.209,.023,32),0x3b2b24,{roughness:1});
  soil.position.y=.295;
  const twigMaterial=new THREE.MeshStandardMaterial({color:0x58412a,roughness:.91});
  const twigGeometry=new THREE.CylinderGeometry(.58,1,1,7);
  const up=new THREE.Vector3(0,1,0);
  const scratch=new THREE.Vector3();
  function twig(a,b,width){
    const stem=new THREE.Mesh(twigGeometry,twigMaterial);
    scratch.copy(b).sub(a);
    stem.position.copy(a).lerp(b,.50);
    stem.scale.set(width,scratch.length(),width);
    stem.quaternion.setFromUnitVectors(up,scratch.normalize());
    root.add(stem);
  }
  const top=new THREE.Vector3(.026,1.52,-.02);
  twig(new THREE.Vector3(0,.30,0),top,.021);
  const leafShape=new THREE.BufferGeometry();
  leafShape.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0,-.030,.052,0,-.026,.105,-.002,0,.157,0,
    .025,.104,-.003,.028,.050,0,0,.076,.018,
  ],3));
  leafShape.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
  leafShape.computeVertexNormals();
  const leaves=new THREE.InstancedMesh(leafShape,new THREE.MeshStandardMaterial({
    color:0xffffff,roughness:.50,side:THREE.DoubleSide,
  }),132);
  root.add(leaves);
  const transform=new THREE.Object3D();
  const shade=new THREE.Color();
  for(let branch=0;branch<12;branch++){
    const angle=branch*2.39996323;
    const y=.62+branch*.067;
    const tip=new THREE.Vector3(Math.cos(angle)*(.31+Math.sin(branch)*.061),
      y+.22,Math.sin(angle)*(.29+Math.cos(branch)*.063));
    const stem=new THREE.Vector3(.012,y,0);
    twig(stem,tip,.009-branch*.00034);
    for(let i=0;i<11;i++){
      const spin=angle+(i%2?1:-1)*(.66+(i%3)*.23);
      const fill=.52+i*.046;
      transform.position.copy(stem).lerp(tip,fill);
      transform.position.y+=Math.sin(i*2.04+branch)*.036;
      transform.rotation.set(-.74+Math.cos(i+branch)*.39,spin,
        Math.sin(i*2.0+branch)*1.19);
      transform.scale.setScalar(.79+.29*Math.sin(i*2.5+branch)**2);
      transform.updateMatrix();
      leaves.setMatrixAt(branch*11+i,transform.matrix);
      shade.setHSL(.235+.031*(i%5)/5,.35+.10*Math.cos(branch+i)**2,
        .26+.10*Math.sin(branch*2.7+i)**2);
      leaves.setColorAt(branch*11+i,shade);
    }
  }
  leaves.computeBoundingBox();
  return root;
}

export function installChandelier(scene) {
  const brass=0xaf7941, gilt=0xd8aa60;
  const metal={metalness:.58,roughness:.38};
  const detail={metalness:.54,roughness:.33};
  const frame=new THREE.Group();
  frame.name='Chandelier | gilt bronze and crystal';
  frame.userData.chandelierAction=true;
  frame.position.set(.28,0,-.44);
  scene.add(frame);

  turned(frame,[[0,4.398],[.040,4.398],[.061,4.424],[.103,4.438],[.123,4.463],
    [.142,4.466],[.147,4.484],[.131,4.493],[0,4.493]],brass,metal);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const petal=mesh(frame,new THREE.SphereGeometry(.034,10,5),gilt,detail);
    petal.position.set(.094*Math.cos(angle),4.454,.094*Math.sin(angle));
    petal.scale.set(1,.29,.54);
    petal.rotation.y=-angle;
  }
  const linkGeometry=new THREE.TorusGeometry(.027,.0062,7,18);
  for(let i=0;i<5;i++){
    const link=mesh(frame,linkGeometry,brass,metal);
    link.position.y=4.394-i*.038;
    link.rotation.y=(i%2)*Math.PI/2;
    link.scale.x=.73;
  }
  turned(frame,[[0,3.575],[.028,3.581],[.039,3.599],[.030,3.614],
    [.061,3.627],[.094,3.658],[.129,3.681],[.127,3.706],
    [.111,3.716],[.084,3.742],[.063,3.777],[.064,3.797],
    [.083,3.821],[.081,3.839],[.047,3.868],[.031,3.934],
    [.017,3.989],[.025,4.060],[.038,4.081],[.031,4.101],
    [.025,4.141],[.038,4.182],[.028,4.212],[0,4.228]],brass,metal);
  for(const [y,r] of [[3.666,.110],[3.703,.125],[3.825,.077],[4.079,.036]]){
    turned(frame,[[r-.010,y-.007],[r,y-.004],[r+.003,y],[r,y+.005],[r-.008,y+.008]],gilt,detail);
  }

  const armCount=8,end=.71;
  const beadLocations=[], drops=[], flames=[];
  const castCurve=(parent,coordinates,width,surface=brass)=>{
    const curve=new THREE.CatmullRomCurve3(coordinates.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    return mesh(parent,new THREE.TubeGeometry(curve,24,width,8,false),surface,metal);
  };
  for(let i=0;i<armCount;i++){
    const angle=Math.PI*i/4;
    const arm=new THREE.Group();
    arm.rotation.y=angle;
    frame.add(arm);
    castCurve(arm,[[.09,3.691,0],[.20,3.666,.012],[.36,3.713,.029],[.50,3.786,.053],
      [.62,3.766,.048],[end-.016,3.805,.006],[end,3.842,0]],.016);
    castCurve(arm,[[.185,3.676,.020],[.247,3.749,.041],[.285,3.791,.061],
      [.342,3.802,.069],[.384,3.769,.060],[.365,3.739,.054],[.327,3.744,.057]],.0085,gilt);
    castCurve(arm,[[.435,3.757,.041],[.481,3.693,.047],[.557,3.675,.027],[.587,3.707,.014],
      [.554,3.733,.019],[.518,3.718,.031]],.0075,gilt);
    for(let p=0;p<3;p++){
      const leaf=mesh(arm,new THREE.SphereGeometry(.028,9,5),gilt,detail);
      leaf.scale.set(1,.27,.46);
      leaf.rotation.set(.2,Math.PI/4+.12*p,-.47+.37*p);
      leaf.position.set(.285+p*.040,3.746+p*.022,.037);
    }
    const bell=turned(arm,[[0,3.824],[.024,3.825],[.035,3.837],[.052,3.842],
      [.075,3.857],[.077,3.867],[.066,3.873],[.037,3.866],[0,3.865]],gilt,detail);
    bell.position.x=end;
    const drip=turned(arm,[[0,3.864],[.015,3.864],[.022,3.871],[.021,3.884],[0,3.884]],brass,metal);
    drip.position.x=end;
    const candle=turned(arm,[[0,3.875],[.014,3.875],[.017,3.895],[.015,3.989],
      [.014,4.006],[.005,4.010],[0,4.007]],0xf0d8b4,{roughness:.77});
    candle.position.x=end;
    const wick=mesh(arm,new THREE.CylinderGeometry(.002,.0025,.013,6),0x35211a,{roughness:1});
    wick.position.set(end,4.014,0);
    const flame=turned(arm,[[0,4.016],[.0045,4.020],[.009,4.028],[.006,4.044],[0,4.062]],
      0xffd08a,{roughness:.61,emissive:0xffa43b,emissiveIntensity:1.34});
    flame.position.x=end;
    flame.userData.chandelierFlame=true;
    flames.push(flame);

    const next=angle+Math.PI/4;
    const strand=[];
    for(let j=0;j<=9;j++){
      const along=j/9;
      const x=(Math.cos(angle)*(1-along)+Math.cos(next)*along)*.69;
      const z=-(Math.sin(angle)*(1-along)+Math.sin(next)*along)*.69;
      const y=3.837-.107*Math.sin(Math.PI*along);
      strand.push([x,y,z]);
      if(j>0&&j<9)beadLocations.push(new THREE.Vector3(x,y,z));
      if(j===4)drops.push({x,y:y-.052,z,scale:.89});
    }
    castCurve(frame,strand,.0028,gilt);
    drops.push({x:Math.cos(angle)*.71,y:3.783,z:-Math.sin(angle)*.71,scale:1.15});
    drops.push({x:Math.cos(angle)*.38,y:3.63,z:-Math.sin(angle)*.38,scale:.78});
  }
  drops.push({x:0,y:3.522,z:0,scale:1.45});
  const crystal=new THREE.MeshPhysicalMaterial({color:0xdfeef9,metalness:.12,roughness:.18,
    clearcoat:.68,flatShading:true,emissive:0x77899d,emissiveIntensity:.24});
  const beads=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.014,0),crystal,beadLocations.length);
  const transform=new THREE.Object3D();
  const facets=new THREE.Color();
  beadLocations.forEach((p,i)=>{
    transform.position.copy(p);
    transform.scale.set(1,1.16,1);
    transform.rotation.set(.37,i*.71,.27);
    transform.updateMatrix();
    beads.setMatrixAt(i,transform.matrix);
    beads.setColorAt(i,facets.setHex(i%4===0?0xffd2a0:0xe4f0ff));
  });
  beads.computeBoundingBox();
  frame.add(beads);
  const dropsMesh=new THREE.InstancedMesh(new THREE.LatheGeometry([
    [.001,-.055],[.018,-.036],[.028,-.008],[.027,.012],[.017,.032],[.006,.049],[0,.055],
  ].map(([x,y])=>new THREE.Vector2(x,y)),8),crystal,drops.length);
  drops.forEach(({x,y,z,scale},i)=>{
    transform.position.set(x,y,z);
    transform.scale.setScalar(scale);
    transform.rotation.set(.055*Math.sin(i),i*.83,.052*Math.cos(i));
    transform.updateMatrix();
    dropsMesh.setMatrixAt(i,transform.matrix);
    dropsMesh.setColorAt(i,facets.setHex(i%5===0?0xffd9a9:0xe8f3ff));
    const hook=mesh(frame,linkGeometry,gilt,detail);
    hook.position.set(x,y+.054*scale+.009,z);
    hook.scale.setScalar(.42);
    hook.rotation.y=i*.83;
  });
  dropsMesh.computeBoundingBox();
  frame.add(dropsMesh);

  const bounce=new THREE.PointLight(0xffcf9c,52,7.5,2);
  bounce.name='Chandelier | room light';
  bounce.position.set(.28,3.84,-.44);
  const wash=new THREE.SpotLight(0xffdcb9,46,8.4,1.05,.89,2);
  wash.name='Chandelier | floor light';
  wash.position.set(.28,3.68,-.44);
  wash.target.position.set(.68,.02,-.21);
  scene.add(bounce,wash,wash.target);
  frame.setLightLevel=level=>{
    bounce.intensity=27*level;
    wash.intensity=19*level;
    for(const flame of flames){
      flame.visible=level>.035;
      flame.material.emissiveIntensity=1.34*level;
    }
  };
  return frame;
}
