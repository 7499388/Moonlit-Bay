import {Box3, MathUtils, PerspectiveCamera, Vector3} from 'three';
import {focalLength,limitPitch} from './walk-look.js?v=9';

const radius=.235;
const radiusSquared=radius*radius;
const eyeHeight=1.67;
const speed=2.35;
const spawn={x:-.70,z:3.49,yaw:.078,pitch:-.055};
const blockingNames=[
  'Bookshelf | cabinet',
  'Foreground | table top',
  'Foreground | gift console top',
  'Hearth | slate bed',
  'Window | sill',
  'Curtain | velvet left',
  'Curtain | velvet right',
];

export function createRoomWalk(model,groundProps,bed=null){
  const nodes=new Map();
  model.traverse(node=>{
    const name=node.userData.name;
    if(name)nodes.set(name,node);
  });
  const bounds=name=>new Box3().setFromObject(nodes.get(name));
  const floor=bounds('Architecture | floor');
  const room={
    minX:bounds('Architecture | left wall').max.x,
    maxX:bounds('Architecture | right wall').min.x,
    minZ:bounds('Back wall | left').max.z,
    maxZ:bounds('Entry | wall left').min.z,
  };
  const boxes=blockingNames.filter(name=>nodes.has(name)).map(bounds);
  for(const object of groundProps)boxes.push(new Box3().setFromObject(object));
  const tree=nodes.get('Tree | tapered trunk').getWorldPosition(new Vector3());
  const clearOfTree=(x,z)=>Math.hypot(x-tree.x,z-tree.z)>.91+radius;

  const camera=new PerspectiveCamera(60,1,.06,50);
  camera.rotation.order='YXZ';
  let yaw=spawn.yaw,pitch=spawn.pitch;
  const height=floor.max.y+eyeHeight;
  const sofa=nodes.get('Lounge | sofa');
  const sofaFront=sofa?new Box3().setFromObject(sofa,true).max.x:0;
  const seats=['Sofa | crowned loose seat cushion','Sofa | crowned loose seat cushion.001']
    .filter(name=>nodes.has(name)).map(name=>{
      const cushion=bounds(name);
      const end=cushion.getCenter(new Vector3());
      end.y=cushion.max.y+.60;
      return {end,edge:new Vector3(sofaFront+radius+.06,height,end.z)};
    });
  const hearth=nodes.get('Hearth | slate bed')?bounds('Hearth | slate bed').getCenter(new Vector3()):null;
  let rest=null,transition=null;
  const bedPose=bed&&{
    kind:'bed',
    edge:bed.localToWorld(new Vector3(-.18,height-bed.position.y,-1.255)),
    perch:bed.localToWorld(new Vector3(-.15,1.085,-.49)),
    end:bed.localToWorld(new Vector3(0,.785,.585)),
    facing:bed.rotation.y,
  };

  function free(x,z){
    if(x<room.minX+radius||x>room.maxX-radius||
       z<room.minZ+radius||z>room.maxZ-radius||!clearOfTree(x,z))return false;
    for(const box of boxes){
      const dx=x-MathUtils.clamp(x,box.min.x,box.max.x);
      const dz=z-MathUtils.clamp(z,box.min.z,box.max.z);
      if(dx*dx+dz*dz<radiusSquared)return false;
    }
    return true;
  }

  let facingDoorView=true;
  function entryAngle(){
    return MathUtils.lerp(.185,spawn.yaw,MathUtils.smoothstep(camera.aspect,.48,1.43));
  }
  function reset(){
    rest=null;
    transition=null;
    camera.position.set(spawn.x,height,spawn.z);
    facingDoorView=true;
    yaw=entryAngle();pitch=spawn.pitch;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
  }
  function turn(nextYaw,nextPitch){
    facingDoorView=false;
    yaw=MathUtils.euclideanModulo(nextYaw+Math.PI,Math.PI*2)-Math.PI;
    pitch=limitPitch(nextPitch,rest?.kind==='bed');
    camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
  }
  function visibleApproach(edge){
    const start=camera.position;
    const distance=Math.hypot(edge.x-start.x,edge.z-start.z);
    if(distance>1.50)return false;
    const steps=Math.max(1,Math.ceil(distance/.061));
    for(let step=1;step<=steps;step++){
      const x=MathUtils.lerp(start.x,edge.x,step/steps);
      const z=MathUtils.lerp(start.z,edge.z,step/steps);
      if(!free(x,z))return false;
    }
    return true;
  }
  function travel(target,nextYaw,nextPitch,duration,after){
    const yawDelta=MathUtils.euclideanModulo(nextYaw-yaw+Math.PI,Math.PI*2)-Math.PI;
    transition={start:camera.position.clone(),target,yaw,pitch,yawDelta,nextPitch,
      duration,elapsed:0,after};
  }
  reset();

  return {
    camera,
    reset,
    get seated(){return rest?.kind==='sofa';},
    get lying(){return rest?.kind==='bed';},
    get resting(){return rest!==null;},
    get transitioning(){return transition!==null;},
    nearbySeat(){
      if(rest||transition)return '';
      if(bedPose&&visibleApproach(bedPose.edge))return 'bed';
      if(sofa&&hearth&&seats.some(s=>visibleApproach(s.edge)))return 'sofa';
      return '';
    },
    sit(){
      if(rest||transition||!sofa||!hearth)return false;
      const closest=seats.filter(candidate=>visibleApproach(candidate.edge))
        .sort((a,b)=>a.edge.distanceToSquared(camera.position)-b.edge.distanceToSquared(camera.position))[0];
      if(!closest)return false;
      rest={...closest,kind:'sofa'};
      const toward=hearth.clone().sub(rest.end);
      const facing=Math.atan2(-toward.x,-toward.z);
      const tilt=Math.atan2(toward.y,Math.hypot(toward.x,toward.z))*.7;
      travel(rest.edge,facing,tilt,.36,()=>travel(rest.end,facing,tilt,.48));
      return true;
    },
    lie(){
      if(rest||transition||!bedPose||!visibleApproach(bedPose.edge))return false;
      rest=bedPose;
      const towardBed=bedPose.facing-Math.PI;
      travel(bedPose.edge,towardBed,-.26,.30,
        ()=>travel(bedPose.perch,bedPose.facing,.10,.33,
          ()=>travel(bedPose.end,bedPose.facing,1.08,.61)));
      return true;
    },
    stand(){
      if(!rest||transition)return false;
      const {edge,perch,facing}=rest;
      const finish=()=>{rest=null;};
      if(perch){
        const towardRoom=facing+Math.PI/2;
        travel(perch,towardRoom,-.12,.46,()=>travel(edge,towardRoom,0,.42,finish));
      }else travel(edge,yaw,pitch,.49,finish);
      return true;
    },
    update(dt){
      if(!transition)return;
      const motion=transition;
      motion.elapsed+=dt;
      const t=Math.min(1,motion.elapsed/motion.duration);
      const ease=t*t*(3-2*t);
      camera.position.lerpVectors(motion.start,motion.target,ease);
      turn(motion.yaw+motion.yawDelta*ease,MathUtils.lerp(motion.pitch,motion.nextPitch,ease));
      if(t===1){transition=null;motion.after?.();}
    },
    resize(aspect){
      camera.aspect=aspect;
      camera.fov=MathUtils.radToDeg(2*Math.atan(.5/focalLength(aspect,1)));
      if(facingDoorView){
        yaw=entryAngle();
        camera.rotation.set(pitch,yaw,0,'YXZ');
        camera.updateMatrixWorld();
      }
      camera.updateProjectionMatrix();
    },
    look(headingDelta,pitchDelta){
      // Three.js uses positive rotation around Y to face left.
      if(!transition)turn(yaw-headingDelta,pitch+pitchDelta);
    },
    move(lateral,forward,dt){
      if(rest||transition||(lateral===0&&forward===0)||dt<=0)return;
      const magnitude=Math.max(1,Math.hypot(lateral,forward));
      const distance=speed*Math.min(dt,.05)/magnitude;
      const cosine=Math.cos(yaw),sine=Math.sin(yaw);
      const dx=(lateral*cosine-forward*sine)*distance;
      const dz=(-lateral*sine-forward*cosine)*distance;
      const steps=Math.ceil(Math.hypot(dx,dz)/.073);
      const {position}=camera;
      for(let step=0;step<steps;step++){
        const x=position.x+dx/steps;
        if(free(x,position.z))position.x=x;
        const z=position.z+dz/steps;
        if(free(position.x,z))position.z=z;
      }
      camera.updateMatrixWorld();
    },
  };
}
