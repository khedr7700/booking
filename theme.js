(function(){
if(window.__wcTheme)return;window.__wcTheme=1;
var U='https://lhuozxpafaxvfioubwrr.supabase.co',K='sb_publishable_UYTEN_A_ttLodpOrJ-yGrw_3388ZPAi';
var TABS=[['/app/','🏠','الرئيسية',0],['/staff/','📅','المواعيد',1],['/patient/','🗂️','المرضى',1],['/bills/','🧾','الفواتير',1],['/stock/','📦','المخزن',0]];
function sess(){try{return JSON.parse(localStorage.getItem('stf'))}catch(e){return null}}
function role(){try{return localStorage.getItem('wc_role')||''}catch(e){return''}}
function jwt(t){try{return JSON.parse(atob(String(t).split('.')[1].replace(/-/g,'+').replace(/_/g,'/')))}catch(e){return null}}
function meta(){if(!document.head)return;if(!document.querySelector('meta[name=theme-color]')){var m=document.createElement('meta');m.name='theme-color';m.content='#0e7c86';document.head.appendChild(m)}}
var asked=false;
function ensureRole(){
  var s=sess();if(!s||!s.at||role()||asked)return;asked=true;var p=jwt(s.at);if(!p||!p.sub)return;
  try{fetch(U+'/rest/v1/staff?select=role&user_id=eq.'+p.sub,{headers:{apikey:K,Authorization:'Bearer '+s.at}}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d&&d[0]&&d[0].role){try{localStorage.setItem('wc_role',d[0].role)}catch(e){}render()}}).catch(function(){})}catch(e){}}
function render(){
  if(!document.body)return;
  var s=sess(),nav=document.getElementById('wc-nav');
  if(!s||!s.at){if(nav)nav.remove();return}
  ensureRole();
  var r=role(),path=location.pathname.replace(/\/?$/,'/');
  var tabs=TABS.filter(function(t){return !(r=='warehouse'&&t[3])});
  var html=tabs.map(function(t){var on=path===t[0]||(t[0]!=='/app/'&&path.indexOf(t[0])===0);return '<a href="'+t[0]+'" class="'+(on?'on':'')+'"><b>'+t[1]+'</b>'+t[2]+'</a>'}).join('');
  if(!nav){nav=document.createElement('nav');nav.id='wc-nav';document.body.appendChild(nav)}
  if(nav.getAttribute('data-h')!==html){nav.innerHTML=html;nav.setAttribute('data-h',html)}}
function start(){meta();render();setInterval(render,1500)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
