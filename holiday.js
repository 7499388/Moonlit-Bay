import * as THREE from 'three';

const ovalGeometry=new THREE.SphereGeometry(1,16,10);
const rodGeometry=new THREE.CylinderGeometry(1,1,1,9);
const matte=color=>new THREE.MeshStandardMaterial({color,roughness:.75});
const red=matte(0x9c2538), cream=matte(0xf0ddbf), leather=matte(0x37242a);
const parcelGreen=matte(0x376056),parcelGold=matte(0xd5a773);
const deerCoat=matte(0x9e5e39), hooves=matte(0x39242a), gold=matte(0xe7ae55);
const nightRim=new THREE.MeshStandardMaterial({color:0xe4b963,emissive:0x79501a,emissiveIntensity:.52,roughness:.47,metalness:.24});

function group(parent,x=0,y=0,z=0){
  const child=new THREE.Group();
  child.position.set(x,y,z);
  parent.add(child);
  return child;
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const object=new THREE.Mesh(geometry,material);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}
function oval(parent,material,x,y,z,sx,sy,sz){
  const object=mesh(parent,ovalGeometry,material,x,y,z);
  object.scale.set(sx,sy,sz);
  return object;
}
function rod(parent,material,from,to,radius){
  const start=new THREE.Vector3(...from),end=new THREE.Vector3(...to);
  const offset=end.clone().sub(start);
  const object=mesh(parent,rodGeometry,material);
  object.position.copy(start).addScaledVector(offset,.5);
  object.scale.set(radius,offset.length(),radius);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),offset.normalize());
  return object;
}
function sculpt(points,depth){
  const profile=new THREE.Shape();
  points.forEach(([x,y],index)=>index===0?profile.moveTo(x,y):profile.lineTo(x,y));
  profile.closePath();
  return new THREE.ExtrudeGeometry(profile,{depth,bevelEnabled:false});
}
function starGeometry(){
  return sculpt(Array.from({length:10},(_,i)=>{
    const angle=Math.PI/2+i*Math.PI/5,radius=i%2===0?.102:.046;
    return [radius*Math.cos(angle),radius*Math.sin(angle)];
  }),.034).translate(0,0,-.017);
}
function makeFlight(scene){
  const flight=group(scene,1.65,3.07,-5.35);
  flight.name='Sleigh and reindeer';
  flight.visible=false;
  const sled=group(flight,-.22);
  mesh(sled,sculpt([[-.24,-.015],[.29,-.015],[.385,.11],[.25,.075],[-.15,.083],[-.28,.17]],.10),red,0,0,-.05);
  for(const z of [-.056,.056]){
    rod(sled,nightRim,[-.25,-.065,z],[.30,-.065,z],.012);
    rod(sled,nightRim,[.30,-.065,z],[.389,.009,z],.012);
    rod(sled,nightRim,[.389,.009,z],[.399,.047,z],.012);
    for(const x of [-.17,.20])rod(sled,nightRim,[x,-.064,z],[x,-.012,z],.010);
    const sideRail=[[-.267,.14,z],[-.173,.076,z],[.229,.056,z],[.373,.119,z]];
    for(let i=1;i<sideRail.length;i++)rod(sled,nightRim,sideRail[i-1],sideRail[i],.0064);
  }
  oval(sled,leather,-.165,.108,-.017,.090,.084,.062);
  oval(sled,parcelGold,-.172,.168,-.017,.043,.019,.034);
  for(const [x,y,z,size,color] of [[-.186,.18,.019,.075,parcelGreen],[-.099,.095,.046,.062,red]]){
    mesh(sled,new THREE.BoxGeometry(size,size*.82,size*.73),color,x,y,z);
    mesh(sled,new THREE.BoxGeometry(size*.15,size*.83,size*.75),parcelGold,x,y,z);
  }
  oval(sled,red,.01,.133,0,.105,.111,.069);
  rod(sled,leather,[-.077,.112,.003],[.098,.112,.003],.015);
  oval(sled,nightRim,.028,.113,.070,.016,.014,.005);
  oval(sled,cream,.061,.238,0,.062,.056,.057);
  oval(sled,red,.038,.279,0,.066,.041,.053).rotation.z=.29;
  oval(sled,cream,-.020,.305,0,.019,.019,.018);
  oval(sled,cream,.087,.213,.01,.045,.050,.049);
  rod(sled,red,[.045,.172,.014],[.155,.137,.022],.024);
  oval(sled,cream,.160,.137,.022,.029,.021,.023);

  const deerLegs=[];
  for(const x of [.39,.77]){
    const deer=group(flight,x,.070);
    oval(deer,deerCoat,0,0,0,.122,.052,.047);
    oval(deer,deerCoat,.086,.051,0,.041,.078,.036).rotation.z=-.39;
    oval(deer,deerCoat,.128,.111,0,.058,.034,.028);
    oval(deer,cream,-.107,.035,0,.036,.023,.024).rotation.z=-.40;
    oval(deer,hooves,.180,.105,.002,.013,.013,.012);
    oval(deer,leather,.148,.119,.022,.006,.006,.004);
    for(const z of [-.027,.027]){
      oval(deer,deerCoat,.116,.142,z,.024,.013,.008).rotation.z=.38;
      rod(deer,nightRim,[.080,.031,z],[.111,.071,z],.007);
      rod(deer,gold,[.106,.128,z],[.083,.210,z],.008);
      rod(deer,gold,[.096,.173,z],[.133,.195,z],.006);
      rod(deer,gold,[.085,.19,z],[.054,.202,z],.006);
      for(const foot of [-.074,.066]){
        const thigh=group(deer,foot,-.024,z);
        rod(thigh,deerCoat,[0,0,0],[.014,-.069,0],.012);
        rod(thigh,hooves,[.014,-.069,0],[.045,-.097,0],.009);
        deerLegs.push(thigh);
      }
    }
  }
  rod(flight,nightRim,[-.07,.131,.027],[.45,.087,.027],.0045);
  rod(flight,nightRim,[.46,.092,-.026],[.82,.095,-.026],.0045);
  const wakePositions=new Float32Array(22*3);
  const wakeColors=new Float32Array(22*3);
  for(let i=0;i<22;i++){
    const depth=(i%11)/10;
    wakeColors.set([.39-depth*.18,.56-depth*.24,.70-depth*.26],i*3);
  }
  const wakeGeometry=new THREE.BufferGeometry();
  wakeGeometry.setAttribute('position',new THREE.BufferAttribute(wakePositions,3));
  wakeGeometry.setAttribute('color',new THREE.BufferAttribute(wakeColors,3));
  const wake=new THREE.Points(wakeGeometry,new THREE.ShaderMaterial({
    vertexShader:`
      attribute vec3 color;
      varying vec3 tint;
      void main(){
        tint=color;
        gl_PointSize=2.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float trailAlpha;
      varying vec3 tint;
      void main(){
        float falloff=1.-smoothstep(.07,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint,falloff*trailAlpha);
        #include <colorspace_fragment>
      }`,
    uniforms:{trailAlpha:{value:0}},transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,toneMapped:false,
  }));
  wake.name='Soft snow wake';
  wake.frustumCulled=false;
  wake.renderOrder=4;
  flight.add(wake);
  return {flight,deerLegs,wake,wakePositions};
}

export function makeHolidaySurprises(scene,stockingParts,onFlightFinished,clipFlight){
  const {flight,deerLegs,wake,wakePositions}=makeFlight(scene);
  clipFlight?.(flight);
  let flightTime=0;
  const pickingWindow=new THREE.Shape();
  pickingWindow.moveTo(-1.02,.96);pickingWindow.lineTo(1.02,.96);pickingWindow.lineTo(1.02,2.80);
  pickingWindow.absarc(0,2.80,1.02,0,Math.PI,false);
  pickingWindow.closePath();
  const windowHit=mesh(scene,new THREE.ShapeGeometry(pickingWindow),
    new THREE.MeshBasicMaterial({visible:false,side:THREE.DoubleSide}),3.4,0,-3.80);
  windowHit.userData.holidayAction='sleigh';

  const effects=new Map();
  const anchorXs=[-.65,0,.65];
  const kinds=['bell','bauble','star'];
  const bauble=new THREE.MeshStandardMaterial({color:0xc03545,roughness:.28,metalness:.25});
  const bellGeometry=new THREE.LatheGeometry([
    new THREE.Vector2(.082,-.080), new THREE.Vector2(.077,-.067),
    new THREE.Vector2(.050,-.046),new THREE.Vector2(.037,.041),
    new THREE.Vector2(.018,.069),new THREE.Vector2(0,.069)
  ],18);
  const tops=[];
  for(let i=0;i<kinds.length&&stockingParts.length;i++){
    const id=kinds[i],x=anchorXs[i];
    const pivot=group(scene,x,1.71,-3);
    pivot.userData.holidayAction=id;
    for(const part of stockingParts){
      if(Math.abs(part.getWorldPosition(new THREE.Vector3()).x-x)<.16){
        part.userData.holidayAction=id;
        pivot.attach(part);
      }
    }
    tops.push(pivot);
    const item=group(scene,x,1.22,-2.965);
    if(id==='bell'){
      mesh(item,bellGeometry,nightRim);
      oval(item,gold,0,-.068,.003,.023,.025,.023);
      mesh(item,new THREE.TorusGeometry(.020,.005,6,12),gold,0,.079);
    }else if(id==='bauble'){
      oval(item,bauble,0,0,0,.081,.081,.081);
      rod(item,nightRim,[0,.070,0],[0,.097,0],.026);
    }else{
      mesh(item,starGeometry(),nightRim);
    }
    item.visible=false;
    effects.set(id,{item,pivot,elapsed:3.45});
  }

  return {
    targets:[windowHit,...tops],
    play(id){
      if(id==='sleigh'){
        if(flight.visible)return false;
        flightTime=0;flight.visible=true;
        return true;
      }
      const effect=effects.get(id);
      if(!effect||effect.elapsed<3.45)return false;
      effect.elapsed=0;
      return true;
    },
    update(dt){
      if(flight.visible){
        flightTime=Math.min(4.9,flightTime+dt);
        const phase=flightTime/4.9;
        const approach=Math.sin(Math.PI*phase);
        flight.position.x=1.20+phase*4.32;
        flight.position.y=2.90+approach*.23+Math.sin(phase*12)*.035;
        flight.position.z=-5.47+approach*.88;
        flight.rotation.y=-.10*Math.cos(phase*Math.PI);
        flight.rotation.z=.041*Math.sin(phase*14);
        deerLegs.forEach((leg,i)=>{leg.rotation.z=.42*Math.sin(flightTime*7+Math.PI*(i%2)+i*.14);});
        wake.material.uniforms.trailAlpha.value=approach*.45;
        for(let index=0;index<wakePositions.length/3;index++){
          const age=(flightTime*.84+index*.618034)%1;
          const side=Math.sin(index*12.1+age*4);
          wakePositions[index*3]=-.48-age*.94;
          wakePositions[index*3+1]=-.025-age*.15+.066*side;
          wakePositions[index*3+2]=-.05+side*.15;
        }
        wake.geometry.attributes.position.needsUpdate=true;
        if(phase>=1){
          flight.visible=false;
          onFlightFinished();
        }
      }
      for(const effect of effects.values()){
        if(effect.elapsed>=3.45)continue;
        effect.elapsed=Math.min(3.45,effect.elapsed+dt);
        const t=effect.elapsed;
        effect.pivot.rotation.z=.125*Math.sin(t*20)*Math.max(0,1-t*2);
        effect.item.visible=t>=.11&&t<3.45;
        const drop=THREE.MathUtils.clamp((t-.11)/.54,0,1);
        const bounce=THREE.MathUtils.clamp((t-.65)/.36,0,1);
        effect.item.position.y=THREE.MathUtils.lerp(1.21,.344,drop*drop)+.105*Math.sin(Math.PI*bounce);
        effect.item.rotation.y=drop*1.35;
        effect.item.rotation.z=.26*(1-drop)*Math.sin(drop*Math.PI*2);
        effect.item.scale.setScalar(Math.max(.001,1-THREE.MathUtils.smoothstep(t,3.08,3.45)));
      }
    }
  };
}
