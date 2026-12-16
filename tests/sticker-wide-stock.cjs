'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,limit] of [[393,852,8],[750,800,12],[900,680,15],[834,1194,24],[1194,834,24]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   p.setDefaultTimeout(6000);await p.goto(origin);await p.tap('#openStickers');
   assert.equal(await p.locator('header #homeLink').textContent(),'← あそびランド');
   for(const id of ['quizMode','freeMode']){
    await p.tap('#'+id);
    assert.equal(await p.locator('header #freeModeBack').textContent(),'← もどる');
    assert.equal(await p.locator('header #homeLink').textContent(),'トップ');
    assert.ok((await p.locator('#freeModeBack').boundingBox()).x<(await p.locator('#homeLink').boundingBox()).x);
    if(id==='quizMode'){await p.tap('#freeModeBack');assert.ok(await p.locator('#modeMenu').isVisible());}
   }
   const wide=limit>8,tiles=p.locator('#tray button'),full=p.locator('#stickerPages [data-wide-all]');
   const check=async()=>assert.deepEqual(await p.evaluate(()=>{
    const bad=[];for(const b of document.querySelectorAll('#freePlay button,#freePlay select')){
     if(!b.checkVisibility({visibilityProperty:true}))continue;
     const r=b.getBoundingClientRect();if(r.bottom>innerHeight+.5||r.right>innerWidth+.5||r.left<0||r.top<0||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push(b.textContent);
    }return bad;
   }),[],JSON.stringify({width,height}));
   assert.equal(await tiles.count(),wide?limit:7);assert.equal(await full.isVisible(),wide);await check();
   if(wide){
    assert.equal(await p.locator('#shelfPager').isVisible(),true);await p.tap('#shelfNext');
    assert.equal(await tiles.count(),Math.min(limit,26-limit));await check();await p.tap('#shelfPrev');assert.equal(await tiles.count(),limit);
   }
   await p.locator('#stickerPages button').getByText('ぱん',{exact:true}).tap();
   assert.equal(await tiles.count(),7);await check();
   if(wide){await full.tap();assert.equal(await tiles.count(),limit);}
   await p.tap('#sceneZoo');assert.equal(await tiles.count(),wide?Math.min(16,limit):8);await check();
   await p.tap('#sceneAquarium');assert.equal(await tiles.count(),wide?11:6);await check();
   await p.tap('#sceneGarden');assert.equal(await tiles.count(),wide?Math.min(26,limit):10);await check();
   if(wide){
    const map=await p.locator('#mapStage').boundingBox();
    await p.tap('[data-garden-shelf="orchard"]');assert.equal(await tiles.count(),5);
    assert.equal(await p.locator('#gardenMap').getAttribute('viewBox'),'0 0 1320 960');
    await p.locator('#gardenShelf [data-wide-all]').tap();
    assert.equal(await tiles.count(),Math.min(26,limit));
    assert.equal(await p.locator('#gardenMap').getAttribute('viewBox'),'0 0 1320 960');
    assert.ok(map.height>100);await check();
   }
   console.log('PASS standard sticker counts, paging, filters, and visible controls',width,height);await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
