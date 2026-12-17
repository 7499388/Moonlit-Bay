import * as THREE from 'three';

const finish = (color, metalness = 0, roughness = .64) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });
const wood = finish(0x633826), gold = finish(0xf0bd66, .38, .35);
const red = finish(0x982e3e), page = finish(0xf4dfaf);
const burgundy = finish(0x632232), brassShadow = finish(0x806139,.44,.38);
const snow = finish(0xe4eff2), pine = finish(0x285e50);
const pink = finish(0xd9929d), dark = finish(0x271b1d), blue = finish(0x31797a);

function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
function mesh(parent, geometry, material, x, y, z) {
  const node = new THREE.Mesh(geometry, material);
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
const box = (p, m, x, y, z, w, h, d) =>
  mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
const drum = (p, m, x, y, z, top, bottom, h) =>
  mesh(p, new THREE.CylinderGeometry(top, bottom, h, 20), m, x, y, z);
const oval = (p, m, x, y, z, w, h, d) => {
  const node = mesh(p, new THREE.SphereGeometry(1, 12, 8), m, x, y, z);
  node.scale.set(w, h, d);
  return node;
};
function taperedLink(parent,material,start,end,top,bottom) {
  const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end);
  const line=b.clone().sub(a);
  const part=drum(parent,material,0,0,0,top,bottom,line.length());
  part.position.copy(a).lerp(b,.5);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),line.normalize());
}
const approach = (value, target, dt, speed = 8) =>
  THREE.MathUtils.lerp(value, target, 1 - Math.exp(-dt * speed));

function makeCanopy(rotor){
  const position=[], colors=[];
  const redCloth=new THREE.Color(0x862736), paleCloth=new THREE.Color(0xe3c490);
  const profile=[[.024,.798],[.088,.756],[.172,.706],[.237,.654],[.266,.610]];
  const getPoint=(a,r,y)=>[Math.sin(a)*r,y-.010*(r/.266)**4*(1-Math.cos(a*12)),Math.cos(a)*r];
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36,b=(i+1)*Math.PI/36;
    const color=Math.floor(i/6)%2?paleCloth:redCloth;
    for(let j=1;j<profile.length;j++){
      const p=getPoint(a,...profile[j-1]),q=getPoint(b,...profile[j-1]);
      const r=getPoint(a,...profile[j]),s=getPoint(b,...profile[j]);
      position.push(...p,...r,...s,...p,...s,...q);
      for(let k=0;k<6;k++)colors.push(color.r,color.g,color.b);
    }
  }
  const surface=new THREE.BufferGeometry();
  surface.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  surface.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  surface.computeVertexNormals();
  const cloth=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.82});
  mesh(rotor,surface,cloth,0,0,0);
  drum(rotor,burgundy,0,.597,0,.263,.246,.022);
  drum(rotor,gold,0,.616,0,.267,.269,.012);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    oval(rotor,gold,.251*Math.sin(a),.600,.251*Math.cos(a),.011,.016,.011);
  }
}

export function makeTabletop(scene, {legacyBook=true,legacyJack=true}={}) {
  const y = .802;
  const carousel = group(scene, 1.29, y, .75);
  drum(carousel, wood, 0, .065, 0, .265, .28, .13);
  drum(carousel, brassShadow,0,.018,0,.270,.283,.014);
  drum(carousel, burgundy,0,.076,0,.269,.273,.075);
  drum(carousel, gold, 0, .13, 0, .273, .273, .026);
  drum(carousel, gold, 0, .385, 0, .027, .031, .51);
  const windingKey = group(carousel, .266, .075, .03);
  drum(windingKey, gold, .025, 0, 0, .012, .012, .057).rotation.z = Math.PI / 2;
  for (const dy of [-.023, .023]) {
    const loop = mesh(windingKey, new THREE.TorusGeometry(.025, .005, 6, 16), gold, .051, dy, 0);
    loop.rotation.y = Math.PI / 2;
  }
  const rotor = group(carousel);
  drum(rotor, red, 0, .154, 0, .238, .238, .032);
  makeCanopy(rotor);
  oval(rotor, gold, 0, .82, 0, .045, .045, .045);
  const horses = [];
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + Math.PI / 4;
    const pole = group(rotor, .164 * Math.cos(angle), 0, .164 * Math.sin(angle));
    pole.rotation.y = -angle + Math.PI / 2;
    drum(pole, gold, 0, .377, 0, .009, .009, .42);
    const horse = group(pole, 0, .33);
    horses.push(horse);
    const coat = [page, snow, wood, page][i];
    const mane=i===2?dark:wood;
    oval(horse,coat,-.005,-.002,0,.073,.037,.029);
    oval(horse,coat,.039,.017,0,.031,.037,.026).rotation.z=-.30;
    oval(horse,coat,.054,.049,0,.023,.044,.020).rotation.z=-.37;
    oval(horse,coat,.075,.075,0,.030,.021,.019).rotation.z=-.37;
    oval(horse,coat,.098,.063,0,.015,.014,.016).rotation.z=-.31;
    oval(horse,mane,.034,.060,-.001,.009,.030,.019).rotation.z=-.41;
    oval(horse,mane,.053,.084,0,.016,.009,.019);
    oval(horse,gold,-.011,.028,0,.042,.012,.032);
    oval(horse,red,-.010,.037,0,.033,.012,.028);
    for(const side of [-1,1]){
      const z=side*.018;
      oval(horse,coat,.059,.101,z*.68,.006,.016,.005).rotation.z=.13;
      oval(horse,dark,.079,.079,z,.0032,.0039,.0018);
      oval(horse,gold,.097,.062,z*.87,.005,.004,.003);
      taperedLink(horse,coat,[.038,-.015,z],[.052,-.041,z],.009,.010);
      taperedLink(horse,coat,[.052,-.041,z],[.073,-.058,z],.007,.008);
      oval(horse,dark,.078,-.061,z,.011,.0068,.008);
      taperedLink(horse,coat,[-.039,-.017,z],[-.052,-.046,z],.008,.010);
      taperedLink(horse,coat,[-.052,-.046,z],[-.068,-.061,z],.006,.008);
      oval(horse,dark,-.068,-.064,z,.009,.0068,.008);
      const rein=new THREE.QuadraticBezierCurve3(new THREE.Vector3(.097,.062,z*.87),
        new THREE.Vector3(.056,.038,z*1.6),new THREE.Vector3(-.015,.043,z*.95));
      mesh(horse,new THREE.TubeGeometry(rein,10,.0015,5),mane,0,0,0);
    }
    oval(horse,mane,-.076,-.003,0,.011,.025,.011).rotation.z=-.85;
    oval(horse,mane,-.094,-.022,0,.013,.022,.011).rotation.z=-.39;
  }

  const book = group(scene, 2.27, y + .005, .76);
  book.visible = legacyBook;
  box(book, red, .16, .017, 0, .35, .032, .43);
  box(book, page, .16, .056, 0, .32, .056, .40);
  box(book, gold, -.01, .038, 0, .032, .072, .435);
  const cover = group(book, 0, .089);
  box(cover, red, .16, 0, 0, .35, .026, .43);
  box(cover, gold, .16, .017, 0, .146, .005, .10);
  box(cover, page, .16, -.020, 0, .309, .015, .388);
  const winter = group(book, 0, .09);
  box(winter, snow, .16, .007, 0, .28, .021, .33);
  box(winter, wood, .17, .068, -.032, .13, .121, .11);
  const roof = drum(winter, red, .17, .164, -.032, 0, .107, .09);
  roof.rotation.y = Math.PI / 4;
  box(winter, gold, .17, .077, .024, .044, .046, .008);
  for (const [x, z, height] of [[.047,.07,.22],[.261,.06,.19],[.083,-.12,.25]]) {
    drum(winter, pine, x, height / 2, z, .004, .045, height);
    drum(winter, snow, x, height * .73, z, .002, .027, height * .46);
  }

  const jack = group(scene, 3.00, y, .76);
  jack.visible = legacyJack;
  box(jack, blue, 0, .028, 0, .34, .054, .30);
  for (const x of [-.151, .151]) box(jack, blue, x, .13, 0, .045, .22, .30);
  for (const z of [-.13, .13]) box(jack, blue, 0, .13, z, .28, .22, .04);
  box(jack, gold, 0, .125, .154, .12, .073, .014);
  const lid = group(jack, 0, .244, -.145);
  box(lid, gold, 0, .015, .145, .348, .031, .304);
  box(lid, red, 0, .034, .145, .277, .019, .244);
  const crank = group(jack, .175, .135, 0);
  box(crank, gold, .028, 0, 0, .06, .022, .023);
  box(crank, gold, .057, .035, 0, .023, .079, .023);
  oval(crank, red, .081, .073, 0, .032, .024, .024);
  const springPath = new THREE.Curve();
  springPath.getPoint = (t, target = new THREE.Vector3()) =>
    target.set(.049 * Math.cos(t * Math.PI * 12), t * .23, .049 * Math.sin(t * Math.PI * 12));
  const spring = mesh(jack, new THREE.TubeGeometry(springPath, 48, .009, 5), gold, 0, .1, 0);
  const rabbit = group(jack, 0, .27);
  oval(rabbit, snow, 0, .022, 0, .072, .081, .066);
  oval(rabbit, snow, 0, .113, .021, .077, .069, .060);
  for (const x of [-.043, .043]) {
    oval(rabbit, snow, x, .211, .008, .023, .077, .022).rotation.z = -x * 5;
    oval(rabbit, pink, x, .219, .025, .011, .055, .009).rotation.z = -x * 5;
    oval(rabbit, dark, x * .75, .126, .073, .009, .012, .007);
  }
  oval(rabbit, pink, 0, .111, .081, .014, .011, .009);

  carousel.userData.tableAction = 'carousel';
  book.userData.tableAction = 'book';
  jack.userData.tableAction = 'jack';
  const active = { carousel: false, book: false, jack: false };
  let angle = 0, pageAngle = 0, jackProgress = 0;

  function setFrame() {
    cover.rotation.z = pageAngle;
    const unfolding = THREE.MathUtils.smoothstep(pageAngle, 1.4, 2.85);
    winter.visible = unfolding > .01;
    winter.scale.y = Math.max(.001, unfolding);
    crank.rotation.x = -Math.min(jackProgress / .5, 1) * Math.PI * 2;
    lid.rotation.x = -1.84 * THREE.MathUtils.smoothstep(jackProgress, .30, .74);
    const emergence = THREE.MathUtils.smoothstep(jackProgress, .62, .93);
    spring.visible = rabbit.visible = emergence > .01;
    spring.scale.y = Math.max(.001, 1.1 * emergence);
    rabbit.position.y = .1 + .25 * emergence + .043 * Math.sin(Math.PI * emergence);
    rabbit.scale.setScalar(Math.max(.001, emergence));
  }
  setFrame();

  return {
    roots: [carousel,...(legacyBook?[book]:[]),...(legacyJack?[jack]:[])],
    setMusicTime(time) {
      angle = (time * 1.05) % (Math.PI * 2);
    },
    toggle(id) {
      active[id] = !active[id];
      return active[id];
    },
    update(dt) {
      if (active.carousel) angle = (angle + dt * 1.05) % (Math.PI * 2);
      rotor.rotation.y = angle;
      windingKey.rotation.x = angle * 3;
      horses.forEach((horse, index) => { horse.position.y = .34 + .039 * Math.sin(angle * 2 + index * 1.6); });
      pageAngle = approach(pageAngle, active.book ? Math.PI : 0, dt);
      jackProgress = THREE.MathUtils.clamp(jackProgress + dt * (active.jack ? 1.15 : -2.1), 0, 1);
      setFrame();
    }
  };
}
