import * as THREE from 'three';

export function makePopupBook(model){
  const nodes=new Map();
  model.traverse(node=>{
    const name=node.userData.name;
    if(name?.startsWith('Book | '))nodes.set(name,node);
  });
  const root=nodes.get('Book | winter story');
  const cover=nodes.get('Book | front hinge');
  const cabin=nodes.get('Book | cabin rise');
  const folds=[
    [nodes.get('Book | fold mountains'),.34,.79],
    ...Array.from({length:5},(_,index)=>[
      nodes.get('Book | fold tree '+(index+1)),.42+index*.04,.82+index*.03,
    ]),
  ];
  root.userData.inspection='book';
  let progress=0,opened=false;
  const coverOpen=Math.PI+.105;

  function pose(){
    cover.rotation.z=coverOpen*THREE.MathUtils.smootherstep(progress,0,1);
    const rise=THREE.MathUtils.smootherstep(progress,.47,.96);
    cabin.visible=rise>0;
    cabin.scale.setScalar(Math.max(.002,rise));
    for(const [panel,begin,end] of folds){
      const amount=THREE.MathUtils.smootherstep(progress,begin,end);
      panel.visible=progress>begin;
      panel.rotation.x=(1-amount)*Math.PI/2;
      panel.scale.setScalar(Math.max(.002,amount));
    }
  }
  pose();

  return {
    root,
    get closed(){return progress===0;},
    toggle(){
      opened=!opened;
      return opened;
    },
    update(dt){
      progress=THREE.MathUtils.clamp(progress+dt*(opened?1.04:-1.22),0,1);
      pose();
    },
  };
}
