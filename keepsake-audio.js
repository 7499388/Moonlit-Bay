// Stereo miniature scores. Render once on interaction, then use a single,
// cancellable buffer source for all the notes, the mechanism and the room.
const rate=24000, tau=2*Math.PI;
const hz=n=>440*2**((n-69)/12);

function voice(seconds,partials,attack,noise=0){
 const data=new Float32Array(Math.ceil(rate*seconds)+1);
 let seed=137,prev=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate;
  seed=Math.imul(seed,1664525)+1013904223|0;
  const r=seed/2147483648;
  data[i]=noise*(r-prev*.74)*Math.exp(-t*230);
  prev=r;
 }
 for(const [freq,amp,decay] of partials){
  const step=tau*freq/rate,fall=Math.exp(-1/(decay*rate));
  for(let i=0,g=amp;i<data.length&&g>.000005;i++,g*=fall)data[i]+=g*Math.sin(i*step)
 }
 for(let i=0;i<data.length;i++)data[i]*=Math.min(1,i/(attack*rate),(data.length-1-i)/500);
 return data
}

// Modal frequencies give each strike a short, bright attack and a softer after-ring.
function box(hit){
 const comb=voice(3.4,[[660,.65,.51],[661.3,.19,.37],[1321,.15,.136],[1974,.064,.09],[3538,.17,.052],[4402,.041,.027]],.0014,.062);
 const tick=voice(.1,[[295,.39,.014],[1870,.27,.007],[3600,.132,.013]],.0003,.38);
 const pin=(t,n,v,pan)=>hit(comb,t,hz(n)/660,v,pan);
 // Key turning twice, with the pawl slipping back onto the next tooth.
 for(const turn of [0,.34]){
  hit(tick,turn,.57,.29,-.14);
  for(let i=0;i<6;i++)hit(tick,turn+.036+.027*i+.002*i*i,1.24-i*.068,.127-i*.007,-.12+i*.036)
 }
 hit(tick,.702,.48,.31,.12);
 // Last Christmas — two turns of the cylinder in D, with a ritardando on the last few pins.
 const tune=[
  [0,76],[1,76],[1.5,74],[2.5,69],[3,76],[3.5,76],[4,78],[5,74],
  [6.5,71],[7,71],[7.5,76],[8,76],[8.5,78],[9,74],[10,74],[10.5,73],[11,74],[11.5,73],[12,71],
  [16,78],[17.5,76],[18.5,71],[19,78],[19.5,79],[20,78],[21,76],
  [22.5,74],[23,73],[23.5,74],[24,73],[25,73],[25.5,74],[26.5,73],[27.5,69]
 ];
 const chords=[[62,69,73,66],[59,66,71,62],[64,71,74,67],[57,64,69,61]];
 const at=b=>.8+b*.59+.008*Math.sin(1.58*b)+.024*Math.max(0,b-59)**2;
 for(let j=0;j<2;j++){
  for(const [beat,n] of tune){
   const b=32*j+beat;
   pin(at(b),n,.45+.055*Math.cos(beat*1.45),.085+(n-74)*.027)
  }
  for(let k=0;k<8;k++){
   const root=32*j+4*k,chord=chords[k>>1];
   const pattern=j?[0,1,3,1,2,1,3,1]:[0,-1,1,3,2,-1,1,-1];
   pattern.forEach((degree,i)=>{
    if(degree!==-1)pin(at(root+i/2)+.014,chord[degree],i===0?.205:.107,-.24+degree*.086)
   });
   if(j||k%2)pin(at(root+3.52),chord[1]+12,.089,.36)
  }
 }
 // A quiet escapement underneath the tune.
 for(let i=0;i<256;i++)hit(tick,at(i/4)-.014,.86+(i%4)*.076,i%4?.013:.036,-.05);
 [62,69,74,78,81].forEach((n,i)=>pin(at(64)+.094*i,n,.265-.026*i,-.3+.15*i));
 hit(tick,at(64)+.68,.53,.12,.15)
}

function bells(hit){
 const brass=voice(5.8,[[659,.48,1.03],[661.1,.22,.82],[1317,.14,.54],[1782,.105,.37],[2834,.06,.114],[4126,.052,.07]],.002,.058);
 const glass=voice(4.6,[[660,.55,.77],[661,.16,.83],[1323,.072,.43],[2023,.065,.15],[3521,.033,.17]],.009);
 const strike=(t,n,v,pan)=>hit(brass,t,hz(n)/660,v,pan);
 // Two nearby bells, then the reply from across the water.
 strike(0,74,.54,-.26);strike(.78,81,.42,.29);
 hit(glass,3.23,hz(76)/660,.35,.52);
 const notes=[
  [4.9,69],[5.46,74],[5.91,76],[6.9,78],[8.34,81],[8.72,83],[9.6,78],
  [11.2,71],[12.07,78],[12.46,76],[13.09,74],[14.45,69],
  [16,66],[16.68,73],[17.15,74],[18.11,78],[19.75,81],[20.07,86],[20.8,83],
  [22.39,78],[23.02,76],[24.38,69],[24.83,76],[26.15,74]
 ];
 notes.forEach(([t,n],i)=>{
  const pan=.45*Math.sin(i*1.83);
  hit(glass,t,hz(n)/660,.24+.065*Math.cos(i*1.5),pan);
  if(i%4===0)strike(t+.083,n+12,.066,-pan)
 })
}

export function renderKeepsake(ctx,id){
 const wind=id==='bell',out=ctx.createBuffer(2,rate*(wind?32:44),rate);
 const L=out.getChannelData(0),R=out.getChannelData(1);
 function hit(sample,time,speed,v,pan){
  const l=v*Math.sqrt((1-pan)/2),r=v*Math.sqrt((1+pan)/2);
  for(let i=Math.round((time+.03)*rate),p=0;p<sample.length-1&&i<L.length;p+=speed,i++){
   const j=p|0,x=sample[j]+(sample[j+1]-sample[j])*(p-j);
   L[i]+=x*l;R[i]+=x*r
  }
 }
 if(wind)bells(hit);else box(hit);
 // Cross-channel reflections — open shoreline or the wooden box.
 const a=wind?6853:1009,b=wind?8353:1579,mix=wind?.2:.132;
 for(let i=b;i<L.length;i++){
  const fade=Math.min(1,(L.length-1-i)/rate);
  L[i]=(L[i]+mix*R[i-a])*fade;R[i]=(R[i]+mix*L[i-b])*fade
 }
 return out
}

