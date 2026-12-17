import * as T from 'three';

// World projections keep adjoining wall sections in register across the arched reveal.
function project(mesh,attr,uv){
  const p=mesh.geometry.getAttribute('position'), v=new T.Vector3();
  const values=new Float32Array(2*p.count);
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);
    values.set(uv(v),2*i);
  }
  mesh.geometry.setAttribute(attr,new T.BufferAttribute(values,2));
}

function illumination(material,map,kind,moon){
  material.aoMap=map;
  material.customProgramCacheKey=()=> 'joinery58-'+kind;
  // The red channel includes direct contact. Green is the blurred window mask,
  // blue is evergreen bounce. Both vary with the actual room controls.
  material.onBeforeCompile=shader=>{
    shader.uniforms.windowWash=moon;
    shader.fragmentShader='uniform float windowWash;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
      vec3 roomMask=texture2D(aoMap,vAoMapUv).rgb;
      float footing=mix(${kind==='wall'?'.06':'.08'},1.,roomMask.r);
      ${kind==='wall'?'':`
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*roomMask.b*vec3(.57,.247,.061);
        reflectedLight.indirectDiffuse+=roomMask.g*windowWash*
          (diffuseColor.rgb*vec3(.10,.29,.66)+vec3(.008,.017,.048));
      `}
      reflectedLight.indirectDiffuse*=footing;
      reflectedLight.directDiffuse*=footing;
      reflectedLight.directSpecular*=footing*footing;
    `);
    if(kind==='oak'){
      shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+.28*(.29-diffuseColor.r),.50,.72);
      `);
    }
  };
}

// A continuous chair rail, recessed fields and stepped crown in one draw per wall.
// Build in metres, then attach to the cutaway owner AFTER measuring walk bounds.
function joinery(owner,side,oak){
  const positions=[],tex=[],colors=[],normals=[],indices=[];
  const box=new T.BoxGeometry(),b=box.attributes;
  const dark=0x765d50, wood=0xdac6b6,edge=0xffe6b9,brass=0xffd889;
  // UV centres of uninterrupted boards in the oak atlas, bottom to top.
  const core=[.2887,.8002,.0874,.5749,.9314,.2473,.6619,.1225,.5382,.8515,.3336,.5908,.0273,.5645,.8679,.2943];
  function rail(x,y,z,w,h,d,color,vertical=false){
    const start=positions.length/3,tint=new T.Color(color);
    const row=Math.abs(Math.floor(10*x+43*y))%16;
    for(let i=0;i<b.position.count;i++){
      const u=b.position.getX(i)*w,v=b.position.getY(i)*h,r=b.position.getZ(i)*d;
      const a=x+u,c=z+r;
      const nx=b.normal.getX(i),ny=b.normal.getY(i),nz=b.normal.getZ(i);
      if(side===0){positions.push(a,y+v,-3.86+c);normals.push(nx,ny,nz)}
      if(side===1){positions.push(-5.86+c,y+v,a);normals.push(nz,ny,nx)}
      if(side===2){positions.push(5.86-c,y+v,a);normals.push(-nz,ny,nx)}
      if(side===3){positions.push(a,y+v,3.86-c);normals.push(nx,ny,-nz)}
      const along=(vertical?v:u)/3.84+(w<1.36?core[row]:(x+y)/3.84);
      tex.push(along,(row+.5+.92*(vertical?u/w:v/h))/16);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<box.index.count;i+=3){
      const idx=box.index.array;
      if(side===1||side===3)indices.push(start+idx[i],start+idx[i+2],start+idx[i+1]);
      else indices.push(start+idx[i],start+idx[i+1],start+idx[i+2]);
    }
  }
  const half=side===0||side===3?5.86:3.86;
  for(const [y,h,d,col] of [[4.43,.14,.134,dark],[4.482,.036,.184,wood],[4.375,.047,.124,wood],
    [4.313,.079,.081,dark],[4.264,.024,.105,brass],[4.228,.046,.085,wood],[4.192,.029,.057,dark],
    [4.15,.011,.029,brass]])rail(0,y,d/2,2*half,h,d,col);
  function panels(lo,hi){
    const len=hi-lo,m=(lo+hi)/2,n=Math.max(1,Math.round(len/.91));
    rail(m,.45,.009,len,.87,.018,dark);
    for(const [y,h,d,col] of [[.072,.144,.052,wood],[.026,.049,.069,dark],[.157,.023,.063,edge],
      [.811,.087,.043,wood],[.86,.014,.054,brass],[.887,.04,.069,wood],[.911,.012,.077,edge]]){
      rail(m,y,d/2,len,h,d,col);
    }
    for(let j=0;j<n;j++){
      const a=lo+len/n*(j+.5),w=len/n-.13;
      rail(a,.47,.021,w-.065,.43,.012,0xad998a);
      for(const s of [-1,1]){
        rail(a,.47+s*.245,.028,w+.036,.034,.022,wood);
        rail(a+s*w*.5,.47,.028,.035,.457,.022,wood,true);
        rail(a,.47+s*.22,.031,w-.043,.012,.009,edge);
        rail(a+s*(w*.5-.025),.47,.031,.011,.444,.009,edge,true);
      }
    }
  }
  if(side===0){panels(-half,-1.32);panels(1.32,half)}
  if(side===1)panels(-half,half);
  // Stop short of flush headboard and reading cabinet.
  if(side===2){panels(-half,-3.14);panels(-1.82,1.29);panels(2.81,half)}
  box.dispose();
  const g=new T.BufferGeometry();
  for(const [name,data,n] of [['position',positions,3],['normal',normals,3],['uv',tex,2],['color',colors,3]])
    g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  g.setIndex(indices);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({map:oak,vertexColors:true,roughness:.61}));
  mesh.name='Millwork '+side;
  mesh.receiveShadow=true;
  // Bake the inverse into the geometry: some exported walls have nonuniform scale.
  g.applyMatrix4(owner.matrixWorld.clone().invert());
  owner.add(mesh);
}

export async function dressRoom(model,moon,renderer){
  const loader=new T.TextureLoader();
  const [oak,damask,floorAO,wallAO]=await Promise.all(
    ['smoked-oak','winter-damask','parlor-light','joinery-shade'].map(n=>loader.loadAsync('./'+n+'.webp?v=58')));
  for(const tex of [oak,damask]){
    tex.colorSpace=T.SRGBColorSpace;
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  }
  floorAO.channel=wallAO.channel=1;
  model.updateMatrixWorld(true);
  const owners=[];
  const wall=new T.MeshStandardMaterial({map:damask,roughness:.93});
  illumination(wall,wallAO,'wall',moon);
  model.traverse(m=>{
    if(!m.isMesh)return;
    const n=m.userData.name||'';
    if(n==='Architecture | floor'||n==='Rug | woven surface'){
      const floor=n==='Architecture | floor';
      if(floor){
        project(m,'uv',p=>[p.x/3.84,-p.z/3.2]);
        m.material=new T.MeshStandardMaterial({color:0xe6dfdb,map:oak,roughness:.59,bumpMap:oak,bumpScale:.37});
      }
      project(m,'uv1',p=>[.5+p.x/12,.5-p.z/8]);
      illumination(m.material,floorAO,floor?'oak':'wool',moon);
      m.receiveShadow=true;
      return;
    }
    if(n==='Architecture | ceiling'){
      m.material=m.material.clone();
      m.material.color.setHex(0x344237);
      m.material.roughness=1;
      return;
    }
    if(n.startsWith('Wall | horizontal moulding')){m.visible=false;return}
    const side=n.startsWith('Back wall | ')||n==='Architecture | arched opening'?0:
      n==='Architecture | left wall'?1:n==='Architecture | right wall'?2:n.startsWith('Entry | wall ')?3:-1;
    if(side<0)return;
    const along=p=>side===1||side===2?p.z:p.x;
    project(m,'uv',p=>[along(p)/.79,p.y/.94]);
    project(m,'uv1',p=>[.5+along(p)/(side===1||side===2?8:12),1-(side+.004+.992*(1-p.y/4.5))*.25]);
    m.material=wall;
    m.receiveShadow=true;
    if(!owners[side])owners[side]=m;
  });
  owners.forEach((node,i)=>joinery(node,i,oak));
}
