'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:393,height:852}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   // Exercise the session request in browsers without a native iOS session.
   Object.defineProperty(navigator,'audioSession',{value:{type:'auto'}});
   const connect=AudioNode.prototype.connect;
   const start=OscillatorNode.prototype.start;
   window.ticks=[];
   OscillatorNode.prototype.start=function(t){
    window.ticks.push(t);
    return start.call(this,t);
   };
   AudioNode.prototype.connect=function(node,...rest){
    if(node===this.context.destination){
     const analyser=this.context.createAnalyser();
     analyser.fftSize=8192;
     connect.call(this,analyser);
     const data=new Float32Array(analyser.fftSize);
     const key=this instanceof AudioBufferSourceNode?'musicPeak':'tickPeak';
     const measure=()=>{
      analyser.getFloatTimeDomainData(data);
      if(data.some(x=>Math.abs(x)>.01))window[key]=true;
      else if(!window[key])requestAnimationFrame(measure);
     };
     requestAnimationFrame(measure);
    }
    return connect.call(this,node,...rest);
   };
  });
  await page.goto((process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/')+'rhythm.html');
  const session=()=>page.evaluate(()=>navigator.audioSession.type);
  for(const i of [0,1]){
   await page.locator('#songs button').nth(i).tap();
   await page.evaluate(()=>{window.ticks=[];window.tickPeak=window.musicPeak=false});
   await page.tap('#start');
   await page.waitForFunction(()=>window.tickPeak,null,{timeout:4000});
   assert.equal(await session(),'playback');
   const ticks=await page.evaluate(()=>window.ticks);
   assert.equal(ticks.length,4);
   assert.ok(Math.abs(ticks[1]-ticks[0]-60/(i?104:136))<.001);
   await page.waitForFunction(()=>window.musicPeak,null,{timeout:6000});
   await page.tap('#keys button');
   await page.waitForFunction(()=>window.ticks.length===6,null,{timeout:2500});
   await page.tap('#pause');assert.equal(await session(),'auto');
   await page.tap('#resume');await page.waitForSelector('#panel',{state:'hidden'});
   assert.equal(await session(),'playback');
   await page.tap('#back');assert.equal(await session(),'auto');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS count-in and music signal, tap and sweep, simulated session and restore');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
