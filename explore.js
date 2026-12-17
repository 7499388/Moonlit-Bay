import {landmarks,actions,clues,walk,ground,height,trail,coast,lake,trees,trails,rng,clamp} from './terrain.js';
import {build} from './world.js?v=16';
import {createRenderer,lens} from './renderer.js?v=15';
import {createWalkLook,islandKey,limitPitch} from './walk-look.js?v=9';
import {weather} from './weather.js?v=17';
import {createScope} from './spyglass.js?v=11';
import {renderKeepsake} from './keepsake-audio.js';
const $=id=>document.getElementById(id),{sin,cos,PI,hypot,abs,min,max}=Math;
const world=$('world'),hud=$('hud'),initial=new URLSearchParams(location.search).get('from');
const player={...landmarks[0]},keys=new Set(),joy={x:0,y:0},visited=new Set();
const prefs={snow:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,quality:'auto'};
try{
 const saved=JSON.parse(localStorage.getItem(islandKey));Object.assign(prefs,saved?.prefs);
 for(const key of saved?.visited||[])if(clues.some(c=>c.id===key))visited.add(key)
}catch{}
const save=()=>{try{const {snow,calm,quality}=prefs,sens=$('sens').valueAsNumber;localStorage.setItem(islandKey,JSON.stringify({prefs:{snow,calm,sens,quality},visited:[...visited]}))}catch{}};
let moving=false,settled=0,renderer,weatherDraw,L,dirty=true,last=0,t=0,w=0,h=0,angle=0,active=null,view=null,stick=null,top=false,leaving=false,notice,pace=0;
const coarse=()=>matchMedia('(pointer:coarse),(max-width:730px),(max-height:480px) and (max-width:940px)').matches;
const area=()=>{
 const {x,z}=player;
 if(top)return ['灯塔回廊','Lantern Gallery'];
 if(z>10.3&&abs(x)<3.2)return ['南岸码头','South Pier'];
 if(hypot(x+5,z-1)<9.23)return ['圣诞小屋','Christmas Cabin'];
 if(hypot(x-15,z+10)<8.7)return ['白夜灯塔','Lighthouse'];
 if(lake(x,z)<1.63)return ['镜雪湖','Mirror Lake'];
 if(z<-29&&abs(x+3)<12)return ['极光岭','Aurora Ridge'];
 if(coast(x,z)<3)return ['浮冰海岸','Icebound Shore'];
 return x<-9?['西岸松林','Western Pines']:['雪松小径','Cedar Trail']
};
function compass(){
 const c=$('compass'),W=c.clientWidth;if(!W)return;
 if(c.width!==2*W||c.height!==108){c.width=2*W;c.height=108}const g=c.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,W,54);
 const labels=['N','NE','E','SE','S','SW','W','NW'];
 const a=player.a*180/PI;
 for(let j=Math.floor(a/5)-12;j<=Math.floor(a/5)+12;j++){
  const x=W*.5+(5*j-a)*W/118,d=j%9===0;
  g.fillStyle=d?'#ffdda1':'#cedff3a1';
  g.fillRect(x-.5,31,d?1.3:1,d?10:j%3===0?8:4);
  if(d){g.textAlign='center';g.font='15px Georgia';g.fillText(labels[((j/9)%8+8)%8],x,23)}
 }
 g.fillStyle='#ffd891';g.beginPath();g.moveTo(W*.5,41);g.lineTo(W*.5+4.5,50);g.lineTo(W*.5-4.5,50);g.fill()
}
function note(s){$('message').textContent=s;$('message').style.opacity=1;clearTimeout(notice);notice=setTimeout(()=>$('message').style.opacity=0,3000)}
function prompt(){
  if($('observe').hidden===top)$('observe').hidden=!top;
  hud.classList.toggle('on-tower',top);
 const [name,en]=area();
 if($('place').textContent!==name){$('place').textContent=name;$('english').textContent=en}
 const {x,z}=player;
 let next=top?{id:'down',label:'走下灯塔'}:null,score=100;
 if(!top)for(const a of actions){
  let d=hypot(a.x-x,a.z-z);
  if(d>a.r||d>score||a.id==='home'&&(z<3.6||abs(x+5.55)>1.5||cos(player.a)<-.22)||a.id==='top'&&z<-8.6)continue;
  next=a;score=d
 }
 if(active?.id!==next?.id){$('use').hidden=!next;if(next)$('use').querySelector('span').textContent=next.label}
 active=next;
}
let ctx,bus,enabled=false,muted=false;
function context(){
 if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
 return ctx
}
function sound(){
 try{
  context();
  if(!bus){
   bus=ctx.createGain();bus.gain.value=0;bus.connect(ctx.destination);
   const b=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),p=b.getChannelData(0);
   for(let i=0;i<p.length;i++)p[i]=(Math.random()*2-1)*(.6+.32*sin(PI*2*i/p.length));
   const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();n.buffer=b;n.loop=true;f.type='lowpass';f.frequency.value=480;a.gain.value=.38;
   n.connect(f);f.connect(a);a.connect(bus);n.start()
  }
  enabled=!enabled;muted=!enabled;
  if(muted)endSong(.18);
  ctx.resume();bus.gain.setTargetAtTime(enabled?.43:0,ctx.currentTime,.18);
  $('audio').setAttribute('aria-pressed',enabled);$('audio').title=enabled?'关闭声音':'开启环境声';$('audio').setAttribute('aria-label',$('audio').title);
  if(enabled)chime([523,784,988])
 }catch{note('此浏览器未能打开声音')}
}
function chime(notes){
 if(!enabled)return;
 notes.forEach((freq,i)=>{
  for(let j of [1,2.01]){
   let a=ctx.createOscillator(),b=ctx.createGain(),now=ctx.currentTime+i*.36;
   a.frequency.value=freq*j;b.gain.setValueAtTime(0,now);b.gain.linearRampToValueAtTime(.13/(j*j),now+.012);b.gain.exponentialRampToValueAtTime(.0001,now+2.8/j);a.connect(b);b.connect(bus);a.start(now);a.stop(now+3)
  }
 })
}
$('audio').onclick=sound;
// The island stays quiet until a gesture. Turning a key or ringing a bell
// requests just that sound. Respect an explicit mute on subsequent finds.
const tracks={box:'Last Christmas',bell:'海风与铜铃'},scores=new Map();
let song=null,tail=null;
function musicButton(button,state){
 button.dataset.state=state;
 button.querySelector('span').textContent=state;
 button.setAttribute('aria-label',state+' · '+tracks[button.dataset.song])
}
function endSong(length=.72){
 if(!song)return;
 const {source,output,button}=song,now=ctx.currentTime;
 song=null;
 musicButton(button,'重播');
 const gain=output.gain;
 gain.cancelScheduledValues(now);
 gain.setTargetAtTime(0,now,length/6);
 source.stop(now+length);
 tail={source,output}
}
function playSong(button){
 if(song?.button===button){endSong(.23);return}
 if(song)endSong(.06);
 const id=button.dataset.song;
 try{
  const audio=context();
  const ready=audio.resume();
  if(tail){
   const now=audio.currentTime;
   tail.output.gain.setTargetAtTime(0,now,.005);
   tail.source.stop(now+.035);
   tail=null
  }
  if(!scores.has(id))scores.set(id,renderKeepsake(audio,id));
  const source=audio.createBufferSource(),output=audio.createGain();
  source.buffer=scores.get(id);
  source.connect(output);output.connect(audio.destination);
  output.gain.value=.7;
  source.onended=()=>{
   source.disconnect();output.disconnect();
   if(tail?.source===source)tail=null;
   if(song?.source===source){song=null;musicButton(button,'重播')}
  };
  source.start();song={source,output,button};
  musicButton(button,'停止');
  ready.catch(()=>{if(song?.source===source){endSong(.02);musicButton(button,'重试')}})
 }catch{musicButton(button,'重试')}
}
function addPlayer(section,id,play){
 const button=document.createElement('button');
 button.className='melody';button.dataset.song=id;
 button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 17V6l12-3v12M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/></svg><b></b><span></span>';
 button.querySelector('b').textContent=tracks[id];
 button.onclick=()=>playSong(button);
 section.appendChild(button);
 musicButton(button,'播放');
 if(play&&!muted)playSong(button)
}
function release(){keys.clear();look.cancel();stick=null;joy.x=joy.y=0;$('stick').firstElementChild.style.transform=''}
function modal(id){
 if(view)view.close();release();view=$(id);view.showModal();
}
for(const dialog of document.querySelectorAll('dialog')){
 if(!dialog.querySelector('[data-close]'))continue;
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  if(dialog.open)return;
  if(dialog===$('story'))endSong();
  if(view===dialog){view=null;world.focus({preventScroll:true});dirty=true}
 };
 dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)dialog.close()}}
}
function go(d){
 if(view)view.close();top=false;release();Object.assign(player,d);player.y=height(d.x,d.z)+1.64;
 dirty=true;prompt();compass()
}
const sx=x=>(x+45)*12.5,sy=z=>(z+47.8)*12.5+13;
let chartBase=null;
function chart(){
 const atlas=$('atlas'),c=atlas.firstElementChild,g=c.getContext('2d');
 if(!chartBase){
  chartBase=document.createElement('canvas');chartBase.width=c.width;chartBase.height=c.height;
  const b=chartBase.getContext('2d'),R=rng(1949);
  b.fillStyle='#0b2337';b.fillRect(0,0,1000,940);
  for(let i=0;i<1000;i+=3)for(let j=0;j<940;j+=3){
   const x=i/12.5-45,z=(j-13)/12.5-47.8,q=coast(x,z),y=ground(x,z);
   if(q<.55){
    if(abs(q+1.9)>.13&&abs(q+4)>.14&&abs(q+7)>.145)continue;
    b.fillStyle='#29506a'
   }else{
    const m=y*10+R()*6;
    b.fillStyle=lake(x,z)<1?'#4383a2':q<.95?'#badee8':y%1<.046?'#759aab':'rgb('+(34+m)+','+(77+m)+','+(96+m)+')'
   }
   b.fillRect(i,j,3,3)
  }
  for(let j=0;j<1000;j+=75){b.fillStyle='#9cdeff14';b.fillRect(0,j,1000,1);b.fillRect(j,0,1,940)}
  for(let [x,z] of trees){b.fillStyle='#183c51';b.beginPath();b.moveTo(sx(x),sy(z)-10);b.lineTo(sx(x)-6,sy(z)+6);b.lineTo(sx(x)+6,sy(z)+6);b.fill()}
  b.strokeStyle='#cce2ce';b.lineWidth=2.8;b.setLineDash([5,7]);
  for(let path of trails){b.beginPath();for(let [x,z] of path)b.lineTo(sx(x),sy(z));b.stroke()}
  b.fillStyle='#d1b58a';b.fillRect(sx(-1),sy(11),25,179);b.fillRect(sx(-9.5),sy(-3),112,80);
  b.font='32px Georgia';b.fillStyle='#efd49f';b.fillText('N',893,84);
  b.beginPath();b.moveTo(905,95);b.lineTo(886,164);b.lineTo(905,149);b.lineTo(924,164);b.fill();
  for(let d of landmarks){
   const btn=document.createElement('button');btn.textContent=d.title;btn.dataset.pin=d.id;
   let x=d.x,z=d.z;
   if(d.id==='pier'){x=12;z=19}
   if(d.id==='lodge')z=-1;
   if(d.id==='lake')z=-16;
   if(d.id==='light')z=-12;
   if(d.id==='hill')z=-41;
   btn.dataset.px=sx(x);btn.dataset.py=sy(z);btn.style.left=sx(x)/10+'%';btn.style.top=sy(z)/9.4+'%';
   btn.onclick=()=>go(d);atlas.appendChild(btn)
  }
 }
 g.drawImage(chartBase,0,0);
 g.save();g.translate(sx(player.x),sy(player.z));g.rotate(player.a);
 g.fillStyle='#ffcd7250';g.beginPath();g.arc(0,0,34,0,2*PI);g.fill();
 g.fillStyle='#ffd284';g.strokeStyle='#42280f';g.lineWidth=3;
 g.beginPath();g.moveTo(0,-25);g.lineTo(16,17);g.lineTo(0,11);g.lineTo(-16,17);g.closePath();g.fill();g.stroke();g.restore();
 for(let btn of atlas.querySelectorAll('button')){
  btn.classList.toggle('current',btn.textContent===area()[0]);
  const x=+btn.dataset.px,y=+btn.dataset.py;
  let oy=0;if(abs(x-sx(player.x))<140&&abs(y-sy(player.z))<76)oy=y<120?105:-91;
  btn.style.top=(y+oy)/9.4+'%'
 }
 $('count').textContent=visited.size+' / 3';modal('chart')
}
function story(a){
 const completed=visited.size===3;
 const musical=!!tracks[a?.id];
 if(a){visited.add(a.id);save();if(!musical)chime([440,659])}
 const wrap=$('pages');wrap.replaceChildren();
 function page(title,text,hint){
  const q=document.createElement('section');for(const [tag,txt] of [['h3',title],['p',text],['aside',hint]]){const node=document.createElement(tag);node.textContent=txt;q.appendChild(node)}
  wrap.appendChild(q);return q
 }
 if(!visited.size)page('海风捎来的信','屋前的红信箱里，好像露出了一角信纸。','路过时可以打开看看。');
 for(let c of (a?[a]:clues.filter(c=>visited.has(c.id)))){
  const section=page(c.title,c.text,c.hint);
  if(tracks[c.id])addPlayer(section,c.id,!!a)
 }
 if(visited.size===3){
  page('第三声铃响','把明信片翻到月光下，纸上浮出一行淡淡的铅笔字。“哥哥，那晚船靠岸时，我认出了你留的灯。”','抬头看，三颗流星正掠过海湾。');
  prefs.ending=true;
  if(!completed&&!musical)chime([329,493,587,740,988,1175])
 }
 $('finish').textContent=a?'收好':'合上手记';modal('story')
}
$('finish').onclick=()=>$('story').close();
$('map').onclick=chart;$('journal').onclick=()=>story();
$('settings').onclick=()=>{ $('how').textContent=(matchMedia('(pointer:coarse)').matches?'左手摇杆移动，右手滑动环顾。靠近可互动的物件，轻点出现的提示。':'WASD 移动，Shift 奔跑。移动鼠标环顾，停在画面左右边缘可持续转身，按住 Alt 可暂停跟随。E 互动，M 打开地图。')+' 隐藏界面后轻点画面即可恢复。';modal('options') };
for(const [id,key] of [['quality','quality'],['flakes','snow'],['calm','calm']]){
 const el=$(id),attr=el.type==='checkbox'?'checked':'value';el[attr]=prefs[key];el.oninput=()=>{prefs[key]=el[attr];save();size()}
}
$('clean').onclick=()=>{view.close();hud.classList.add('off')};
$('reset').onclick=()=>go(landmarks[0]);
function travel(path){
 if(leaving)return;leaving=true;release();$('curtain').style.opacity=1;
 setTimeout(()=>location.assign(path),prefs.calm?0:335)
}
function interact(){
 if(!active||view||leaving)return;
 switch(active.id){
  case 'home':return travel('./cabin.html?v=17');
  case 'sea':return travel('./bay.html?v=17');
  case 'top':top=true;player.x=15;player.z=-8.22;player.y=15.26;player.a=-2.43;player.p=-.29;dirty=true;return prompt();
  case 'down':return go(landmarks[2]);
  default:story(active)
 }
}
$('use').onclick=interact;
const scope=createScope();
$('observe').onclick=()=>{
 if(!top||scope.active||view||leaving)return;
 release();scope.open(player.a,prefs.calm)
};
window.addEventListener('keydown',e=>{
 if(document.querySelector('#desk[open],.photo-room[open]'))return;
 if(scope.active||e.metaKey||e.altKey||e.ctrlKey||leaving)return;
 if(view){if(e.code==='KeyM'&&view===$('chart'))view.close();return}
 if(!renderer)return;
 if(top&&!e.repeat&&e.code==='KeyB'){e.preventDefault();$('observe').click();return}
 if(e.code==='Escape'){hud.classList.remove('off');return}
 if(!e.repeat&&e.code==='KeyM')chart();
 if(!e.repeat&&e.code==='KeyE')interact();
 if(e.code.startsWith('Arrow'))e.preventDefault();
 keys.add(e.code)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',release);
window.addEventListener('pageshow',()=>{leaving=false;$('curtain').style.opacity=0;release();dirty=true});
window.addEventListener('pagehide',()=>endSong(.035));
document.addEventListener('visibilitychange',()=>{
 release();
 if(document.hidden)ctx?.suspend();
 else if(enabled||song||tail)ctx?.resume()
});
if(!matchMedia('(pointer:coarse)').matches)$('swipe').textContent='移动鼠标环顾';
const look=createWalkLook(world,{
 slider:$('sens'),
 mode:()=>renderer&&!view&&!scope.active&&!leaving?'walk':null,
 turn(heading,tilt){
  player.a+=heading;player.p=limitPitch(player.p+tilt);
  dirty=true;if(!$('swipe').hidden)$('swipe').hidden=true
 },
 tap(e){
  if(hud.classList.contains('off'))hud.classList.remove('off');
  else if(L&&Math.hypot(e.clientX*w/innerWidth-L.moonX,e.clientY*h/innerHeight-L.moonY)<Math.max(33,L.moonR*1.25)){
   prefs.constellation=t;chime([587,784,988,1175]);
  }else if(active&&L){
   const [x,y,z]=L.point(active.x??15,active.id==='down'?15:ground(active.x,active.z)+1.35,active.z??-8);
   if(z>0&&hypot(x-e.clientX*w/innerWidth,y-e.clientY*h/innerHeight)<max(54,L.f*.8/z))interact()
  }
 }
});
const pad=$('stick');
pad.onpointerdown=e=>{if(stick!=null)return;pad.setPointerCapture(e.pointerId);stick=e.pointerId;pad.onpointermove(e)};
pad.onpointermove=e=>{
 if(stick!==e.pointerId)return;
 const b=pad.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,d=max(34,hypot(x,y));
 joy.x=x/d;joy.y=-y/d;pad.firstElementChild.style.transform='translate('+joy.x*32+'px,'+-joy.y*32+'px)'
};
pad.onlostpointercapture=e=>{if(stick===e.pointerId){stick=null;joy.x=joy.y=0;pad.firstElementChild.style.transform=''}};
const phone=window.isleLite;
function size(){
 const cap=prefs.quality==='high'?2250000:prefs.quality==='low'?(phone?150000:380000):phone?285000:renderer?.gpu?1650000:1090000;
 const ratio=min(phone&&prefs.quality!=="high"?1.3:1.8,devicePixelRatio||1,Math.sqrt(cap/(innerWidth*innerHeight)));
 w=Math.round(innerWidth*ratio);h=Math.round(innerHeight*ratio);dirty=true;compass()
}
window.addEventListener('resize',size);
const k=code=>+keys.has(code);
function frame(now){
 requestAnimationFrame(frame);
 if(document.querySelector('#desk[open],.photo-room[open]')){last=now;return}
 if(document.hidden||leaving||view||scope.active){last=now;return}
 if(phone&&!dirty&&now-last<31)return;
 if(now-last<(dirty||keys.size||joy.x||joy.y?0:30))return;
 const dt=min(phone ? .085 : .26,(now-last)/1000);last=now;t+=dt;
 look.update(dt);
 const turn=k('ArrowRight')-k('ArrowLeft'),pitch=k('ArrowUp')-k('ArrowDown');
 if(turn||pitch){player.a+=turn*dt*1.52;player.p=limitPitch(player.p+pitch*dt*1.16);dirty=true}
 const x=k('KeyD')-k('KeyA')+joy.x,z=k('KeyW')-k('KeyS')+joy.y,len=hypot(x,z);
 if(len>.045){
  const speed=dt*(k('ShiftLeft')||k('ShiftRight')?6.6:stick!=null?4.4:3.8)/max(1,len);
  const dx=(x*cos(player.a)+z*sin(player.a))*speed,dz=(x*sin(player.a)-z*cos(player.a))*speed;
  if(top){
   const X=player.x-15+dx*.58,Z=player.z+10+dz*.58,rad=hypot(X,Z),scale=clamp(rad,1.57,1.93)/rad;
   player.x=15+X*scale;player.z=-10+Z*scale
  }else walk(player,dx,dz);
  pace+=speed*len*3.5;dirty=true;
 }
 if(dirty&&!renderer.gpu&&prefs.quality==='auto'){
   moving=true;settled=now+(phone?420:140)
 }
 if(moving&&now>settled&&!dirty){moving=false;dirty=true}
 if(dirty){
  if(!top)player.y=height(player.x,player.z)+1.64+(prefs.calm?0:sin(pace)*.022);
  L=lens(player,w,h);
  const scale=moving?min(1,Math.sqrt((phone?102000:315000)/(w*h))):1;
  const rw=Math.round(w*scale),rh=Math.round(h*scale);
  renderer.render(moving?lens(player,rw,rh):L,rw,rh);prompt();compass()
 }
 weatherDraw(L,w,h,t,prefs,dirty,top);dirty=false
}
async function start(){
 const {parts,lights}=await build();
 world.addEventListener('webglcontextlost',e=>{e.preventDefault();release();note('正在恢复海岛画面…')});
 world.addEventListener('webglcontextrestored',()=>{dirty=true});
 renderer=createRenderer(world,parts);weatherDraw=weather($('sky'),$('snow'),lights);
 prefs.ending=visited.size===3;
 size();go(initial==='cabin'?{...landmarks[1],z:5.18,a:PI,p:-.045}:initial==='tower'?landmarks[2]:initial==='pier'?{...landmarks[0],z:22.32}:landmarks[0]);
 frame(performance.now());$('loading').classList.add('gone');$('loading').setAttribute('aria-hidden','true');setTimeout(()=>$('loading').hidden=true,650);
 const arrival=document.getElementById('arrival');
 if(arrival){
  requestAnimationFrame(()=>requestAnimationFrame(()=>{arrival.style.opacity=0;setTimeout(()=>arrival.remove(),660)}));
  history.replaceState(history.state,'','./')
 }
}
start().catch(e=>{console.error(e);$('loading').querySelector('p').textContent='海岛暂时未能加载，轻点重试。';$('loading').onclick=()=>location.reload()});
