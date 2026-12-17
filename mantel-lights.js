import * as THREE from 'three';

function softGlowTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const context=canvas.getContext('2d');
  const gradient=context.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,0.85)');
  gradient.addColorStop(.26,'rgba(255,255,255,0.36)');
  gradient.addColorStop(1,'rgba(255,255,255,0)');
  context.fillStyle=gradient;
  context.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(canvas);
}

export function makeMantelLights(scene, room) {
  const picks=[];
  const lampParts=[];
  const candles=Array.from({length:4},()=>({bright:false,level:.63,flame:null}));
  let hinge=null;
  room.traverse(object=>{
    const name=object.userData.name||'';
    if(name==='Window | bell hinge')hinge=object;
    if(name.startsWith('Window | wreath light '))lampParts.push(object);

    const candle=/^Mantel \| (?:holder|candle|wick|flame) ([1-4])$/.exec(name);
    if(candle){
      const index=Number(candle[1])-1;
      object.userData.mantelAction='candle'+(index+1);
      picks.push(object);
      if(name.startsWith('Mantel | flame '))candles[index].flame=object;
    }else if(name.startsWith('Window | bell ')){
      object.userData.mantelAction='chime';
      if(object.isMesh)picks.push(object);
    }else if(name.startsWith('Window | wreath ')){
      object.userData.mantelAction='wreath';
      if(object.isMesh)picks.push(object);
    }
  });

  const texture=softGlowTexture();
  const lampMaterial=lampParts[0]?.material;
  let wreathLit=false,swingTime=3,wreathLevel=0;
  const bellBase=hinge?.rotation.z??0;
  const candleLights=[];
  for (const candle of candles) {
    if(!candle.flame)continue;
    candle.flame.material=candle.flame.material.clone();
    candle.baseScale=candle.flame.scale.clone();
    const halo=new THREE.Sprite(new THREE.SpriteMaterial({
      map:texture,color:0xffa247,opacity:.07,depthWrite:false,
      transparent:true,blending:THREE.AdditiveBlending,toneMapped:false
    }));
    halo.position.copy(candle.flame.getWorldPosition(new THREE.Vector3()));
    halo.position.z+=.036;
    scene.add(halo);
    candle.halo=halo;
  }
  for(const offset of [0,2]){
    const a=candles[offset].halo;
    const b=candles[offset+1].halo;
    if(!a||!b)continue;
    const light=new THREE.PointLight(0xffb46d,.58,1.47,2);
    light.position.copy(a.position).lerp(b.position,.5);
    light.position.y-=.061;
    light.position.z+=.028;
    scene.add(light);
    candleLights.push({light,offset});
  }

  return {
    picks,
    play(id){
      if(id==='wreath'){
        wreathLit=!wreathLit;
        return wreathLit?'花环的暖灯亮了':'花环恢复微光';
      }
      if(id==='chime'){
        swingTime=0;
        return '黄铜铃铛轻轻摇摆';
      }
      const index=Number(id.slice(-1))-1;
      const candle=candles[index];
      candle.bright=!candle.bright;
      return '第 '+(index+1)+' 盏蜡烛已'+(candle.bright?'调亮':'调暗');
    },
    update(dt,time,lightScale=1){
      const smoothing=1-Math.exp(-dt*7);
      wreathLevel=THREE.MathUtils.lerp(wreathLevel,wreathLit?1:0,smoothing);
      if(lampMaterial)lampMaterial.emissiveIntensity=.34+wreathLevel*2.4;
      if(hinge&&swingTime<3){
        swingTime=Math.min(3,swingTime+dt);
        hinge.rotation.z=bellBase+.48*Math.sin(swingTime*10.4)*Math.exp(-1.48*swingTime)
          *(1-THREE.MathUtils.smoothstep(swingTime,2.55,3));
      }
      for(let index=0;index<candles.length;index++){
        const candle=candles[index];
        if(!candle.flame)continue;
        candle.level=THREE.MathUtils.lerp(candle.level,candle.bright?1.42:.63,smoothing);
        const flicker=1+.06*Math.sin(time*10+index*2)+.04*Math.sin(time*16-index);
        candle.flame.scale.copy(candle.baseScale);
        candle.flame.scale.y*=candle.level*flicker;
        candle.flame.scale.x*=.86+.14*flicker;
        candle.flame.material.emissiveIntensity=1.04*candle.level*flicker*lightScale;
        candle.halo.material.opacity=Math.min(.58,(.045+.12*candle.level*candle.level)*lightScale);
        candle.halo.scale.setScalar(.138+candle.level*.178);
      }
      for(const {light,offset} of candleLights){
        const pair=candles[offset].level+candles[offset+1].level;
        light.intensity=(.25+pair*.282+.04*Math.sin(time*8.6+offset))*lightScale;
      }
    }
  };
}
