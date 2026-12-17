import {MathUtils} from 'three';

export function createCabinArrival(){
  const doorTime=2.34, waitAt=1.90, insideTime=.66;
  let elapsed=0;
  return {
    tick(dt,ready){
      elapsed+=dt;
      if(!ready)elapsed=Math.min(elapsed,waitAt);
      const inside=elapsed>=doorTime;
      const age=Math.max(0,elapsed-doorTime);
      const progress=Math.min(1,elapsed/doorTime);
      return {
        progress,inside,
        opacity:inside?1-MathUtils.smootherstep(age,0,insideTime):MathUtils.smootherstep(progress,.84,1),
        done:inside&&age>=insideTime,
      };
    },
  };
}
