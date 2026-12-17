// Painted at high resolution once. Coordinates are in the shared 1024-wide
// horizon frame; only smoke, birds and the armillary move inside the lens.
const {cos,sin,PI,max,min}=Math, tau=2*PI;
const snow='#def5ff',ink='#091d35';
function ellipse(g,x,y,a,b,c,rot=0,stroke=null,w=1){
 g.beginPath();g.ellipse(x,y,a,b,rot,0,tau);
 if(c){g.fillStyle=c;g.fill()}
 if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
export function fishingPort({g,r,path,rect,gradient,haze,lantern,rock,windowAt}){
 const line=(p,c=ink,w=2)=>path(p,null,c,w);
 // Three broken shelves of glacial ice. The darker walls lean into the inlet.
 function glacier(profile,bottom,colors,cap){
  const edge=[];
  for(let j=1;j<profile.length;j++){
   const [x0,y0]=profile[j-1],[x1,y1]=profile[j],n=Math.ceil((x1-x0)/19);
   for(let k=0;k<n;k++)edge.push([x0+(x1-x0)*k/n,y0+(y1-y0)*k/n+r()*9])
  }
  edge.push(profile.at(-1));
  const outline=[...edge,[edge.at(-1)[0],bottom],[edge[0][0],bottom]];
  path(outline,gradient(0,min(...edge.map(p=>p[1])),0,bottom,colors));
  g.save();g.clip();
  for(let j=1;j<edge.length;j++){
   const [a,b]=edge[j-1],[x,y]=edge[j],dx=14*cos(x*.008)+r()*31-16;
   const deep=min(bottom,y+42+r()*180);
   path([[a,b],[x,y],[x+dx+4,deep-24],[x+dx-4,deep],[a+dx*.33,b+56]],r()>.47?'#cefbff54':'#0d3c7d66');
   path([[x,y],[x+dx*.34,y+14],[x+dx*.62,deep]],r()>.6?'#13356385':'#d8ffff78');
   path([[a,b],[x,y],[x+dx*.2,y+5],[a+3,b+4+r()*18]],cap);
   if(j%3===1)line([[x,y],[x-5,y+27],[x+2,y+33],[x-8,y+56]],'#17416d7d',2)
  }
  g.restore();line(edge,cap,3)
 }
 glacier([[88,429],[143,357],[197,338],[221,288],[256,299],[282,246],[315,240],[347,264],[375,225],[396,239],[430,298],[458,281],[504,333],[548,324],[598,373],[654,366],[722,406],[805,389],[864,444]],483,['#9cdff6','#477ca9','#2f527c'],'#d6eeff');
 glacier([[69,454],[104,376],[139,380],[160,336],[217,348],[246,297],[290,312],[313,300],[342,349],[387,330],[404,311],[444,345],[487,334],[520,362],[561,337],[584,324],[626,326],[653,351],[665,402],[697,437]],490,['#bbebff','#5ec9e0','#285180','#112a4a'],snow);
 glacier([[540,477],[612,431],[650,398],[688,407],[714,370],[767,377],[790,338],[822,344],[843,322],[872,344],[896,411],[926,419],[951,469]],503,['#b8ecff','#58a6c8','#2c5479','#163256'],'#b2dffa');
 for(let k=0;k<74;k++){
  const x=64+r()*871;
  rock(x,503,20+48*r(),21+26*r()+30*cos(x*.015)**2)
 }
 // A sheltered pool in front of the ice face.
 path([[99,481],[832,477],[998,522],[57,522]],gradient(0,476,0,522,['#459abd','#1b567d','#255880']));
 for(let i=0;i<160;i++)rect(130+r()*730,482+r()*39,3+r()*32,1+r(),i%2?'#92e5ff56':'#122d4c66');
 function jetty(x,y,w,step){
  for(let i=x+4;i<x+w;i+=step){
   rect(i-1,y-9,6,537-y,ink);rect(i,y-8,2,522-y,'#805143');rect(i-2,y-9,8,2,snow);
   if(i+step<x+w)line([[i+2,523],[i+step,y+2]],'#402335',3)
  }
  rect(x,y,w,9,'#502b30');rect(x,y+3,w,3,'#2d2030');rect(x,y-2,w,3,snow);
 }
 jetty(145,470,452,28);jetty(319,494,414,33);
 function shed(x,y,w,h,c,side){
  const b=x+w,t=y-h,p=t-.36*w;
  rect(x,t,w,h,c);path([[x,t],[x+w*.5,p],[b,t]],c);
  rect(b,t,side,h,'#562432');
  for(let i=3;i<w;i+=5){
   const yy=t-.7*min(i,w-i);rect(x+i,yy,1.2,y-yy,'#34153359')
  }
  for(let i=2;i<side;i+=5)rect(b+i,t,1,h,'#ef978c38');
  path([[x+w*.5,p],[x+w*.5+side,p],[b+side+6,t+4],[b+3,t+4]],'#6992b9');
  path([[x+w*.5,p-4],[x+w*.5+side,p-5],[b+side+6,t-1],[b+5,t-1]],snow);
  line([[x-5,t+4],[x+w*.5,p],[b+5,t+4],[b+6+side,t+4]],ink,6);
  line([[x-5,t],[x+w*.5,p-4],[b+4,t]],snow,4);
  for(const z of [x,b-2])rect(z,t,3.7,h,'#ffedd5');
  const a=x+.24*w;
  rect(a-3,t+11,.52*w+6,h-11,'#ecd4ab');rect(a,t+14,.52*w,h-14,'#492438');
  for(const j of [0,1]){
   const X=a+j*.26*w;rect(X+1,t+15,w*.24,h-16,'#67303c');
   line([[X+1,y-3],[a+w*.26,t+17],[X+w*.24,y-3]],'#c36a54',2);
   windowAt(X+w*.13,t+29,w*.16,11,true)
  }
  windowAt(x+w*.5,t+1,w*.146,15,true);
  windowAt(b+side*.5,y-15,side*.44,18,r()>.13);
  lantern(x+8,t+14,1.02);
 }
 rect(321,340,13,52,ink);rect(319,337,17,5,'#9e7662');rect(317,336,21,2,snow);
 shed(201,468,62,42,'#782f39',25);shed(292,468,85,72,'#a9302e',42);
 shed(465,468,72,48,'#92272e',34);shed(392,491,96,58,'#c33f2e',32);
 // Timber rack, hung nets and mooring bollards.
 for(const x of [146,185,579,631]){
  line([[x-11,493],[x+1,438],[x+13,493]],'#352538',4);
  line([[x-6,469],[x+9,469]],'#b18c6f',2)
 }
 for(const [x,z] of [[146,185],[579,631]]){
  line([[x-6,446],[z+8,446]],ink,4);
  for(let k=x;k<z;k+=5)line([[k,447],[k+4,455],[k-2,465+r()*9]],'#ba9a76',2.7)
 }
 for(const x of [267,544,660]){
  rect(x-2,439,4,55,ink);rect(x-5,433,10,12,'#6a4637');
  lantern(x,438,1.35);rect(x-6,430,12,3,ink)
 }
 // A moored cutter. Its rigging, timber hull and net boom silhouette against ice.
 line([[680,487],[742,345],[845,493]],ink,1.6);
 line([[742,383],[869,420],[839,483]],ink,1.8);
 line([[742,442],[867,420]],ink,5);
 rect(739,336,6,153,'#452b29');rect(740,337,2,148,'#edbe82');
 rect(711,377,61,4,ink);rect(730,357,26,3,ink);
 path([[744,343],[771,350],[744,355]],'#f66645');
 lantern(742,336,.93);
 path([[656,475],[738,488],[871,478],[850,516],[691,520]],'#09182d',ink,2);
 line([[656,476],[726,486],[870,478]],'#fcbe78',5);
 path([[680,501],[757,509],[857,500],[849,516],[691,520]],'#96342c');
 rect(694,445,69,37,'#c49569');rect(700,435,60,14,ink);
 rect(692,434,73,4,snow);
 for(let j=0;j<4;j++)windowAt(703+j*16,467,12,16,true);
 for(let k=0;k<3;k++)ellipse(g,717+k*40,493,8,8,null,0,'#10141e',4);
 lantern(683,473,.76);
 for(let i=0;i<30;i++){
  const x=i%2?30+r()*164:882+r()*94;rock(x,522,9+r()*34,5+r()*33)
 }
 for(let i=0;i<32;i++){
  const x=50+r()*908,y=503+r()*18,a=r()*22+5;
  if(x>646&&x<855)continue;
  path([[x-a,y],[x-a*.43,y-3],[x+a,y-1],[x+a*.33,y+3]],i%3?'#a8ebff':'#60badd');
 }
}

// A viaduct leads up from a detached stack to arcaded terraces. The tallest
// point is an open armillary rather than a roof, so it reads against the sky.
export function starPalace({g,r,path,rect,gradient,haze,lantern,rock,arch,windowAt,lights}){
 const line=(p,c,w=2)=>path(p,null,c,w);
 const gold='#ffce7a',cream='#fff1d8',dusk='#82637b',sea='#234a61';
 function stack(profile){
  path(profile,gradient(0,265,0,522,['#896882','#463954','#211f40','#0e1936']));
  g.save();g.clip();
  for(let k=1;k<profile.length;k++){
   const [x,y]=profile[k],[X,Y]=profile[k-1],side=x<530;
   const colors=side?['#726483','#b397a4','#776889','#514566']:['#342d52','#142441','#454264','#18203a'];
   path([[X,Y],[x,y],[x-38,534],[X+10,450]],colors[k%4]);
   for(let j=0;j<7;j++){
    const f=r(),a=X+(x-X)*f,b=Y+(y-Y)*f;
    path([[a,b],[a+r()*11,b+5],[a-5-r()*37,557]],r()>.6?'#d1c8f22c':'#030d304d')
   }
  }
  g.restore();line(profile.slice(1,-1),'#d7ddf2',4)
 }
 stack([[287,522],[313,459],[349,437],[372,339],[397,332],[422,279],[457,288],[493,236],[523,229],[550,250],[587,201],[624,209],[661,196],[700,221],[730,276],[764,301],[799,333],[836,338],[851,414],[887,459],[911,522]]);
 stack([[77,522],[134,479],[139,421],[165,374],[194,364],[222,373],[234,412],[251,429],[271,522]]);
 for(let i=0;i<78;i++){
  const x=62+903*r();if(x>260&&x<310)continue;
  rock(x,522,9+43*r(),4+45*r())
 }
 function cypress(x,y,h){
  path([[x-h*.096,y],[x-h*.112,y-h*.32],[x-4,y-h*.77],[x,y-h],[x+6,y-h*.62],[x+h*.12,y-h*.21],[x+h*.07,y]],'#0a2338');
  line([[x-4,y-h*.25],[x-3,y-h*.65],[x,y-h]],'#5c7281',1.5)
 }
 function stone(x,y,w,h){
  rect(x,y,w,h,gradient(x,y,x+w,y,['#fff6e0','#e1c5aa','#a38084','#746681']));
  rect(x-3,y-3,w+6,6,cream);rect(x-3,y+2,w+6,4,dusk);rect(x-4,y-4,w+8,2,gold)
 }
 function arcade(x,y,num,span,h){
  const w=num*span;
  stone(x,y,w,h);
  for(let i=0;i<num;i++){
   const a=x+span*(i+.5),s=span*.71;
   arch(a,y+h,s,h-10,'#544362');
   arch(a+1,y+h,s-5,h-13,'#241d3c');
   rect(a-span*.5-1.5,y+5,3,h-4,cream);
   rect(a-span*.5-3.5,y+span*.66,7,4,gold);
   if(i%3!==2){
    arch(a,y+h-1,s*.48,h*.67,'#ef8d41');
    rect(a-s*.1,y+h*.48,s*.2,h*.51,'#ffeabd');
    haze(a,y+h*.76,span*1.15,h,'255,135,47',.51)
   }
  }
  rect(x-4,y+h-1,w+8,7,'#6b5261');rect(x-4,y+h-3,w+8,4,cream);
  for(let i=0;i<=num;i+=2)lantern(x+i*span,y-7,.93)
 }
 function cupola(x,y,a,h,metal=false){
  const rim=metal?'#f9c862':'#9adad0';
  const shade=metal?['#8b4938','#f3ad43','#ffec9d','#e9a537','#ac5826','#562e3c']:['#1c4460','#55a49f','#83ccbc','#388e8b','#236073','#122c4b'];
  g.fillStyle=gradient(x-a,0,x+a,0,shade);
  g.beginPath();g.ellipse(x,y,a,h,0,PI,tau);g.fill();
  for(let k=-3;k<=3;k++){
   g.beginPath();g.moveTo(x,y-h);
   g.bezierCurveTo(x+k*a*.18,y-h*.99,x+k*a*.265,y-h*.55,x+k*a*.25,y);
   g.strokeStyle=k>0?'#172b4266':rim;g.lineWidth=2.2;g.stroke()
  }
  rect(x-a-4,y-3,2*a+8,5,gold);rect(x-a-3,y+2,2*a+6,4,'#51314a');
  ellipse(g,x,y-h,5,5,gold);line([[x,y-h],[x,y-h-18]],gold,2);
  lantern(x,y-h-16,.85)
 }
 // Tall single-span stone bridge. Its opening really is transparent.
 g.beginPath();g.moveTo(175,350);g.lineTo(424,350);g.lineTo(418,476);g.lineTo(369,472);
 g.bezierCurveTo(362,339,247,319,219,461);g.lineTo(180,460);g.closePath();
 g.fillStyle=gradient(175,350,200,466,['#edc4a3','#917184','#373254']);g.fill();
 g.beginPath();g.moveTo(369,474);g.bezierCurveTo(362,339,247,319,219,461);
 g.strokeStyle='#563955';g.lineWidth=8;g.stroke();
 for(let i=0;i<21;i++)rect(177+11*i,341,2,13,cream);
 rect(175,340,233,2,gold);rect(175,350,240,4,cream);
 for(const a of [182,237,292,347,395])lantern(a,340,.8);
 for(let k=0;k<16;k++)cypress(121+r()*67,406+r()*22,39+r()*52);
 arcade(164,299,3,20,47);cupola(194,295,31,28);
 for(let k=0;k<23;k++)cypress(315+r()*506,346+24*r(),64+r()*82);
 // East-facing observatory, a column of gold with open arches at the crown.
 stone(586,134,95,136);
 for(let i=0;i<5;i++)windowAt(598+i*18,213,11,58,true,true);
 rect(578,133,111,4,gold);
 arcade(580,103,5,21,34);
 cupola(632,99,53,33,true);
 line([[632,70],[632,50]],gold,6);
 haze(632,46,116,95,'255,159,61',.43);
 // The main rotunda is a different scale to the flanking pavilions.
 stone(412,202,148,112);
 arcade(414,202,6,24,54);
 cupola(486,197,78,68);
 arcade(708,254,3,22,59);cupola(741,250,37,43);
 arcade(337,292,3,21,54);cupola(368,289,36,39);
 arcade(390,261,10,25,58);
 arcade(557,226,6,24,49);
 stack([[374,522],[381,395],[428,362],[444,335],[491,319],[545,325],[566,278],[627,284],[682,273],[689,304],[736,324],[787,338],[807,416],[837,452],[872,522]]);
 arcade(527,278,8,24,53);
 arcade(408,326,10,22,43);
 for(let j=0;j<3;j++)arcade(625+j*47,341+j*29,3,18,31);
 // A lantern stair descends across the western rock face to a small sea gate.
 for(let j=0;j<38;j++){
  const x=559-4.1*j+37*sin(j*.194),y=376+j*3.4;
  rect(x,y,25,3.2,'#866c81');rect(x,y,24,1.7,'#e0c6aa');
  if(j%6===0)lantern(x+8,y-5,.84)
 }
 for(let k=0;k<34;k++){
  const x=343+r()*459;
  if(x>399&&x<590)continue;
  cypress(x,430+r()*66,31+56*r())
 }
 stone(415,465,54,52);arch(442,520,35,45,ink);arch(442,519,20,36,'#ffc06d');
 lantern(442,494,1.47);
 for(let k=0;k<22;k++){
  const x=301+r()*578;rock(x,522,7+17*r(),3+16*r())
 }
 lights.push([632,49,1.24],[486,150,.94])
}
export function coastMotion(g,i,t){
 if(i===0){
  g.save();g.globalCompositeOperation='screen';
  for(let j=0;j<10;j++){
   const u=(j/10+t*.09)%1;
   ellipse(g,328+u*(55+6*sin(4*u+t)),336-99*u,3+u*20,5+u*12,'rgba(211,227,255,'+(.19*(1-u))+')',.6)
  }
  g.restore();
  for(let k=0;k<4;k++){
   const x=662+k*37+92*sin(t*.09+k*.22),y=235+18*sin(t*.24+k*5)+17*(k%2),a=8+3*sin(k*3);
   const tip=y+6*sin(t*2.6+k*1.3)-3;
   g.beginPath();g.moveTo(x-a*1.5,tip);g.quadraticCurveTo(x-a*.5,y-4,x,y+2);
   g.quadraticCurveTo(x+a*.5,y-4,x+a*1.5,tip);
   g.strokeStyle='#16293f';g.lineWidth=2.8;g.stroke()
  }
 }else{
  g.save();g.translate(632,40);
  for(let j=0;j<3;j++){
   const a=j===0?1:.5+.32*sin(t*.26+j*PI*.52);
   ellipse(g,0,0,31,31*a,null,j*1.23+t*.093,j===0?'#ffe6a4':'#ffbe59',j===0?3:2)
  }
  g.rotate(t*.12);g.beginPath();
  for(let k=0;k<16;k++){
   const a=k*PI/8,s=k%2?5:k%4?11:23;
   g.lineTo(s*cos(a),s*sin(a))
  }
  g.closePath();g.fillStyle='#fff1b4';g.fill();g.restore()
 }
}
