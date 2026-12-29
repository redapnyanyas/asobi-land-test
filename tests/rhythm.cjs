'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 p.setDefaultTimeout(4000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await p.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(t,...args){
   if(this.buffer.duration>15){
    window.clock=t-1;window.music=this.context;window.zero=t;window.lengthSec=this.buffer.duration;
    window.loud=this.buffer.getChannelData(0).some(x=>x>.1);
    Object.defineProperty(this.context,'currentTime',{configurable:true,get:()=>window.clock});
   }
   start.call(this,t,...args);
  };
  const now=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime').get;
  window.seek=t=>window.clock=window.zero+t;
  window.release=()=>{delete window.music.currentTime;window.clock=now.call(window.music)};
 });
 await p.goto((process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/')+'rhythm.html');
 for(const [w,h] of [[320,568],[568,320],[393,852],[852,393],[834,1194],[1194,834]]){
  await p.setViewportSize({width:w,height:h});
  const check=async selector=>assert.deepEqual(await p.locator(selector).evaluateAll(bs=>bs.filter(b=>{
   const r=b.getBoundingClientRect();
   return r.width<44||r.height<44||r.x<0||r.y<0||r.bottom>innerHeight||r.right>innerWidth||
    !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }).map(b=>b.outerHTML)),[]);
  await check('#menu button');
  await p.locator('#songs button').nth(w%2).tap();
  await p.tap('#start');await p.waitForFunction(()=>window.loud);
  await p.evaluate(()=>window.seek(0));
  await check('header button,#keys button');
  await p.tap('#keys button');await p.tap('#keys button');assert.equal(await p.innerText('#score'),'000100');
  await p.tap('#pause');await p.tap('#resume');await p.waitForSelector('#panel',{state:'hidden'});
  await p.evaluate(()=>window.seek(window.lengthSec+1));await p.waitForSelector('#retry');
  assert.match(await p.innerText('#stats'),/100 てん/);
  await p.evaluate(()=>window.release());await p.tap('#select');
  assert.match(await p.innerText('#best'),/100/);
 }
 for(let i=0;i<5;i++){
  await p.locator('#levels button').nth(i).tap();await p.tap('#start');
  await p.evaluate(()=>window.seek(0));await p.locator('#keys button').last().tap();
  await p.evaluate(()=>window.seek(.12));await p.tap('#keys button');
  assert.equal(await p.innerText('#score'),'000000');
  await p.evaluate(()=>window.release());await p.tap('#back');
 }
 assert.deepEqual(errors,[]);console.log('PASS two songs, five levels, six viewports, scoring, pause and personal best');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
