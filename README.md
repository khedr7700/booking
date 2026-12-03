<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>إدارة العيادات</title>
<style>
:root{--bg:#f6f7f9;--fg:#1c2330;--cd:#fff;--bd:#dde1e8;--ac:#0e7c86;--ot:#fff;--mu:#6b7585;--ok:#1e8a4c;--bad:#c0392b}
@media(prefers-color-scheme:dark){:root{--bg:#12161c;--fg:#e8ebf0;--cd:#1b212b;--bd:#2c3441;--ac:#3cb7c2;--ot:#08242a;--mu:#98a2b3;--ok:#4cc27f;--bad:#ff7a6b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px Tahoma,Arial,sans-serif}
main{max-width:640px;margin:auto;padding:12px}
.c{background:var(--cd);border:1px solid var(--bd);border-radius:12px;padding:12px;margin-bottom:12px}
h2{font-size:15px;margin:0 0 10px}
input,select,button{font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--bd);border-radius:8px;padding:9px;min-height:40px}
input,select{width:100%;margin-bottom:8px}
button.p{background:var(--ac);color:var(--ot);border-color:var(--ac)}
.r{display:flex;gap:8px}.r>*{flex:1}
.i{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--bd)}
.m{color:var(--mu);font-size:13px}.ok{color:var(--ok)}.bad{color:var(--bad)}
.s{min-height:32px;padding:4px 10px;font-size:13px}
a.w{display:inline-flex;align-items:center;min-height:32px;padding:4px 10px;border:1px solid var(--ok);border-radius:8px;color:var(--ok);text-decoration:none;font-size:13px}
</style></head><body><main id="a"></main>
<script>
const U='https://lhuozxpafaxvfioubwrr.supabase.co',K='sb_publishable_UYTEN_A_ttLodpOrJ-yGrw_3388ZPAi';
const $=i=>document.getElementById(i),val=i=>$(i).value.trim(),pad=n=>String(n).padStart(2,'0');
const DN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nowC=()=>new Date(new Date().toLocaleString('en-US',{timeZone:'Africa/Cairo'}));
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
let S=null,B=[],SV=[],HR=[],st={b:'all',d:iso(nowC())};
try{S=JSON.parse(localStorage.getItem('stf'))}catch(e){}
const sv=()=>{try{localStorage.setItem('stf',JSON.stringify(S))}catch(e){}};
async function tok(g,b){const r=await fetch(U+'/auth/v1/token?grant_type='+g,{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify(b)});const d=await r.json();if(!d.access_token)return false;S={at:d.access_token,rt:d.refresh_token,exp:Date.now()+d.expires_in*1000-60000};sv();return true}
async function api(p,o={}){
  if(S&&Date.now()>S.exp&&!await tok('refresh_token',{refresh_token:S.rt})){out();return}
  const r=await fetch(U+'/rest/v1/'+p,{...o,headers:{apikey:K,Authorization:'Bearer '+S.at,'Content-Type':'application/json',...(o.headers||{})}});
  if(r.status==401){out();return}
  const t=await r.text();return{ok:r.ok,s:r.status,d:t?JSON.parse(t):null}}
function out(){S=null;sv();R()}
async function login(){if(await tok('password',{email:val('e'),password:val('p')}))init();else $('er').textContent='الإيميل أو كلمة السر غير صحيحة'}
async function init(){
  const [a,b,c]=await Promise.all([api('branches?select=*&order=id'),api('services?select=*&bookable=eq.true'),api('branch_hours?select=*')]);
  if(!a||!b||!c)return;B=a.d;SV=b.d;HR=c.d;await load()}
async function load(){
  const t=nowC();t.setDate(t.getDate()+1);st.tm=iso(t);
  const f=st.b=='all'?'':'&branch_id=eq.'+st.b;
  const [x,y]=await Promise.all([api('appointments?select=*&date=eq.'+st.d+f+'&order=time'),api('appointments?select=*&date=eq.'+st.tm+'&status=eq.'+encodeURIComponent('محجوز')+f+'&order=time')]);
  if(!x||!y)return;st.l=x.d;st.t=y.d;R()}
const wl=a=>{let n=(a.phone||'').replace(/\D/g,'');if(!n)return '';if(n[0]=='0')n='20'+n.slice(1);
  const br=B.find(b=>b.id==a.branch_id),m=`أهلاً ${a.patient_name}، تذكير بموعدك في عيادة ${br?br.name:''} يوم ${DN[new Date(a.date+'T00:00').getDay()]} ${a.date} الساعة ${a.time.slice(0,5)} (${a.service}). مستنينك 🌿`;
  return `<a class="w" target="_blank" rel="noopener" onclick="mark('${a.id}')" href="https://wa.me/${n}?text=${encodeURIComponent(m)}">${a.reminded?'تم الإرسال ✓':'واتساب'}</a>`};
async function mark(id){await api('appointments?id=eq.'+id,{method:'PATCH',body:JSON.stringify({reminded:true})});setTimeout(load,500)}
async function cyc(id,s){await api('appointments?id=eq.'+id,{method:'PATCH',body:JSON.stringify({status:{'محجوز':'تم','تم':'ملغي','ملغي':'محجوز'}[s]})});load()}
function fs(){const b=val('fb');$('fs').innerHTML=SV.filter(s=>s.branch_id==b).map(s=>`<option>${esc(s.name)}</option>`).join('')}
async function add(){
  const b=+val('fb'),d=val('fd'),t=val('ft'),n=val('fn');
  if(!d||!t||n.length<2)return alert('اكمل الاسم والتاريخ والوقت');
  const h=HR.find(x=>x.branch_id==b&&x.dow==new Date(d+'T00:00').getDay()),m=+t.slice(0,2)+ +t.slice(3,5)/60;
  if(!h||m<h.open_h||m>=h.close_h)if(!confirm('الميعاد خارج مواعيد الفرع. تكمل؟'))return;
  const r=await api('appointments',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({branch_id:b,date:d,time:t,service:val('fs'),patient_name:n,phone:val('fp'),source:val('fo')})});
  if(r&&r.s==409)return alert('الميعاد ده محجوز بالفعل في الفرع');
  if(r&&!r.ok)return alert('حصل خطأ، جرّب تاني');
  st.d=d;st.b=b;await load()}
function R(){
  const a=$('a');
  if(!S){a.innerHTML=`<div class="c"><h2>دخول الموظفين</h2><input id="e" type="email" placeholder="الإيميل"><input id="p" type="password" placeholder="كلمة السر"><button class="p" style="width:100%" onclick="login()">دخول</button><div id="er" class="bad" style="margin-top:8px"></div></div>`;return}
  if(!st.l){a.innerHTML='<div class="m">جاري التحميل...</div>';return}
  const bo=sel=>B.map(b=>`<option value="${b.id}"${b.id==sel?' selected':''}>${esc(b.name)}</option>`).join('');
  const row=(x,tm)=>`<div class="i"><div><b>${x.time.slice(0,5)}</b> ${esc(x.patient_name)}<div class="m">${esc(x.service)} · ${esc(x.phone||'')}${tm?'':' · '+esc(x.source)}${st.b=='all'?' · '+esc((B.find(b=>b.id==x.branch_id)||{}).name):''}</div></div><div class="r" style="flex:none">${wl(x)}${tm?'':`<button class="s ${x.status=='تم'?'ok':x.status=='ملغي'?'bad':''}" onclick="cyc('${x.id}','${x.status}')">${x.status}</button>`}</div></div>`;
  a.innerHTML=`<div class="r" style="align-items:center;margin-bottom:12px"><b>🏥 إدارة العيادات</b><button class="s" style="flex:none" onclick="out()">خروج</button></div>
  ${st.t.length?`<div class="c"><h2>🔔 تذكيرات بكرة (${st.t.length})</h2>${st.t.map(x=>row(x,1)).join('')}</div>`:''}
  <div class="c"><h2>حجز جديد</h2><select id="fb" onchange="fs()">${bo(st.b=='all'?B[0].id:st.b)}</select>
  <div class="r"><input id="fd" type="date" value="${st.d}"><input id="ft" type="time"></div>
  <select id="fs"></select><input id="fn" placeholder="اسم المريض"><input id="fp" type="tel" placeholder="رقم الموبايل">
  <select id="fo"><option>اتصال</option><option>واتساب</option><option>حضور</option></select>
  <button class="p" style="width:100%" onclick="add()">حفظ الحجز</button></div>
  <div class="c"><h2>المواعيد</h2><div class="r"><select onchange="st.b=this.value=='all'?'all':+this.value;load()"><option value="all">كل الفروع</option>${bo(st.b)}</select><input type="date" value="${st.d}" onchange="st.d=this.value;load()"></div>
  ${st.l.length?st.l.map(x=>row(x,0)).join(''):'<div class="m">لا توجد مواعيد في اليوم ده</div>'}</div>`;
  fs()}
if(S)init();else R();
</script></body></html>
