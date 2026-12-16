'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await b.newPage({viewport:{width:834,height:1194},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  p.setDefaultTimeout(6500);
  await p.goto(origin);await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');
  await p.tap('#freeMode');await p.tap('#sceneGarden');
  const map=p.locator('#gardenMap'),board=p.locator('#album');
  await p.waitForFunction(()=>document.querySelector('#gardenMap').getAttribute('viewBox')==='0 0 1320 960');
  const loc=n=>p.locator('#gardenPlaced [data-garden-region="'+n+'"] .placed-sticker');
  const tap=async(x,y)=>{const r=await p.locator('#mapStage').boundingBox();await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);};
  const pick=(scene,wide=true)=>p.tap('[data-garden'+(wide?'-shelf':'')+'="'+scene+'"]');
  assert.equal(await p.locator('#gardenNav').isVisible(),false);
  assert.equal(await p.locator('#gardenShelf').isVisible(),true);
  const overview=await p.locator('#mapStage').boundingBox();
  assert.ok(overview.width>800&&overview.height>580,'the full garden should fill the tablet without distortion');
  const xy=el=>el.evaluate(e=>[e.style.getPropertyValue('--x'),e.style.getPropertyValue('--y')]);
  await p.tap('#tray button');await tap(.25,.22);
  assert.equal(await loc('field').count(),1);
  const field=await xy(loc('field'));
  await pick('flowers');assert.deepEqual(await p.locator('#mapStage').boundingBox(),overview);assert.equal(await map.getAttribute('viewBox'),'0 0 1320 960');await p.tap('#tray button');await tap(.23,.75);
  assert.equal(await loc('flowers').count(),1);
  const flowers=await xy(loc('flowers'));
  await pick('orchard');await p.tap('#tray button');await tap(.77,.37);
  assert.equal(await loc('orchard').count(),1);const orchard=await xy(loc('orchard'));
  for(const [vw,vh] of [[393,852],[852,393],[1194,834],[834,1194]]){
   await p.setViewportSize({width:vw,height:vh});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const wide=vw>=750&&vh>=600,panorama=wide||vw/vh>=1.5;
   assert.equal(await p.locator('#gardenNav').isVisible(),!wide);
   assert.equal(await p.locator('#gardenShelf').isVisible(),wide);
   for(const [scene,box,exact] of [['field','0 0 600 480',field],['flowers','0 480 600 480',flowers],['orchard','600 0 720 960',orchard]]){
    await pick(scene,wide);
    assert.equal(await map.getAttribute('viewBox'),panorama?'0 0 1320 960':box);
    assert.deepEqual(await xy(panorama?loc(scene):p.locator('#placed .placed-sticker')),exact);
    const scale=await map.evaluate(m=>{const t=m.getScreenCTM();return [t.a,t.d];});
    assert.ok(Math.abs(scale[0]-scale[1])<.0001,JSON.stringify({scene,vw,vh,scale}));
    assert.equal(await p.evaluate(()=>scrollY),0);
   }
  }
  await pick('field');if(await p.locator('#tray button').first().getAttribute('aria-pressed')!=='true')await p.tap('#tray button');await tap(.76,.68);
  // A sticker can cross the area boundary in free play; undo edits the area it landed in.
  assert.equal(await board.getAttribute('data-scene'),'orchard');assert.equal(await loc('orchard').count(),2);
  await p.tap('#undo');assert.equal(await loc('orchard').count(),1);assert.deepEqual(await xy(loc('orchard')),orchard);
  await p.tap('#stickerHelp');await p.tap('#practice');await p.tap('#practiceExit');
  assert.equal(await map.getAttribute('viewBox'),'0 0 1320 960');
  for(const [n,pos] of [['field',field],['flowers',flowers],['orchard',orchard]])assert.deepEqual(await xy(loc(n)),pos);
  await p.tap('#customToggle');
  assert.equal(await p.locator('#gardenNav').isVisible(),false);
  assert.equal(await p.locator('#gardenShelf').isVisible(),false);
  await p.tap('#customToggle');assert.equal(await p.locator('#gardenShelf').isVisible(),true);
  if(process.env.SCREENSHOTS)await p.screenshot({path:'/tmp/garden254-tablet.png'});
  console.log('PASS one shared SVG, three mobile crops, tablet portrait/landscape, relative positions, cross-area placement, undo and practice restore');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
