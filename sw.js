const V='wc-v1';
const STAFF=['/app','/staff','/bills','/patient','/stock','/closing','/drawer','/remind','/followup','/marketing','/packages','/consent','/complaints','/export','/owner','/summary','/settings','/team','/audit','/backup','/personal','/reset'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(['/offline/','/logo.png'].map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.mode!=='navigate')return;
  const p=new URL(r.url).pathname;if(!STAFF.some(s=>p===s||p.startsWith(s+'/')))return;
  e.respondWith(fetch(r).catch(()=>caches.match('/offline/').then(x=>x||new Response('لا يوجد اتصال بالإنترنت',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}}))));
});
