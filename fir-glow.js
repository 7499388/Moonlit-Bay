import * as T from 'three';

// One batch of depth-tested camera-facing veils, without a full-frame bloom pass.
export function garland(scene,bulbs,star){
  const data=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
  const center=[],params=[],v=new T.Vector3(),time={value:0};
  // The GLB exports the same round bulbs as individual meshes. Keep their
  // original transforms, and derive phase from instance index on the GPU.
  if(bulbs.length && bulbs.every(b=>b.isMesh && b.material?.emissive)){
    const glass=bulbs[0].material.clone();
    glass.emissive.setHex(0xffbd57);
    glass.emissiveIntensity=1;
    glass.customProgramCacheKey=()=>'firGlass59';
    glass.onBeforeCompile=shader=>{
      shader.uniforms.firTime=time;
      shader.vertexShader='uniform float firTime; varying float warmth;\n'+
        shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float bulbID=float(gl_InstanceID);
          warmth=1.95+1.13*sin(bulbID*1.71+firTime*(1.22+mod(bulbID,5.)*.185));
        `);
      shader.fragmentShader='varying float warmth;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=warmth;');
    };
    const string=new T.InstancedMesh(bulbs[0].geometry,glass,bulbs.length);
    string.name='Fir | individual bulbs';
    bulbs.forEach((b,i)=>{
      b.updateWorldMatrix(true,false);
      string.setMatrixAt(i,b.matrixWorld);
      b.visible=false;
    });
    scene.add(string);
  }
  for(const [i,bulb] of [...bulbs,star].entries()){
    const top=bulb===star;
    if(!bulb)continue;
    if(top)new T.Box3().setFromObject(star).getCenter(v);
    else bulb.getWorldPosition(v);
    center.push(v.x,v.y,v.z);
    params.push(i*1.71,1.22+(i%5)*.185,top ? .82 : .219,top ? .085 : .029);
  }
  data.instanceCount=center.length/3;
  data.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(center),3));
  data.setAttribute('params',new T.InstancedBufferAttribute(new Float32Array(params),4));
  const mat=new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 anchor;attribute vec4 params;uniform float time;
      varying vec2 disc; varying float energy;
      void main(){
        vec4 p=modelViewMatrix*vec4(anchor,1.);
        p.xy+=position.xy*params.z;
        p.z+=params.w;
        gl_Position=projectionMatrix*p;
        disc=position.xy*2.;
        energy=.7+.3*sin(params.x+time*params.y);
      }`,
    fragmentShader:`
      varying vec2 disc; varying float energy;
      void main(){
        float d=dot(disc,disc);
        float glow=max(0.,exp(-4.5*d)-.012)+.56*exp(-26.*d);
        gl_FragColor=vec4(1.,.59,.19,energy*.435*glow);
      }`,toneMapped:false
  });
  const halo=new T.Mesh(data,mat);
  halo.frustumCulled=false;halo.name='Fir | warm halation';
  scene.add(halo);
  return t=>{time.value=t;};
}
