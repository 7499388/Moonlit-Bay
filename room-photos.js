const services = 'https://winter-storybook-photo-share.smart-mochi-9602.chatgpt.site/v1/shares';
const supported = new Set(['image/png','image/jpeg','image/webp']);
const slots = ['wall','tree'];
const tokenPattern = /^[a-f0-9]{48}$/;
const shareLimit = 24 * 1024 * 1024;
const extension = {'image/png':'png','image/jpeg':'jpg','image/webp':'webp'};

function disk() {
  let opening;
  function open() {
    if (opening) return opening;
    opening = new Promise((resolve,reject)=>{
      const request=indexedDB.open('winter-room-photos',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('room');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    return opening;
  }
  return async (mode,action)=>{
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('room',mode);
      const request=action(tx.objectStore('room'));
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=tx.onerror=()=>reject(tx.error||request.error);
    });
  };
}

function imageInfo(blob) {
  const url=URL.createObjectURL(blob);
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{URL.revokeObjectURL(url);resolve({width:img.naturalWidth,height:img.naturalHeight});};
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('图片无法打开'));};
    img.src=url;
  });
}

export function packPhotos(entries) {
  const rows=[], payload=[];
  for(const [slot,photo] of entries){
    rows.push({slot,type:photo.blob.type,size:photo.blob.size,alsoTree:photo.alsoTree===true});
    payload.push(photo.blob);
  }
  const manifest=new TextEncoder().encode(JSON.stringify(rows));
  const header=new ArrayBuffer(4);
  new DataView(header).setUint32(0,manifest.length);
  return new Blob([header,manifest,...payload],{type:'application/octet-stream'});
}

export async function unpackPhotos(packet) {
  const len=new DataView(await packet.slice(0,4).arrayBuffer()).getUint32(0);
  if(len>65536||len+4>=packet.size||packet.size>shareLimit)throw Error('相册数据不完整');
  const rows=JSON.parse(await packet.slice(4,4+len).text());
  if(!Array.isArray(rows)||!rows.length||rows.length>512)throw Error('相册数据无效');
  const result=new Map();
  let cursor=4+len;
  for(const {slot,type,size,alsoTree} of rows){
    if((!slots.includes(slot)&&!/^album-[0-9]{1,3}$/.test(slot))||result.has(slot)||!supported.has(type)||!Number.isInteger(size)||size<=0||cursor+size>packet.size)throw Error('相册数据无效');
    const blob=packet.slice(cursor,cursor+size,type);
    result.set(slot,{blob,name:'照片 '+(result.size+1)+'.'+extension[type],alsoTree:slot==='wall'&&alsoTree===true});
    cursor+=size;
  }
  if(cursor!==packet.size)throw Error('相册数据不完整');
  return result;
}

export function createPhotoRoom() {
  const dialog=document.createElement('dialog');
  dialog.className='photo-room';
  dialog.setAttribute('aria-labelledby','photoRoomTitle');
  dialog.innerHTML=`
    <div class="photo-head"><h2 id="photoRoomTitle">我的相册</h2><form method="dialog"><button>关闭</button></form></div>
    <section data-gallery>
      <p data-privacy></p>
      <label data-import>从本机选择照片（HEIC 等可解码格式会转为 JPG） <input type="file" multiple accept="image/*"></label>
      <div class="photo-slots"></div>
      <div class="photo-actions" data-pages><button data-prev>上一页</button><span data-page></span><button data-next>下一页</button></div>
      <div class="photo-actions"><button data-share>分享勾选的照片</button><button data-back hidden>返回我的相册</button></div>
      <section data-consent hidden><p data-summary></p><button data-confirm>确认上传并生成链接</button> <button data-cancel>取消</button></section>
      <section data-link hidden><label>上次生成的分享链接<input type="url" readonly></label><div class="photo-actions"><button data-copy>复制链接</button><button data-revoke>撤销此链接</button></div></section>
      <p role="status" data-status></p>
    </section>
    <section data-view hidden><div class="photo-actions"><button data-return>返回相册</button><a data-download download>下载原图</a></div><img class="photo-original" alt="照片原图"><p data-size></p>
    <div class="photo-actions"><button data-earlier>上一张</button><button data-later>下一张</button></div></section>`;
  document.body.append(dialog);
  const $=selector=>dialog.querySelector(selector),storage=disk(),listeners=new Set(),selected=new Set();
  let photos=new Map(), mounts={}, remoteId=null,lastShare=null,status='',fullURL=null,galleryURLs=[];
  let loadTicket=0,shareBusy=false,loading=false,page=0,current=null;
  const pageSize=6;
  function mounted(){
    return new Map(slots.filter(s=>photos.has(mounts[s])).map(s=>[s,photos.get(mounts[s])]));
  }
  function notify(){const placed=mounted();for(const fn of listeners)fn(placed);draw();}
  function message(value){status=value;$('[data-status]').textContent=value;}
  function clearOriginal(){
    if(fullURL)URL.revokeObjectURL(fullURL);
    fullURL=null;current=null;$('.photo-original').removeAttribute('src');
    $('[data-gallery]').hidden=false;$('[data-view]').hidden=true;
  }
  function original(id){
    const photo=photos.get(id);if(!photo)return;
    clearOriginal();current=id;
    const ids=[...photos.keys()],i=ids.indexOf(id);
    fullURL=URL.createObjectURL(photo.blob);$('.photo-original').src=fullURL;
    const a=$('[data-download]');a.href=fullURL;a.download=photo.name;
    $('[data-size]').textContent=(i+1)+' / '+ids.length+' · '+photo.name;
    $('[data-earlier]').disabled=i===0;$('[data-later]').disabled=i===ids.length-1;
    $('[data-gallery]').hidden=true;$('[data-view]').hidden=false;
  }
  function open(slot){if(!dialog.open)dialog.showModal();clearOriginal();draw();if(mounts[slot])original(mounts[slot]);}
  function action(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b;}
  function updateShare(){
    $('[data-share]').disabled=!!remoteId||loading||shareBusy||!selected.size;
    $('[data-share]').textContent='分享勾选的照片（'+selected.size+'）';
  }
  function draw(){
    for(const url of galleryURLs)URL.revokeObjectURL(url);galleryURLs=[];
    const target=$('.photo-slots');target.replaceChildren();
    if(!dialog.open)return;
    const count=Math.max(1,Math.ceil(photos.size/pageSize));page=Math.min(page,count-1);
    const busy=loading||shareBusy;
    for(const [id,photo] of [...photos].slice(page*pageSize,(page+1)*pageSize)){
      const card=document.createElement('section'),img=document.createElement('img');
      const url=URL.createObjectURL(photo.blob);galleryURLs.push(url);img.src=url;img.alt=photo.name;img.loading='lazy';
      const preview=action('',()=>original(id));preview.className='photo-thumb';preview.append(img);card.append(preview);
      if(!remoteId){
        const controls=document.createElement('div');controls.className='photo-actions';
        for(const slot of slots){
          const active=mounts[slot]===id;
          const b=action(slot==='wall'?(active?'取下墙照':'挂墙'):(active?'取下树照':'挂树'),async()=>{
            if(active)delete mounts[slot];else mounts[slot]=id;
            const snapshot={...mounts};notify();try{await storage('readwrite',s=>s.put(snapshot,'mounts'));}catch{message('摆放仅在当前页面生效。');}
          });b.disabled=busy;b.setAttribute('aria-pressed',String(active));controls.append(b);
        }
        const remove=action('移除',async()=>{
          if(!confirm('从本机相册移除这张照片？'))return;
          try{await storage('readwrite',s=>s.delete(id));}catch{message('移除失败，请重试。');return;}
          photos.delete(id);selected.delete(id);notify();
        });remove.disabled=busy;controls.append(remove);card.append(controls);
        const label=document.createElement('label'),check=document.createElement('input');
        check.type='checkbox';check.checked=selected.has(id);check.disabled=busy;
        check.onchange=()=>{if(check.checked)selected.add(id);else selected.delete(id);$('[data-consent]').hidden=true;updateShare();};
        label.append(check,' 加入此次分享');card.append(label);
      }
      target.append(card);
    }
    if(!photos.size&&!loading)target.textContent=remoteId?'此相册暂无可查看的照片。':'相册是空的，可以一次选多张照片。';
    $('#photoRoomTitle').textContent=remoteId?'分享给你的相册':'我的相册';
    $('[data-privacy]').textContent=remoteId?'点照片可看原图。':'原图默认保存在本机。墙上和树上各可展示一张。';
    $('[data-pages]').hidden=!photos.size;$('[data-page]').textContent=(page+1)+' / '+count+' 页 · '+photos.size+' 张';
    $('[data-prev]').disabled=!page;$('[data-next]').disabled=page+1>=count;
    $('[data-import]').hidden=!!remoteId;$('[data-import] input').disabled=busy;
    $('[data-import] input').title=busy?'正在加载相册':'从本机选择照片';
    $('[data-back]').hidden=!remoteId;$('[data-share]').hidden=!!remoteId;updateShare();
    $('[data-link]').hidden=!lastShare||!!remoteId;$('[data-link] input').value=lastShare?.url??'';
    $('[data-status]').textContent=status;
  }
  $('[data-prev]').onclick=()=>{page--;draw();};$('[data-next]').onclick=()=>{page++;draw();};
  for(const [sel,delta] of [['[data-earlier]',-1],['[data-later]',1]])$(sel).onclick=()=>{
    const ids=[...photos.keys()];original(ids[ids.indexOf(current)+delta]);
  };
  $('[data-import] input').onchange=async event=>{
    const files=Array.from(event.target.files);event.target.value='';if(!files.length||remoteId)return;
    if(loading){message('正在读取本机相册，稍后自动添加…');await initialLoad}
    if(remoteId||loading){message('正在处理照片，请稍后再选。');return}
    const ticket=loadTicket;loading=true;draw();let added=0;
    for(let file of files){
      if(ticket!==loadTicket)break;
      try{
        if(!supported.has(file.type)){
          if(!/^image\/(heic|heif|avif)$/i.test(file.type)&&!/\.(heic|heif|avif)$/i.test(file.name))continue;
          const img=new Image(),src=URL.createObjectURL(file);try{img.src=src;await img.decode();const c=document.createElement('canvas'),r=Math.min(1,3200/Math.max(img.width,img.height));c.width=Math.round(r*img.width);c.height=Math.round(r*img.height);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const jpeg=await new Promise(done=>c.toBlob(done,'image/jpeg',.94));c.width=c.height=1;if(!jpeg)continue;file=new File([jpeg],file.name+'.jpg',{type:'image/jpeg'})}finally{URL.revokeObjectURL(src)}
        }
        const dimensions=await imageInfo(file);if(ticket!==loadTicket)break;
        const photo={blob:file,name:file.name,...dimensions};const stored={bytes:await file.arrayBuffer(),type:file.type,name:file.name,...dimensions};
        const id='pic:'+Date.now().toString(36)+':'+(crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'));
        await storage('readwrite',s=>s.put(stored,id));if(ticket!==loadTicket)break;photos.set(id,photo);added++;
      }catch{/* Other files in the batch can still be imported. */}
    }
    if(ticket===loadTicket){loading=false;if(added)page=Math.floor((photos.size-1)/pageSize);
      message('已保存 '+added+' 张照片。'+(files.length>added?'有 '+(files.length-added)+' 张未导入，请检查本机空间和图片格式（JPG、PNG、WebP）。':''));draw();}
  };
  async function load(){
    const ticket=++loadTicket;
    loading=true;clearOriginal();selected.clear();photos=new Map();mounts={};page=0;lastShare=null;message('');
    const params=new URLSearchParams(location.hash.slice(1));
    remoteId=params.has('photos')?(params.get('photos')||'invalid'):null;
    $('[data-consent]').hidden=true;notify();
    try{
      if(remoteId){
        if(!tokenPattern.test(remoteId))throw Error('分享链接无效');
        const response=await fetch(services+'/'+remoteId,{credentials:'omit'});
        if(!response.ok)throw Error('分享链接已失效或暂时无法读取。');
        const shared=await unpackPhotos(await response.blob());
        if(ticket!==loadTicket)return;
        photos=shared;for(const s of slots)if(shared.has(s))mounts[s]=s;
        if(shared.get('wall')?.alsoTree)mounts.tree='wall';
      }else{
        const keys=await storage('readonly',s=>s.getAllKeys());
        const ids=keys.filter(k=>slots.includes(k)||String(k).startsWith('pic:'));
        const [items,saved,link]=await Promise.all([Promise.all(ids.map(k=>storage('readonly',s=>s.get(k)))),storage('readonly',s=>s.get('mounts')),storage('readonly',s=>s.get('lastShare'))]);
        if(ticket!==loadTicket)return;
        for(const item of items)if(item?.bytes){item.blob=new Blob([item.bytes],{type:item.type});delete item.bytes} photos=new Map(ids.map((k,i)=>[k,items[i]]).filter(([,v])=>v?.blob));mounts=saved??Object.fromEntries(slots.map(s=>[s,s]));
        lastShare=link?.expiry>Date.now()?link:null;
      }
    }catch(e){if(ticket===loadTicket)message(e.message||'相册暂时无法读取。');}
    if(ticket===loadTicket){loading=false;notify();}
  }
  function chosen(){
    const entries=new Map();
    for(const [id,p] of photos){
      if(!selected.has(id))continue;
      const wall=mounts.wall===id,tree=mounts.tree===id;
      entries.set(wall?'wall':tree?'tree':'album-'+entries.size,{...p,alsoTree:wall&&tree});
    }
    return entries;
  }
  async function share() {
    if(shareBusy||remoteId||!selected.size||loading)return;
    const ticket=loadTicket;
    if(selected.size>512){message("每个链接最多可选 512 张。");return;}
    const packet=packPhotos(chosen());
    if(packet.size>shareLimit){message('所选照片原文件合计最多可分享 24 MB。本机的原图仍可查看。');return;}
    shareBusy=true;draw();
    $('[data-confirm]').disabled=true;
    $('[data-cancel]').disabled=true;
    message('正在上传原文件…');
    try{
      const response=await fetch(services,{method:'POST',body:packet,credentials:'omit'});
      if(!response.ok)throw new Error(response.status===429?'创建链接过于频繁，请稍后再试。':'暂时无法生成分享链接。');
      const {id,revoke,expiry}=await response.json();
      if(!tokenPattern.test(id)||!tokenPattern.test(revoke))throw new Error('分享服务未返回有效链接。');
      if(ticket!==loadTicket)return;
      const url=new URL(location.href);
      url.hash=new URLSearchParams({photos:id});
      lastShare={id,revoke,expiry,url:url.href};
      await storage('readwrite',store=>store.put(lastShare,'lastShare')).catch(()=>{});
      $('[data-consent]').hidden=true;
      message('分享链接已生成，可以复制给对方。');
    }catch(error){message(error.message||'暂时无法生成分享链接。');}
    finally{
      shareBusy=false;
      $('[data-confirm]').disabled=false;
      $('[data-cancel]').disabled=false;
      draw();
    }
  }

  $('[data-share]').addEventListener('click',()=>{$('[data-summary]').textContent='仅上传勾选的 '+selected.size+' 张原图（含原文件元数据）。持链接可查看，有效期 30 天。';$('[data-consent]').hidden=false;});
  $('[data-cancel]').addEventListener('click',()=>{$('[data-consent]').hidden=true;});
  $('[data-confirm]').addEventListener('click',share);
  $('[data-copy]').addEventListener('click',async()=>{
    const input=$('[data-link] input');
    input.focus();input.select();
    try{await navigator.clipboard.writeText(input.value);message('分享链接已复制。');}
    catch{message('链接已选中，可以手动复制。');}
  });
  $('[data-revoke]').addEventListener('click',async()=>{
    const link=lastShare;
    if(!link)return;
    try{
      const response=await fetch(services+'/'+link.id,{
        method:'DELETE',headers:{'X-Revoke-Key':link.revoke},credentials:'omit',
      });
      if(!response.ok&&response.status!==404)throw new Error();
      if(lastShare===link){
        lastShare=null;
        await storage('readwrite',store=>store.delete('lastShare')).catch(()=>{});
        message('这条分享链接已撤销。');draw();
      }
    }catch{message('暂时无法撤销，请再试一次。');}
  });
  $('[data-back]').addEventListener('click',()=>{
    history.replaceState(null,'',location.pathname+location.search);
    photos=new Map();message('');load();
  });
  $('[data-return]').addEventListener('click',clearOriginal);
  dialog.addEventListener('close',()=>{clearOriginal();draw();});
  window.addEventListener('hashchange',()=>{photos=new Map();message('');load();});
  const initialLoad=load();
  return {
    open,
    get opened(){return dialog.open;},
    subscribe(callback){listeners.add(callback);callback(mounted());return ()=>listeners.delete(callback);},
  };
}
