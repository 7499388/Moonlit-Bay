const profiles=Object.freeze({
  smooth:Object.freeze({dprCap:1.13,scale:.91,pixels:1450000,snow:144,embers:14,flames:2,steam:7}),
  high:Object.freeze({dprCap:1.85,scale:1,pixels:3800000,snow:248,embers:26,flames:3,steam:12}),
});

export function pickRoomQuality(saved,touchOrNarrow){
  if(saved==='smooth'||saved==='high')return saved;
  return touchOrNarrow?'smooth':'high';
}

export function roomQuality(mode,width,height,dpr){
  const profile=profiles[mode]??profiles.smooth;
  const area=Math.max(1,width*height);
  const pixelRatio=Math.min(dpr*profile.scale,profile.dprCap,Math.sqrt(profile.pixels/area));
  return {...profile,pixelRatio};
}
