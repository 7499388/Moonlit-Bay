import * as THREE from 'three';

export const giftSplatCount=5200;
const stride=15;
const vertexShader=`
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
`;
const fragmentShader=`
  varying vec2 kernel;
  varying vec3 paint;
  void main() {
    float r = dot(kernel,kernel);
    if(r > 8.5) discard;
    gl_FragColor = vec4(paint,.90*exp(-.5*r));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function collectFaces(sample){
  const faces=[];
  const vertices=Array.from({length:3},()=>new THREE.Vector3());
  const m=new THREE.Matrix4();
  const normal=new THREE.Vector3(),edgeA=new THREE.Vector3(),edgeB=new THREE.Vector3();
  sample.root.updateWorldMatrix(true,true);
  const inverse=new THREE.Matrix4().copy(sample.root.matrixWorld).invert();
  let area=0;
  for(const part of [sample.carton,sample.lid])part.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const points=mesh.geometry.attributes.position;
    const indices=mesh.geometry.index;
    const count=indices?.count??points.count;
    m.multiplyMatrices(inverse,mesh.matrixWorld);
    for(let i=0;i<count;i+=3){
      for(let j=0;j<3;j++){
        const index=indices?indices.getX(i+j):i+j;
        vertices[j].fromBufferAttribute(points,index).applyMatrix4(m);
      }
      edgeA.subVectors(vertices[1],vertices[0]);
      edgeB.subVectors(vertices[2],vertices[0]);
      normal.crossVectors(edgeA,edgeB);
      const faceArea=normal.length()*.5;
      if(faceArea<.00000004)continue;
      area+=faceArea;
      faces.push({
        base:vertices[0].clone(),a:edgeA.clone(),b:edgeB.clone(),
        normal:normal.normalize().clone(),color:mesh.material.color,area,
      });
    }
  });
  return {faces,area};
}

export function sampleGiftGaussians(sample,count=giftSplatCount){
  const {faces,area}=collectFaces(sample);
  const result=new Float32Array(count*stride);
  const point=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3(),n=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0), right=new THREE.Vector3(1,0,0);
  const lamp=new THREE.Vector3(-.36,.80,.48).normalize();
  const sigma=Math.sqrt(area/count)*.72;
  let seed=447, faceIndex=0;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<count;i++){
    const selection=(i+.15+random()*.70)/count*area;
    while(faces[faceIndex].area<selection)faceIndex++;
    const {base,a,b,normal,color}=faces[faceIndex];
    const r=Math.sqrt(random()),s=random();
    point.copy(base).addScaledVector(a,r*(1-s)).addScaledVector(b,r*s);
    u.crossVectors(Math.abs(normal.y)>.92?right:up,normal).normalize();
    v.crossVectors(normal,u);
    const scale=sigma*(.86+random()*.32);
    const illumination=.56+.41*Math.max(0,normal.dot(lamp))+.13*Math.max(0,normal.y);
    const i0=i*stride;
    point.toArray(result,i0);
    u.multiplyScalar(scale*1.31).toArray(result,i0+3);
    v.multiplyScalar(scale*.77).toArray(result,i0+6);
    n.copy(normal).multiplyScalar(scale*.24).toArray(result,i0+9);
    result.set([color.r*illumination,color.g*illumination,color.b*illumination],i0+12);
  }
  return result;
}

export function createGiftSplatDemo(sample,renderer,scene){
  let enabled=false,available=true,layer=null,order,depths,source,attributes;
  const [w,h,d]=sample.size;
  const pick=new THREE.Mesh(new THREE.BoxGeometry(w+.035,h+.09,d+.038),new THREE.MeshBasicMaterial({visible:false}));
  pick.position.y=(h+.09)/2;
  pick.visible=false;
  sample.root.add(pick);
  const viewport=new THREE.Vector2(), direction=new THREE.Vector3(), previous=new THREE.Vector3();
  const inverse=new THREE.Quaternion();
  function build(camera){
    source=sampleGiftGaussians(sample);
    const quad=new THREE.PlaneGeometry(2,2);
    const geometry=new THREE.InstancedBufferGeometry();
    geometry.setIndex(quad.index);
    geometry.setAttribute('position',quad.attributes.position);
    geometry.instanceCount=giftSplatCount;
    attributes=['splatCenter','splatU','splatV','splatN','splatColor'].map(name=>{
      const attribute=new THREE.InstancedBufferAttribute(new Float32Array(giftSplatCount*3),3);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name,attribute);
      return attribute;
    });
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,uniforms:{inverseBuffer:{value:new THREE.Vector2(1,1)}},
      transparent:true,depthWrite:false,
    });
    layer=new THREE.Mesh(geometry,material);
    const probe=new THREE.Scene();
    probe.add(layer);
    const gl=renderer.getContext();
    try{
      renderer.compile(probe,camera,scene);
      const program=renderer.properties.get(material).currentProgram?.program;
      if(!program||!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Gaussian shader could not be linked');
    }catch(error){
      material.dispose();
      geometry.dispose();
      layer=null;
      available=false;
      enabled=false;
      console.warn('Gift splat unavailable',error);
      return;
    }
    layer.frustumCulled=false;
    layer.raycast=()=>{};
    layer.visible=false;
    sample.root.add(layer);
    order=Uint32Array.from({length:giftSplatCount},(_,i)=>i);
    depths=new Float32Array(giftSplatCount);
  }
  function sort(){
    for(let i=0;i<order.length;i++){
      const k=i*stride;
      depths[i]=source[k]*direction.x+source[k+1]*direction.y+source[k+2]*direction.z;
    }
    order.sort((a,b)=>depths[b]-depths[a]);
    for(let i=0;i<order.length;i++){
      const k=order[i]*stride;
      for(let j=0;j<attributes.length;j++){
        const a=k+j*3;
        attributes[j].setXYZ(i,source[a],source[a+1],source[a+2]);
      }
    }
    for(const attribute of attributes)attribute.needsUpdate=true;
  }
  return {
    setEnabled(value){enabled=value&&available;},
    update(camera,closed){
      if(enabled&&closed&&!layer)build(camera);
      const show=enabled&&closed&&layer!==null;
      sample.carton.visible=sample.lid.visible=!show;
      pick.visible=show;
      if(layer)layer.visible=show;
      if(!available)return 'unavailable';
      if(!show)return enabled?'pending':'mesh';
      renderer.getDrawingBufferSize(viewport);
      layer.material.uniforms.inverseBuffer.value.set(1/Math.max(1,viewport.x),1/Math.max(1,viewport.y));
      sample.root.getWorldQuaternion(inverse).invert();
      camera.getWorldDirection(direction).applyQuaternion(inverse);
      if(direction.distanceToSquared(previous)>.000014){
        previous.copy(direction);
        sort();
      }
      return 'splat';
    },
  };
}
