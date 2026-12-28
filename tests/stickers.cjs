'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const newyear=new Set(['かがみもち','おせちりょうり','かどまつ','だるま']);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 for(const [width,height] of [[320,568],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const page=await ctx.newPage(),touch=await ctx.newCDPSession(page),errors=[];
  page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(e.message));
  const loc=s=>page.locator(s),placed=async()=>{
   if(await loc('#gardenPlaced').isVisible()){
    const scene=await loc('#album').getAttribute('data-scene');
    return loc('#gardenPlaced [data-garden-region="'+scene+'"] .placed-sticker').count();
   }
   return loc('#placed .placed-sticker').count();
  };
  const center=async el=>{const r=await el.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2}};
  const send=(type,p)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
  const drag=async(from,to,end='touchEnd')=>{
   const a=await center(from);await send('touchStart',a);
   for(let f=1;f<=7;f++)await send('touchMove',{x:a.x+(to.x-a.x)*f/7,y:a.y+(to.y-a.y)*f/7});
   await send(end);
  };
  const fixed=async()=>{
   const result=await page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const controls=[...document.querySelectorAll('header a,header button,main button')].filter(e=>e.checkVisibility({visibilityProperty:true}));
    const bad=controls.flatMap(e=>{const r=e.getBoundingClientRect();return r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))?[[e.id||e.textContent,[r.x,r.y,r.width,r.height],document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id, document.activeElement?.id]]:[]});
    return {bad,y:scrollY,height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,viewport:[innerWidth,innerHeight]};
   });
   assert.deepEqual(result.bad,[],JSON.stringify({width,height,result}));
   assert.equal(result.y,0);assert.ok(result.height<=result.viewport[1]&&result.width<=result.viewport[0],JSON.stringify(result));
  };
  await page.goto(origin);await page.tap('#openStickers');await page.waitForURL('**/stickers.html?*');
  await fixed();await page.tap('#freeMode');await fixed();
  await page.tap('#tray [data-sticker="0"]');await page.tap('#album');assert.equal(await placed(),1);
  const tableBox=await loc('#album').boundingBox();
  const wide=width>=750&&height>=600,panorama=wide||width/height>=1.5;
  assert.deepEqual(await loc('#stickerPages button').allTextContents(),[...(wide?['ぜんぶ']:[]),'ごはん','ぱん','デザート','のみもの']);
  await loc('#stickerPages button').getByText('ぱん',{exact:true}).tap();
  assert.equal(await loc('#tray button').count(),7);
  assert.match(await loc('#tray button').last().getAttribute('aria-label'),/ろーるぱん/);assert.equal(await placed(),1);await fixed();
  await loc('#stickerPages button').getByText('デザート').tap();
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/いちご/);assert.equal(await placed(),1);
  await loc('#stickerPages button').getByText('のみもの').tap();
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/ぎゅうにゅう/);assert.equal(await placed(),1);await fixed();
  assert.deepEqual(await loc('#album').boundingBox(),tableBox,'page change keeps the board fixed');
  await loc('#stickerPages button').getByText('ごはん').tap();
  await page.tap('#sceneAquarium');await fixed();
  assert.equal(await loc('#album').getAttribute('data-scene'),'aquarium');
  assert.equal(await loc('#album .scene:visible').count(),1);assert.equal(await loc('#album .aquarium').isVisible(),true);
  assert.equal(await loc('#tray button').count(),wide?11:6);assert.equal(await placed(),0);
  await loc('#tray img').first().evaluate(im=>im.decode());
  const album=loc('#album'),ab=await loc('#mapStage').boundingBox();
  await drag(loc('#tray button').first(),{x:ab.x+14,y:ab.y+14});
  assert.equal(await placed(),1,'one drag, one sticker');
  await drag(loc('#tray button').nth(1),{x:width/2,y:12});
  assert.equal(await placed(),1,'outside release changes nothing');
  await drag(loc('#tray button').nth(1),await center(album),'touchCancel');
  assert.equal(await placed(),1,'cancellation changes nothing');
  assert.equal(await loc('.drag-ghost').count(),0);
  await loc('#stickerPages button').last().tap();
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/たこ/);assert.equal(await placed(),1);
  await loc('#stickerPages button').getByText('その１',{exact:true}).tap();
  if(width===393){
   await page.setViewportSize({width:568,height:320});await fixed();
   const fits=await page.evaluate(()=>{const a=document.querySelector('#album').getBoundingClientRect(),s=document.querySelector('.placed-sticker').getBoundingClientRect();return s.left>=a.left&&s.top>=a.top&&s.right<=a.right&&s.bottom<=a.bottom;});assert.ok(fits);
   await page.setViewportSize({width,height});
  }
  await page.tap('#stickerHelp');await page.tap('#practice');await fixed();
  assert.equal(await placed(),0);await page.tap('#tray [data-sticker="1"]');await page.tap('#album');
  await page.tap('#practiceExit');assert.equal(await placed(),1);assert.equal(await album.getAttribute('data-scene'),'aquarium');
  await page.tap('#sceneZoo');await fixed();assert.equal(await placed(),0);
  await page.tap('#sceneTable');assert.equal(await placed(),1);
  await page.tap('#sceneAquarium');assert.equal(await placed(),1);
  await page.tap('#undo');assert.equal(await placed(),0);
  await page.tap('#sceneTown');await fixed();assert.equal(await album.getAttribute('data-scene'),'town');
  assert.equal(await loc('#album .town').isVisible(),true);
  assert.equal(await loc('#album .scene:visible').count(),1);
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/ぱとかー/);
  await drag(loc('#tray button').first(),await center(album));assert.equal(await placed(),1);
  await loc('#stickerPages button').getByText('こうじの くるま').tap();await fixed();
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/だんぷかー/);
  assert.equal(await placed(),1);
  await page.tap('#sceneTable');assert.equal(await placed(),1);
  await page.tap('#sceneTown');assert.equal(await placed(),1);
  assert.match(await loc('#tray button').first().getAttribute('aria-label'),/だんぷかー/);
  await page.tap('#sceneGarden');await fixed();assert.equal(await album.getAttribute('data-scene'),'field');
  await page.tap('#tray [data-sticker="0"]');
  const gardenBounds=await loc('#mapStage').boundingBox();
  const gardenChoice=scene=>loc((wide?'#gardenShelf [data-garden-shelf':'#gardenNav [data-garden')+'="'+scene+'"]');
  await page.touchscreen.tap(gardenBounds.x+gardenBounds.width*(panorama?.25:.5),gardenBounds.y+gardenBounds.height*(panorama?.25:.5));
  assert.equal(await placed(),1);
  await gardenChoice('flowers').tap();await fixed();assert.equal(await placed(),0);
  assert.equal(await loc('#gardenMap').isVisible(),true);
  await page.tap('#tray [data-sticker="0"]');
  const flowerBounds=await loc('#mapStage').boundingBox();
  await page.touchscreen.tap(flowerBounds.x+flowerBounds.width*(panorama?.25:.5),flowerBounds.y+flowerBounds.height*(panorama?.75:.5));
  assert.equal(await placed(),1);
  await gardenChoice('orchard').tap();await fixed();assert.equal(await placed(),0);
  assert.equal(await loc('#gardenMap').isVisible(),true);
  const mapBox=await loc('#mapStage').boundingBox();
  await drag(loc('#tray button').first(),{x:mapBox.x+mapBox.width*(panorama?.75:.5),y:mapBox.y+mapBox.height*.5});
  assert.equal(await placed(),1);
  await page.tap('#sceneTown');await page.tap('#sceneGarden');
  assert.equal(await album.getAttribute('data-scene'),'orchard');assert.equal(await placed(),1);
  await gardenChoice('field').tap();assert.equal(await placed(),1);
  await page.locator('#freeModeBack').tap();await page.tap('#quizMode');await fixed();
  const hand=()=>loc('.quiz-card:not(.spent)'),target=k=>loc('.sort-target[data-category="'+k+'"]');
  assert.equal(await hand().count(),4);
  const firstName=await hand().last().innerText(),right=newyear.has(firstName.trim())?'newyear':'christmas';
  await drag(hand().last(),await center(target(right==='newyear'?'christmas':'newyear')));
  assert.equal(await hand().count(),4);assert.match(await loc('#quizStatus').innerText(),/おしい/);
  await drag(hand().last(),await center(target(right)));
  assert.equal(await hand().count(),3);assert.equal(await loc('.sorted .art').count(),1);
  await page.tap('#stickerHelp');await page.tap('#practiceQuiz');await fixed();assert.equal(await hand().count(),1);
  await hand().first().tap();await target('newyear').tap();assert.match(await loc('#quizStatus').innerText(),/ぜんぶ/);
  await page.tap('#practiceExit');assert.equal(await hand().count(),3);
  while(await hand().count()){
   const c=hand().last(),label=await c.innerText();await c.tap();await target(newyear.has(label.trim())?'newyear':'christmas').tap();
  }
  await fixed();assert.match(await loc('#quizStatus').innerText(),/ぜんぶ/);
  if(width===393){
   const seen=new Set();for(let i=0;i<12;i++){
    await page.tap('#restart');const names=(await hand().allTextContents()).map(x=>x.trim());
    assert.equal(names.length,4);assert.equal(new Set(names).size,4);assert.equal(names.filter(x=>newyear.has(x)).length,2);
    seen.add(names.sort().join('/'));
   }
   assert.ok(seen.size>1,'restart reselects questions, not just reorders');
  }
  await page.tap('#homeLink');await page.waitForURL('**/index.html');assert.deepEqual(errors,[]);
  await ctx.close();console.log('PASS fixed scene, tap/drop, 4-card sorting, practice and home',width,height);
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
