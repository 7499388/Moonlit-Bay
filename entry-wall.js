import * as THREE from 'three';

const bronze=0xa77b4a, walnut=0x573a2a, warmWood=0x936345;
const panel=0x455c4e, bead=0x667965, recess=0x2e4137;

export function makeEntryWall(scene) {
  const root=new THREE.Group();
  root.name='Entry wall | furnishings';
  scene.add(root);
  const materials=new Map();
  const unitBox=new THREE.BoxGeometry(1,1,1);
  function surface(color,roughness=.67,metalness=0){
    const key=color+'|'+roughness+'|'+metalness;
    if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness,metalness}));
    return materials.get(key);
  }
  function box(parent,x,y,z,width,height,depth,color){
    const piece=new THREE.Mesh(unitBox,surface(color));
    piece.position.set(x,y,z);
    piece.scale.set(width,height,depth);
    parent.add(piece);
    return piece;
  }
  function rail(x0,x1){
    const width=x1-x0, center=(x1+x0)*.5;
    box(root,center,.518,3.837,width,.995,.038,panel);
    box(root,center,1.027,3.804,width,.038,.075,bead);
    box(root,center,.142,3.807,width,.020,.050,bead);
    const count=Math.round(width/1.07), step=width/count;
    for(let i=0;i<count;i++){
      const x=x0+(i+.5)*step, w=step-.17;
      box(root,x,.526,3.812,w,.662,.017,recess);
      box(root,x,.526,3.795,w-.055,.602,.018,panel);
      box(root,x,.844,3.792,w,.027,.027,bead);
      box(root,x,.207,3.792,w,.027,.027,bead);
    }
  }
  rail(-5.84,-1.49);
  rail(.091,5.83);

  const console=new THREE.Group();
  console.name='Entry wall | shallow console';
  root.add(console);
  const cx=1.91, cz=3.636;
  box(console,cx,.875,cz,1.266,.058,.354,warmWood);
  box(console,cx,.756,cz,1.169,.167,.298,walnut);
  box(console,cx,.763,3.468,.852,.105,.024,warmWood);
  box(console,cx,.767,3.451,.106,.020,.025,bronze);
  for(const x of [cx-.499,cx+.499])for(const z of [3.513,3.754]){
    const post=new THREE.Mesh(new THREE.CylinderGeometry(.034,.021,.66,12),surface(walnut,.55));
    post.position.set(x,.335,z);
    console.add(post);
  }
  box(console,cx,.237,3.637,1.068,.032,.265,warmWood);
  box(console,1.61,.922,3.607,.286,.034,.167,0x764037);
  box(console,1.59,.950,3.612,.224,.024,.143,0x9a885a);
  const vase=new THREE.Mesh(new THREE.LatheGeometry([
    [0,0],[.057,0],[.072,.032],[.069,.083],[.042,.147],[.038,.199],[.043,.218],[.032,.220],
    [.028,.202],[.025,.100],[0,.095],
  ].map(p=>new THREE.Vector2(...p)),24),surface(0x6d8775,.36));
  vase.position.set(2.22,.906,3.637);
  console.add(vase);

  const rackX=-2.75;
  box(root,rackX,1.783,3.814,1.37,.140,.060,walnut);
  box(root,rackX,1.866,3.775,1.43,.029,.143,warmWood);
  for(let i=0;i<4;i++){
    const x=rackX+(i-1.5)*.28;
    const curl=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,1.761,3.778),new THREE.Vector3(x,1.728,3.709),
      new THREE.Vector3(x,1.731,3.658),new THREE.Vector3(x,1.779,3.647),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(curl,12,.011,6),surface(bronze,.49,.4)));
  }
  const canvasX=1.92, canvasY=1.72, canvasW=1.35, canvasH=.68;
  box(root,canvasX,canvasY,3.812,canvasW+.088,canvasH+.088,.042,walnut);
  box(root,canvasX,canvasY,3.782,canvasW+.036,canvasH+.036,.024,bronze);
  box(root,canvasX,canvasY,3.766,canvasW,canvasH,.012,0xc4afa0);
  function mountain(x,y,width,height,color,z){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([
      x-width*.5,y,z, x+width*.5,y,z, x,y+height,z,
    ],3));
    g.computeVertexNormals();
    const material=surface(color,.94).clone();
    material.side=THREE.DoubleSide;
    root.add(new THREE.Mesh(g,material));
  }
  mountain(1.63,1.48,.68,.47,0x63726f,3.756);
  mountain(2.18,1.48,.78,.43,0x758684,3.754);
  mountain(1.89,1.47,1.17,.25,0x9b9c8d,3.752);
  for(const [x,h] of [[1.51,.18],[1.61,.14],[2.32,.21],[2.43,.154]]){
    mountain(x,1.42,.129,h,0x4a5a48,3.748);
  }
  const moon=new THREE.Mesh(new THREE.CircleGeometry(.068,24),new THREE.MeshStandardMaterial({
    color:0xe6ca96,roughness:.82,side:THREE.DoubleSide,
  }));
  moon.position.set(2.246,1.933,3.751);
  root.add(moon);

  const runnerX=-.71, runnerZ=3.11;
  box(root,runnerX,.008,runnerZ,1.48,.015,1.04,0x4f3430);
  box(root,runnerX,.016,runnerZ,1.36,.004,.93,0x967253);
  box(root,runnerX,.020,runnerZ,1.31,.004,.88,0x673c31);
  for(const z of [2.775,3.444]){
    box(root,runnerX,.023,z,1.13,.003,.021,0xa2815b);
    for(let i=0;i<7;i++){
      const mark=box(root,runnerX+(i-3)*.135,.025,z+.033,.036,.004,.036,0xc09766);
      mark.rotation.y=Math.PI/4;
    }
  }

  const switchPanel=new THREE.Group();
  switchPanel.name='Entry wall | chandelier switch';
  switchPanel.userData.chandelierAction=true;
  root.add(switchPanel);
  box(switchPanel,.378,1.253,3.83,.102,.167,.030,bronze);
  box(switchPanel,.378,1.259,3.804,.064,.107,.029,0x40281e);
  const lever=box(switchPanel,.378,1.259,3.777,.026,.062,.035,0xdbc5a4);
  const mountLights=[];
  for(const x of [-1.87,3.21]){
    const mount=new THREE.Mesh(new THREE.CylinderGeometry(.064,.064,.028,28),surface(bronze,.44,.53));
    mount.rotation.x=Math.PI/2;
    mount.position.set(x,1.945,3.825);
    root.add(mount);
    const bend=new THREE.CatmullRomCurve3([
      new THREE.Vector3(x,1.929,3.819),new THREE.Vector3(x,1.858,3.754),
      new THREE.Vector3(x,1.856,3.640),new THREE.Vector3(x,1.916,3.615),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(bend,14,.015,8),surface(bronze,.41,.5)));
    const shade=new THREE.Mesh(new THREE.LatheGeometry([
      [.082,0],[.080,.008],[.058,.147],[.056,.152],[.051,.147],
    ].map(p=>new THREE.Vector2(...p)),24),new THREE.MeshStandardMaterial({
      color:0xe0c49a,side:THREE.DoubleSide,roughness:.91,emissive:0xb9763c,emissiveIntensity:.23,
    }));
    shade.position.set(x,1.914,3.615);
    root.add(shade);
    const glow=new THREE.PointLight(0xffc196,3.65,3.45,2);
    glow.position.set(x,1.96,3.43);
    scene.add(glow);
    mountLights.push(glow);
  }
  return {
    root, console, switchPanel, mountLights,
    show(visible){root.visible=visible;},
    setSwitch(level){lever.rotation.x=(.5-level)*.69;},
  };
}
