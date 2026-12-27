const V='wc-v3';
const PAGES=['/app/','/staff/','/bills/','/patient/','/stock/','/closing/','/drawer/','/remind/','/followup/','/marketing/','/packages/','/consent/','/complaints/','/offline/'];
const THEMED=['/owner/','/summary/','/settings/','/team/','/audit/','/backup/','/personal/','/reset/','/export/'];
const SYNC='<script src="/sync.js"></script>';
const THEME='<link rel="stylesheet" href="/theme.css"><script src="/theme.js" defer></script>';
const ASSETS=['/sync.js','/theme.css','/theme.js','/logo.png'];
const keyOf=u=>{let p=new URL(u).pathname;if(!p.endsWith('/')&&!p.includes('.'))p+='/';return p};
const inject=(h,sync)=>{
  if(sync&&!h.includes('/sync.js'))h=/<meta charset="utf-8">/i.test(h)?h.replace(/<meta charset="utf-8">/i,m=>m+SYNC):h.replace(/<head>/i,m=>m+SYNC);
  if(!h.includes('/theme.css'))h=h.replace(/<\/head>/i,THEME+'</head>');
  return h};
async function getPage(req,key){
  const res=await fetch(req);
  const ct=res.headers.get('content-type')||'';
  if(!res.ok||!ct.includes('text/html'))return res;
  const out=new Response(inject(await res.text(),true),{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}});
  try{const c=await caches.open(V);await c.put(new Request(key),out.clone())}catch(e){}
  return out}
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V);
  await Promise.all(ASSETS.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})));
  await Promise.all(PAGES.map(p=>getPage(new Request(p,{cache:'reload'}),p).catch(()=>{})));
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!=='wc-data').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method==='GET'&&r.mode!=='navigate'){
    const u=new URL(r.url);
    if(u.origin===self.location.origin&&ASSETS.includes(u.pathname)){
      e.respondWith(fetch(r).then(res=>{if(res.ok){const cl=res.clone();caches.open(V).then(c=>c.put(r,cl))}return res}).catch(()=>caches.match(r).then(x=>x||Response.error())))}
    return}
  if(r.mode!=='navigate')return;
  const key=keyOf(r.url);
  if(THEMED.includes(key)){
    e.respondWith((async()=>{const res=await fetch(r);const ct=res.headers.get('content-type')||'';if(!res.ok||!ct.includes('text/html'))return res;return new Response(inject(await res.text(),false),{status:200,headers:{'Content-Type':'text/html; charset=utf-8'}})})());
    return}
  if(!PAGES.includes(key))return;
  e.respondWith((async()=>{
    const net=getPage(r,key);
    const first=await Promise.race([net.catch(()=>null),new Promise(res=>setTimeout(()=>res(null),6000))]);
    if(first)return first;
    const c=await caches.open(V);const cached=await c.match(new Request(key));
    if(cached)return cached;
    const late=await net.catch(()=>null);if(late)return late;
    const off=await c.match(new Request('/offline/'));
    return off||new Response('لا يوجد اتصال بالإنترنت',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})})())});
