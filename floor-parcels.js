import * as THREE from 'three';

const floorParcels=[
  {id:'09',x:-4.045,y:.003,z:-.922,angle:.16,size:[.27,.239,.226],paper:0x345849,ribbon:0xd8b887},
  {id:'10',x:-3.696,y:.003,z:-.752,angle:-.16,size:[.255,.174,.220],paper:0xb38c56,ribbon:0x8c3428},
  {id:'11',x:-2.718,y:.023,z:-.550,angle:-.18,size:[.377,.282,.285],paper:0x9e3b32,ribbon:0xebc77a},
];

export function addFloorParcels(room){
  let sample;
  for(const {id,x,y,z,angle,size:[w,h,d],paper,ribbon} of floorParcels){
    const root=new THREE.Group();
    root.position.set(x,y,z);
    root.rotation.y=angle;
    root.userData.name='Gift | parcel '+id;
    room.add(root);
    const carton=new THREE.Group(), lid=new THREE.Group(), reveal=new THREE.Group();
    lid.position.set(0,h,-d/2);
    lid.userData.name='Gift | lid pivot '+id;
    reveal.position.set(0,h,0);
    reveal.userData.name='Gift | reveal '+id;
    root.add(carton,lid,reveal);
    const surface=new THREE.MeshStandardMaterial({color:paper,roughness:.80});
    const trim=new THREE.MeshStandardMaterial({color:ribbon,roughness:.53,metalness:.16,side:THREE.DoubleSide});
    const inside=new THREE.MeshStandardMaterial({color:0xad7850,roughness:.92});
    function block(group,material,x,y,z,a,b,c){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),material);
      mesh.position.set(x,y,z);
      mesh.receiveShadow=true;
      group.add(mesh);
      return mesh;
    }
    const wall=.020, width=w*.183, lip=.044;
    block(carton,surface,0,wall/2,0,w,wall,d);
    block(carton,inside,0,wall,0,w-2*wall,.002,d-2*wall);
    for(const edge of [-1,1]){
      block(carton,surface,edge*(w-wall)*.5,h/2,0,wall,h,d);
      block(carton,surface,0,h/2,edge*(d-wall)*.5,w-2*wall,h,wall);
      block(carton,trim,edge*(w+.002)*.5,h*.5,0,.003,h,width);
      block(carton,trim,0,h*.5,edge*(d+.002)*.5,width,h,.003);
    }

    const lidSkin=block(lid,surface,0,.014,d/2,w+.022,lip,d+.022);
    lidSkin.castShadow=true;
    block(lid,trim,0,lip-.004,d/2,w+.024,.004,width);
    block(lid,trim,0,lip-.003,d/2,width,.004,d+.024);
    for(const edge of [-1,1]){
      block(lid,trim,edge*(w+.024)*.5,.015,d/2,.003,lip,width);
      block(lid,trim,0,.015,d/2+edge*(d+.024)*.5,width,lip,.003);
      const end=w*.32*edge;
      const loop=new THREE.CubicBezierCurve3(
        new THREE.Vector3(0,lip,d/2),
        new THREE.Vector3(end,lip+w*.33,d/2-w*.12),
        new THREE.Vector3(end*1.64,lip+w*.17,d/2+w*.15),
        new THREE.Vector3(0,lip+.007,d/2),
      );
      const points=[], uv=[], index=[];
      for(let step=0;step<=16;step++){
        const t=step/16,p=loop.getPoint(t);
        const half=width*(.23+.20*Math.sin(t*Math.PI));
        points.push(p.x,p.y-.06*half,p.z-half,p.x,p.y+.06*half,p.z+half);
        uv.push(t,0,t,1);
        if(step>0)index.push(step*2-2,step*2-1,step*2,step*2,step*2-1,step*2+1);
      }
      const form=new THREE.BufferGeometry();
      form.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      form.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      form.setIndex(index);
      form.computeVertexNormals();
      lid.add(new THREE.Mesh(form,trim));
    }
    const knot=new THREE.Mesh(new THREE.SphereGeometry(1,12,7),trim);
    knot.scale.set(width*.29,width*.31,width*.57);
    knot.position.set(0,lip+.013,d/2);
    lid.add(knot);
    const tag=block(lid,inside,w*.211,lip*.93,d*.71,w*.158,.007,d*.194);
    tag.rotation.y=-.38;
    if(id==='11')sample={id,root,carton,lid,size:[w,h,d]};
  }
  return sample;
}
