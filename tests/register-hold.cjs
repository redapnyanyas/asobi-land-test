/* Run with Playwright against a static server at localhost:8000. */
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 for(const [width,height] of [[393,852],[1194,834]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin);
  const el=s=>p.locator(s),tap=s=>el(s).tap();
  const device=await c.newCDPSession(p);
  const on=()=>el('#app').getAttribute('data-screen');
  const enter=async kind=>{
   if(kind==='gallery')await tap('#start');
   else if(kind==='colorGallery')await tap('#openColor');
   else{await tap('#openTrace');await tap('[data-trace-level="5"]');}
   assert.equal(await on(),kind);
  };
  const start=async()=>{
   const r=await el('#lock').boundingBox();assert.ok(r);
   const point={x:r.x+r.width/2,y:r.y+r.height/2};
   await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   return point;
  };
  const stop=()=>device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  for(const [g,dest,ms] of [['gallery','parent',1000],['colorGallery','colorParent',1000],['traceGallery','traceParent',3000]]){
   await enter(g);
   assert.match(await el('#lock').getAttribute('aria-label'),new RegExp(ms/1000+'秒'));
   assert.match(await el(g==='traceGallery'?'#traceGalleryHelp':'#'+g+' .helper').textContent(),new RegExp(ms/1000+'びょう'));
   // Releasing early or leaving the target must never open registration.
   await start();await p.waitForTimeout(100);await stop();await p.waitForTimeout(ms===1000?1020:320);
   assert.equal(await on(),g);
   if(ms===1000){
    const point=await start();
    await device.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x-28,y:point.y}]});
    await p.waitForTimeout(1050);await stop();assert.equal(await on(),g);
   }
   await start();await p.waitForTimeout(ms===1000?700:1250);assert.equal(await on(),g);
   assert.equal(await el('#lock').evaluate(e=>e.style.getPropertyValue('--hold-time')),ms+'ms');
   await el('#app[data-screen="'+dest+'"]').waitFor({state:'attached',timeout:4000});await stop();
   await el('#back').click();
   if(g==='traceGallery'){await el('#back').click();assert.equal(await on(),'traceMenu');}
   await el('#back').click();assert.equal(await on(),'home');
  }
  // Timers must not leak to the next screen.
  await enter('gallery');await el('#lock').focus();await p.keyboard.down('Enter');
  await p.waitForTimeout(250);await p.evaluate(()=>goBack());
  await p.waitForTimeout(850);await p.keyboard.up('Enter');assert.equal(await on(),'home');
  assert.deepEqual(errors,[]);await c.close();console.log('PASS',width,height,'puzzle/color 1s, trace 3s, canceled tap/move/navigation');
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
