import * as THREE from 'three';

const descriptions={
  train:'小火车',bear:'毛绒熊',penguin:'小企鹅',plane:'木头飞机',candy:'拐杖糖',tree:'迷你圣诞树'
};

export function makeGiftParcels(room) {
  const parcels=new Map();
  const prizes=[];
  room.traverse(object=>{
    const name=object.userData.name||'';
    const match=/^Gift \| (parcel|lid pivot|reveal) (\d+)$/.exec(name);
    if(match){
      const [,part,id]=match;
      if(!parcels.has(id))parcels.set(id,{opened:false,progress:0,item:null,lastPrize:null});
      const record=parcels.get(id);
      if(part==='parcel')record.root=object;
      if(part==='lid pivot')record.hinge=object;
      if(part==='reveal')record.reveal=object;
    }else if(name.startsWith('Prize | ')){
      prizes.push({key:name.slice('Prize | '.length),object});
      object.visible=false;
    }
  });

  const roots=[];
  for(const [id,parcel] of parcels){
    parcel.root.userData.parcelAction=id;
    roots.push(parcel.root);
  }

  function choosePrize(parcel){
    const choices=prizes.filter(prize=>prize.key!==parcel.lastPrize);
    const chosen=choices[Math.floor(Math.random()*choices.length)];
    parcel.lastPrize=chosen.key;
    const copy=chosen.object.clone(true);
    copy.position.set(0,0,0);
    copy.visible=false;
    parcel.reveal.add(copy);
    return copy;
  }

  return {
    roots,
    closed(id){
      const parcel=parcels.get(id);
      return parcel?.opened===false&&parcel.progress===0;
    },
    toggle(id){
      const parcel=parcels.get(id);
      parcel.opened=!parcel.opened;
      if(!parcel.opened)return {opened:false};
      if(!parcel.item)parcel.item=choosePrize(parcel);
      return {opened:true,prize:descriptions[parcel.lastPrize]};
    },
    update(dt){
      for(const [id,parcel] of parcels){
        if(!parcel.item)continue;
        const direction=parcel.opened?1.55:-2.35;
        parcel.progress=THREE.MathUtils.clamp(parcel.progress+dt*direction,0,1);
        const phase=parcel.progress;
        parcel.hinge.rotation.x=-1.83*THREE.MathUtils.smoothstep(phase,0,.73);
        const reveal=THREE.MathUtils.smoothstep(phase,.26,.96);
        const compact=Number(id)>=6;
        if(reveal>0){
          const lift=compact?.055:.087;
          parcel.item.visible=true;
          parcel.item.position.y=-.08+(.08+lift)*reveal+.056*Math.sin(Math.PI*reveal);
          parcel.item.rotation.y=-.62+.75*reveal;
          const scale=compact?.67:.93;
          parcel.item.scale.setScalar((.55+.45*reveal)*scale);
        }else{
          parcel.item.visible=false;
        }
        if(phase===0&&!parcel.opened){
          parcel.item.removeFromParent();
          parcel.item=null;
        }
      }
    }
  };
}
