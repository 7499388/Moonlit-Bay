const PI=Math.PI,TAU=2*PI,{abs,round,cos,sin,sqrt,exp,min,max,floor,pow,hypot}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,k)=>a+(b-a)*k, smooth=n=>(n=clamp(n),n*n*(3-2*n));
const seedRng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
let noiseRand=seedRng(72),table=Float32Array.from({length:65536},noiseRand);
function noise(x,y){
 const i=floor(x),j=floor(y),p=(i+j*256)&65535;
 x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y);
 return mix(mix(table[p],table[(p+1)&65535],x),mix(table[(p+256)&65535],table[(p+257)&65535],x),y);
}
function fb(x,y,n=5){let a=.52,r=0;for(let k=0;k<n;k++){r+=a*noise(x,y);let u=x*1.88-y*.81+3.2;y=.81*x+1.88*y+7.7;x=u;a*=.51}return r}
const col=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
function surface(w,h,source){
 const d=source||new Uint8ClampedArray(w*h*4);
 if(!source)for(let i=3;i<d.length;i+=4)d[i]=255;
 function dot(x,y,c,a=1,add=false){
  if(x<0||x>=w||y<0||y>=h||a<=0)return;
  const i=((y|0)*w+(x|0))*4,k=add?1:1-a;
  d[i]=d[i]*k+c[0]*a;d[i+1]=d[i+1]*k+c[1]*a;d[i+2]=d[i+2]*k+c[2]*a;
 }
 function oval(x,y,rx,ry,c,a=1,glow=0){
  const l=max(0,floor(x-rx-1)),r=min(w,Math.ceil(x+rx+1)),b=min(h,Math.ceil(y+ry+1)),v=min(rx,ry)*.5;
  if(rx<=0||ry<=0)return;
  for(let j=max(0,floor(y-ry-1));j<b;j++){
   let yy=(j+.5-y)/ry;yy*=yy;
   for(let i=l;i<r;i++){
    let xx=(i+.5-x)/rx,f=1-xx*xx-yy;
    if(glow){if(f>0)dot(i,j,c,a*f*f*f,true)}
    else if(f*v>-.5)dot(i,j,c,a*min(1,.5+f*v))
   }
  }
 }
 function line(x,y,X,Y,r,c,a=1,add=false){
  let dx=X-x,dy=Y-y,n=max(abs(dx),abs(dy)),k=Math.ceil(n*1.2);
  if(r>1.25&&n>1){let q=r*.5/hypot(dx,dy);poly([x+dy*q,y-dx*q,x-dy*q,y+dx*q,X-dy*q,Y+dx*q,X+dy*q,Y-dx*q],c,a,add);return}
  for(let j=0;j<=k;j++){
   let u=x+dx*j/(k||1),v=y+dy*j/(k||1),i=floor(u),l=floor(v),s=u-i,t=v-l,b=a*min(r,1);
   dot(i,l,c,(1-s)*(1-t)*b,add);dot(i+1,l,c,s*(1-t)*b,add);dot(i,l+1,c,(1-s)*t*b,add);dot(i+1,l+1,c,s*t*b,add);
  }
 }
 function poly(pts,c,a=1,add=false){
  let x=[],top=h,bt=0,n=pts.length;
  for(let i=1;i<n;i+=2){top=min(top,pts[i]);bt=max(bt,pts[i])}
  for(let j=max(floor(top),0);j<min(Math.ceil(bt),h);j++){
   x.length=0;let y=j+.5;
   for(let i=0,k=n-2;i<n;k=i,i+=2){
    let Y=pts[i+1],Z=pts[k+1];
    if((Y>y)!=(Z>y))x.push(pts[i]+(y-Y)/(Z-Y)*(pts[k]-pts[i]))
   }
   if(x.length==2){if(x[0]>x[1]){let t=x[0];x[0]=x[1];x[1]=t}}else x.sort((a,b)=>a-b);
   for(let l=0;l+1<x.length;l+=2){let lo=max(0,x[l]),hi=min(w,x[l+1]);for(let i=floor(lo);i<hi;i++)dot(i,j,c,a*(min(i+1,hi)-max(i,lo)),add)}
  }
 }
 function light(x,y,r,c,a=1){oval(x,y,r,r,c,a,1)}
 function star(x,y,r,c,a=1){
  light(x,y,r*5,c,a*.20);light(x,y,r*1.8,c,a*.50);oval(x,y,r*.61,r*.61,[255,255,246],a);
  for(let k=0;k<4;k++){const j=k*PI*.5,m=r*(k%2?4.6:3);line(x,y,x+cos(j)*m,y+sin(j)*m,.65,c,.55*a,true)}
 }
 return {w,h,d,dot,oval,line,light,poly,star}
}

function lunar(n){
 let s=surface(n,n), {d,oval,light}=s, R=seedRng(55);
 const maria=[[-.44,-.24,.50,.45],[-.10,-.42,.29,.23],[.22,-.28,.165,.155],[.35,-.084,.22,.17],[.58,.133,.18,.205],[.68,-.249,.12,.14],[-.50,.3,.22,.21],[-.3,.14,.19,.16],[.18,.12,.167,.18],[-.782,-.27,.106,.32],[-.03,-.044,.08,.116]];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let x=2*(i+.5)/n-1,y=2*(j+.5)/n-1,z=sqrt(max(0,1-x*x-y*y)),p=(j*n+i)*4;
  if(!z){d[p+3]=0;continue}
  let r=fb(7*x+11,7*y,6),f=fb(x*23,y*23),u=x+(r-.54)*.29,v=y+(f-.54)*.26,m=0;
  for(let [X,Y,a,b] of maria)m=max(m,1-((u-X)/a)**2-((v-Y)/b)**2);
  let dark=smooth((m+r*.67-.46)*3.4),dust=R()-.5;
  let c=241+20*z-9*y-2*x-47*dark+(f-.52)*39+(r-.52)*24+11*dust;
  d[p]=c-3;d[p+1]=c+2;d[p+2]=min(255,c+4+dark*12)
 }
 for(let j=0;j<970;j++){
  let x=R()*n,y=R()*n,r=n*(.002+.024*R()**8);
  if(hypot(x-n/2,y-n/2)>n*.484-r)continue;
  oval(x,y,r,r,[148,171,201],.11);
  oval(x,y+r*.34,r*.83,r*.81,[255,254,229],.54)
 }
 for(let j=0;j<2;j++){
  let x=j?.379:.218,y=j?.817:.416;
  light(x*n,y*n,n*.065,[102,95,70],.22);
  for(let i=0;i<35;i++){let a=R()*TAU,l=R()*.245*n;s.line(x*n,y*n,x*n+cos(a)*l,y*n+sin(a)*l,R()*.98,[93,96,67],.2,true)}
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){let p=(j*n+i)*4,t=clamp(n*.5-hypot(i+.5-n*.5,j+.5-n*.5));d[p+3]=255*t}
 return s
}
function raster(buf){
 let c=document.createElement('canvas');c.width=buf.w;c.height=buf.h;
 let q=c.getContext('2d');let im=q.createImageData(c.width,c.height);im.data.set(buf.d);q.putImageData(im,0,0);return c
}
const moonCanvas=raster(lunar(240));
export function gallerySky(){
 const a=document.createElement('canvas'),w=6144,h=a.height=1584;
 a.period=w;a.width=w+128;
 const g=a.getContext('2d',{alpha:false,willReadFrequently:true});
 const k=w/TAU,base=h-.042*k,r=seedRng(94751);
 const sky=g.createLinearGradient(0,0,0,h);
 for(let [f,c] of [[0,'#020517'],[.34,'#03091f'],[.64,'#071635'],[.83,'#133565'],[1,'#558dc2']])sky.addColorStop(f,c);
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 function halo(x,y,rx,ry,color,power){
   g.save();g.translate(x,y);g.scale(rx,ry);let b=g.createRadialGradient(0,0,0,0,0,1);b.addColorStop(0,'rgba('+color+','+power+')');b.addColorStop(.4,'rgba('+color+','+power*.42+')');b.addColorStop(1,'rgba('+color+',0)');g.fillStyle=b;g.fillRect(-1,-1,2,2);g.restore()
 }
 function wrap(x,p,fn){fn(x);if(x<p)fn(x+w);if(x>w-p)fn(x-w)}
 g.globalCompositeOperation='lighter';
 for(let i=0;i<900;i++){
   let x=r()*w,t=x/k-PI,y=base-k*(.2+.28*sin(1.81*sin(t)+.33)+.63*cos(t+.76)**2)+(r()+r()+r()-1.5)*190;
   let b=10+r()**2*115;wrap(x,b,u=>halo(u,y,b,b*.75,i%3?'41,97,183':'146,92,166',.022+r()*.044))
 }
 for(let layer=0;layer<2;layer++){
  for(let x=0;x<w;x++){
   let t=x/k-PI,n=noise(cos(t)*3+28,sin(t)*3+18),b=noise(cos(t)*31+54,sin(t)*31+39);
   let f=.5+.5*sin(5*t+.46+2*n),y=base-k*(.14+.08*layer+.13*f+.061*sin(10*t+2*n)+.035*n);
   let l=k*(.14+.19*n+.09*b),q=1.01*(.69+.31*sin(3*t))*(.5+.5*b)*(.66+.34*noise(27*cos(t)+100,90*sin(t)+4));
   let col=layer?'51,128,246':'47,253,179',grad=g.createLinearGradient(x,y,x,y-l);
   grad.addColorStop(0,'rgba('+col+',0)');grad.addColorStop(.09,'rgba('+col+','+q+')');grad.addColorStop(.32,'rgba('+col+','+q*.61+')');grad.addColorStop(1,'rgba(69,97,194,0)');
   g.fillStyle=grad;g.fillRect(x,y-l,1,l+1)
  }
 }
 for(let i=0;i<36500;i++){
   let x=r()*w,t=x/k-PI,y=10+r()*(base-10),b=pow(r(),15),rad=.18+.47*r()+b*.92;
   if(i%2===0)y=base-k*(.2+.28*sin(1.81*sin(t)+.33)+.63*cos(t+.76)**2)+(r()+r()+r()-1.5)*145;
   if(y<4||y>base-22)continue;
   g.globalAlpha=(.18+r()*.72)*smooth(y/152)*smooth((base-y)/135)*(i%2?.88:.53);
   g.fillStyle=i%7===0?'#f9d495':'#b4d6ff';
   g.fillRect(x,y,rad,rad);
   if(b>.955&&i%2){halo(x,y,8,8,'99,181,252',.61);g.fillStyle='#b8e1ff';g.fillRect(x-3.6,y,8,.59);g.fillRect(x,y-5,.77,11)}
 }
 g.globalAlpha=1;
 for(let i=0;i<240;i++){
   let x=r()*w,t=x/k-PI,y=base-87-31*cos(t*7)-r()*78;
   wrap(x,199,u=>halo(u,y,60+135*r(),5+r()*37,'94,146,211',.027+.067*r()))
 }
 let mx=w*.5+.125*k,my=base-.257*k,mr=.062*k;
 for(let [s,c,v] of [[5.6,'44,112,215',.44],[2.58,'48,112,222',.64],[1.42,'160,208,255',.96]])halo(mx,my,mr*s,mr*s,c,v);
 g.globalCompositeOperation='source-over';g.drawImage(moonCanvas,mx-mr,my-mr,mr*2,mr*2);
 const bell=(t,u,b)=>exp(-((t-u)**2)/(b*b));
 function ridge(t,j){
   let n=fb(17*cos(t)+6*j,17*sin(t)+8.3*j,4),q=.54+n*.81+.09*sin(28*t-j);
   if(j===0)return .046+q*(.043+.153*bell(t,.86,.43)+.16*bell(t,-1.04,.63)+.067*bell(t,2,.47))+.021*(n-.5);
   if(j===1)return .018+q*(.036+.122*bell(t,.75,.37)+.12*bell(t,-.92,.42)+.152*bell(t,-2.1,.51))+.019*n;
   if(j===2)return -.007+q*(.124*bell(t,.83,.39)+.117*bell(t,-.70,.344)+.097*bell(t,-1.64,.32)+.056*bell(t,1.84,.35));
   return -.012+q*(.084*bell(t,-.582,.328)+.089*bell(t,.716,.32)+.057*bell(t,-1.97,.22)+.077*bell(t,1.95,.23))
 }
 for(let j=0;j<4;j++){
  let color=['#3a6090','#224476','#102c52','#08172e'][j];
  g.fillStyle=color;g.beginPath();g.moveTo(0,h);
  for(let x=0;x<=w;x++){let t=x/k-PI;g.lineTo(x,h-ridge(t,j)*k)}
  g.lineTo(w,h);g.fill();
  if(j<2){
   for(let x=0;x<w;x++){
    const t=x/k-PI,y=h-ridge(t,j)*k;
    let shade=fb(x*.024,9*j,4),delta=ridge(t-.013,j)-ridge(t+.013,j);
    let l=k*max(.0,ridge(t,j)-.053)*(.125+.57*shade),cx=x;
    for(let i=0;i<l;i+=2){
      cx+=.85*sin(t*30)+.62*sin(x*.02+i*.13);
      const a=clamp((.35+delta*12)*(.95-i/l)*(.4+shade))*(j?.68:1);
      g.fillStyle='rgba(157,207,245,'+a+')';g.fillRect(cx,y+i,1.65,2.2);
    }
   }
  }
  if(j===3)for(let x=1;x<w-1;x+=1.25+r()*2){
    let t=x/k-PI,y=h-ridge(t,j)*k;if(y>h-4)continue;
    let b=2+17*r()**2;
    g.beginPath();g.moveTo(x-2.2,y+2);g.lineTo(x,y-b);g.lineTo(x+1.88,y+2);g.fill()
  }
 }
 const light=(x,y,b)=>{
   g.globalCompositeOperation='lighter';halo(x,y,b*5,b*4,'255,124,29',.26);halo(x,y,b*2.1,b*2.3,'255,154,49',.52);g.fillStyle='#ffe1a4';g.fillRect(x-b*.4,y-b*.5,b*.94,b*1.25);g.globalCompositeOperation='source-over'
 };
 for(let [origin,span,count] of [[-.52,.49,400],[.56,.225,119],[1.88,.31,152],[-1.87,.25,95]]){
   for(let i=0;i<count;i++){
     let t=origin+span*(r()+r()-1),a=ridge(t,3);if(a<.004)continue;
     let x=(t+PI)*k,y=h-2-a*k*(1-i/count)*.96,b=1.75+r()*3.72;
     g.fillStyle=i%3?'#17233a':'#342736';g.fillRect(x-b,y-b,b*2,b);
     g.fillStyle='#080e1b';g.beginPath();g.moveTo(x-b*1.18,y-b);g.lineTo(x-.4,y-1.73*b);g.lineTo(x+b*1.14,y-b);g.fill();
     if(r()>.28)light(x-.54*b,y-b*.47,.54+r()*.85);if(r()>.4)light(x+.38*b,y-b*.54,.61+r()*.8)
   }
 }
 for(let i=0;i<410;i++){
   let x=w*r(),t=x/k-PI;if(ridge(t,3)>.012)light(x,h-1-r()*3,.4+r()*.72)
 }
 // Guard texels for the last perspective strip at the ±π wrap.
 g.globalCompositeOperation='source-over';g.globalAlpha=1;
 g.drawImage(a,0,0,128,h,w,0,128,h);
 return a
}

