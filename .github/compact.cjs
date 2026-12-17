// Run from repository root with esbuild 0.25.12. Keep authored files readable.
const fs=require('node:fs'), path=require('node:path'), es=require('esbuild'), zip=require('node:zlib'), crypto=require('node:crypto');
const read=f=>fs.readFileSync(f,'utf8'), write=(f,s)=>fs.writeFileSync(f,s);
const src='.github/templates/', manifest='offline-bundle.json';
const b=JSON.parse(read(src+manifest)), pages=['index.html','bay.html','cabin.html'];
const js=f=>f.endsWith('.js'), bytes=f=>fs.statSync(f).size;
const scriptSize=s=>[...s.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].reduce((a,m)=>a+Buffer.byteLength(m[1]),0);
const before=b.files.filter(js).reduce((a,f)=>a+bytes(f),0)+pages.reduce((a,f)=>a+scriptSize(read(src+f)),0);
const data=[...read('frog-skin.js').matchAll(/bytes\('([^']+)'\)/g)].map(m=>m[1]);
if(data.length!==2)throw Error('Unexpected skin format');
const arrays=data.map(x=>Buffer.from(x,'base64')),frog='skin18.bin.gz';
write(frog,zip.gzipSync(Buffer.concat(arrays),{level:9}));
const oldCode=before-data[0].length-data[1].length;
const entry={island:'explore.js',bay:'bay.entry.js',cabin:'cabin.entry.js'};
const inline={};
for(const p of pages){
 let html=read(src+p).replace(/<script type="importmap">.*?<\/script>/g,'').replaceAll('?v=17','?v=19').replaceAll('&v=17','&v=19');
 html=html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/g,(tag,attrs,body)=>{
  if(attrs.includes('explore.js'))return '<script type="module" src="./mb19-island.js?v=19"></script>';
  if(body.length<2000)return tag;
  if(p==='index.html')return '<script>'+es.transformSync(body,{minify:true,target:'safari15',charset:'utf8'}).code+'</script>';
  const name=p.split('.')[0];
  if(name==='cabin')body="import {prepareSkin} from './frog-skin.js';\n"+body.replace('readingAsset]);','readingAsset,prepareSkin()]);');
  inline[entry[name]]=body;
  write(entry[name],body);
  return '<script type="module" src="./mb19-'+name+'.js?v=19"></script>';
 });write(p,html);
}
function compile(f,s){
 s=s.replaceAll('.html?v=17','.html?v=19').replace(/(\.js)\?v=[\w.-]+(?=['"])/g,'$1');
 if(f==='frog-skin.js'){
  s="import {readRoomBytes} from './room-asset.js';let skin;export async function prepareSkin(){skin=await readRoomBytes('./"+frog+"')}\n"+s;
  s=s.replace("bytes('"+data[0]+"')",'skin,0,'+arrays[0].length/2).replace("bytes('"+data[1]+"')",'skin,'+arrays[0].length);
 }
 // Keep angular projection in original coordinates. Reduce phone panorama surface area by 75%.
 if(f==='northern-sky.js')s=s.replace('w=6144,h=a.height=1584','w=6144,h=1584,scale=window.isleLite?.5:1').replace('a.period=w;a.width=w+128;', 'a.period=w*scale;a.width=(w+128)*scale;a.height=h*scale;').replace('const k=w/TAU,base=h-.042*k','g.scale(scale,scale);const k=w/TAU,base=h-.042*k').replace('drawImage(a,0,0,128,h,w,0,128,h)','drawImage(a,0,0,128*scale,h*scale,w,0,128,h)');
 if(f==='weather.js')s=s.replace('sky.height-896,sky.period,896','sky.height*688/1584,sky.period,sky.height*896/1584');
 return require("./quality.cjs")(f,s);
}
async function run(){
 const result=await es.build({entryPoints:entry,bundle:true,format:'esm',splitting:true,target:'safari15',minify:true,charset:'utf8',treeShaking:true,legalComments:'eof',outdir:'.',entryNames:'mb19-[name]',chunkNames:'mb19-shared-[hash]',metafile:true,alias:{three:path.resolve('vendor/three.module.js')},plugins:[{name:'mobile',setup(api){api.onLoad({filter:/\.js$/},a=>({contents:compile(path.basename(a.path),read(a.path)),loader:'js',resolveDir:path.dirname(a.path)}))}}]});
 const out=Object.keys(result.metafile.outputs).sort();
 const files=b.files.filter(f=>!js(f)||f.startsWith('offline-')).concat(out,frog);
 const after=files.filter(js).reduce((a,f)=>a+bytes(f),0)+pages.reduce((a,f)=>a+scriptSize(read(f)),0);
 const hash=crypto.createHash('sha256');let total=0;
 for(const n of files){const d=fs.readFileSync(n);hash.update(n).update(d);total+=d.length}
 const version=hash.digest('hex').slice(0,24);
 const report={before,oldCode,after,skinBytes:bytes(frog),originalTotal:b.bytes,total,version,files:out};
 console.log('REPORT',JSON.stringify(report));
 if(after*2>oldCode)throw Error('Script budget exceeded');
 write('.github/mobile-size.json',JSON.stringify(report,null,2)+'\n');
 write(manifest,JSON.stringify({version,files,bytes:total}));
}
run().catch(e=>{console.error(e);process.exitCode=1});
