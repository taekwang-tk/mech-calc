// 오프라인 실행용 서비스워커: 네트워크 우선, 실패 시 캐시
const CACHE='mdc-1797690789458';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icons/icon-180.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin) return;
  // 새 버전 확인(sw.js?v=시각)처럼 주소 뒤에 ? 가 붙은 요청은 캐시에 쌓지 않음
  const keep=!new URL(req.url).search;
  e.respondWith(fetch(req).then(res=>{
    if(res.ok&&keep){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
    return res;
  }).catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
});
