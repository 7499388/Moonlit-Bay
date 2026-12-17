import {bedding} from './winter-linen.js?v=59';
import {cloth} from './lodge-craft.js?v=59';
import * as THREE from 'three';

const walnut=new THREE.MeshStandardMaterial({map:cloth('old-oak'),color:0x805343,roughness:.57});
const inset=new THREE.MeshStandardMaterial({map:cloth('old-oak'),color:0xac7252,roughness:.64});
const linen=new THREE.MeshStandardMaterial({color:0xe1d0ad,roughness:.98});
export function makeCabinBed(scene){
  const bed=new THREE.Group();
  bed.name='Cabin bed | walnut single bed';
  bed.position.set(4.885,.012,-2.48);
  bed.rotation.y=Math.PI/2;
  bed.userData.bedAction=true;
  scene.add(bed);

  function cushion(x,y,z,w,h,d,r,material){
    const geometry=new THREE.BoxGeometry(w,h,d,8,4,10);
    const vertices=geometry.attributes.position;
    const point=new THREE.Vector3(),flat=new THREE.Vector3();
    for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i);
      flat.set(THREE.MathUtils.clamp(point.x,-w/2+r,w/2-r),THREE.MathUtils.clamp(point.y,-h/2+r,h/2-r),
        THREE.MathUtils.clamp(point.z,-d/2+r,d/2-r));
      point.sub(flat).normalize().multiplyScalar(r).add(flat);
      vertices.setXYZ(i,point.x,point.y,point.z);
    }
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    bed.add(mesh);
  }

  cushion(0,.275,0,1.27,.235,1.94,.033,walnut);
  for(const x of [-.55,.55])for(const z of [-.865,.897]){
    const back=z>0, height=back?1.16:.44;
    cushion(x,height/2,z,.107,height,.11,.022,walnut);
    const ornament=new THREE.Mesh(new THREE.SphereGeometry(back?.047:.035,12,8),inset);
    ornament.position.set(x,height,z);
    bed.add(ornament);
  }
  cushion(0,.755,.901,1.07,.51,.083,.028,walnut);
  cushion(0,1.025,.911,1.22,.080,.125,.030,inset);
  for(const x of [-.27,.27])cushion(x,.775,.854,.487,.32,.037,.012,inset);
  cushion(0,.425,-.034,1.18,.185,1.79,.070,linen);
  bedding(bed);
  const gold=new THREE.MeshStandardMaterial({color:0xb5833a,metalness:.56,roughness:.37});
  for(const x of [-.55,.55])for(const z of [-.865,.897]){
    const y=z>0?1.13:.404;
    const post=new THREE.Mesh(new THREE.LatheGeometry([[.062,0],[.065,.019],[.048,.032],[.035,.043],[.054,.074],[.045,.105],[.012,.133],[0,.137]].map(a=>new THREE.Vector2(...a)),18),gold);
    post.position.set(x,y,z);bed.add(post);
  }
  cushion(0,.284,-.975,1.235,.132,.05,.013,walnut);
  for(const x of [-.305,.305])cushion(x,.281,-1.003,.56,.088,.021,.008,inset);
  cushion(0,.356,-.993,1.27,.023,.04,.007,gold);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.62,2.24),new THREE.ShaderMaterial({
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v; void main(){float a=1.-smoothstep(.57,1.,length((v-.5)*2.*vec2(1.,.88)));gl_FragColor=vec4(.04,.025,.02,a*.43);}',
    transparent:true, depthWrite:false,
  }));
  shadow.rotation.set(-Math.PI/2,0,-bed.rotation.y);
  shadow.position.set(bed.position.x,.010,bed.position.z);
  scene.add(shadow);
  return bed;
}
