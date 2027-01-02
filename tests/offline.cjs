/* Exercise the real service worker callbacks without network access or a browser. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const scope='https://example.invalid/asobi-land-test/';
const abs=name=>new URL(name,scope).href;
const handlers={},removed=[],entries=new Set();
let failInstall=true,skipped=0,claimed=0,online=false;
const otherCaches=['asobi-v201-release','asobi-v201','another-project','asobi-v200-testimony'];
const runtime=vm.createContext({
 URL,Request,
 self:{registration:{scope},addEventListener:(k,fn)=>handlers[k]=fn,
  skipWaiting:async()=>{skipped++},clients:{claim:async()=>{claimed++}}},
 fetch:async()=>{if(!online)throw Error('offline');return {ok:true,live:true}},
 caches:{
  keys:async()=>[...otherCaches,'asobi-v199-test-previous',current],
  delete:async key=>{if(key===current)entries.clear();removed.push(key)},
  open:async key=>({addAll:async requests=>{
   assert.equal(key,current);
   assert.ok(requests.length<=16);
   if(failInstall&&entries.size)throw Error('incomplete');
   for(const r of requests){
    assert.ok(r.url.startsWith(scope));assert.equal(r.cache,'no-cache');
    assert.ok(!entries.has(r.url),'duplicate '+r.url);
    const rel=decodeURIComponent(new URL(r.url).pathname.slice(new URL(scope).pathname.length));
    assert.ok(fs.statSync(path.join(root,rel||'index.html')).isFile());
    entries.add(r.url);
   }
  }}),
  match:async(request,opts)=>{
   assert.equal(opts.cacheName,current);
   const url=request.url||request;
   return entries.has(url)?{url}:undefined;
  }
 }
});
vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),runtime);
const current=vm.runInContext('CACHE',runtime);
function lifecycle(type){
 let job;handlers[type]({waitUntil:promise=>job=promise});
 assert.ok(job);return job;
}
function request(name,mode='navigate',method='GET'){
 let job;handlers.fetch({request:{url:abs(name),mode,method},respondWith:promise=>job=promise});return job;
}
(async()=>{
 await assert.rejects(lifecycle('install'),/incomplete/);
 assert.equal(skipped,0);assert.deepEqual(removed,[current]);assert.equal(entries.size,0);removed.length=0;
 failInstall=false;await lifecycle('install');assert.equal(skipped,1);
 await lifecycle('activate');assert.equal(claimed,1);
 assert.deepEqual(removed,['asobi-v199-test-previous']);
 for(const name of ['','index.html','softcream.html','kakigori.html','katahame.html','stickers.html']){
  const result=await request(name+'?refresh=123');
  assert.equal(new URL(result.url).pathname,new URL(name,scope).pathname);
 }
 for(const name of ['softcream-adjust.html','softcream-adjust.html?flavor=caramel']){
  assert.equal((await request(name)).url,abs(name));
 }
 for(const name of ['soft-classic.webp','topping-birch-high.PNG','sleeve-print-0.png','sleeve-print-1.png','sleeve-print-2.png','sleeve-print-3.png','sleeve-print-4.png','sleeve-print-5.png','word-art/train.webp','puzzle-construction-cars.webp','stamp-rocket.png','soft-bg-bench.webp','soft-bg-pasture.webp','soft-bg-cafe.webp']){
  assert.equal((await request(name+'?test=2','cors')).url.split('?')[0],abs(name));
 }
 for(const name of ['../asobi-land/index.html','https://other.invalid/img.png','sw.js?status-check=12']){
  assert.equal(request(name),undefined);
 }
 assert.equal(request('index.html','navigate','POST'),undefined);
 for(const file of ['index.html','softcream.html']){
  const html=fs.readFileSync(path.join(root,file),'utf8');
  for(const [,src] of html.matchAll(/(?:href|src)="([\w.-]+\.(?:css|js)\?[^"]+)"/g)){
   assert.equal((await request(src,'cors'))?.url,abs(src),'version mismatch '+src);
  }
 }
 assert.equal(request('app.js?test=previous','cors'),undefined);
 online=true;assert.ok((await request('index.html')).live);
 const home=fs.readFileSync(path.join(root,'index.html'),'utf8');
 for(const name of ['sand','blocks','softcream','stickers','kakigori']){
  const dest=home.match(new RegExp('href="('+name+'[.]html[^"]*)"'))[1];
  assert.equal((await request(dest)).url,abs(dest));
 }
 assert.ok((await request('sand.html?v=new')).live);
 console.log('PASS',entries.size,'files, install failure, scoped cleanup, versioned offline navigation and fresh online HTML');
})().catch(err=>{console.error(err);process.exitCode=1});
