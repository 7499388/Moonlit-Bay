import * as THREE from 'three';

const flameVertex=`
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }`;

const flameFragment=`
  uniform float time;
  uniform float seed;
  uniform float layerOpacity;
  uniform float layerHeat;
  varying vec2 vUv;

  float hash(vec2 p){
    return fract(sin(dot(p,vec2(23.81,81.29)))*12457.53);
  }
  float noise(vec2 p){
    vec2 cell=floor(p), uv=fract(p);
    vec2 weight=uv*uv*(3.0-2.0*uv);
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),weight.x),
               mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),weight.x),weight.y);
  }
  float turbulent(vec2 p){
    return .57*noise(p)+.28*noise(p*2.13)+.15*noise(p*4.37);
  }
  float tongue(vec2 p,float anchor,float span,float rise,float variation,float detail){
    float altitude=p.y/rise;
    float curl=pow(clamp(altitude,0.0,1.0),1.25)
      *(.096*sin(altitude*6.3-time*2.9+variation)
       +.105*(noise(vec2(altitude*3.7-time*.87,variation+seed))-.5));
    float taper=max(.002,span*pow(max(0.0,1.035-altitude),.92));
    float width=taper*(.74+.52*detail);
    float distanceFromCenter=abs(p.x-anchor-curl);
    float silhouette=1.0-smoothstep(width*.32,width+.012,distanceFromCenter);
    float top=1.0-smoothstep(.72,1.025,altitude+(detail-.5)*.28);
    return silhouette*top;
  }
  void main(){
    vec2 p=vUv;
    float detail=turbulent(vec2(p.x*9.2+seed,p.y*6.0-time*2.48));
    float highDetail=noise(vec2(p.x*30.0+seed,p.y*14.0-time*3.6));
    float left=tongue(p,.25,.151,.61+.105*sin(time*2.8+seed),3.0,detail);
    float middle=tongue(p,.50,.176,.78+.115*sin(time*2.2+1.4+seed),5.4,detail);
    float right=tongue(p,.74,.152,.55+.13*sin(time*2.9+2.7+seed),9.4,detail);
    float flicker=tongue(p,.60,.079,.42+.064*sin(time*3.3+seed),13.0,detail);
    float shape=1.0-(1.0-left)*(1.0-middle)*(1.0-right)*(1.0-flicker);
    float visible=shape*smoothstep(0.008,.105,p.y)
      *smoothstep(.015,.14,p.x)*(1.0-smoothstep(.86,.99,p.x));
    float energy=clamp(shape*(.98-p.y*.83)+detail*.37+highDetail*.086-.10,0.0,1.0);
    vec3 red=vec3(.72,.056,.007);
    vec3 amber=vec3(1.9,.46,.026);
    vec3 core=vec3(2.95,1.49,.33);
    vec3 color=mix(red,amber,smoothstep(.16,.58,energy));
    color=mix(color,core,smoothstep(.50,.98,energy))*layerHeat;
    gl_FragColor=vec4(color,visible*layerOpacity*(.80+.20*highDetail));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const emberVertex=`
  uniform float pointScale;
  attribute float brightness;
  varying float vBrightness;
  void main(){
    vBrightness=brightness;
    vec4 viewPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*viewPosition;
    gl_PointSize=pointScale*(1.0+.60*brightness);
  }`;
const emberFragment=`
  varying float vBrightness;
  void main(){
    float distanceToCenter=length(gl_PointCoord-.5)*2.0;
    float falloff=(1.0-smoothstep(.05,1.0,distanceToCenter))*vBrightness;
    gl_FragColor=vec4(1.,.28,.040,falloff*.66);
    #include <colorspace_fragment>
  }`;

export function makeHearth(scene,room){
  const emberMaterials=new Set();
  const woodMaterials=new Set();
  const blockers=[];
  room.traverse(node=>{
    const name=node.userData.name;
    if(name==='Hearth | tool stand'||name==='Hearth | firewood basket')blockers.push(node);
    const materials=name==='Hearth | glowing wood splits'?woodMaterials:
      name==='Hearth | ember bed'?emberMaterials:null;
    if(!materials)return;
    node.traverse(part=>{
      if(part.material?.emissiveIntensity&&part.material.emissive.getHex()!==0){
        materials.add(part.material);
      }
    });
  });
  const flameSheets=[
    {x:.105,y:.44,z:-3.57,width:1.14,height:1.06,angle:.31,seed:4.0,opacity:.67,heat:.83},
    {x:-.06,y:.40,z:-3.43,width:1.22,height:1.00,angle:-.19,seed:0,opacity:.91,heat:1.10},
    {x:-.20,y:.42,z:-3.52,width:.83,height:.91,angle:.73,seed:8.0,opacity:.47,heat:1.04},
  ].map(layer=>{
    const material=new THREE.ShaderMaterial({vertexShader:flameVertex,fragmentShader:flameFragment,
      uniforms:{time:{value:0},seed:{value:layer.seed},layerOpacity:{value:layer.opacity},
        layerHeat:{value:layer.heat}},
      side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(layer.width,layer.height),material);
    mesh.position.set(layer.x,layer.y+layer.height/2,layer.z);
    mesh.rotation.y=layer.angle;
    scene.add(mesh);
    return mesh;
  });
  const fireLight=new THREE.PointLight(0xff8643,9,3.1,2);
  fireLight.position.set(-.08,.71,-3.39);
  const reflectedLight=new THREE.PointLight(0xffa257,6,5.35,1.65);
  reflectedLight.position.set(.02,.91,-2.78);
  const floorGlow=new THREE.Mesh(new THREE.PlaneGeometry(3.27,2.37),
    new THREE.ShaderMaterial({
      vertexShader:flameVertex,
      fragmentShader:`
        uniform float pulse;
        varying vec2 vUv;
        void main(){
          vec2 d=(vUv-vec2(.5,.31))*vec2(2.05,1.41);
          float falloff=1.0-smoothstep(.12,1.0,length(d));
          float boundary=smoothstep(0.,.12,vUv.y)*(1.-smoothstep(.68,1.,vUv.y));
          float intensity=falloff*falloff*boundary*pulse;
          gl_FragColor=vec4(.90,.26,.057,intensity);
          #include <colorspace_fragment>
        }`,
      uniforms:{pulse:{value:.15}},transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,toneMapped:false,
    }));
  floorGlow.rotation.x=-Math.PI/2;
  floorGlow.position.set(0,.020,-1.97);
  scene.add(fireLight,reflectedLight,floorGlow);

  const sparkCount=26;
  let visibleSparks=sparkCount;
  const positions=new Float32Array(sparkCount*3);
  const brightness=new Float32Array(sparkCount);
  const sparkGeometry=new THREE.BufferGeometry();
  sparkGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  sparkGeometry.setAttribute('brightness',new THREE.BufferAttribute(brightness,1));
  const sparkMaterial=new THREE.ShaderMaterial({vertexShader:emberVertex,fragmentShader:emberFragment,
    uniforms:{pointScale:{value:Math.min(2.7,devicePixelRatio*2.1)}},transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const sparks=new THREE.Points(sparkGeometry,sparkMaterial);
  sparks.frustumCulled=false;
  scene.add(sparks);
  const baseline=[...emberMaterials].map(material=>[material,material.emissiveIntensity]);
  const woodBaseline=[...woodMaterials].map(material=>[material,material.emissiveIntensity]);

  return {
    blockers,
    setQuality(profile){
      visibleSparks=profile.embers;
      sparkGeometry.setDrawRange(0,visibleSparks);
      sparkMaterial.uniforms.pointScale.value=Math.min(2.9,profile.pixelRatio*2.1);
      flameSheets.forEach((flame,index)=>{flame.visible=index<profile.flames;});
    },
    update(time,lightScale=1){
      const pulse=.62+.22*Math.sin(time*4.6)+.11*Math.sin(time*7.2+1.7)+.035*Math.sin(time*15.1);
      fireLight.intensity=(5.1+3.5*pulse)*lightScale;
      fireLight.position.x=-.08+.12*Math.sin(time*2.3);
      reflectedLight.intensity=(3.25+2.25*pulse)*lightScale;
      floorGlow.material.uniforms.pulse.value=(.033+.061*pulse)*lightScale;
      for(const flame of flameSheets)flame.material.uniforms.time.value=time;
      for(const [material,value] of baseline){
        material.emissiveIntensity=value*(.46+.57*pulse);
      }
      for(const [index,[material,value]] of woodBaseline.entries()){
        const heat=.67+.21*Math.sin(time*2.4+index*1.9)+.09*Math.sin(time*7.2-index);
        material.emissiveIntensity=value*heat;
      }
      for(let index=0;index<visibleSparks;index++){
        const phase=(time*(.27+(index%4)*.055)+index*.61803399)%1;
        const sway=Math.sin(time*2.1+index*5.17);
        const offset=index*3;
        positions[offset]=.48*Math.sin(index*4.7)+phase*.081*sway;
        positions[offset+1]=.42+phase*(.32+(index%5)*.118);
        positions[offset+2]=-3.27-.25*((index%7)/6)+.048*sway;
        brightness[index]=(.44+(index%4)*.14)*Math.sin(Math.PI*phase)*(1-phase*.64);
      }
      sparkGeometry.attributes.position.needsUpdate=true;
      sparkGeometry.attributes.brightness.needsUpdate=true;
    },
  };
}
