'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ASOBI_URL||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
   const c=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width,height},serviceWorkers:'block'});
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   const wait=async(fn,arg)=>p.waitForFunction(fn,arg,{timeout:3000});
   const count=()=>p.locator('#placed .placed-sticker').count();
   if(process.env.ASOBI_TEST_HOME){
    await p.goto(base); await p.locator('a[href^="stickers.html"]').tap();
    await p.waitForURL('**/stickers.html*');
   }else await p.goto(new URL('stickers.html',base).href);
   assert.ok(await p.locator('#modeMenu').isVisible());
   assert.ok(!await p.locator('#helpDialog').isVisible());
   await p.tap('#freeMode');
   await p.tap('#album');
   assert.match(await p.locator('#freeStatus').textContent(),/さきに/);
   await p.tap('[data-sticker="0"]');
   await p.tap('#album');
   assert.equal(await count(),1);
   const r=await p.locator('#album').boundingBox();
   await p.tap('[data-sticker="1"]');
   await p.touchscreen.tap(r.x+6,r.y+6);
   await wait(()=>document.querySelectorAll('#placed .placed-sticker').length===2);
   const inside=()=>p.evaluate(()=>{
    const b=document.querySelector('#album').getBoundingClientRect();
    const p=[...document.querySelectorAll('.placed-sticker')].at(-1).getBoundingClientRect();
    return p.left>=b.left&&p.top>=b.top&&p.right<=b.right&&p.bottom<=b.bottom;
   });
   assert.ok(await inside());
   await p.setViewportSize({width:height,height:width});
   assert.ok(await inside());
   await p.setViewportSize({width,height});
   await p.tap('#undo');await wait(()=>document.querySelectorAll('#placed .placed-sticker').length===1);
   assert.equal(await count(),1);
   await p.tap('#sceneZoo');assert.equal(await count(),0);
   await p.tap('[data-sticker="2"]');await p.tap('#album');assert.equal(await count(),1);
   await p.tap('#sceneTable');assert.equal(await count(),1);
   await p.tap('#stickerHelp');assert.ok(await p.locator('#helpDialog').isVisible());await p.tap('#practice');
   assert.ok(await p.locator('#selectTip').isVisible());assert.equal(await count(),0);
   await p.tap('[data-sticker="1"]');assert.ok(await p.locator('#placeTip').isVisible());
   await p.tap('#album');assert.match(await p.locator('#freeStatus').textContent(),/はれたね/);
   await p.tap('#practiceExit');assert.equal(await count(),1);
   assert.equal(await p.locator('[data-sticker="1"]').getAttribute('aria-pressed'),'true');
   await p.tap('#clearScene');await p.tap('#cancelClear');assert.equal(await count(),1);
   await p.tap('#clearScene');await p.tap('#confirmClear');assert.equal(await count(),0);
   await p.tap('#freePlay [data-menu]');await p.tap('#quizMode');
   const right=async()=>/もち|おせち/.test(await p.locator('#quizCard').textContent())?'newyear':'christmas';
   const dst=cat=>'.sort-target[data-category="'+cat+'"]';
   const correct=await right(),wrong=correct==='newyear'?'christmas':'newyear';
   await p.tap(dst(wrong));assert.match(await p.locator('#quizStatus').textContent(),/おしい/);
   await p.tap(dst(correct));
   await wait(()=>document.querySelectorAll('.sorted .art').length===1);
   await p.tap('#stickerHelp');await p.tap('#practiceQuiz');
   assert.ok(await p.locator('#quizTip').isVisible());
   await p.tap(dst(await right()));
   assert.match(await p.locator('#quizStatus').textContent(),/ぜんぶ はれたね/);
   await p.tap('#practiceExit');assert.equal(await p.locator('.sorted .art').count(),1);
   for(let i=0;i<3;i++)await p.tap(dst(await right()));
   assert.match(await p.locator('#quizStatus').textContent(),/ぜんぶ はれたね/);
   await p.tap('#restart');assert.equal(await p.locator('.sorted .art').count(),0);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await p.tap('#homeLink');await p.waitForURL('**/index.html');
   assert.ok(await p.locator('#home').isVisible());
   assert.deepEqual(errors,[]);
   await c.close();
   console.log('PASS stickers',width,height);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
