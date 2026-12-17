import * as THREE from 'three';

export function makeJackBox(model){
  const nodes=new Map();
  model.traverse(node=>{
    if(node.userData.name?.startsWith('Jack | '))nodes.set(node.userData.name,node);
  });
  const root=nodes.get('Jack | box');
  const lid=nodes.get('Jack | lid hinge');
  const crank=nodes.get('Jack | crank pivot');
  const spring=nodes.get('Jack | spring');
  const rabbit=nodes.get('Jack | rabbit');
  root.userData.inspection='jack';
  let progress=0,opened=false;

  function pose(){
    const wind=THREE.MathUtils.smootherstep(progress,0,.39);
    crank.rotation.x=-wind*Math.PI*4;
    lid.rotation.x=-THREE.MathUtils.smootherstep(progress,.36,.65)*1.94;
    const rise=THREE.MathUtils.smootherstep(progress,.56,.89);
    const settle=THREE.MathUtils.smoothstep(progress,.68,1);
    const bounce=.054*(1-settle)*Math.sin(settle*Math.PI*3);
    spring.scale.y=.12+.91*rise+bounce*3.8;
    rabbit.visible=progress>.56;
    rabbit.position.y=.09+.218*rise+bounce;
    rabbit.scale.setScalar(.30+.70*rise);
    rabbit.rotation.z=.23*Math.sin(settle*Math.PI*3.3)*(1-settle);
    rabbit.rotation.y=-.14*Math.sin(settle*Math.PI*2)*(1-settle);
  }
  pose();

  return {
    root,
    get closed(){return progress===0;},
    toggle(){opened=!opened;return opened;},
    update(elapsed){
      progress=THREE.MathUtils.clamp(progress+elapsed*(opened?.78:-1.23),0,1);
      pose();
    },
  };
}
