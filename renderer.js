// A shared triangle scene. WebGL and the scanline fallback use the same perspective,
// near plane, vertex lighting and textured geometry.
import * as T from 'three';
import {focalLength} from './walk-look.js?v=9';
const {min,max,sin,cos,abs,floor,ceil}=Math;
export function lens(player,w,h){
 const {x,y,z,a,p}=player,s=sin(a),c=cos(a),u=sin(p),v=cos(p);
 const f=focalLength(w,h),cx=w/2,cy=h/2;
 return {x,y,z,s,c,u,v,f,cx,cy,horizon:cy+f*u/v,point(X,Y,Z){
  X-=x;Y-=y;Z-=z;
  const d=X*s-Z*c,q=d*v+Y*u;
  return [cx+f*(X*c+Z*s)/q,cy-f*(Y*v-d*u)/q,q]
 }}
}
function texture(source){
 if(!source)return null;
 let a=document.createElement('canvas'),g=a.getContext('2d');
 a.width=source.width;a.height=source.height;g.drawImage(source,0,0);
 return {w:a.width,h:a.height,d:new Uint32Array(g.getImageData(0,0,a.width,a.height).data.buffer)}
}
export function createRenderer(canvas,parts,fogEnd=83){
 const aa=!(matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0);
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:aa,premultipliedAlpha:true});
 if(gl){
  const r=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:aa});
  r.setClearColor(0,0);
  const pass=islandPass(r,parts,fogEnd);
  return {gpu:true,render(L,w,h,layer){
   if(canvas.width!==w||canvas.height!==h)r.setSize(w,h,false);
   pass.render(L,w,h,layer)
  }}
 }
 return software(canvas,parts,fogEnd)
}

// The doorway reuses the room's WebGL context, projection and drawing buffer.
export function islandPass(r,parts,fogEnd=83){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.065,140);
  const maps=new Map();
  for(const item of parts){
   const {geo,src}=item;
   if(src&&!maps.has(src)){
    const tex=new T.CanvasTexture(src);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2;maps.set(src,tex)
   }
   const mat=new T.ShaderMaterial({uniforms:{tex:{value:maps.get(src)||null}},side:T.DoubleSide,
    vertexShader:`attribute vec3 tint; varying vec2 coord; varying vec3 rgb;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);coord=uv;
     rgb=mix(tint,vec3(.193,.344,.508),smoothstep(8.,${fogEnd.toFixed(1)},-p.z)*.86);
     gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform sampler2D tex; varying vec2 coord; varying vec3 rgb;
     void main(){vec4 c=${src?'texture2D(tex,coord)':'vec4(1.)'};if(c.a<.4)discard;gl_FragColor=vec4(c.rgb*rgb,1.);}`});
   const mesh=new T.Mesh(geo,mat);
   mesh.layers.set(item.key==='cutter'?1:0);
   scene.add(mesh)
  }
  return {scene,render(L,w,h,layer=0){
   // All geometry by default. Split the vessel from the land for open-water effects.
   camera.layers.mask=layer||3;
   camera.fov=Math.atan(h/2/L.f)*360/Math.PI;camera.aspect=w/h;camera.updateProjectionMatrix();
   camera.position.set(L.x,L.y,L.z);
   camera.rotation.set(Math.atan2(L.u,L.v),-Math.atan2(L.s,L.c),0,'YXZ');
   r.render(scene,camera)
  }}
}

function software(canvas,parts,fogEnd){
 const ctx=canvas.getContext('2d'),maps=new Map();
 let data,pixels,depth,W,H,tex,tw,th;
 const near=.065;
 const scene=parts.map(({geo:g,src,key})=>{
  if(src&&!maps.has(src))maps.set(src,texture(src));
  g.computeBoundingSphere();
  const n=g.attributes.position.count;
  return {layer:key==='cutter'?2:1,p:g.attributes.position.array,col:g.attributes.tint.array,uv:g.attributes.uv.array,idx:g.index.array,tex:maps.get(src),sphere:g.boundingSphere,screen:new Float32Array(n*9)}
 });
 function tri(buf,a,b,c){
  if(buf[a+1]>buf[b+1]){let t=a;a=b;b=t}
  if(buf[a+1]>buf[c+1]){let t=a;a=c;c=t}
  if(buf[b+1]>buf[c+1]){let t=b;b=c;c=t}
  const ax=buf[a],ay=buf[a+1],bx=buf[b],by=buf[b+1],cx=buf[c],cy=buf[c+1];
  if(cy<0||ay>=H||max(ax,bx,cx)<0||min(ax,bx,cx)>=W)return;
  const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
  if(abs(area)<.005)return;
  const i=1/area,iz=buf[a+2],r=buf[a+3],g=buf[a+4],bl=buf[a+5],u=buf[a+6],v=buf[a+7];
  const dz=buf[b+2]-iz,ez=buf[c+2]-iz,dr=buf[b+3]-r,er=buf[c+3]-r,dg=buf[b+4]-g,eg=buf[c+4]-g,db=buf[b+5]-bl,eb=buf[c+5]-bl;
  const du=buf[b+6]-u,eu=buf[c+6]-u,dv=buf[b+7]-v,ev=buf[c+7]-v;
  const zx=(dz*ey-ez*dy)*i,rx=(dr*ey-er*dy)*i,gx=(dg*ey-eg*dy)*i,bx1=(db*ey-eb*dy)*i,ux=(du*ey-eu*dy)*i,vx=(dv*ey-ev*dy)*i;
  const k0=ex/ey,k1=dx/dy,k2=(ex-dx)/(ey-dy),end=min(H,ceil(cy));
  for(let y=max(0,ceil(ay));y<end;y++){
   const Y=y-ay,xx=ax+Y*k0,xx2=y<by?ax+Y*k1:bx+(y-by)*k2;
   const x0=max(0,ceil(min(xx,xx2))),limit=min(W,ceil(max(xx,xx2)));
   if(x0>=limit)continue;
   let j=W*y+x0,X=x0-ax,l=(X*ey-Y*ex)*i,m=(dx*Y-dy*X)*i;
   let z=iz+dz*l+ez*m,R=r+dr*l+er*m,G=g+dg*l+eg*m,B=bl+db*l+eb*m,U=u+du*l+eu*m,V=v+dv*l+ev*m;
   for(let x=x0;x<limit;x++,j++,z+=zx,R+=rx,G+=gx,B+=bx1,U+=ux,V+=vx){
    if(z<=depth[j])continue;
    let red=R,green=G,blue=B;
    if(tex){
     const tu=U/z,tv=V/z;
     const rgb=tex[(((tv-floor(tv))*th)|0)*tw+(((tu-floor(tu))*tw)|0)];
     if((rgb>>>24)<102)continue;
     red*=(rgb&255)/255;green*=((rgb>>8)&255)/255;blue*=((rgb>>16)&255)/255
    }
    pixels[j]=0xff000000|(min(255,blue)<<16)|(min(255,green)<<8)|(min(255,red)|0);
    depth[j]=z
   }
  }
 }
 const scratch=new Float32Array(36);
 function clip(buf,a,b,c,L){
  let n=0;
  for(let t=0;t<3;t++){
   let i=t===0?a:t===1?b:c,j=t===0?b:t===1?c:a;
   const z=buf[i+8],Z=buf[j+8];
   if(z>=near){for(let k=0;k<9;k++)scratch[n+k]=buf[i+k];n+=9}
   if((z<near)===(Z<near))continue;
   let f=(near-z)/(Z-z),s=1-f;
   scratch[n]=(buf[i]*z*s+buf[j]*Z*f)/near;
   scratch[n+1]=(buf[i+1]*z*s+buf[j+1]*Z*f)/near;
   scratch[n+2]=1/near;
   for(let k=3;k<6;k++)scratch[n+k]=buf[i+k]*s+buf[j+k]*f;
   for(let k=6;k<8;k++)scratch[n+k]=(buf[i+k]*z*s+buf[j+k]*Z*f)/near;
   n+=9
  }
  if(n>=27)tri(scratch,0,9,18);if(n===36)tri(scratch,0,18,27)
 }
 return {gpu:false,render(L,w,h,layer=0){
  if(W!==w||H!==h){
   canvas.width=W=w;canvas.height=H=h;data=ctx.createImageData(W,H);
   pixels=new Uint32Array(data.data.buffer);depth=new Float32Array(W*H)
  }
  depth.fill(0);pixels.fill(0);
  const {s,c,u,v,f,cx,cy}=L;
  for(const part of scene){
   if(layer&&layer!==part.layer)continue;
   const {p,col,uv,idx,screen:b,sphere}=part;
   const o=sphere.center,ref=L.point(o.x,o.y,o.z),rad=sphere.radius;
   if(ref[2]<-rad)continue;
   if(ref[2]>rad&&(abs(ref[0]-cx)>cx+rad*(f+cx)/ref[2]||abs(ref[1]-cy)>cy+rad*(f+cy)/ref[2]))continue;
   tex=part.tex?.d;tw=part.tex?.w;th=part.tex?.h;
   for(let i=0,j=0,k=0;i<p.length;i+=3,j+=9,k+=2){
    const x=p[i]-L.x,y=p[i+1]-L.y,z=p[i+2]-L.z,dist=x*s-z*c;
    let q=dist*v+y*u;if(abs(q)<.00001)q=.00001;
    const iz=1/q,m=f*iz,ff=min(1,max(0,(q-8)/(fogEnd-8))),fog=.86*ff*ff*(3-2*ff),mul=255*(1-fog);
    b[j]=cx+(x*c+z*s)*m;b[j+1]=cy-(y*v-dist*u)*m;b[j+2]=iz;
    b[j+3]=col[i]*mul+49*fog;b[j+4]=col[i+1]*mul+88*fog;b[j+5]=col[i+2]*mul+130*fog;
    b[j+6]=uv[k]*iz;b[j+7]=(1-uv[k+1])*iz;b[j+8]=q
   }
   for(let i=0;i<idx.length;i+=3){
    let x=idx[i]*9,y=idx[i+1]*9,z=idx[i+2]*9;
    if(b[x+8]<near||b[y+8]<near||b[z+8]<near){
     if(b[x+8]>=near||b[y+8]>=near||b[z+8]>=near)clip(b,x,y,z,L)
    }else tri(b,x,y,z)
   }
  }
  ctx.putImageData(data,0,0)
 }}
}
