import {woodland} from './forest.js?v=59';
import * as THREE from 'three';

const windowCenter=3.4;
const windowRadius=1.044;
const maskValue=1;

const skyVertex=`
 varying vec2 sky;
 void main(){
  sky=(modelMatrix*vec4(position,1.0)).xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 }`;
const skyFragment=`
 varying vec2 sky;
 float rand(vec2 p){
  return fract(sin(dot(p,vec2(37.14,97.91)))*47593.22);
 }
 void main(){
  vec3 color=mix(vec3(.014,.050,.085),vec3(.002,.008,.026),smoothstep(.1,5.1,sky.y));
  vec2 coord=sky*8.3, cell=floor(coord);
  float value=rand(cell);
  vec2 position=vec2(rand(cell+14.),rand(cell+39.))*.60+.2;
  float stars=(1.-smoothstep(.020,.087,length(fract(coord)-position)))
    * smoothstep(.865,1.,value)*smoothstep(.6,2.2,sky.y);
  vec2 moonVector=(sky-vec2(3.82,2.71));
  float edge=1.-smoothstep(.095,.116,length(moonVector));
  float shadow=smoothstep(.087,.106,length(moonVector-vec2(-.037,.023)));
  float halo=exp(-length(moonVector)*8.)*.044;
  color+=vec3(.50,.72,1.)*stars*.78
    +vec3(.52,.68,.90)*halo+vec3(.78,.69,.46)*edge*shadow;
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`;
const auroraFragment=`
 uniform float time;
 varying vec2 sky;
 void main(){
  float x=sky.x;
  float wave=2.39+.19*sin(x*1.43+time*.22)+.073*sin(x*3.8-time*.22);
  float y=sky.y-wave;
  float band=exp(-abs(y)*mix(5.5,12.0,smoothstep(.0,.16,-y)));
  float fine=.66+.15*sin(x*27.0+y*6.0+time*.25)+.15*sin(x*55.0-time*.35);
  float folds=.7+.3*sin(x*2.2-time*.31+sin(x*4.7)*.39);
  float range=1.-smoothstep(.16,.85,abs(y));
  vec3 color=mix(vec3(.025,.32,.22),vec3(.035,.23,.43),smoothstep(.06,.55,y));
  gl_FragColor=vec4(color,band*range*folds*fine*.51);
  #include <colorspace_fragment>
 }`;
const frostFragment=`
 varying vec2 sky;
 float random(vec2 p){
  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
 }
 float ice(vec2 p){
  vec2 cell=floor(p);
  vec2 v=fract(p)-vec2(random(cell+2.),random(cell+5.))*.5-.25;
  float r=length(v);
  float angle=atan(v.y,v.x+.00001)+random(cell+15.)*2.;
  float needles=1.-smoothstep(.035,.125,abs(sin(3.*angle))*r);
  return needles*(1.-smoothstep(.06,.31,r))*smoothstep(.13,.53,random(cell+7.));
 }
 void main(){
  float ax=abs(sky.x-3.4);
  float boundary=1.044-length(vec2(ax,max(0.,sky.y-2.8)));
  float sill=sky.y-1.;
  float edge=min(boundary,sill);
  float margin=.12+.045*sin(sky.y*13.4+sky.x*9.3)+.037*sin(sky.y*29.+sky.x*8.);
  float drift=(1.-smoothstep(.01,margin,edge))*.47;
  float dust=(1.-smoothstep(.005,.26,edge))*random(floor(sky*240.))*.16;
  float shards=ice(sky*14.)*(1.-smoothstep(.025,.28,edge))*.32;
  vec3 color=mix(vec3(.43,.68,.84),vec3(.72,.85,.93),smoothstep(1.,3.85,sky.y)*.72);
  gl_FragColor=vec4(color,clamp(drift+dust+shards,0.,.64));
  #include <colorspace_fragment>
 }`;
const snowVertex=`
 uniform float time;
 uniform float pixelRatio;
 attribute float seed;
 attribute float depthLayer;
 varying float alpha;
 varying float nearFlake;
 void main(){
  vec3 point=position;
  float cycle=fract(seed+time*mix(.043+.034*seed,.090+.090*seed,depthLayer));
  point.y=4.35-cycle*4.10;
  point.x+=sin(time*.51+seed*119.)*mix(.075,.22,depthLayer)+cycle*.51;
  alpha=smoothstep(.01,.17,cycle)*(1.-smoothstep(.81,1.,cycle))*mix(.46,.88,depthLayer);
  nearFlake=depthLayer;
  vec4 view=modelViewMatrix*vec4(point,1.);
  float perspective=projectionMatrix[2][3] == 0.0 ? 1.0 : clamp(4.9/(-view.z),.72,1.65);
  gl_PointSize=mix(.80+.59*seed,1.38+1.08*seed,depthLayer)*perspective*pixelRatio;
  gl_Position=projectionMatrix*view;
 }`;
const snowFragment=`
 varying float alpha;
 varying float nearFlake;
 void main(){
  float roundness=1.0-smoothstep(.11,.56,length(gl_PointCoord-.5));
  gl_FragColor=vec4(mix(vec3(.37,.58,.83),vec3(.74,.85,.99),nearFlake),roundness*alpha);
  #include <colorspace_fragment>
 }`;

function clipped(material){
  material.stencilWrite=true;
  material.stencilFunc=THREE.EqualStencilFunc;
  material.stencilRef=maskValue;
  material.stencilWriteMask=0;
  return material;
}

export function makeWinterWindow(scene){
  const outline=new THREE.Shape();
  outline.moveTo(-windowRadius,1);
  outline.lineTo(windowRadius,1);
  outline.lineTo(windowRadius,2.80);
  outline.absarc(0,2.8,windowRadius,0,Math.PI,false);
  outline.closePath();
  const mask=new THREE.Mesh(new THREE.ShapeGeometry(outline,32),
    new THREE.MeshBasicMaterial({colorWrite:false,depthTest:false,depthWrite:false,
      side:THREE.DoubleSide,stencilWrite:true,stencilRef:maskValue,
      stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp}));
  mask.position.set(windowCenter,0,-3.852);
  mask.renderOrder=-50;
  scene.add(mask);
  const frost=new THREE.Mesh(mask.geometry,clipped(new THREE.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:frostFragment,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,toneMapped:false,
  })));
  frost.position.set(windowCenter,0,-3.858);
  frost.renderOrder=7;
  scene.add(frost);

  const sky=new THREE.Mesh(new THREE.PlaneGeometry(76,22),
    clipped(new THREE.ShaderMaterial({vertexShader:skyVertex,fragmentShader:skyFragment,
      depthWrite:false,toneMapped:false})));
  sky.position.set(3.4,5,-19.2);
  sky.renderOrder=-40;
  scene.add(sky);

  const aurora=new THREE.Mesh(new THREE.PlaneGeometry(54,7),
    clipped(new THREE.ShaderMaterial({vertexShader:skyVertex,fragmentShader:auroraFragment,
      uniforms:{time:{value:0}},transparent:true,depthWrite:false,toneMapped:false,
      blending:THREE.AdditiveBlending})));
  aurora.position.set(3.4,3,-12.1);
  aurora.renderOrder=1;
  scene.add(aurora);

  const count=248,positions=new Float32Array(count*3),seeds=new Float32Array(count),
    layers=new Float32Array(count);
  let randomSeed=480217;
  const random=()=>{
    randomSeed=(Math.imul(1664525,randomSeed)+1013904223)>>>0;
    return randomSeed/4294967296;
  };
  for(let i=0;i<count;i++){
    const near=Math.floor((i+1)*89/count)>Math.floor(i*89/count);
    positions[i*3]=(near?.5:-5.1)+random()*(near?6.35:17.3);
    positions[i*3+1]=2.1;
    positions[i*3+2]=near?-4.06-random()*2.15:-6.45-random()*6.8;
    seeds[i]=random();
    layers[i]=Number(near);
  }
  const snowGeometry=new THREE.BufferGeometry();
  snowGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  snowGeometry.setAttribute('seed',new THREE.BufferAttribute(seeds,1));
  snowGeometry.setAttribute('depthLayer',new THREE.BufferAttribute(layers,1));
  const flakes=new THREE.Points(snowGeometry,clipped(new THREE.ShaderMaterial({
    blending:THREE.AdditiveBlending,toneMapped:false,vertexShader:snowVertex,fragmentShader:snowFragment,uniforms:{
      time:{value:0},pixelRatio:{value:Math.min(devicePixelRatio,1.55)}},
    transparent:true,depthWrite:false,toneMapped:false,
  })));
  flakes.renderOrder=2;
  flakes.frustumCulled=false;
  scene.add(flakes);

  return {
    setQuality(profile){
      snowGeometry.setDrawRange(0,profile.snow);
      flakes.material.uniforms.pixelRatio.value=Math.min(profile.pixelRatio,1.65);
    },
    attachLandscape(model){
      const roots=[];
      model.traverse(node=>{
        const name=node.userData.name;
        if(name==='Exterior | render backdrop')node.visible=false;
        if(name==='Exterior | rolling snow banks')roots.push(node);
        if(name==='Exterior | evergreens'||name==='Exterior | snow on fir boughs')node.visible=false;
      });
      const forest=[[-.2,-7,3.75],[1.59,-6.45,2.31],[5.32,-6.98,2.39],[6.74,-7.74,4.76],[3.36,-10.2,2.01,true],[9.6,-8.75,4.97,true],[8.49,-6,3.86]];
      woodland(scene,forest,{stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:maskValue,stencilWriteMask:0});
      for(const root of roots)root.traverse(child=>{
        if(!child.isMesh)return;
        child.material=clipped(new THREE.MeshBasicMaterial({
          color:child.material.color.clone(),side:child.material.side,toneMapped:false,
        }));
      });
    },
    clipFlight(group){
      const copies=new Map();
      group.traverse(node=>{
        if(!node.isMesh&&!node.isPoints)return;
        const material=node.material;
        if(!copies.has(material))copies.set(material,clipped(material.clone()));
        node.material=copies.get(material);
      });
    },
    update(time){
      aurora.material.uniforms.time.value=time;
      flakes.material.uniforms.time.value=time;
    },
  };
}
