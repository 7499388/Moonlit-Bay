import * as THREE from 'three';

const {lerp,smoothstep}=THREE.MathUtils;
const center=3.40, railY=4.005, depth=-3.255, topY=3.925;
const fabricWidth=90, fabricHeight=24;
const brass=new THREE.MeshStandardMaterial({color:0xc49556,metalness:.62,roughness:.38});
const goldThread=new THREE.MeshStandardMaterial({color:0x9e7548,metalness:.33,roughness:.68,side:THREE.DoubleSide});
const edgeThread=new THREE.MeshStandardMaterial({color:0x702a39,roughness:.83,side:THREE.DoubleSide});
const velvet=new THREE.MeshPhysicalMaterial({
  color:0x641725,roughness:.84,sheen:.62,sheenColor:0xb16574,sheenRoughness:.92,
  emissive:0x697ebd,emissiveIntensity:0,vertexColors:true,side:THREE.DoubleSide,
});

export function makeWindowCurtains(scene,room){
  room?.traverse(node=>{
    if(node.userData.name?.startsWith('Curtain | '))node.visible=false;
  });
  const clothMaterial=velvet.clone();
  const fixture=new THREE.Group();
  fixture.name='Window curtains | velvet and brass';
  scene.add(fixture);
  const rail=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,3.62,20),brass);
  rail.rotation.z=Math.PI/2;
  rail.position.set(center,railY,depth);
  fixture.add(rail);

  function part(group,geometry,material,x,y,z){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  function patch(nx,ny,material){
    const geometry=new THREE.PlaneGeometry(1,1,nx,ny);
    geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
    geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(center,2.35,depth),2.61);
    const mesh=new THREE.Mesh(geometry,material);
    fixture.add(mesh);
    return mesh;
  }
  const ringGeometry=new THREE.TorusGeometry(.044,.006,6,16);
  const profiles=[];
  const picks=[];
  for(const side of [-1,1]){
    const end=center+side*1.81;
    const support=part(fixture,new THREE.CylinderGeometry(.016,.023,.575,12),brass,end-side*.10,railY,-3.53);
    support.rotation.x=Math.PI/2;
    const mount=part(fixture,new THREE.CylinderGeometry(.065,.065,.033,20),brass,end-side*.10,railY,-3.824);
    mount.rotation.x=Math.PI/2;
    const tip=part(fixture,new THREE.SphereGeometry(.056,14,10),brass,end,railY,depth);
    tip.scale.set(1.38,.83,.83);

    const cloth=patch(fabricWidth,fabricHeight,clothMaterial);
    cloth.name=side<0?'Window curtains | left velvet':'Window curtains | right velvet';
    cloth.userData.curtainAction=true;
    cloth.castShadow=true;
    cloth.receiveShadow=true;
    const colors=new Float32Array(cloth.geometry.attributes.position.count*3);
    cloth.geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    for(let j=0;j<=fabricHeight;j++)for(let i=0;i<=fabricWidth;i++){
      const f=.86+.14*Math.cos(i*.63+j*.08)+.026*Math.sin(i*1.23+j*.55);
      colors.set([f+.052,f,f+.016],(j*(fabricWidth+1)+i)*3);
    }

    const hems=[patch(fabricWidth,1,goldThread),patch(fabricWidth,1,goldThread)];
    const inner=patch(1,fabricHeight,edgeThread);
    const tieback=patch(fabricWidth,2,goldThread);
    const rings=Array.from({length:10},()=>part(fixture,ringGeometry,brass,0,railY,depth));
    for(const ring of rings)ring.rotation.y=Math.PI/2;
    const drops=rings.map(()=>part(fixture,new THREE.CylinderGeometry(.006,.006,1,6),brass,0,0,0));

    const pull=new THREE.Group();
    pull.name='Window curtains | brass tassel';
    pull.position.set(center+side*1.68,3.88,-3.163);
    pull.userData.curtainAction=true;
    fixture.add(pull);
    for(const x of [-.008,.008])part(pull,new THREE.CylinderGeometry(.0058,.0058,2.34,7),goldThread,x,-1.16,0);
    part(pull,new THREE.SphereGeometry(.033,12,9),brass,0,-2.31,0);
    part(pull,new THREE.CylinderGeometry(.026,.051,.127,12),goldThread,0,-2.390,0);
    for(let i=0;i<9;i++){
      const angle=i*Math.PI*2/9;
      const thread=part(pull,new THREE.CylinderGeometry(.003,.005,.104,5),brass,
        Math.cos(angle)*.036,-2.409,Math.sin(angle)*.036);
      thread.rotation.z=Math.cos(angle)*.18;
      thread.rotation.x=-Math.sin(angle)*.18;
    }
    profiles.push({side,cloth,hems,inner,tieback,rings,drops,pull});
    picks.push(cloth,pull);
  }

  const obstruction=new THREE.Mesh(new THREE.BoxGeometry(3.47,3.18,.14));
  obstruction.position.set(center,2.355,-3.223);
  obstruction.visible=false;
  let destination=0,top=0,middle=0,hem=0,start=0,elapsed=1.08,duration=1.08;
  let wave=0,clock=0;
  const point=new THREE.Vector3();
  const along=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  function position(side,u,v,ridge=0){
    const drape=lerp(lerp(top,middle,smoothstep(v,0,.52)),hem,smoothstep(v,.52,1));
    const parkedWidth=.55-.194*Math.sin(Math.PI*v)**2+.086*v**4;
    const width=lerp(parkedWidth,1.654,drape);
    const phase=u*Math.PI*18+.38*Math.sin(v*6.3+u*2.3);
    const sway=wave*Math.sin(clock*8-v*5.3+side*.53)*v*v;
    const crease=lerp(.058,.039,drape);
    const edge=Math.min(1,(1-u)*10);
    const x=center+side*(1.624-width*u)-side*.019*sway*u;
    const y=topY-3.144*v+(.020*Math.cos(phase)+.010*Math.sin(u*12))*v**3;
    const z=depth+(side<0?.012:-.009)+crease*Math.cos(phase)*edge+.020*sway*(.4+.6*u)+ridge;
    return point.set(x,y,z);
  }
  function reshape(mesh,side,nx,ny,u0,u1,v0,v1,lift=0){
    const target=mesh.geometry.attributes.position;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const p=position(side,lerp(u0,u1,i/nx),lerp(v0,v1,j/ny),lift);
      target.setXYZ(j*(nx+1)+i,p.x,p.y,p.z);
    }
    target.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  }
  function updateShape(){
    for(const {side,cloth,hems,inner,tieback,rings,drops,pull} of profiles){
      reshape(cloth,side,fabricWidth,fabricHeight,0,1,0,1);
      reshape(hems[0],side,fabricWidth,1,0,1,.950,.953,.004);
      reshape(hems[1],side,fabricWidth,1,0,1,.960,.962,.0045);
      reshape(inner,side,1,fabricHeight,.987,1,0,1,.004);
      tieback.visible=middle<.16;
      if(tieback.visible)reshape(tieback,side,fabricWidth,2,0,1,.560,.565,.0055);
      for(const [i,ring] of rings.entries()){
        const fabricTop=position(side,i/9,0);
        ring.position.x=fabricTop.x;
        const hook=drops[i];
        hook.position.set(fabricTop.x,(railY-.040+fabricTop.y)/2,(depth+fabricTop.z)/2);
        along.set(0,railY-.040-fabricTop.y,depth-fabricTop.z);
        hook.scale.y=along.length();
        hook.quaternion.setFromUnitVectors(up,along.normalize());
      }
      pull.rotation.z=side*wave*.031*Math.sin(clock*8);
    }
    clothMaterial.emissiveIntensity=.070*hem;
  }
  updateShape();
  return {
    fixture,picks,obstruction,
    get coverage(){return (top+middle+hem)/3;},
    toggle(instant=false){
      destination=1-destination;
      start=top;
      elapsed=0;
      duration=lerp(.42,1.08,Math.abs(destination-start));
      if(instant){
        elapsed=duration;
        top=middle=hem=destination;
        wave=0;
        updateShape();
      }
      return destination===1;
    },
    update(dt){
      if(!dt||(top===destination&&middle===top&&hem===top&&wave===0))return false;
      elapsed=Math.min(duration,elapsed+dt);
      clock+=dt;
      const previous=top;
      top=lerp(start,destination,smoothstep(elapsed,0,duration));
      middle=lerp(middle,top,1-Math.exp(-dt*14));
      hem=lerp(hem,middle,1-Math.exp(-dt*10));
      if(top===destination&&Math.abs(middle-top)<.001)middle=top;
      if(middle===top&&Math.abs(hem-top)<.001)hem=top;
      wave=Math.max(Math.min(1,Math.abs(top-previous)/dt*.58),wave*Math.exp(-dt*5.2));
      if(wave<.002)wave=0;
      updateShape();
      return true;
    },
  };
}
