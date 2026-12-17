import {GLTFLoader} from './vendor/GLTFLoader.js';
import {gunzipSync} from './vendor/fflate.module.js';

// Resolve to bytes or null, never hold a rejected fetch or a decoded scene.
const warming=new Map();
export function preloadRoomAssets(){
  for(const url of ['./reading-corner.glb.gz','./christmas-walnut-tables33.glb.gz']){
    if(!warming.has(url))warming.set(url,fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
  }
}

export async function readRoomBytes(url, Decompressor=globalThis.DecompressionStream){
  let data=await warming.get(url);
  warming.delete(url);
  if(!data){
    const response=await fetch(url);
    if(!response.ok)throw new Error('Room asset request failed: '+response.status);
    data=await response.arrayBuffer();
  }
  const bytes=new Uint8Array(data);
  if(bytes[0]!==0x1f||bytes[1]!==0x8b)return bytes.buffer;
  if(Decompressor){
    const stream=new Blob([bytes]).stream().pipeThrough(new Decompressor('gzip'));
    return new Response(stream).arrayBuffer();
  }
  const decoded=gunzipSync(bytes);
  return decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength);
}

export async function loadRoomAsset(url){
  const model=await readRoomBytes(url);
  return new GLTFLoader().parseAsync(model,'');
}
