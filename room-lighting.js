import * as THREE from 'three';

export const lightingPresets={
  living:{ambient:1.11,key:46,window:1,fire:1,candles:1,mix:0,exposure:1,chandelier:true},
  hearth:{ambient:1.04,key:31,window:.62,fire:1.28,candles:1.14,mix:.40,exposure:.98,chandelier:false},
  moon:{ambient:1.11,key:21,window:1.77,fire:.72,candles:.82,mix:-1,exposure:.95,chandelier:false},
  candle:{ambient:1.18,key:41,window:.77,fire:1.22,candles:1.95,mix:1,exposure:1.01,chandelier:false},
};

const shadowCasters=new Set([
  'Bookshelf | cabinet','Lounge | sofa','Lounge | floor lamp',
  'Interior | sideboard','Interior | entry bench','Interior | bay tree',
  'Foreground | table top','Foreground | table leg',
  'Foreground | gift console top','Foreground | gift console leg',
  'Hearth | slate bed','Hearth | tool stand','Hearth | firewood basket',
  'Reading corner | cabinet',
]);
const shadowReceivers=new Set([
  'Architecture | floor','Architecture | left wall','Architecture | right wall',
  'Back wall | left','Back wall | right','Back wall | under window',
  'Rug | woven surface','Foreground | table top','Foreground | gift console top','Hearth | slate bed',
]);
export function makeRoomLighting(scene,mood='living'){
  const ambience=new THREE.HemisphereLight(0xb9c8d5,0x5e4132,1.25);
  const coolAmbient=new THREE.Color(0xb9c8d5), warmAmbient=new THREE.Color(0xffecd9);
  const darkGround=new THREE.Color(0x5e4132), warmGround=new THREE.Color(0x926e54);
  const ceilingBounce=new THREE.PointLight(0xffd0a6,0,9.5,2);
  ceilingBounce.name='Chandelier | reflected entry light';
  ceilingBounce.position.set(.3,3.55,2.45);
  const leftKey=new THREE.SpotLight(0xffcd99,83,12,.83,.91,2);
  leftKey.position.set(-3.05,3.95,1.67);
  leftKey.target.position.set(-1.24,.27,-2.45);
  leftKey.shadow.mapSize.set(1024,1024);
  leftKey.shadow.camera.near=.44;
  leftKey.shadow.camera.far=11;
  leftKey.shadow.bias=-.00025;
  leftKey.shadow.normalBias=.017;
  leftKey.shadow.radius=2;
  const windowKey=new THREE.SpotLight(0x96beff,53,9,.94,.85,2);
  windowKey.position.set(3.55,3.18,-3.97);
  windowKey.target.position.set(1.00,.17,-.49);
  const windowFill=new THREE.PointLight(0x84aaf1,23,10,2);
  windowFill.position.set(3.70,2.83,-2.57);
  scene.add(ambience,leftKey,leftKey.target,windowKey,windowKey.target,windowFill,ceilingBounce);
  const moon={value:1};
  const spruce=new THREE.PointLight(0xffbb69,1,2.75,1.34);
  spruce.position.set(-3.42,1.03,-1.04);
  scene.add(spruce);
  const neutralKey=new THREE.Color(0xffcd99), goldenKey=new THREE.Color(0xffac6a);
  const moonAmbient=new THREE.Color(0x87a8e0), goldenAmbient=new THREE.Color(0xe5b890);
  const moonGround=new THREE.Color(0x51485a), goldenGround=new THREE.Color(0x84624c);
  let target=lightingPresets[mood], ceiling=0, curtain=0;
  const {chandelier,...level}={...target};
  const fields=Object.keys(level);
  function updateLights(){
    const warmth=Math.max(0,level.mix), blue=Math.max(0,-level.mix);
    moon.value=level.window*(1-.95*curtain)*(.96-.42*ceiling);
    spruce.intensity=.84+.45*warmth-.29*blue;
    ambience.intensity=level.ambient+.73*ceiling;
    ambience.color.copy(coolAmbient).lerp(goldenAmbient,warmth).lerp(moonAmbient,blue).lerp(warmAmbient,ceiling);
    ambience.groundColor.copy(darkGround).lerp(goldenGround,warmth).lerp(moonGround,blue).lerp(warmGround,ceiling);
    ceilingBounce.intensity=20*ceiling;
    leftKey.color.lerpColors(neutralKey,goldenKey,warmth);
    leftKey.intensity=level.key;
    windowKey.intensity=41*level.window*(1-.947*curtain);
    windowFill.intensity=12*level.window*(1-.967*curtain);
  }
  updateLights();

  return {
    moon,
    setCeilingLevel(level){
      ceiling=level;
      updateLights();
    },
    setCurtainCoverage(level){
      curtain=level;
      updateLights();
    },
    setMood(name){target=lightingPresets[name];},
    update(dt){
      if(fields.some(key=>level[key]!==target[key])){
        const rate=1-Math.exp(-dt*5.5);
        for(const key of fields){
          const value=level[key]+(target[key]-level[key])*rate;
          level[key]=Math.abs(value-target[key])<.002?target[key]:value;
        }
        updateLights();
      }
      return level;
    },
    attach(model){
      model.traverse(node=>{
        const name=node.userData.name;
        if(shadowCasters.has(name)||name?.startsWith('Furniture | ')){
          node.traverse(part=>{if(part.isMesh)part.castShadow=true;});
        }
        if(shadowReceivers.has(name))node.traverse(part=>{if(part.isMesh)part.receiveShadow=true;});
      });
    },
    setQuality(renderer,mode){
      const enabled=mode==='high';
      if(renderer.shadowMap.enabled!==enabled){
        renderer.shadowMap.enabled=enabled;
        leftKey.castShadow=enabled;
        if(enabled)renderer.shadowMap.needsUpdate=true;
      }
    },
    refreshShadows(renderer){
      if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
    },
  };
}
