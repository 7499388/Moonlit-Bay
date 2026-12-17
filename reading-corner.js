import { PointLight, SpotLight } from 'three';

export function attachReadingCorner(scene, model, asset) {
  model.add(asset);
  const nodes = new Map();
  asset.traverse(node => nodes.set(node.userData.name, node));
  const cabinet = nodes.get('Reading corner | cabinet');
  const picture = nodes.get('Reading corner | framed winter print');
  const lamp = nodes.get('Reading corner | lamp');
  lamp.userData.readingLampAction = true;
  const shades = [];
  lamp.traverse(part => {
    if (!part.isMesh || !part.material.name.includes('lamp ')) return;
    part.material = part.material.clone();
    shades.push([part.material, part.material.emissiveIntensity]);
  });
  const down = new SpotLight(0xffc28a, 4.8, 2.4, .82, .87, 2);
  down.position.set(5.54, 1.272, 1.69);
  down.target.position.set(5.34, .36, 1.97);
  const glow = new PointLight(0xffbb79, .93, 1.8, 2);
  glow.position.set(5.43, 1.34, 1.69);
  const wall = new SpotLight(0xffc48d, 1.58, 1.65, .66, .86, 2);
  wall.position.set(5.45, 1.385, 1.72);
  wall.target.position.set(5.83, 1.82, 2.16);
  scene.add(down, down.target, glow, wall, wall.target);
  const brightness = [down.intensity, glow.intensity, wall.intensity];
  let on = true, level = 1;
  return {
    cabinet, picture, lamp,
    toggle(){ on = !on; return on; },
    update(dt){
      const target = Number(on);
      if (level===target) return;
      level += (target-level)*(1-Math.exp(-dt*14));
      if(Math.abs(target-level)<.002)level=target;
      [down,glow,wall].forEach((light,i)=>{light.intensity=brightness[i]*level;});
      for(const [material,initial] of shades)material.emissiveIntensity=initial*level;
    },
  };
}
