const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const viewport of [{width:1180,height:820},{width:834,height:1194},{width:852,height:393},
                         {width:393,height:696},{width:390,height:844},{width:320,height:480}]){
   const phone=viewport.width<=600&&viewport.width<viewport.height;
   const page=await browser.newPage({viewport,hasTouch:true,isMobile:true});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const el=s=>page.locator(s),tap=s=>el(s).tap(),visible=s=>el(s).isVisible();
   const canvas=el('#paintCanvas'),alpha=()=>page.evaluate(()=>px.getImageData(600,600,1,1).data[3]);
   await page.goto('http://localhost:8000/');
   await page.waitForFunction(()=>exdb!==null);
   await tap('#openColor');
   await el('#colorTiles button').first().tap();
   await canvas.waitFor();
   const orig=await canvas.boundingBox();
   assert.equal(await visible('header #paintSave'),phone);
   assert.equal(await visible('#palette'),!phone);
   if(phone){
    assert.ok(Math.abs(orig.width-orig.height)<1);
    if(viewport.height>=600)assert.ok(orig.width>=viewport.width-10);
    await tap('#paintColors');
    assert.equal(await el('#palette button').count(),24);
    await el('#palette button').nth(12).tap();
    assert.equal(await visible('#palette'),false);
    assert.equal(await el('#paintColorName').textContent(),'あお');
    await tap('#paintColors');
    await tap('#colorPicker .paint-close');
    assert.equal(await alpha(),0);
   }
   await tap('[data-tool=stamp]');
   assert.equal(await el('#stampChoices button').count(),viewport.width>=701&&viewport.width>viewport.height&&viewport.height>=600?21:12);
   if(phone){
    assert.deepEqual(await canvas.boundingBox(),orig);
    await tap('#stampNext');
    await tap('#stampPrev');
   }
   await el('#stampChoices button').nth(1).tap();
   if(phone){
    assert.equal(await visible('#stampChoices'),false);
    assert.deepEqual(await canvas.boundingBox(),orig);
   }
   await canvas.tap();
   assert.ok(await alpha()>0);
   await tap('#paintUndo');assert.equal(await alpha(),0);
   await tap('#paintRedo');assert.ok(await alpha()>0);
   if(phone)await tap('#paintStamps');
   await tap('#stampCustom');
   await page.waitForFunction(()=>builtinStampImages.size===9);
   assert.equal(await el('#stampChoices button').count(),9);
   assert.equal(await visible('#palette'),false);
   if(phone){
    await el('#stampChoices button').nth(1).tap();
    assert.equal(await visible('#paintColors'),false);
    await tap('#paintStamps');
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    await el('.paint-bottom-actions #paintSave').waitFor();
    assert.ok(await alpha()>0);
    await page.setViewportSize(viewport);
    await el('header #paintSave').waitFor();
    assert.equal(await visible('#stampChoices'),false);
    assert.deepEqual(await canvas.boundingBox(),orig);
   }
   await page.evaluate(()=>show('colorParent'));
   page.on('dialog',d=>d.accept());
   await el('#stampFile').setInputFiles({name:'bad.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
   await page.waitForTimeout(100);
   assert.equal(await page.evaluate(()=>stampItems.length),0);
   await el('#stampFile').setInputFiles({name:'stamp.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1XcAAAAASUVORK5CYII=','base64')});
   await page.waitForFunction(()=>stampImages.size===1);
   await page.evaluate(()=>show('coloring'));
   assert.equal(await el('#stampChoices button').count(),10);
   await tap('[data-tool=pen]');
   assert.equal(await visible('.stamp-sizes'),false);
   assert.equal(await visible('#stampChoices'),false);
   assert.equal(await visible('.brush-buttons'),true);
   assert.equal(await visible('#palette'),!phone);
   assert.deepEqual(errors,[]);console.log('OK',viewport);await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
