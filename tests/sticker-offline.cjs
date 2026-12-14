'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});
  await ctx.setOffline(true);await p.reload();
  await p.locator('#openStickers img').evaluate(el=>el.decode());
  await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');
  await p.tap('#freeMode');
  const board=p.locator('#album'),place=()=>board.tap({position:{x:100,y:90}});
  const tray=p.locator('#tray .sticker-choice');
  assert.equal(await tray.count(),8);
  await tray.first().tap();await place();
  assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  // The shared, versioned atlas also exists in the wholly offline install.
  await tray.first().locator('.art').evaluate(async el=>{
   const url=getComputedStyle(el).backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
   const im=new Image();im.src=url;await im.decode();if(im.naturalWidth<1024)throw Error('Atlas did not decode');
  });
  await p.tap('#stickerHelp');await p.tap('#practice');
  assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await tray.nth(1).tap();await place();assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#practiceExit');
  assert.match(await p.locator('#freeStatus').innerText(),/^おにぎり/);
  assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#sceneZoo');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await tray.first().tap();await place();assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#sceneTable');assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#undo');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await p.locator('#freePlay [data-menu]').tap();await p.tap('#quizMode');
  const target=k=>p.locator('.sort-target[data-category='+k+']');
  for(let n=0;n<4;n++){
   const name=await p.locator('#quizCard button').innerText();
   const right=['かがみもち','おせちりょうり'].includes(name.trim())?'newyear':'christmas';
   await p.locator('#quizCard img').evaluate(el=>el.decode());
   if(n===0){
    await target(right==='newyear'?'christmas':'newyear').tap();
    assert.match(await p.locator('#quizStatus').innerText(),/おしい/);
    assert.equal((await p.locator('#quizCard button').innerText()).trim(),name.trim());
   }
   await target(right).tap();
  }
  assert.match(await p.locator('#quizStatus').innerText(),/ぜんぶ/);
  await p.tap('#restart');assert.equal(await p.locator('#quizCard button').count(),1);
  await p.tap('#stickerHelp');await p.tap('#practiceQuiz');
  await target('newyear').tap();assert.match(await p.locator('#quizStatus').innerText(),/ぜんぶ/);
  await p.tap('#practiceExit');assert.equal(await p.locator('#quizCard button').count(),1);
  await p.tap('#homeLink');await p.waitForURL('**/index.html');
  assert.equal(await p.locator('.home-tile').count(),8);assert.deepEqual(errors,[]);
  console.log('PASS installed PWA completely offline: home, two albums, quizzes, practice restoring and return');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
