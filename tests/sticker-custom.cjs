'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,offline,capacity] of [[320,568,false,8],[393,852,true,8],[568,320,false,8],[852,393,false,8],[750,800,false,12],[900,680,false,15],[834,1194,false,24],[1194,834,false,24]]){
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
   const p=await c.newPage();p.setDefaultTimeout(6500);
   const touch=await c.newCDPSession(p);
   await p.goto(origin);
   await p.evaluate(async()=>{
    const el=document.createElement('canvas');el.width=64;el.height=64;
    const ctx=el.getContext('2d');ctx.fillStyle='#ff8277';ctx.fillRect(8,8,48,48);
    const value=el.toDataURL(), keys=['あお','あか','あき','あひる','あめ','あり','あじ','あし','あかり','あさ','あおば','あおむし','あさごはん','あたま','かさ','ぱんだ','bus'];
    for(const letter of 'かきくけこさしすせそたちつてと')keys.push('あ'+letter+letter+'しーる');
    await new Promise((ok,no)=>{
     const rq=indexedDB.open('asobi-custom-word-cards',1);
     rq.onupgradeneeded=()=>rq.result.createObjectStore('cards',{keyPath:'key'});
     rq.onsuccess=()=>{
      const db=rq.result,t=db.transaction('cards','readwrite'),s=t.objectStore('cards');
      for(const key of keys)s.put({key,name:key==='かさ'?'カサ':key,value});
      s.put({key:'かい',name:'かい',value:'data:image/svg+xml;base64,abcd'});
      s.put({key:'<test>',name:'<test>',value});
      t.oncomplete=()=>{db.close();ok();};t.onerror=()=>{db.close();no(t.error);};
     };rq.onerror=()=>no(rq.error);
    });
   });
   if(offline){
    await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:18000});
    await c.setOffline(true);await p.reload();
   }
   await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');
   await p.tap('#freeMode');await p.locator('#tray button').first().tap();await p.tap('#album');
   const tray=p.locator('#tray button'),n=()=>p.locator('.placed-sticker').count();
   const fixed=async()=>{
    const bad=await p.evaluate(()=>[...document.querySelectorAll('#freePlay button,#freePlay select')].filter(e=>e.checkVisibility({visibilityProperty:true})).flatMap(e=>{
     const r=e.getBoundingClientRect();return r.bottom>innerHeight||r.right>innerWidth||r.left<0||r.top<0||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))?[e.id||e.textContent]:[];
    }));
    assert.deepEqual(bad,[],JSON.stringify({width,height,bad}));
    assert.equal(await p.evaluate(()=>scrollY),0);
    const box=await p.locator('#album').boundingBox();
    assert.ok(box.height>=105,JSON.stringify({width,height,box}));
    if(capacity>=12&&await tray.count()>=capacity){
     const tiles=await tray.evaluateAll(list=>list.map(e=>e.getBoundingClientRect().width));
     assert.ok(tiles.every(w=>w>=44),JSON.stringify({width,height,tiles}));
    }
   };
   const boardBefore=await p.locator('#album').boundingBox();
   await p.tap('#customToggle');await p.waitForFunction(n=>document.querySelectorAll('#tray button').length===n,capacity);
   const boardAfter=await p.locator('#album').boundingBox();assert.ok(Math.abs(boardBefore.width-boardAfter.width)<1,'the custom and basic shelves must not resize the board horizontally');
   assert.equal(await n(),1);await fixed();const pages=Math.ceil(29/capacity);assert.equal(await p.locator('#shelfCount').innerText(),'1 / '+pages);
   await p.tap('#shelfNext');await p.waitForFunction(n=>document.querySelectorAll('#tray button').length===n,Math.min(capacity,29-capacity));
   assert.equal(await p.locator('#shelfCount').innerText(),'2 / '+pages);await fixed();
   await tray.first().locator('img').evaluate(e=>e.decode());
   await tray.first().tap();await p.tap('#album');assert.equal(await n(),2);
   if(capacity===24){
    const selected=await tray.first().getAttribute('aria-label');
    await p.setViewportSize({width:393,height:852});
    await p.waitForFunction(name=>document.querySelectorAll('#tray button').length===5&&document.querySelector('#tray [aria-pressed="true"]')?.getAttribute('aria-label')===name,selected);
    assert.equal(await tray.count(),5);assert.equal(await n(),2);await fixed();
    await p.setViewportSize({width,height});
    await p.waitForFunction(name=>document.querySelectorAll('#tray button').length===5&&document.querySelector('#tray [aria-pressed="true"]')?.getAttribute('aria-label')===name,selected);
    assert.equal(await tray.count(),5);assert.equal(await n(),2);
   }
   await p.tap('[data-custom-group="か"]');await p.waitForFunction(()=>document.querySelector('#tray button')?.getAttribute('aria-label')==='カサ');
   assert.equal(await tray.count(),1,'unsafe saved image excluded');assert.equal(await n(),2);
   const src=await tray.first().boundingBox();const target=await p.locator('#album').boundingBox();
   const from={x:src.x+src.width/2,y:src.y+src.height/2},to={x:target.x+target.width/2,y:target.y+target.height/2};
   const send=(type,pt)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
   await send('touchStart',from);
   for(let i=1;i<=7;i++)await send('touchMove',{x:from.x+(to.x-from.x)*i/7,y:from.y+(to.y-from.y)*i/7});
   await send('touchEnd');assert.equal(await n(),3);
   await p.tap('#customToggle');assert.equal(await n(),3);assert.equal(await tray.first().getAttribute('aria-label'),'おにぎり');
   await p.tap('#customToggle');assert.equal(await tray.first().getAttribute('aria-label'),'カサ');
   await p.tap('#stickerHelp');await p.tap('#practice');
   assert.equal(await n(),0);assert.ok(!await p.locator('#customToggle').isVisible());
   await p.tap('#practiceExit');assert.equal(await n(),3);assert.equal(await tray.first().getAttribute('aria-label'),'カサ');await fixed();
   await p.tap('[data-custom-group="ABC"]');await p.waitForFunction(()=>document.querySelector('#tray button')?.getAttribute('aria-label')==='bus');
   const keys=await p.evaluate(()=>new Promise((ok,no)=>{
    const r=indexedDB.open('asobi-custom-word-cards');r.onsuccess=()=>{
     const db=r.result,q=db.transaction('cards','readonly').objectStore('cards').getAllKeys();
     q.onsuccess=()=>{db.close();ok(q.result);};q.onerror=()=>no(q.error);
    };r.onerror=()=>no(r.error);
   }));
   assert.equal(keys.length,34,'stickers do not alter the user database');
   console.log('PASS custom data, categories, pages, placement, restore and unchanged DB',width,height,offline?'offline':'online');await c.close();
  }
  const p=await b.newPage({viewport:{width:393,height:852},serviceWorkers:'block'});await p.goto(new URL('stickers.html',origin).href);
  await p.click('#freeMode');await p.click('#customToggle');
  await p.waitForFunction(()=>document.querySelector('#freeStatus').textContent.includes('ないよ'));
  assert.equal(await p.locator('#tray button').count(),0);
  await p.click('#customToggle');assert.equal(await p.locator('#tray button').count(),7);
  console.log('PASS no custom registration empty state without creating database');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
