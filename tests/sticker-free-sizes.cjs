'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[375,667],[852,393],[834,1194],[1194,834]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   page.setDefaultTimeout(7000);
   await page.goto(origin);await page.tap('#openStickers');await page.waitForURL('**/stickers.html?*');await page.tap('#freeMode');
   const pick=n=>page.locator('#tray').getByRole('button',{name:n,exact:true});
   const rect=async el=>{const box=await el.boundingBox();assert.ok(box);return box;};
   const album=page.locator('#album'),stamps=page.locator('#placed .placed-sticker');
   await page.locator('#stickerPages button').filter({hasText:'デザート'}).tap();
   const berry=pick('いちご'),parfait=pick('ぱふぇ');
   const berryArt=await rect(berry.locator('.art')),parfaitArt=await rect(parfait.locator('.art'));
   assert.ok(Math.abs(berryArt.width-parfaitArt.width)<.1);
   assert.ok(Math.abs((await rect(berry)).width-(await rect(parfait)).width)<.1);
   const r=await rect(album);
   const framing=el=>el.evaluate(n=>{const c=getComputedStyle(n);return [c.borderColor,c.boxShadow,c.outlineStyle]});
   const cardFrame=await framing(berry),paperFrame=await framing(album);
   assert.equal(await page.locator('#homeLink').innerText(),'← あそびランド');
   await berry.tap();assert.deepEqual(await framing(berry),cardFrame);assert.deepEqual(await framing(album),paperFrame);await page.touchscreen.tap(r.x+r.width*.31,r.y+r.height*.51);
   await page.tap('#flipSticker');
   const dest={x:r.x+r.width*.69,y:r.y+r.height*.52},src=await rect(parfait),touch=await page.context().newCDPSession(page);
   const send=(type,p)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
   await send('touchStart',{x:src.x+src.width/2,y:src.y+src.height/2});
   await send('touchMove',dest);
   const ghost=await rect(page.locator('.drag-ghost'));
   assert.deepEqual(await framing(album),paperFrame,'the drop area does not highlight while dragging');
   await send('touchEnd');
   assert.equal(await stamps.count(),2);
   const small=await rect(stamps.nth(0)),large=await rect(stamps.nth(1));
   assert.ok(large.width>small.width*1.6,JSON.stringify({width,height,small,large}));
   assert.ok(Math.abs(ghost.width-large.width)<=1,JSON.stringify({ghost,large}));
   const state=()=>stamps.evaluateAll(items=>items.map(el=>[
    el.style.getPropertyValue('--x'),el.style.getPropertyValue('--y'),
    el.style.getPropertyValue('--sticker-scale'),el.querySelector('.art').classList.contains('flipped')
   ]));
   const before=await state();assert.deepEqual(before.map(el=>el[3]),[false,true]);
   await page.tap('#clearScene');
   assert.equal(await stamps.count(),0);
   assert.equal(await page.locator('dialog[open]').count(),0);
   await page.tap('#sceneZoo');
   assert.equal(await page.locator('#undo').isDisabled(),true);
   await page.tap('#sceneTable');
   assert.match(await page.locator('#undo').innerText(),/ぜんぶ/);
   await page.tap('#undo');assert.deepEqual(await state(),before);
   await page.tap('#undo');assert.deepEqual(await state(),before.slice(0,1));
   await page.close();
  }
  console.log('PASS free-mode sticker sizes, same tray artwork scale, touch drag preview, and one-tap clear');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
