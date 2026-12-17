const scope = new URL(self.registration.scope);
const cachePrefix = "moonlit-bay-gh14-";
const indexKey = new URL("offline-bundle.json", scope).href;
const metadataCache = "moonlit-bay-gh14-metadata";
let installing;

function canonical(url) {
  const path = url.pathname.slice(scope.pathname.length);
  const page = {"":"index.html", bay:"bay.html", cabin:"cabin.html"}[path];
  return new URL(page || path, scope).href;
}

async function currentBundle() {
  const metadata = await caches.open(metadataCache);
  const active = await metadata.match(indexKey);
  return active ? active.json() : null;
}

async function installBundle(progress) {
  const response = await fetch(indexKey, {cache:"no-store"});
  if (!response.ok) throw new Error("无法读取资源清单，请联网重试。");
  const bundle = await response.json();
  if (!/^[a-f0-9]{24}$/.test(bundle.version) || !Array.isArray(bundle.files) ||
      !["index.html","bay.html","cabin.html"].every(page => bundle.files.includes(page))) {
    throw new Error("离线资源清单不完整。");
  }

  const cacheName = cachePrefix + bundle.version;
  const cache = await caches.open(cacheName);
  let done = 0;
  const report = () => progress({type:"progress",done,total:bundle.files.length});
  report();
  // Keep concurrent responses bounded on phones.
  for (let i = 0; i < bundle.files.length; i += 4) {
    await Promise.all(bundle.files.slice(i,i+4).map(async file => {
      const url = new URL(file, scope);
      if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) {
        throw new Error("离线资源地址无效。");
      }
      if (!await cache.match(url.href,{ignoreVary:true})) {
        const pageRoute = {"index.html":""}[file];
        const result = await fetch(new URL(pageRoute ?? file,scope), {cache:"reload"});
        if (!result.ok || (result.redirected && (new URL(result.url).origin!==scope.origin || canonical(new URL(result.url))!==url.href)) ||
            (!file.endsWith(".html") && result.headers.get("Content-Type")?.includes("text/html"))) {
          throw new Error("资源下载失败，请检查网络后重试。");
        }
        const bytes=await result.arrayBuffer();
        const copy=()=>new Response(bytes,{headers:{'Content-Type':result.headers.get('Content-Type')||'application/octet-stream'}});
        try{await cache.put(url.href,copy())}catch{
          if(!await cache.match(url.href,{ignoreVary:true})){
            await new Promise(done=>setTimeout(done,180));
            try{await cache.put(url.href,copy())}catch(e){throw Error('保存失败 '+file+' '+e.message)}
          }
        }
      }
      done++;
      report();
    }));
  }
  const metadata = await caches.open(metadataCache);
  await metadata.put(indexKey, new Response(JSON.stringify(bundle), {
    headers:{"Content-Type":"application/json"}
  }));
  for (const name of await caches.keys()) {
    if (name.startsWith(cachePrefix) && name !== metadataCache && name !== cacheName) {
      await caches.delete(name);
    }
  }
}

self.addEventListener("install", event => {event.waitUntil(self.skipWaiting());});
self.addEventListener("activate", event => {event.waitUntil(self.clients.claim());});
self.addEventListener("message", event => {
  const port = event.ports[0];
  if (!port) return;
  const run = async () => {
    if (event.data?.type === "download") {
      if (!installing) {
        installing = installBundle(data => port.postMessage(data)).finally(() => {installing = null;});
      }
      await installing;
    }
    const bundle = await currentBundle();
    const ready = !!bundle && await caches.has(cachePrefix + bundle.version);
    port.postMessage({type:"done",ready});
  };
  event.waitUntil(run().catch(error => {
    port.postMessage({type:"error",message:error.message});
  }));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== scope.origin ||
      !url.pathname.startsWith(scope.pathname) || url.href === indexKey) return;
  event.respondWith((async () => {
    const bundle = await currentBundle();
    if(bundle && (!navigator.onLine || (!url.search && event.request.mode!=='navigate'))){
      const saved=await (await caches.open(cachePrefix+bundle.version)).match(canonical(url),{ignoreVary:true});
      if(saved)return saved;
    }
    try{return await fetch(event.request)}catch(error){
      if(bundle){const saved=await (await caches.open(cachePrefix+bundle.version)).match(canonical(url),{ignoreVary:true});if(saved)return saved}
      throw error;
    }
  })());
});
