// Metres. North points along -Z. The chart, collision tests and mesh use the same shoreline.
const {sin,cos,hypot,abs,min,max,exp}=Math;
export const clamp=(n,a=0,b=1)=>max(a,min(n,b)),smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a));return f*f*(3-2*f)};
export function rng(seed){return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
export const cabin=[-5,0],tower=[15,-10],dock=1.04;
export const landmarks=[
 {id:'pier',title:'南岸码头',en:'South Pier',x:0,z:22.5,a:0,p:.053,icon:'boat'},
 {id:'lodge',title:'圣诞小屋',en:'Christmas Cabin',x:-5.55,z:6,a:0,p:.05,icon:'home'},
 {id:'light',title:'白夜灯塔',en:'Lighthouse',x:15,z:-5.7,a:0,p:.52,icon:'tower'},
 {id:'lake',title:'镜雪湖',en:'Mirror Lake',x:-22.75,z:-10.5,a:.13,p:-.13,icon:'snow'},
 {id:'hill',title:'极光岭',en:'Aurora Ridge',x:-3,z:-35,a:0,p:.16,icon:'peak'}
];
export const trails=[
 [[0,13],[-.4,11],[-2,9.7],[-5.5,8.7],[-5.55,7],[-5.55,3]],
 [[-.4,11],[1,8],[3,5],[6,2.4],[8,-1],[13,-4],[15,-7.6]],
 [[-5.5,8.7],[-10,9],[-15,7],[-19,3],[-21,-3],[-21,-9]],
 [[-21,-19],[-21,-23],[-16,-27],[-8,-30],[-3,-34],[-3,-38]],
 [[15,-7],[11,-9],[8,-15],[4,-20],[3,-27],[-3,-34]],
 [[-5,-4],[-6,-9],[-3,-14],[2,-17],[6,-17]]
];
export function trail(x,z){
 let q=120;
 for(const l of trails)for(let i=1;i<l.length;i++){
  let [a,b]=l[i-1],u=l[i][0]-a,v=l[i][1]-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v));
  q=min(q,(x-a-u*t)**2+(z-b-v*t)**2)
 }return Math.sqrt(q)
}
export function coast(x,z){
 const e=(u,v,a,b)=>min(a,b)*(1-hypot((x-u)/a,(z-v)/b));
 return max(e(-9,-12,22,25),e(-24,-15,14,17),e(-1,-23,22,18),e(-3,-31,16,16),e(15,-14,11,15),e(21,-17,10,10),e(-24,-30,9,10),e(0,8,4.8,5.2))+
  .65*sin(x*.63+z*.18)+.51*sin(.8*z-.22*x)+.22*cos(1.37*x+z*.94)+.22*sin(x*2.44-z);
}
export const lake=(x,z)=>hypot((x+21)/7.1,(z+14)/5.42)+.038*sin(1.45*x+.5*z)+.042*sin(z*1.3);
export function ground(x,z){
 const d=coast(x,z);
 let h=1.12+.28*sin(.29*x+.2*z)+.24*sin(z*.62-.24*x)+.09*sin(.9*x+z*.45)+.057*sin(x*1.68-z*1.3);
 h+=5.3*exp(-((x+3)**2+(z+36)**2)/155)+2.9*exp(-((x+27)**2+(z+30)**2)/86)+2.75*exp(-((x-15)**2+(z+10)**2)/80);
 h+=(3.97-h)*smooth(6,3,hypot(x-15,z+10));
 h+=(1.24-h)*smooth(3,0,max(abs(x+5)-6.6,abs(z-2)-6.35));
 h+=(.83-h)*smooth(1.46,.91,lake(x,z));
 h+=(1.055-h)*smooth(8.5,11,z)*smooth(4,1.6,abs(x));
 return (h+.58)*smooth(-.65,1.95,d)-.58
}
export const onDock=(x,z)=>abs(x)<=1.63&&z>=10&&z<26;
export const height=(x,z)=>max(ground(x,z),onDock(x,z)?dock:-1)+(abs(x+5.55)<1.2&&z>3.2&&z<4.97?.43*smooth(4.97,4.13,z):0);
export const lamps=[[-2.65,11.06],[.98,9.1],[2.6,7.35],[4.5,2.4],[8.5,.3],[9.6,-3.3],[14,-4.35],[-11.8,7.5],[-16.8,7],[-18.4,2],[-22,-2],[-19.8,-6],[-22,-22],[-16,-26],[-10.8,-30.4],[-5.3,-31],[-1.2,-36.8],[1.7,-26.4],[4,-18.2],[9.8,-13]];
export const trees=[[-12.9,3,7.8],[-14.6,1,9.2],[-12.1,-1.2,6.9],[-10.6,-5.6,9.2],[-9,-6.9,7.1],[-6.4,-7.2,8.6],[-3,-6,7.8],[.7,-4.7,5.8],[1.82,.4,6.53],[2.28,-3.2,5.2],[4.8,-2.8,4.6],[-10.8,5.4,4.1],[-13,6.8,4.5],[-4.4,-37.8,5.2]];
const random=rng(59025);
for(let j=0;j<1100&&trees.length<184;j++){
 const x=random()*70-38,z=random()*61-47,h=3.2+random()**1.3*6.35;
 if(coast(x,z)<2||trail(x,z)<2.4||lake(x,z)<1.26||hypot(x+3,z+36)<6||hypot(x-15,z+10)<6.6||
 (z>-8&&x>-13&&x<18)||(z>-17&&x>6&&x<20)||trees.some(([a,b])=>hypot(x-a,z-b)<2.6))continue;
 trees.push([x,z,h])
}
export const clues=[
 {id:'mail',x:-3.35,z:8.19,r:2.4,label:'打开红信箱',title:'一张没有邮票的明信片',text:'伊达，船又晚了一天。今晚我把小屋的灯全点上了。你从海上望过来，最亮的那扇窗就是家。',hint:'背面画着一片冰湖，湖岸上有一张长椅。'},
 {id:'box',x:-21.7,z:-7.12,r:2.6,label:'转动八音盒',title:'冻住的半首歌',text:'长椅上刻着两行小字。“等海面结冰，我们就走回家。” 下面一行写得歪歪扭扭。“哥哥，可船怎么靠岸呢？”',hint:'盒底夹着一枚铜铃的拓印，旁边写着「北坡」。'},
 {id:'bell',x:-3,z:-37.5,r:2.95,label:'摇响风铃',title:'山顶的回音',text:'铜铃只响了两声。第三声隔了好一会儿，才从海上传来。铃架上系着两根褪了色的红毛线。',hint:'两根毛线打了同一个水手结，和小屋信箱上的一样。'}
];
export const actions=[{id:'home',x:-5.55,z:3.54,r:3.19,label:'进入圣诞小屋'},{id:'top',x:15,z:-7.93,r:2.96,label:'登上灯塔'},{id:'sea',x:-1.54,z:24.6,r:2.5,label:'上船去月光湾'},...clues];
export const rects=[[-10.08,-.02,-3.78,3.74],[-11.65,-6.24,7.38,8.06],[-4.85,1.5,7.38,8.06],[-11.65,-11.06,4.5,7.94],[.88,1.5,4.5,7.94],[-7,-6.26,3.23,4.75],[-4.84,-4.12,3.23,4.75],[-2.78,-.73,3.1,4.2],[-23.18,-20.2,-7.79,-6.39],[-4.27,-1.73,-37.9,-37.1]];
export const rocks=[];
const shoreRand=rng(37104);
for(let i=0;i<1550;i++){
 const x=shoreRand()*75-40,z=shoreRand()*66-49,d=coast(x,z);
 if(abs(d)>1.36||abs(x)<2.8&&z>3||trail(x,z)<1.64)continue;
 const s=.32+shoreRand()**2*1.24;
 rocks.push([x,z,s])
}
export const discs=[[15,-10,2.34],[13.85,-8.11,.41],[-3.35,8.19,.49],...rocks.filter(t=>t[2]>.49).map(([x,z,s])=>[x,z,s*.92]),...lamps.map(([x,z])=>[x,z,.4]),...trees.map(([x,z,h])=>[x,z,.26+h*.028])];
export function free(x,z){
 if(onDock(x,z)&&Math.abs(x)<1.38)return true;
 if(z>11.5&&abs(x)>1.37&&abs(x)<1.84||ground(x,z)<.2||coast(x,z)<.7)return false;
 for(const [a,b,c,d] of rects)if(x>a&&x<b&&z>c&&z<d)return false;
 for(const [a,b,r] of discs)if((x-a)**2+(z-b)**2<r*r)return false;
 return true
}
export function walk(p,dx,dz){
 const n=Math.ceil(hypot(dx,dz)/.1)||1;
 for(let i=0;i<n;i++){
  if(free(p.x+dx/n,p.z))p.x+=dx/n;
  if(free(p.x,p.z+dz/n))p.z+=dz/n
 }
}
