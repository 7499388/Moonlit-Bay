import * as THREE from 'three';

function makeSteam(origin){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const brush=canvas.getContext('2d');
  const cloud=brush.createRadialGradient(32,32,1,32,32,31);
  cloud.addColorStop(0,'rgba(255,247,231,.65)');
  cloud.addColorStop(.42,'rgba(255,247,231,.28)');
  cloud.addColorStop(1,'rgba(255,247,231,0)');
  brush.fillStyle=cloud;
  brush.fillRect(0,0,64,64);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return Array.from({length:12},()=>{
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({
      map:texture,opacity:0,transparent:true,depthWrite:false,toneMapped:false,
    }));
    origin.add(sprite);
    return sprite;
  });
}

export function makeTeaTable(model){
  const nodes=new Map();
  model.traverse(node=>{
    const name=node.userData.name;
    if(name?.startsWith('Tea | ')||name==='Foreground | table top')nodes.set(name,node);
  });
  const mug=nodes.get('Tea | mug');
  const nutcracker=nodes.get('Tea | nutcracker');
  const puppet=nodes.get('Tea | nutcracker sway');
  const jaw=nodes.get('Tea | nutcracker jaw');
  const tableTop=new THREE.Box3().setFromObject(nodes.get('Foreground | table top')).max.y;
  for(const prop of [mug,nodes.get('Tea | cookie plate')]){
    prop.position.y+=tableTop-new THREE.Box3().setFromObject(prop).min.y;
  }
  mug.userData.teaAction='mug';
  nutcracker.userData.teaAction='nutcracker';
  const mugRest=mug.position.y;
  const wisps=makeSteam(nodes.get('Tea | steam origin'));
  const mugDuration=1.35,nutcrackerDuration=1.65;
  let mugTime=mugDuration,nutcrackerTime=nutcrackerDuration;
  let visibleWisps=wisps.length;

  return {
    picks:[mug,nutcracker],
    setQuality(profile){
      visibleWisps=profile.steam;
      wisps.forEach((wisp,index)=>{wisp.visible=index<visibleWisps;});
    },
    play(id){
      if(id==='mug'){
        if(mugTime<mugDuration)return false;
        mugTime=0;
      }else{
        if(nutcrackerTime<nutcrackerDuration)return false;
        nutcrackerTime=0;
      }
      return true;
    },
    update(dt,time){
      mugTime=Math.min(mugDuration,mugTime+dt);
      nutcrackerTime=Math.min(nutcrackerDuration,nutcrackerTime+dt);
      const lift=mugTime/mugDuration,sway=nutcrackerTime/nutcrackerDuration;
      const cupEase=Math.sin(Math.PI*lift)**2;
      mug.position.y=mugRest+.083*cupEase;
      mug.rotation.z=.099*Math.sin(lift*Math.PI*2)*cupEase;
      const energy=Math.sin(Math.PI*sway)**1.65;
      puppet.rotation.z=.139*Math.sin(sway*Math.PI*4.5)*energy;
      puppet.rotation.y=.065*Math.sin(sway*Math.PI*3)*energy;
      jaw.rotation.x=.26*Math.max(0,Math.sin(sway*Math.PI*8))*energy;
      for(let index=0;index<visibleWisps;index++){
        const particle=wisps[index];
        const phase=(time*(.42+index%3*.059)+index*.61803399)%1;
        const side=index%2===0?-1:1;
        const swing=Math.sin(time*1.18+phase*6+index*.53);
        particle.position.set(side*.023+phase*.059*swing,
          .018+phase*(.30+.10*cupEase),.021*side+phase*.027*Math.cos(time+index));
        const spread=.035+phase*.091;
        particle.scale.set(spread,spread*1.50,1);
        particle.material.rotation=phase*swing*.64;
        particle.material.opacity=(.205+.24*cupEase)*Math.sin(Math.PI*phase)**1.35;
      }
    },
  };
}
