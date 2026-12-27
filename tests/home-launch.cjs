'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[834,1194],[1194,834],[393,852],[852,393]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   p.setDefaultTimeout(10000);
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://**/*',r=>r.abort());
   let release;
   const gate=new Promise(resolve=>release=resolve);
   await p.route('**/extras.js?*',async r=>{await gate;await r.continue()},{times:1});
   await p.goto(base,{waitUntil:'commit'});
   const tap=async selector=>{
    const r=await p.locator(selector).boundingBox();
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   };
   await p.waitForSelector('#openKana');
   await tap('#openKana');
   await p.waitForSelector('#launchStatus.busy');
   if(process.env.SCREENSHOTS)await p.screenshot({path:'/tmp/launch-'+width+'.png'});
   release();
   await p.waitForSelector('#kana');
   await p.tap('#back');
   assert.equal(await p.locator('#launchStatus').isVisible(),false);
   assert.equal(await p.locator('#openSand').innerText(),'ふしぎなすなば');
   assert.equal(await p.locator('#openSand img').evaluate(img=>getComputedStyle(img).opacity),'1');
   // The outgoing document is inaccessible to locators once navigation starts.
   let sawNotice=false;
   p.on('console',m=>{if(m.text()==='loading-visible')sawNotice=true});
   await p.evaluate(()=>{
    const node=document.querySelector('#launchStatus');
    new MutationObserver(()=>{if(node.getBoundingClientRect().width)console.log('loading-visible')})
     .observe(node,{attributes:true});
   });
   await p.route('**/sand.html?*',async r=>{
    await new Promise(resolve=>setTimeout(resolve,850));await r.continue();
   },{times:1});
   await tap('#openSand');
   await p.waitForURL('**/sand.html?v=333');
   assert.ok(sawNotice);
   await p.tap('[data-map=free]');await p.tap('#back');await p.tap('#picker a');
   await p.waitForSelector('#home');
   assert.equal(await p.locator('#launchStatus').isVisible(),false);
   assert.deepEqual(errors,[]);
   await p.close();
   console.log('PASS early tap, slow navigation, sand single tap and return',width,height);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
