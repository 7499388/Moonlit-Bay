import {Box3, MathUtils, Vector3} from 'three';

const duration=3.45;
const opening=.105;
const release=.46;
const impact=1.04;
const clamp01=value=>MathUtils.clamp(value,0,1);

export function makeStockingOrnaments(scene,model){
  const nodes=new Map();
  model.traverse(node=>{
    if(node.userData.name)nodes.set(node.userData.name,node);
  });
  const effects=new Map();
  for(const [id,direction] of [['bell',-1],['bauble',.55],['star',1]]){
    const pivot=nodes.get('Stocking | pivot '+id);
    const mouth=nodes.get('Stocking | mouth '+id);
    const item=nodes.get('Stocking ornament | '+id);
    if(!pivot||!mouth||!item)continue;
    item.visible=false;
    item.position.set(0,0,0);
    scene.add(item);
    const bounds=new Box3().setFromObject(item);
    const floorCenter=-bounds.min.y+.018;
    pivot.userData.stockingAction=id;
    effects.set(id,{pivot,mouth,item,floorCenter,direction,elapsed:duration,
      origin:new Vector3(), lip:new Vector3(), floor:new Vector3()});
  }

  return {
    targets:Array.from(effects.values(),effect=>effect.pivot),
    play(id){
      const effect=effects.get(id);
      if(!effect||effect.elapsed<duration)return false;
      const {mouth,origin,lip,floor,floorCenter,direction}=effect;
      mouth.getWorldPosition(origin);
      origin.y-=.018;
      lip.copy(origin).add(new Vector3(.115*direction,.106,.18));
      floor.copy(lip);
      floor.x+=.145*direction;
      floor.y=floorCenter;
      floor.z+=.55;
      effect.elapsed=0;
      return true;
    },
    update(dt){
      for(const effect of effects.values()){
        if(effect.elapsed>=duration)continue;
        effect.elapsed=Math.min(effect.elapsed+dt,duration);
        const {elapsed:t,pivot,item,origin,lip,floor,direction}=effect;
        const swing=Math.max(0,1-t/1.1);
        pivot.rotation.z=.18*Math.sin(t*17)*swing*swing;
        pivot.rotation.x=-.12*Math.sin(t*12)*swing*swing;
        item.visible=t>=opening&&t<duration;
        if(!item.visible)continue;

        const lift=clamp01((t-opening)/(release-opening));
        const drop=clamp01((t-release)/(impact-release));
        const bounce1=clamp01((t-impact)/.33);
        const bounce2=clamp01((t-impact-.33)/.17);
        const liftEase=lift*lift*(3-2*lift);
        if(t<release){
          item.position.lerpVectors(origin,lip,liftEase);
          item.position.y+=.10*Math.sin(Math.PI*liftEase);
        }else{
          item.position.lerpVectors(lip,floor,drop);
          item.position.y=MathUtils.lerp(lip.y,floor.y,drop*drop)
            +.107*4*bounce1*(1-bounce1)+.024*4*bounce2*(1-bounce2);
        }
        const settle=1-MathUtils.smoothstep(t,impact,impact+.51);
        item.rotation.set(0,direction*(3.6*drop+lift*.42),direction*(.21+.75*drop)*settle);
        const appear=.4+.6*MathUtils.smoothstep(lift,0,.46);
        const fade=1-MathUtils.smoothstep(t,3.03,duration);
        item.scale.setScalar(Math.max(.001,appear*fade));
      }
    },
  };
}
