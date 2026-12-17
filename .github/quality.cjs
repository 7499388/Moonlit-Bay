module.exports=function quality(f,s){
 function sub(a,b){if(!s.includes(a))throw Error(f+' missing '+a);s=s.replace(a,()=>b)}
 if(f==='explore.js'){
  sub('const phone=window.isleLite;', 'const phone=window.isleLite;\nlet restAt=Infinity;')
  sub('if(dirty&&!renderer.gpu',`const refine=renderer.gpu&&prefs.quality!=='low';
 if(dirty)restAt=now+(phone?580:390);
 const resting=refine&&!dirty&&now>=restAt;
 if(resting){restAt=Infinity;dirty=true}
 if(dirty&&!renderer.gpu`)
  sub('const scale=moving?',`const budget=phone?(prefs.quality==='high'?1650000:890000):(prefs.quality==='high'?4300000:3100000);
  const scale=resting?max(1,min(1.85,Math.sqrt(budget/(w*h)))):moving?`)
  sub('renderer.render(moving?', 'renderer.render(scale!==1?')
 }
 if(f==='northern-sky.js'){
  sub('#03091f','#070e29');sub('#133565','#173e67')
  sub("let col=layer?'51,128,246':'47,253,179'",`q*=.82+.18*sin(89*t+3*n+sin(17*t))**2;
   let col=layer?'84,144,255':'58,244,196'`)
  sub("grad.addColorStop(1,'rgba(69,97,194,0)')","grad.addColorStop(.64,'rgba(131,117,242,'+q*.23+')');grad.addColorStop(1,'rgba(69,97,194,0)')")
  sub("g.globalCompositeOperation='source-over';g.drawImage(moonCanvas",`halo(mx,my,mr*8,mr*4,'95,155,234',.15);
 const ring=g.createRadialGradient(mx,my,0,mx,my,mr*3.9);
 for(const [u,a] of [[0,0],[.68,0],[.754,.054],[.78,.072],[.85,0]])ring.addColorStop(u,'rgba(180,222,255,'+a+')');
 g.fillStyle=ring;g.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);
 g.globalCompositeOperation='source-over';g.drawImage(moonCanvas`)
 }
 if(f==='world.js'){
  sub('let col=[.535*c+w*.98,.748*c+w*.54,1.04*c+w*.135];',`const spill=z>3.35&&z<9?exp(-((z-4.3)**2)*.29)*(exp(-((x+7.74)**2)*1.12)+exp(-((x+2.55)**2)*.86)):0;
   const rim=.12*max(0,ground(x,z-.55)-y+.08)*shadow;
   let col=[.505*c+w*.94+spill*.38+rim*.45,.726*c+w*.53+spill*.175+rim*.8,1.055*c+w*.16+spill*.044+rim];`)
 }
 if(f==='room-lighting.js'){
  sub('ambient:1.11,key:46,window:1,fire:1,candles:1','ambient:1.045,key:48,window:1.22,fire:1.16,candles:1.12')
  sub('0x96beff','0x9acdff')
 }
 if(f==='cabin.entry.js'){
  sub('let turningUntil=0;', 'let turningUntil=0,roomRatio=1,restSince=0;\nconst prevPos=new THREE.Vector3(),prevRot=new THREE.Quaternion();')
  sub('qualityChoice.value=mode;', 'roomRatio=profile.pixelRatio;restSince=0;qualityChoice.value=mode;')
  sub('const activeCamera=cameraForView();',`const activeCamera=cameraForView();
 if(qualityChoice.value!=='smooth'||!selectedQuality){
  const cam=activeCamera,now=performance.now();
  const moved=now<turningUntil||arrival||pictureGallery.opened||cam.position.distanceToSquared(prevPos)>.000003||1-Math.abs(cam.quaternion.dot(prevRot))>.0000001;
  prevPos.copy(cam.position);prevRot.copy(cam.quaternion);
  if(moved||!restSince)restSince=now;
  const cap=window.isleLite?405000:3150000;
  const ratio=now-restSince>720?Math.max(roomRatio,Math.min(roomRatio*1.42,Math.sqrt(cap/(innerWidth*innerHeight)))):roomRatio;
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 }`)
 }
 if(f==='harbour-view.js'){
  sub('function draw(env){','let lastPan=performance.now();\n function draw(env){')
  sub('const ratio=min(1,Math.sqrt((renderer.gpu?',`const now=performance.now();
  if(v.pan||v.moving||v.walkAt!=null||Math.abs(v.yaw-v.yaw0)>.002)lastPan=now;
  const still=renderer.gpu&&!quality&&now-lastPan>700;
  const ratio=min(1,Math.sqrt((still?(window.isleLite?284000:1310000):renderer.gpu?`)
 }
 return s
}
