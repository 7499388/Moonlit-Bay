import{B as k,C as G,D as c,J as C,O as U,S as j,T as q,U as W,Va as I,Y as _,ea as D,z,za as F}from"./mb18-shared-MPECQPME.js";var M=5200,B=15,P=`
  attribute vec3 splatCenter;
  attribute vec3 splatU;
  attribute vec3 splatV;
  attribute vec3 splatN;
  attribute vec3 splatColor;
  uniform vec2 inverseBuffer;
  varying vec2 kernel;
  varying vec3 paint;

  vec2 projectTangent(vec3 p, vec4 center, vec3 axis) {
    vec3 tangent = (modelViewMatrix * vec4(axis, 0.0)).xyz;
    vec4 end = projectionMatrix * vec4(p + tangent, 1.0);
    return end.xy / max(0.001, end.w) - center.xy / max(0.001, center.w);
  }
  void main() {
    vec3 view = (modelViewMatrix * vec4(splatCenter, 1.0)).xyz;
    vec4 center = projectionMatrix * vec4(view, 1.0);
    vec2 a = projectTangent(view, center, splatU);
    vec2 b = projectTangent(view, center, splatV);
    vec2 c = projectTangent(view, center, splatN);
    vec3 x = vec3(a.x,b.x,c.x), y = vec3(a.y,b.y,c.y);
    vec2 pixelBlur = .84 * inverseBuffer;
    float l0 = sqrt(dot(x,x) + pixelBlur.x * pixelBlur.x);
    float l1 = dot(x,y) / l0;
    float l2 = sqrt(max(pixelBlur.y * pixelBlur.y, dot(y,y) + pixelBlur.y * pixelBlur.y - l1*l1));
    kernel = position.xy * 3.0;
    paint = splatColor;
    center.xy += vec2(l0*kernel.x,l1*kernel.x+l2*kernel.y) * center.w;
    gl_Position = center;
  }
`,N=`
  varying vec2 kernel;
  varying vec3 paint;
  void main() {
    float r = dot(kernel,kernel);
    if(r > 8.5) discard;
    gl_FragColor = vec4(paint,.90*exp(-.5*r));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;function Q(o){let p=[],d=Array.from({length:3},()=>new c),v=new C,a=new c,n=new c,l=new c;o.root.updateWorldMatrix(!0,!0);let g=new C().copy(o.root.matrixWorld).invert(),s=0;for(let b of[o.carton,o.lid])b.traverse(m=>{if(!m.isMesh)return;let T=m.geometry.attributes.position,H=m.geometry.index,y=H?.count??T.count;v.multiplyMatrices(g,m.matrixWorld);for(let f=0;f<y;f+=3){for(let u=0;u<3;u++){let R=H?H.getX(f+u):f+u;d[u].fromBufferAttribute(T,R).applyMatrix4(v)}n.subVectors(d[1],d[0]),l.subVectors(d[2],d[0]),a.crossVectors(n,l);let i=a.length()*.5;i<4e-8||(s+=i,p.push({base:d[0].clone(),a:n.clone(),b:l.clone(),normal:a.normalize().clone(),color:m.material.color,area:s}))}});return{faces:p,area:s}}function X(o,p=M){let{faces:d,area:v}=Q(o),a=new Float32Array(p*B),n=new c,l=new c,g=new c,s=new c,b=new c(0,1,0),m=new c(1,0,0),T=new c(-.36,.8,.48).normalize(),H=Math.sqrt(v/p)*.72,y=447,f=0;function i(){return y=Math.imul(y,1664525)+1013904223>>>0,y/4294967296}for(let u=0;u<p;u++){let R=(u+.15+i()*.7)/p*v;for(;d[f].area<R;)f++;let{base:A,a:S,b:e,normal:t,color:r}=d[f],w=Math.sqrt(i()),V=i();n.copy(A).addScaledVector(S,w*(1-V)).addScaledVector(e,w*V),l.crossVectors(Math.abs(t.y)>.92?m:b,t).normalize(),g.crossVectors(t,l);let h=H*(.86+i()*.32),E=.56+.41*Math.max(0,t.dot(T))+.13*Math.max(0,t.y),x=u*B;n.toArray(a,x),l.multiplyScalar(h*1.31).toArray(a,x+3),g.multiplyScalar(h*.77).toArray(a,x+6),s.copy(t).multiplyScalar(h*.24).toArray(a,x+9),a.set([r.r*E,r.g*E,r.b*E],x+12)}return a}function L(o,p,d){let v=!1,a=!0,n=null,l,g,s,b,[m,T,H]=o.size,y=new j(new q(m+.035,T+.09,H+.038),new U({visible:!1}));y.position.y=(T+.09)/2,y.visible=!1,o.root.add(y);let f=new k,i=new c,u=new c,R=new G;function A(e){s=X(o);let t=new F(2,2),r=new I;r.setIndex(t.index),r.setAttribute("position",t.attributes.position),r.instanceCount=M,b=["splatCenter","splatU","splatV","splatN","splatColor"].map(E=>{let x=new D(new Float32Array(M*3),3);return x.setUsage(z),r.setAttribute(E,x),x});let w=new W({vertexShader:P,fragmentShader:N,uniforms:{inverseBuffer:{value:new k(1,1)}},transparent:!0,depthWrite:!1});n=new j(r,w);let V=new _;V.add(n);let h=p.getContext();try{p.compile(V,e,d);let E=p.properties.get(w).currentProgram?.program;if(!E||!h.getProgramParameter(E,h.LINK_STATUS))throw new Error("Gaussian shader could not be linked")}catch(E){w.dispose(),r.dispose(),n=null,a=!1,v=!1,console.warn("Gift splat unavailable",E);return}n.frustumCulled=!1,n.raycast=()=>{},n.visible=!1,o.root.add(n),l=Uint32Array.from({length:M},(E,x)=>x),g=new Float32Array(M)}function S(){for(let e=0;e<l.length;e++){let t=e*B;g[e]=s[t]*i.x+s[t+1]*i.y+s[t+2]*i.z}l.sort((e,t)=>g[t]-g[e]);for(let e=0;e<l.length;e++){let t=l[e]*B;for(let r=0;r<b.length;r++){let w=t+r*3;b[r].setXYZ(e,s[w],s[w+1],s[w+2])}}for(let e of b)e.needsUpdate=!0}return{setEnabled(e){v=e&&a},update(e,t){v&&t&&!n&&A(e);let r=v&&t&&n!==null;return o.carton.visible=o.lid.visible=!r,y.visible=r,n&&(n.visible=r),a?r?(p.getDrawingBufferSize(f),n.material.uniforms.inverseBuffer.value.set(1/Math.max(1,f.x),1/Math.max(1,f.y)),o.root.getWorldQuaternion(R).invert(),e.getWorldDirection(i).applyQuaternion(R),i.distanceToSquared(u)>14e-6&&(u.copy(i),S()),"splat"):v?"pending":"mesh":"unavailable"}}}export{L as createGiftSplatDemo,M as giftSplatCount,X as sampleGiftGaussians};
