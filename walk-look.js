// Camera angles in radians. A positive heading turns right and a positive pitch looks up.
// Both projections use the same focal length relative to the viewport, including portrait.
export const focalLength=(w,h)=>Math.max(h*.36,Math.min(h*.855,w*.825));
export const limitPitch=(p,lying=false)=>Math.max(-1.38,Math.min(lying?1.48:1.22,p));
export const islandKey='moonlit-island-v1';

function bindSensitivity(input){
  const restore=()=>{
    try{
      const value=Number(JSON.parse(localStorage.getItem(islandKey))?.prefs?.sens);
      input.value=Number.isFinite(value)&&value>0?value:1.05;
    }catch{} // A private browser can still use the current slider value.
  };
  restore();
  window.addEventListener('pageshow',restore);
  window.addEventListener('storage',e=>{if(!e.key||e.key===islandKey)restore()});
  input.addEventListener('input',()=>{
    try{
      const state=JSON.parse(localStorage.getItem(islandKey))||{};
      state.prefs={...state.prefs,sens:input.valueAsNumber};
      localStorage.setItem(islandKey,JSON.stringify(state));
    }catch{}
  });
}

// Mouse follows motion without locking the cursor. Touch and inspections keep drag + tap.
// Use CSS pixels, independent of rendering resolution, device pixel ratio and frame rate.
export function createWalkLook(canvas,{slider,mode,turn,tap,otherDrag}){
  bindSensitivity(slider);
  let drag=null,mouse=null,edge=0,dwell=0;
  const gain=()=>slider.valueAsNumber*2.35/Math.max(380,innerWidth*.75,innerHeight*.77);
  function pause(){mouse=null;edge=dwell=0}
  function follow(e){
    if(e.pointerType!=='mouse'||e.buttons||e.altKey||e.ctrlKey||e.metaKey||mode()!=='walk'){
      pause();return;
    }
    const x=e.clientX,y=e.clientY,prev=mouse;
    mouse={x,y};
    if(!prev)return;
    const dx=x-prev.x,dy=y-prev.y,k=gain();
    if(dx||dy)turn(dx*k,-dy*k);
    // A short dwell at the sides lets a free cursor turn a full circle.
    // Leave the top and bottom clear for controls.
    const margin=Math.min(40,innerWidth*.035);
    const side=y<innerHeight*.2||y>innerHeight*.79?0:
      x<margin?x/margin-1:x>innerWidth-margin?1-(innerWidth-x)/margin:0;
    if(side*edge<=0)dwell=0;
    edge=Math.max(-1,Math.min(1,side));
  }
  function update(dt){
    if(!mouse)return;
    if(mode()!=='walk'){pause();return}
    if(!edge)return;
    const step=Math.min(.08,dt);
    dwell+=step;
    const ramp=Math.min(1,(dwell-.2)/.22);
    if(ramp>0)turn(edge*ramp*step*1.85*slider.valueAsNumber,0);
  }
  function cancel(){
    pause();
    const id=drag?.id;
    drag=null;
    if(id!=null&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
  }
  function move(e){
    const d=drag;
    if(!d||e.pointerId!==d.id)return;
    if(mode()!==d.mode){cancel();return}
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    // Measure from the original press until intent is clear. Tiny jitter is still a tap.
    if(!d.moved&&Math.hypot(dx,dy)<d.threshold)return;
    if(!dx&&!dy)return;
    d.moved=true;d.x=e.clientX;d.y=e.clientY;
    if(d.mode==='walk'){
      if(!e.altKey)turn(dx*d.scale,-dy*d.scale);
    }
    else otherDrag?.(d.mode,dx,dy);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    const active=mode();
    if(!active)return;
    pause();
    const scale=gain()*(e.pointerType==='mouse'?1:-1);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,mode:active,scale,moved:false,
      threshold:e.pointerType==='touch'?6:3};
    try{canvas.setPointerCapture(e.pointerId)}catch{}
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag){follow(e);return}
    if(drag.id!==e.pointerId)return;
    if(e.pointerType==='mouse'&&!(e.buttons&1)){cancel();return}
    move(e);
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(e.button!==0){cancel();return}
    move(e); // The last sample can arrive on release on a busy device.
    const clicked=drag&&!drag.moved;
    cancel();
    if(clicked)tap(e);
  });
  for(const name of ['pointercancel','lostpointercapture']){
    canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)cancel()});
  }
  canvas.addEventListener('pointerleave',pause);
  canvas.addEventListener('pointerenter',e=>{if(!drag){pause();follow(e)}});
  window.addEventListener('keydown',e=>{if(e.altKey||e.metaKey||e.ctrlKey)pause()});
  window.addEventListener('resize',cancel);
  return {cancel,update};
}
