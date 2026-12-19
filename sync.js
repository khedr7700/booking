(function(){
if(window.__wcSync)return;window.__wcSync=1;
var U='https://lhuozxpafaxvfioubwrr.supabase.co';
var QK='wc_outbox',FK='wc_failed',TK='wc_temp';
var _fetch=window.fetch.bind(window);
var hasDom=typeof document!=='undefined'&&!!document.createElement;
function load(k){try{var v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v:[]}catch(e){return[]}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function loadT(){try{return JSON.parse(localStorage.getItem(TK)||'{}')||{}}catch(e){return{}}}
function saveT(t){try{localStorage.setItem(TK,JSON.stringify(t))}catch(e){}}
function sess(){try{return JSON.parse(localStorage.getItem('stf'))}catch(e){return null}}
function jwt(t){try{return JSON.parse(atob(String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(e){return null}}
function curUid(){var s=sess();var p=s&&jwt(s.at);return p?p.sub:null}
function uuid(){return(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c=='x'?r:(r&3|8)).toString(16)})}
function jr(v,s){return new Response(JSON.stringify(v),{status:s||200,headers:{'Content-Type':'application/json','x-wc-offline':'1'}})}
function hget(h,k){if(!h)return null;if(typeof Headers!=='undefined'&&h instanceof Headers)return h.get(k);for(var x in h)if(x.toLowerCase()==k.toLowerCase())return h[x];return null}
function withHeader(init,k,v){var h={},src=(init&&init.headers)||{};if(typeof Headers!=='undefined'&&src instanceof Headers)src.forEach(function(val,key){h[key]=val});else for(var x in src)h[x]=src[x];for(var y in h)if(y.toLowerCase()==k.toLowerCase())delete h[y];h[k]=v;return Object.assign({},init,{headers:h})}
function withBody(init,b){return Object.assign({},init,{body:JSON.stringify(b)})}

/* ---------- session: never log out because of weak network ---------- */
var refreshing=null;
function realRefresh(apikey){
  if(refreshing)return refreshing;
  var s=sess();if(!s||!s.rt)return Promise.resolve(null);
  refreshing=_fetch(U+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:apikey||'','Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.rt})})
   .then(function(r){return r.ok?r.json():null}).then(function(d){
     if(!d||!d.access_token)return null;
     var ns={at:d.access_token,rt:d.refresh_token,exp:Date.now()+d.expires_in*1000-60000};
     try{localStorage.setItem('stf',JSON.stringify(ns))}catch(e){}
     try{if(typeof S!=='undefined'&&S&&typeof S==='object'){S.at=ns.at;S.rt=ns.rt;S.exp=ns.exp}}catch(e){}
     return ns}).catch(function(){return null}).then(function(x){refreshing=null;return x});
  return refreshing}
function fakeToken(){var s=sess();if(!s)return null;return jr({access_token:s.at,refresh_token:s.rt,expires_in:3600,token_type:'bearer'})}
async function freshInit(init){
  var a=hget(init&&init.headers,'authorization');if(!a)return init;
  var p=jwt(a.replace(/^Bearer\s+/i,''));if(!p||!p.exp||p.exp*1000>Date.now()+20000)return init;
  if(!navigator.onLine)return init;
  var ns=await realRefresh(hget(init.headers,'apikey'));
  return ns?withHeader(init,'Authorization','Bearer '+ns.at):init}

/* ---------- read cache (per user) ---------- */
function ckey(url){return url+(url.indexOf('?')>-1?'&':'?')+'__u='+(curUid()||'x')}
async function cachedGet(input,init,url){
  try{
    var r=await _fetch(input,init);
    if(r.status==200&&typeof caches!=='undefined'){try{var c=await caches.open('wc-data');await c.put(new Request(ckey(url)),r.clone())}catch(e){}}
    return r;
  }catch(e){
    if(typeof caches!=='undefined'){try{var c2=await caches.open('wc-data');var m=await c2.match(new Request(ckey(url)));if(m)return m}catch(x){}}
    if(/\/rest\/v1\/staff\?/.test(url))throw e;
    return jr([]);
  }}

/* ---------- outbox ---------- */
function mine(it){return it.u===curUid()}
function summary(it){
  var b=it.body||{};
  if(it.kind=='ensure')return 'ملف مريض: '+(it.name||'');
  if(it.fn=='create_invoice')return 'فاتورة '+(b.p_name||'')+' ('+((b.p_lines||[]).length)+' بند)';
  if(it.fn=='book_appt_ref')return 'حجز '+(b.p_name||'')+' · '+(b.p_date||'')+' '+String(b.p_time||'').slice(0,5)+' · '+(b.p_service||'');
  return it.fn||''}
function enqueue(it){var q=load(QK);it.id=uuid();it.u=curUid();it.at=Date.now();q.push(it);save(QK,q);ui();return it}
function applyTemp(b){var t=loadT(),o=Object.assign({},b);if(typeof o.p_patient==='string'&&Object.prototype.hasOwnProperty.call(t,o.p_patient))o.p_patient=t[o.p_patient];return o}
async function send(it){
  var s=sess();if(!s)return{st:'wait'};
  var init={method:'POST',headers:{apikey:it.k||'',Authorization:'Bearer '+s.at,'Content-Type':'application/json'}};
  var fresh=await freshInit(init);var tk=hget(fresh.headers,'authorization');
  var url,body;
  if(it.kind=='ensure'){url=U+'/rest/v1/rpc/ensure_patient';body={p_name:it.name,p_phone:it.phone}}
  else{url=U+'/rest/v1/rpc/'+it.fn;body=applyTemp(it.body)}
  var r;
  try{r=await _fetch(url,{method:'POST',headers:{apikey:it.k||'',Authorization:tk,'Content-Type':'application/json'},body:JSON.stringify(body)})}
  catch(e){return{st:'retry'}}
  if(r.status==401)return{st:'retry'};
  if(r.status>=500)return{st:'retry'};
  var t=await r.text(),d;try{d=JSON.parse(t)}catch(e){d=t}
  if(it.kind=='ensure'){var T=loadT();T[it.temp]=(r.ok&&typeof d=='string')?d:null;saveT(T);return{st:'done'}}
  if(!r.ok)return{st:'fail',msg:(d&&d.message)||'خطأ في التسجيل'};
  if(typeof d=='string'){if(d.indexOf('ok')==0)return{st:'done'};return{st:'fail',msg:d.indexOf('FULL')==0?'الفترة كاملة ('+d.slice(5)+')':d,full:d.indexOf('FULL')==0}}
  return{st:'done'}}
var flushing=false;
async function flush(){
  if(flushing||!navigator.onLine||!sess())return;flushing=true;
  try{
    while(true){
      var q=load(QK),i=q.findIndex(mine);if(i<0)break;
      var it=q[i],res=await send(it);
      if(res.st=='retry'||res.st=='wait')break;
      q=load(QK).filter(function(x){return x.id!==it.id});save(QK,q);
      if(res.st=='fail'){var f=load(FK);f.push(Object.assign({},it,{msg:res.msg,full:!!res.full,failAt:Date.now()}));save(FK,f)}
      ui()}
  }finally{flushing=false;ui()}}

/* ---------- patched fetch ---------- */
var READ_RPC={get_windows:[],credit_lookup:0,list_debts:[],list_credits:[]};
window.fetch=async function(input,init){
  var url=typeof input=='string'?input:(input&&input.url)||'';
  if(url.indexOf(U)!==0||typeof input!=='string')return _fetch(input,init);
  init=init||{};var method=(init.method||'GET').toUpperCase();
  if(url.indexOf('/auth/v1/token?grant_type=refresh_token')>-1){
    try{return await _fetch(input,init)}catch(e){var ft=fakeToken();if(ft)return ft;throw e}}
  if(url.indexOf('/rest/v1/')<0)return _fetch(input,init);
  init=await freshInit(init);
  if(method=='GET')return cachedGet(input,init,url);
  var apikey=hget(init.headers,'apikey')||'';
  if(method=='POST'){
    var m=url.match(/\/rest\/v1\/rpc\/([a-z_]+)/),name=m&&m[1],body=null;
    try{body=init.body?JSON.parse(init.body):null}catch(e){}
    if(name=='create_invoice'&&body){
      body.p_ref=body.p_ref||uuid();var i2=withBody(init,body);
      try{return await _fetch(input,i2)}catch(e){enqueue({kind:'rpc',fn:'create_invoice',body:body,k:apikey});return jr('ok')}}
    if(name=='book_appt'&&body){
      body.p_ref=body.p_ref||uuid();var u2=url.replace('/rpc/book_appt','/rpc/book_appt_ref'),i3=withBody(init,body);
      try{var r=await _fetch(u2,i3);if(r.status==404)return _fetch(input,init);return r}
      catch(e){enqueue({kind:'rpc',fn:'book_appt_ref',body:body,k:apikey});return jr('ok')}}
    if(name=='ensure_patient'&&body){
      try{return await _fetch(input,init)}
      catch(e){var ph=String(body.p_phone||'').replace(/\D/g,'');if(ph.length<10||String(body.p_name||'').trim().length<2)return jr(null);
        var tmp=uuid();enqueue({kind:'ensure',temp:tmp,name:body.p_name,phone:body.p_phone,k:apikey});return jr(tmp)}}
    if(/\/rest\/v1\/patients(\?|$)/.test(url)&&body&&!Array.isArray(body)&&body.name){
      try{return await _fetch(input,init)}
      catch(e){var ph2=String(body.phone||'').replace(/\D/g,'');if(ph2.length<10)throw e;
        var tmp2=uuid();enqueue({kind:'ensure',temp:tmp2,name:body.name,phone:body.phone,k:apikey});
        return jr([{id:tmp2,name:body.name,phone:body.phone,code:null}],201)}}
    if(name&&Object.prototype.hasOwnProperty.call(READ_RPC,name)){
      var key=ckey(url+'?__b='+encodeURIComponent(init.body||''));
      try{var rr=await _fetch(input,init);if(rr.status==200&&typeof caches!=='undefined'){try{var cc=await caches.open('wc-data');await cc.put(new Request(key),rr.clone())}catch(e){}}return rr}
      catch(e){if(typeof caches!=='undefined'){try{var c3=await caches.open('wc-data');var mm=await c3.match(new Request(key));if(mm)return mm}catch(x){}}return jr(READ_RPC[name])}}
  }
  return _fetch(input,init)};

/* ---------- banner ---------- */
var open=false;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function ui(){
  if(!hasDom||!document.body)return;
  var pend=load(QK).filter(mine),fail=load(FK).filter(mine),off=!navigator.onLine;
  var b=document.getElementById('wc-sync');
  if(!off&&!pend.length&&!fail.length){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='wc-sync';b.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;font:14px Tahoma,Arial,sans-serif;direction:rtl';document.body.appendChild(b)}
  var col=fail.length?'#c0392b':off?'#b9770e':'#0e7c86';
  var txt=fail.length?'⚠️ '+fail.length+' بند فشل تسجيله، اضغط للتفاصيل':pend.length?(off?'📴 مفيش نت · ':'')+'⏳ '+pend.length+' بند هيتسجّل تلقائي':'📴 مفيش نت، تقدر تشتغل عادي والبنود هتتسجّل لما يرجع';
  var panel='';
  if(open){
    panel='<div style="background:#fff;color:#1c2330;border-radius:10px;margin-top:6px;padding:8px;max-height:50vh;overflow:auto">'+
     (pend.length?'<b>في الانتظار</b>'+pend.map(function(x){return'<div style="padding:5px 0;border-top:1px solid #eee">'+esc(summary(x))+'</div>'}).join(''):'')+
     (fail.length?'<b style="color:#c0392b">فشلت</b>'+fail.map(function(x){return'<div style="padding:6px 0;border-top:1px solid #eee"><div>'+esc(summary(x))+'</div><div style="color:#c0392b">'+esc(x.msg||'')+'</div><div style="margin-top:4px">'+(x.full?'<button onclick="WCSync.force(\''+x.id+'\')" style="margin-left:6px">احجز فوق السعة</button>':'')+'<button onclick="WCSync.retry(\''+x.id+'\')" style="margin-left:6px">إعادة المحاولة</button><button onclick="WCSync.drop(\''+x.id+'\')">تجاهل</button></div></div>'}).join(''):'')+'</div>'}
  b.innerHTML='<div style="background:'+col+';color:#fff;border-radius:12px;padding:10px 12px;box-shadow:0 2px 10px rgba(0,0,0,.3)"><div onclick="WCSync.toggle()" style="cursor:pointer">'+txt+'</div>'+panel+'</div>'}
function mv(id,fn){var f=load(FK),x=f.find(function(z){return z.id==id});if(!x)return;save(FK,f.filter(function(z){return z.id!=id}));if(fn)fn(x);ui()}
window.WCSync={flush:flush,toggle:function(){open=!open;ui()},
  drop:function(id){mv(id)},
  retry:function(id){mv(id,function(x){delete x.msg;var q=load(QK);q.push(x);save(QK,q);flush()})},
  force:function(id){mv(id,function(x){x.body=Object.assign({},x.body,{p_force:true});delete x.msg;var q=load(QK);q.push(x);save(QK,q);flush()})},
  pending:function(){return load(QK).filter(mine).length},_test:{enqueue:enqueue,loadT:loadT}};
if(typeof window.addEventListener=='function'){
  window.addEventListener('online',function(){ui();setTimeout(flush,800)});
  window.addEventListener('offline',ui);
  if(hasDom){document.addEventListener('DOMContentLoaded',function(){ui();flush()});document.addEventListener('visibilitychange',function(){if(!document.hidden)flush()})}
  setInterval(function(){if(load(QK).some(mine))flush()},30000);
  setTimeout(function(){ui();flush()},1500)}
})();
