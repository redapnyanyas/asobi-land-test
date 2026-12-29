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
 assert.equal(await p.getAttribute('#styles button','aria-pressed'),'true');
 const seek=async t=>p.evaluate(v=>window.seek(v),t);
 const points=n=>p.waitForFunction(v=>Number(document.getElementById('score').textContent)===v,n);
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
  await p.tap('#keys button');await p.tap('#keys button');
  assert.equal(await p.innerText('#score'),'000000');
  await seek(.19);await points(300);
  await p.tap('#pause');await p.tap('#resume');await p.waitForSelector('#panel',{state:'hidden'});
  await p.evaluate(()=>window.seek(window.lengthSec+1));await p.waitForSelector('#retry');
  assert.match(await p.innerText('#stats'),/300 てん/);
  await p.evaluate(()=>window.release());await p.tap('#select');
  assert.match(await p.innerText('#best'),/300/);
 }
 // The third incoming lamp reaches the launcher. Cleared lights score
 // nothing. The next surviving light can still be intercepted on its beat.
 await p.tap('#songs button');await p.tap('#start');
 const period=4*60/136;
 await seek(-.8);await p.tap('#keys button');await seek(-.3);await points(100);
 await seek(period);await p.tap('#keys button');await seek(period+.2);await points(400);
 assert.match(await p.innerText('#combo'),/2/);
 await seek(period*2+2);await p.waitForFunction(()=>!document.getElementById('combo').textContent);
 assert.equal(await p.innerText('#score'),'000400');
 await seek(period*5);await p.locator('#keys button').nth(1).tap();await seek(period*5+.2);await points(700);
 await p.tap('#back');await p.evaluate(()=>window.release());
 await p.locator('#styles button').last().tap();
 assert.match(await p.innerText('#best'),/　0/);
 await p.tap('#start');await seek(0);await p.tap('#keys button');await points(100);
 await p.tap('#back');await p.evaluate(()=>window.release());
 await p.tap('#styles button');
 for(let i=0;i<5;i++){
  await p.locator('#levels button').nth(i).tap();await p.tap('#start');
  await p.evaluate(()=>window.seek(0));await p.locator('#keys button').last().tap();
  await seek(.2);
  assert.equal(await p.innerText('#score'),'000000');
  await p.tap('#keys button');await seek(.4);await points(i===0?300:100);
  await p.tap('#back');await p.evaluate(()=>window.release());
 }
 assert.deepEqual(errors,[]);console.log('PASS two songs, five levels, six viewports, scoring, pause and personal best');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
