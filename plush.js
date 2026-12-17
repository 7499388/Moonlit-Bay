import {makeMilkFrog} from './milk-frog.js?v=53';
import * as THREE from 'three';

const sphere = new THREE.SphereGeometry(1, 20, 12);
const cone = new THREE.ConeGeometry(1, 2, 16);
const cloth = color => new THREE.MeshStandardMaterial({color, roughness:.95});
const snow=cloth(0xe8dfca), coal=cloth(0x29232c), carrot=cloth(0xc95527);
const pine=cloth(0x244e49), ruby=cloth(0x802734), rose=cloth(0xc97875);
const honey=cloth(0xd5a15b), mane=cloth(0x854226), cream=cloth(0xf1d5a6);
const brown=cloth(0x916343), tan=cloth(0xd5aa7c);
const piping = new THREE.MeshStandardMaterial({color:0xc58b4d,roughness:.68});

function group(parent, x=0, y=0, z=0) {
  const node=new THREE.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}
function shape(parent, material, x,y,z, sx,sy,sz, geometry=sphere) {
  const node=new THREE.Mesh(geometry,material);
  node.position.set(x,y,z);
  node.scale.set(sx,sy,sz);
  parent.add(node);
  return node;
}
function scarf(parent, y, color) {
  shape(parent,color,0,y,0,.121,.025,.104);
  shape(parent,color,.071,y-.067,.078,.030,.087,.018).rotation.z=.27;
  shape(parent,color,.038,y-.058,.091,.026,.061,.017).rotation.z=.12;
}

export function makePlushToys(scene) {
  const frog=makeMilkFrog();
  frog.scale.setScalar(.69);
  frog.position.set(-2.38,.024,.055);
  frog.rotation.y=.16;
  scene.add(frog);
  const toyAnchors=new Map();
  function addToy(id,x,y,z,heading,duration,pose) {
    const stand=group(scene,x,y,z);
    stand.userData.plushAction=id;
    stand.rotation.y=heading;
    const body=group(stand);
    toyAnchors.set(id,{stand,body,pose,duration,elapsed:duration});
    return body;
  }

  const snowman=addToy('snowman',-4.42,.008,-1.10,.16,.92,(model,phase)=>{
    model.position.y=.14*Math.sin(Math.PI*phase);
    model.rotation.z=.21*Math.sin(Math.PI*2*phase);
  });
  shape(snowman,snow,0,.123,0,.153,.123,.129);
  shape(snowman,snow,0,.287,.013,.117,.106,.103);
  shape(snowman,coal,0,.384,.013,.128,.015,.119);
  shape(snowman,coal,0,.434,.011,.088,.059,.084);
  shape(snowman,ruby,0,.392,.011,.089,.025,.087);
  for(const x of [-.04,.04])shape(snowman,coal,x,.308,.102,.011,.013,.008);
  for(const y of [.092,.135,.178])shape(snowman,coal,0,y,.122,.013,.014,.009);
  shape(snowman,carrot,0,.275,.128,.024,.053,.021,cone).rotation.x=Math.PI/2;
  scarf(snowman,.212,pine);

  const lion=addToy('lion',-2.43,.008,-1.13,-.20,1.13,(model,phase)=>{
    model.rotation.y=.62*Math.sin(Math.PI*phase);
    model.position.y=.047*Math.sin(Math.PI*phase);
    model.rotation.z=-.11*Math.sin(Math.PI*phase*2);
  });
  shape(lion,honey,0,.127,0,.144,.13,.123);
  shape(lion,cream,0,.137,.102,.081,.091,.032);
  for(const x of [-.102,.102])shape(lion,honey,x,.041,.088,.058,.041,.082);
  shape(lion,mane,-.153,.114,-.067,.094,.022,.029).rotation.z=.62;
  for(let index=0;index<10;index++){
    const angle=index*Math.PI/5;
    shape(lion,mane,.129*Math.cos(angle),.303+.133*Math.sin(angle),.002,.054,.056,.073);
  }
  shape(lion,honey,0,.304,.049,.127,.121,.112);
  for(const x of [-.10,.10]){
    shape(lion,honey,x,.398,.053,.043,.047,.032);
    shape(lion,rose,.92*x,.398,.079,.022,.026,.013);
  }
  for(const x of [-.046,.046]){
    shape(lion,coal,x,.326,.15,.009,.013,.009);
    shape(lion,cream,x*.63,.275,.148,.046,.029,.026);
  }
  shape(lion,mane,0,.29,.173,.023,.014,.016);

  const bearX=-1.57,bearZ=-2.30;
  const cushion=group(scene,bearX,0,bearZ);
  shape(cushion,ruby,0,.079,0,.36,.078,.228);
  shape(cushion,piping,0,.079,0,.363,.010,.230);
  const bear=addToy('bear',bearX,.136,bearZ,.22,1.07,(model,phase)=>{
    model.position.y=.16*Math.sin(Math.PI*phase);
    model.rotation.y=-.30*Math.sin(Math.PI*phase);
    bearPaw.rotation.z=.50+.68*Math.sin(Math.PI*phase)*Math.sin(Math.PI*4*phase);
  });
  shape(bear,brown,0,.13,0,.151,.142,.122);
  shape(bear,tan,0,.127,.105,.086,.092,.032);
  for(const x of [-.104,.104]){
    shape(bear,brown,x,.034,.079,.063,.041,.075);
    shape(bear,tan,x,.037,.143,.030,.022,.016);
  }
  shape(bear,brown,-.136,.158,.031,.056,.092,.054).rotation.z=-.45;
  const bearPaw=group(bear,.127,.196,.032);
  bearPaw.rotation.z=.50;
  shape(bearPaw,brown,.02,-.035,0,.055,.086,.056);
  shape(bear,brown,0,.305,.011,.144,.119,.114);
  for(const x of [-.105,.105]){
    shape(bear,brown,x,.397,.023,.055,.052,.038);
    shape(bear,tan,x,.397,.052,.031,.029,.017);
    shape(bear,coal,x*.49,.321,.115,.010,.012,.007);
  }
  shape(bear,tan,0,.277,.110,.073,.045,.033);
  shape(bear,coal,0,.292,.140,.024,.015,.010);
  scarf(bear,.207,ruby);

  return {
    roots:[...toyAnchors.values()].map(({stand})=>stand),
    frog, cushion,
    play(id) {
      const toy=toyAnchors.get(id);
      if(toy.elapsed < toy.duration)return false;
      toy.elapsed=0;
      return true;
    },
    update(dt) {
      for(const toy of toyAnchors.values()){
        if(toy.elapsed>=toy.duration)continue;
        toy.elapsed=Math.min(toy.duration,toy.elapsed+dt);
        toy.pose(toy.body,toy.elapsed/toy.duration);
      }
    }
  };
}
