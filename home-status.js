// The home screen can be visible while the game scripts are still arriving.
(()=>{
 const status=document.getElementById('launchStatus');
 let pending,notice,timeout;
 function reset(){
  clearTimeout(notice);clearTimeout(timeout);
  pending?.removeAttribute('aria-busy');pending=null;
  status.hidden=true;status.textContent='';
 }
 function failed(){
  reset();status.classList.remove('busy');status.textContent='もういちど おしてね';
  status.hidden=false;timeout=setTimeout(reset,3000);
 }
 function wait(tile){
  reset();pending=tile;tile.setAttribute('aria-busy','true');
  notice=setTimeout(()=>{
   status.classList.add('busy');status.textContent='よみこみちゅう…';status.hidden=false;
  },150);
  timeout=setTimeout(failed,15000);
 }
 document.addEventListener('click',e=>{
  const tile=e.target.closest?.('#home .home-tile');
  if(!tile||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(tile.matches('a[href]')){wait(tile);return}
  if(tile.onclick){reset();return}
  if(document.readyState==='loading')wait(tile);
  else failed();
 },true);
 document.addEventListener('DOMContentLoaded',()=>{
  const tile=pending;
  if(!tile||!tile.matches('button'))return;
  reset();
  if(document.hidden||!tile.getClientRects().length)return;
  if(tile.onclick)tile.click();else failed();
 },{once:true});
 window.addEventListener('pagehide',reset);
 window.addEventListener('pageshow',e=>{if(e.persisted)reset()});
})();
document.addEventListener('DOMContentLoaded',()=>{
 const credits=document.getElementById('soundCredits');
 document.getElementById('creditsOpen')?.addEventListener('click',()=>credits.showModal());
 const git=document.getElementById('siteUpdated'),pages=document.getElementById('pagesUpdated');
 const installed=document.getElementById('installed');
 const workerPath=installed?'lab/sw.js':'sw.js';
 const api='https://api.github.com/repos/redapnyanyas/asobi-land-test';
 const fmt=iso=>new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(iso));
 const version=s=>s.match(/const CACHE\s*=\s*['"]([^'"]+)['"]/)?.[1];
 async function fresh(url){const ac=new AbortController();const timer=setTimeout(()=>ac.abort(),8000);try{const r=await fetch(url,{cache:'no-store',signal:ac.signal});if(!r.ok)throw Error('HTTP '+r.status);return {body:await r.text(),modified:r.headers.get('Last-Modified')};}finally{clearTimeout(timer);}}
 let busy=false,lastCheck=0,lastGitCheck=0,gitVersion=null;
 async function showInstalled(){
  if(!installed||!('caches' in window))return;
  try{
   const keys=(await caches.keys()).filter(key=>/^asobi-lab-v\d+$/.test(key));
   for(const cacheName of keys.reverse()){
    const record=await caches.match(new URL('installed',location.href),{cacheName});
    if(!record)continue;
    const stamp=Number(await record.text());
    if(Number.isFinite(new Date(stamp).getTime()))installed.textContent='端末取得：'+fmt(stamp);
    break;
   }
  }catch{}
 }
 if(installed){
  showInstalled();
  navigator.serviceWorker?.addEventListener('controllerchange',()=>{showInstalled();lastCheck=0;check()});
 }
 async function checkGit(){
  if(Date.now()-lastGitCheck<300000)return;lastGitCheck=Date.now();gitVersion=null;
  try{const result=await fresh(api+'/contents/'+workerPath+'?ref=main');gitVersion=version(atob(JSON.parse(result.body).content.replace(/\s/g,'')));}catch{}
  try{const d=JSON.parse((await fresh(api+'/commits/main')).body);const iso=d.commit?.committer?.date||d.commit?.author?.date;if(!Number.isFinite(Date.parse(iso)))throw Error('date');git.textContent='Git更新：'+fmt(iso);}catch{git.textContent='Git更新：取得不可（外部API）';}
 }
 async function check(){
  if(busy||Date.now()-lastCheck<55000)return;busy=true;lastCheck=Date.now();
  const gitTask=checkGit();
  try{
   const u=new URL('sw.js',location.href);u.searchParams.set('status-check',Date.now());
   const live=await fresh(u);const deployed=version(live.body);if(!deployed)throw Error('version');
   const local=await caches.keys().catch(()=>[]);
   const active=local.includes(deployed)&&(!installed||!!await caches.match(new URL('installed',location.href),{cacheName:deployed}));
   const render=()=>{const stamp=Number.isFinite(Date.parse(live.modified))?'反映 '+fmt(live.modified)+'／':'';const state=gitVersion&&gitVersion!==deployed?'更新待ち':active?'完了 ✓': '公開済み・端末更新待ち';pages.textContent='ページ反映：'+state+'（'+stamp+'確認 '+fmt(Date.now())+(gitVersion?'':'／Git未確認')+'）';};
   render();await gitTask;render();
  }catch{pages.textContent='ページ反映：通信できず（確認 '+fmt(Date.now())+'）';}
  finally{busy=false;}
 }
 check();
 function checkHome(){if(!document.hidden&&!document.getElementById('home').classList.contains('hidden'))check()}
 setInterval(checkHome,60000);
 document.addEventListener('visibilitychange',checkHome);
},{once:true});
