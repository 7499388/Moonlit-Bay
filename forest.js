import * as T from 'three';
import {cloth} from './lodge-craft.js?v=59';

function series(seed){
  return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

// Sprays radiate outwards in staggered whorls. Each near bough has two
// intersecting curved fans so its profile holds up from every camera angle.
export function woodland(scene,trees,mask){
  const rnd=series(745);
  for(const far of [false,true]){
    const group=trees.filter(t=>Boolean(t[3])===far);
    if(!group.length)continue;
    const pos=[],uv=[],colors=[],indices=[];
    const rows=far?11:17;
    for(let row=0;row<rows;row++){
      const count=far?7:10;
      for(let j=0;j<count;j++){
        const az=(j+rnd()*.6)*Math.PI*2/count+row*2.1;
        const t=(row+rnd()*.86)/rows;
        const radius=(1-t)**.76*(.176+rnd()*.068)+.009;
        const y=.132+.854*t;
        const lift=(.125-t*.22)*(.7+rnd()*.41);
        const c=Math.cos(az),s=Math.sin(az);
        for(let fan=0;fan<(far?1:2);fan++){
          const tilt=fan?1.34+rnd()*.64:(far?.62:0)+rnd()*.6-.23;
          const start=pos.length/3,steps=far?1:3;
          for(let k=0;k<=steps;k++)for(const side of [-1,1]){
            const f=k/steps,w=(radius*.42+.017)*side;
            const h=y+lift*(1-f)-Math.sin(f*Math.PI)*.032*(1-t)+w*Math.sin(tilt);
            pos.push(c*f*radius-w*s*Math.cos(tilt),h,s*f*radius+w*c*Math.cos(tilt));
            uv.push(f,side>0?1:0);
            const lum=(.14+.76*f+.12*t)*(.77+rnd()*.32)*(fan?.83:1);
            colors.push(lum*.88,lum*.96,lum);
          }
          for(let k=0;k<steps;k++){
            const n=start+k*2;
            indices.push(n,n+1,n+2,n+1,n+3,n+2);
          }
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const Pine=mask?T.MeshBasicMaterial:T.MeshLambertMaterial;
    const mat=new Pine({color:mask?0x668fbd:0xffffff,map:cloth('snow-sprig',false),
      side:T.DoubleSide,alphaTest:.39,vertexColors:true,...mask});
    if(mask)mat.color.multiplyScalar(1.35);
    else {mat.emissiveMap=mat.map;mat.emissive.setRGB(.055,.11,.19);}
    const needles=new T.InstancedMesh(geo,mat,group.length);
    const trunk=new T.InstancedMesh(new T.CylinderGeometry(.006,.016,.74,6),
      new Pine({color:mask?0x243b51:0x453932,...mask}),group.length);
    needles.name='Snow-laden spruce';
    trunk.name='Spruce bark';
    group.forEach(([x,z,h],i)=>{
      const basis=new T.Matrix4().makeRotationY(rnd()*Math.PI*2)
        .scale(new T.Vector3(h,h,h));
      needles.setMatrixAt(i,basis.setPosition(x,0,z));
      trunk.setMatrixAt(i,basis.setPosition(x,.36*h,z));
    });
    needles.castShadow=needles.receiveShadow=!far&&!mask;
    scene.add(needles,trunk);
  }
}

function contour(x,z){
  const edge=Math.max(0,Math.abs(x)-4.68,z-3.3,-z-3.52);
  const trail=Math.abs(x+.56+Math.sin((z-5)*.88)*.23);
  const road=z>3.2?Math.exp(-(trail**4)/1.8):0;
  const bank=Math.min(1,edge*.29);
  const relief=.33+.24*Math.sin(x*.76+z*.30)+.18*Math.sin(z*1.72-x*.47)+.07*Math.sin(z*4.19+x*1.66);
  return -.018+Math.min(1,edge*1.35)*(.025+.018*Math.sin(z*1.97+x*.99))
    +relief*(1-.98*road)*bank*(.24+.77*T.MathUtils.smoothstep(edge,2,12))
    +Math.max(0,-z-12)*.042;
}

export function snowfield(scene,trees=[]){
  const geo=new T.PlaneGeometry(108,91,180,154).rotateX(-Math.PI/2).translate(0,0,-21);
  const p=geo.attributes.position,uv=geo.attributes.uv,colors=[];
  const nearTrees=trees.filter(t=>!t[3]);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    let h=contour(x,z);
    const distance=Math.max(0,Math.abs(x)-4.62,Math.abs(z+.15)-3.23);
    let shade=.98-.55*Math.exp(-distance*3);
    for(const [tx,tz,size] of nearTrees){
      const d=((x-tx)**2+(z-tz)**2)/(size*size*.048);
      if(d>5)continue;
      const mound=Math.exp(-d);
      h+=.14*mound;
      shade*=1-.54*mound;
    }
    p.setY(i,h);
    uv.setXY(i,x*.39,z*.39);
    colors.push(shade*.86,shade*.92,shade);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const powder=cloth('powder');
  const field=new T.Mesh(geo,new T.MeshStandardMaterial({
    color:0xe5efff,roughness:.98,map:powder,bumpMap:powder,bumpScale:.065,vertexColors:true
  }));
  field.name='Snow banks';
  field.receiveShadow=true;
  scene.add(field);
  // A shallow raised lip surrounds each compressed heel and toe.
  const xyz=[],shades=[],tri=[];
  for(let i=0;i<16;i++){
    const z=5.06+i*.466,side=i%2?1:-1;
    const x=-.56+side*.155-Math.sin((z-5)*.88)*.23;
    const theta=.18*side+.196*Math.cos((z-5)*.88);
    const y=contour(x,z)+.012;
    for(const [r,h,val] of [[.02,0,.51],[.76,.002,.62],[1,.015,1],[1.21,-.003,.94]]){
      const base=xyz.length/3;
      for(let j=0;j<16;j++){
        const a=j*Math.PI/8,u=r*.059*Math.sin(a)*(1-.14*Math.cos(a)),v=r*.138*Math.cos(a);
        xyz.push(x+u*Math.cos(theta)-v*Math.sin(theta),y+h,z+v*Math.cos(theta)+u*Math.sin(theta));
        shades.push(.79*val,.89*val,val);
        if(base%64){
          const k=base+j,l=base+(j+1)%16;
          tri.push(k-16,k,l,l,l-16,k-16);
        }
      }
    }
  }
  const boots=new T.BufferGeometry();
  boots.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  boots.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  boots.setIndex(tri);
  boots.computeVertexNormals();
  const prints=new T.Mesh(boots,new T.MeshLambertMaterial({color:0xd1e0f7,vertexColors:true,side:T.DoubleSide}));
  prints.receiveShadow=true;
  scene.add(prints);
}

export function skyBackdrop(scene){
  const sky=document.createElement('canvas');
  sky.width=1536;sky.height=1024;
  const ctx=sky.getContext('2d');
  const background=new T.CanvasTexture(sky);
  background.colorSpace=T.SRGBColorSpace;
  scene.background=background;
  let previous;
  return function drawSky(aspect){
    if(!Number.isFinite(aspect)||aspect<=0||aspect===previous)return;
    previous=aspect;
    const w=sky.width,h=sky.height;
    const g=ctx.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,'#040d22'],[.18,'#142d51'],[.37,'#48668a'],[.61,'#263753'],[1,'#152237']])g.addColorStop(at,color);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.scale(w/(aspect*h),1);
    const noise=series(471);
    for(let i=0;i<Math.floor(350*aspect);i++){
      const x=aspect*h*noise(),y=465*noise(),s=noise()**6*1.35+.45;
      ctx.globalAlpha=.22+noise()*.72;
      ctx.fillStyle='#f7f8ff';
      ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.fill();
      if(s>1.65){ctx.fillRect(x-.4,y-4,.8,8);ctx.fillRect(x-3,y-.4,6,.8);}
    }
    ctx.globalAlpha=1;
    const x=h*aspect*(aspect<.85?.78:.76),y=h*(aspect<.85?.247:.105);
    const r=Math.min(h*aspect*.039,30);
    const halo=ctx.createRadialGradient(x,y,r*.7,x,y,r*5.9);
    halo.addColorStop(0,'#ffedbec4');halo.addColorStop(.18,'#fbe9c538');halo.addColorStop(1,'#f9e4c900');
    ctx.fillStyle=halo;ctx.fillRect(x-r*6,y-r*6,r*12,r*12);
    ctx.fillStyle='#fff5d7';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    ctx.restore();background.needsUpdate=true;
  };
}
