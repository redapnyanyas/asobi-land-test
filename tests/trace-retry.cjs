// Run with a static preview as in trace-car.cjs.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[393,852],[852,393],[834,1194],[1194,834]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(5000);
   await page.goto(origin);
   await page.tap('#openTrace');await page.tap('[data-trace-level="1"]');
   await page.tap('#traceTiles button:first-child');
   const cdp=await ctx.newCDPSession(page);
   const touch=async(type,x,y)=>{
    const pt=await page.evaluate(([x,y])=>{
     const r=drawingRect(traceCanvas);
     return {x:r.left+r.size*x/600,y:r.top+r.size*y/600};
    },[x,y]);
    await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[pt]});
   };
   const start=(x,y)=>touch('Start',x,y),move=(x,y)=>touch('Move',x,y),end=()=>touch('End',0,0);
   const mark=()=>page.evaluate(()=>traceMark);
   const ink=(x,y)=>page.evaluate(([x,y])=>ix.getImageData(x,y,1,1).data[3],[x,y]);
   await page.evaluate(()=>{
    window.sweeps=0;
    const filter=audio.createBiquadFilter.bind(audio);
    audio.createBiquadFilter=()=>{sweeps++;return filter()};
   });
   const reverse=width>height,x=u=>reverse?600-u:u;
   await start(x(95),300);await move(x(205),300);await move(x(330),300);
   await move(x(330),475);await move(x(370),500);
   await page.waitForFunction(()=>document.querySelector('#traceStatus').textContent.includes('つづき'));
   await page.waitForFunction(()=>Math.abs(traceMark.y-300)<1);
   const saved=await mark();
   assert.ok(x(saved.x)>190&&x(saved.x)<=332);
   assert.ok(await ink(x(187),300));assert.equal(await ink(x(330),379),0);
   await move(x(434),496);await end();
   const parked=await mark();assert.ok(Math.hypot(parked.x-saved.x,parked.y-saved.y)<1);
   assert.equal(await page.evaluate(()=>sweeps),1);
   await start(saved.x,300);await move(x(420),300);await move(x(505),300);await end();
   await page.waitForFunction(()=>document.querySelector('#traceStatus').textContent.includes('できたね'));
   assert.ok(await ink(saved.x,300));
   await page.tap('#traceReset');
   await start(95,300);await move(220,300);await end();
   await start(220,300);await move(220,490);await end();
   await page.waitForFunction(()=>Math.abs(traceMark.y-300)<1);
   assert.ok(Math.abs((await mark()).x-220)<2);
   await page.click('#back');await page.locator('#traceGallery').waitFor();await page.click('#back');await page.click('[data-trace-level="6"]');
   await page.click('#traceTiles button:nth-child(2)');
   await start(300,92);await move(300,335);await move(490,335);await end();
   assert.ok(await ink(300,194));assert.equal(await ink(397,335),0);
   assert.equal(await page.locator('#traceCar').isVisible(),false);
   await start(300,300);await move(300,407);await move(300,508);await end();
   await page.waitForFunction(()=>document.querySelector('#traceStatus').textContent.includes('できたね'));
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'touch retry, car, sound, lift and digit');
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
