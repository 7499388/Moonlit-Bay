import {makeSkinGeometry} from './frog-skin.js';
import * as THREE from 'three';

// A small cast-resin figurine. Local +Z is the face, Y=0 is the tabletop.
export function makeMilkFrog() {
  const frog = new THREE.Group();
  frog.name = '奶蛙 · 敬礼';
  const resin = color => new THREE.MeshStandardMaterial({ color, roughness: .54 });
  const yellow = resin(0xf6cd55), olive = resin(0x9b873e);
  const lid = resin(0xafb75c), ivory = resin(0xf3efd2);
  const ink = resin(0x26241f), lip = resin(0x826036);
  const sphere = new THREE.SphereGeometry(1, 28, 20);
  function piece(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    frog.add(mesh);
    return mesh;
  }
  function oval(mat, x,y,z, w,h,d) {
    const mesh = piece(sphere, mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  // Sweep rounded, variable-width limbs through the shoulder, elbow and wrist.
  function sweep(mat, points, widths) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const geo = new THREE.TubeGeometry(curve, 32, 1, 14, false);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i=0; i<=32; i++) {
      const t=i/32, center=curve.getPointAt(t), k=t*(widths.length-1);
      const r=THREE.MathUtils.lerp(widths[Math.floor(k)], widths[Math.ceil(k)], k%1);
      for (let j=0; j<=14; j++) {
        const n=i*15+j;
        v.fromBufferAttribute(pos,n).sub(center).multiplyScalar(r).add(center);
        pos.setXYZ(n,v.x,v.y,v.z);
      }
    }
    geo.computeVertexNormals();
    return piece(geo,mat);
  }
  const bodyGeo = makeSkinGeometry();
  const positions=bodyGeo.attributes.position, colors=[];
  const cream=new THREE.Color(0xffe4a0), shade=new THREE.Color();
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i), y=positions.getY(i), z=positions.getZ(i);
    const patch=(x/.221)**2+((y-.477)/.157)**2;
    shade.copy(yellow.color).lerp(cream,z>0 ? 1-THREE.MathUtils.smoothstep(patch,.92,1.05) : 0);
    colors.push(shade.r,shade.g,shade.b);
  }
  bodyGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  piece(bodyGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.54}));
  for(const side of [-1,1]){
    sweep(yellow,[[side*.122,.32,0],[side*.143,.22,.004],[side*.151,.076,0]],
      [.087,.078,.032]);
    oval(olive,side*.153,.035,.034,.068,.035,.082);
    for(let j=-1;j<=1;j++) oval(olive,side*.153+j*.032,.019,.091-Math.abs(j)*.011,.021,.019,.042);
    const x=side*.065;
    oval(ivory,x,.861,.089,.041,.034,.031);
    oval(ink,x+.008,.855,.116,.0185,.017,.009);
    const upper=piece(new THREE.SphereGeometry(1,28,16,0,2*Math.PI,0,Math.PI*.53),lid);
    upper.scale.set(.043,.034,.035);
    upper.position.set(x,.863,.093);
    upper.rotation.z=.035;
  }
  sweep(lip,[[-.052,.797,.117],[-.029,.799,.123],[.003,.800,.126],[.030,.800,.123],[.050,.801,.117]],
    [.0006,.0018,.0021,.0018,.0006]);
  sweep(olive,[[-.263,.772,.062],[-.23,.805,.079],[-.173,.841,.085]], [.039,.034,.011]);
  for(let j=0;j<3;j++) {
    sweep(olive,[[-.224,.805+j*.008,.068+j*.009],[-.189,.826+j*.007,.07+j*.009],
      [-.154,.845+j*.005,.07+j*.008]], [.012,.011,.003]);
  }
  oval(olive,.277,.35,.056,.035,.053,.03).rotation.z=-.28;
  return frog;
}
