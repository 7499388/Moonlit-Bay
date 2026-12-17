import * as THREE from 'three';

const framing={
  carousel:{rise:.43,offset:[.53,.53,1.45],width:1.19,height:1.09,fov:[57,39]},
  gramophone:{rise:.33,offset:[-.36,.43,.88],width:1.19,height:1.09,perspective:[.95,1.23]},
  book:{rise:.12,offset:[-.88,.55,.73],width:.79,height:.60,perspective:[.71,.77],zoomDelay:.38},
  jack:{rise:.34,offset:[.52,.47,1.15],width:.82,height:.89,perspective:[.78,.97],zoomDelay:.38},
  gift:{rise:.16,offset:[.21,.44,1.02],width:.64,height:.75,perspective:[.64,.75],zoomDelay:.30,drag:true},
};

export function createMusicView(){
  let pose=null;
  return {
    get camera(){return pose?.camera;},
    begin(base,subject,id){
      const camera=base.clone();
      const aim=subject.getWorldPosition(new THREE.Vector3());
      const frame=framing[id];
      aim.y+=frame.rise;
      const destination=aim.clone().add(new THREE.Vector3(...frame.offset));
      const targetCamera=base.clone();
      targetCamera.position.copy(destination);
      targetCamera.lookAt(aim);
      const from=pose?.camera??base;
      pose={
        camera,base,aim,destination,rotation:targetCamera.quaternion.clone(),
        focusDistance:destination.distanceTo(aim),frame,
        from:from.position.clone(),fromRotation:from.quaternion.clone(),
        fromZoom:from.type===base.type?from.zoom:base.zoom,
        fromFov:from.isPerspectiveCamera?from.fov:base.fov,
        progress:0,exit:false,
      };
    },
    rotate(dx,dy){
      if(!pose?.frame.drag||pose.exit)return;
      const offset=pose.destination.clone().sub(pose.aim);
      const spherical=new THREE.Spherical().setFromVector3(offset);
      spherical.theta=THREE.MathUtils.clamp(spherical.theta-dx*.009,-.70,.76);
      spherical.phi=THREE.MathUtils.clamp(spherical.phi-dy*.006,.79,1.27);
      pose.destination.copy(offset.setFromSpherical(spherical)).add(pose.aim);
      pose.rotation.setFromRotationMatrix(new THREE.Matrix4().lookAt(pose.destination,pose.aim,pose.camera.up));
    },
    end(immediate=false){
      if(immediate){pose=null;return;}
      if(!pose||pose.exit)return;
      pose.from.copy(pose.camera.position);
      pose.fromRotation.copy(pose.camera.quaternion);
      pose.fromZoom=pose.camera.zoom;
      pose.fromFov=pose.camera.fov;
      pose.progress=0;
      pose.exit=true;
    },
    update(dt,aspect){
      if(!pose)return;
      const {camera,base,exit,frame}=pose;
      pose.progress=Math.min(1,pose.progress+dt/.70);
      const t=THREE.MathUtils.smootherstep(pose.progress,0,1);
      const lensTime=frame.zoomDelay ? THREE.MathUtils.smootherstep(
        pose.progress,exit?0:frame.zoomDelay,exit?1-frame.zoomDelay:1) : t;
      camera.position.lerpVectors(pose.from,exit?base.position:pose.destination,t);
      camera.quaternion.slerpQuaternions(pose.fromRotation,exit?base.quaternion:pose.rotation,t);
      if(camera.isOrthographicCamera){
        Object.assign(camera,{left:base.left,right:base.right,top:base.top,bottom:base.bottom});
        const zoom=(base.right-base.left)/Math.max(frame.width,aspect*frame.height);
        camera.zoom=THREE.MathUtils.lerp(pose.fromZoom,exit?base.zoom:zoom,lensTime);
      }else{
        camera.aspect=aspect;
        const focusFov=frame.fov?frame.fov[Number(aspect>=.82)]
          :THREE.MathUtils.radToDeg(2*Math.atan(
            Math.max(frame.perspective[1],frame.perspective[0]/aspect)/(2*pose.focusDistance)));
        camera.fov=THREE.MathUtils.lerp(pose.fromFov,exit?base.fov:focusFov,lensTime);
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if(exit&&pose.progress>=1)pose=null;
    },
  };
}

export function makeGramophone(model){
  const parts=new Map();
  model.traverse(node=>{if(node.userData.name)parts.set(node.userData.name,node);});
  const root=parts.get('Music | gramophone');
  const record=parts.get('Music | record pivot');
  const arm=parts.get('Music | tonearm pivot');
  const cabinet=parts.get('Music | side cabinet');
  root.userData.musicAction='gramophone';
  let armAngle=.15;
  return {
    root,cabinet,
    update(dt,time,engaged){
      record.rotation.y=-((time*78/60)%1)*Math.PI*2;
      armAngle=THREE.MathUtils.lerp(armAngle,engaged?-.19:.15,1-Math.exp(-dt*8));
      arm.rotation.y=armAngle;
    },
  };
}
