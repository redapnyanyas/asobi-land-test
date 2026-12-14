'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:375,height:667},{width:834,height:1194}]){
   const p=await browser.newPage({viewport,hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const dialogs=[];p.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
   await p.goto(origin);await p.tap('#openColor');await p.locator('#colorTiles button').first().tap();
   const canvas=p.locator('#paintCanvas');
   await canvas.waitFor();
   await p.tap('[data-tool=pen]');await canvas.tap();
   const pixel=()=>p.evaluate(()=>[...px.getImageData(600,600,1,1).data]);
   const art=await pixel();assert.ok(art[3]>0);
   await p.tap('#paintClear');assert.deepEqual(dialogs,[]);assert.equal((await pixel())[3],0);
   await p.tap('#paintClear'); // Repeated clear on a blank canvas must not add an undo step.
   await p.tap('#paintUndo');assert.deepEqual(await pixel(),art);
   await p.tap('#paintRedo');assert.equal((await pixel())[3],0);
   await p.tap('#paintUndo');assert.deepEqual(await pixel(),art);
   await p.tap('#back');assert.match(dialogs[0],/ぬりえを おわる/);assert.equal(await canvas.isVisible(),true);
   await p.close();
  }
  console.log('PASS tap-clear without a dialog, repeat no-op, history recovery/redo and unchanged back confirmation on phone/tablet');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
