'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const names=['あお','あいうえおか','あいうえおかき','あおいしょうぼうしゃ','あさのまちにあるながいなまえ','あ'+'う'.repeat(59),'あ'+'え'.repeat(59),'あ'+'お'.repeat(59),'a'+'w'.repeat(59)];
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[375,667],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   p.setDefaultTimeout(8000);
   await p.goto(origin);await p.evaluate(async names=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
    const g=canvas.getContext('2d');g.fillStyle='#cb4733';g.fillRect(4,4,24,24);
    const value=canvas.toDataURL();
    await new Promise((resolve,reject)=>{
     const r=indexedDB.open('asobi-custom-word-cards',1);r.onupgradeneeded=()=>r.result.createObjectStore('cards',{keyPath:'key'});
     r.onsuccess=()=>{const db=r.result,t=db.transaction('cards','readwrite');for(const name of names)t.objectStore('cards').put({key:name,name,value});t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)};
     r.onerror=()=>reject(r.error);
    });
   },names);
   await p.tap('#openStickers');await p.tap('#freeMode');
   const verify=async()=>assert.deepEqual(await p.evaluate(()=>{
    const bad=[];const rect=e=>e.getBoundingClientRect();
    for(const label of document.querySelectorAll('#tray button span:last-child:not(.art)')){
     const tile=rect(label.parentElement),r=rect(label);
     const compact=document.querySelector('#tray').classList.contains('is-custom')&&label.textContent.length>=10;
     if(r.right>tile.right+.8||r.left<tile.left-.8||r.bottom>tile.bottom+.8||r.top<tile.top-.8||(!compact&&(label.scrollHeight>label.clientHeight+1||label.scrollWidth>label.clientWidth+1)))bad.push(label.textContent);
    }
    const full=document.querySelector('#freeStatus.full-sticker-name');
    if(full&&(full.scrollHeight>full.clientHeight+1||full.scrollWidth>full.clientWidth+1))bad.push('full name clipped');
    for(const e of document.querySelectorAll('#freePlay button,#freePlay select')){
     if(!e.checkVisibility({visibilityProperty:true}))continue;
     const r=rect(e),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
     if(r.bottom>innerHeight+.5||r.right>innerWidth+.5||r.left<0||r.top<0||!e.contains(hit))bad.push(e.id||e.textContent);
    }
    if(scrollY||scrollX)bad.push('page scrolled');return bad;
   }),[],JSON.stringify({width,height}));
   await p.tap('#sceneAquarium');await p.locator('#stickerPages button').last().tap();await verify();
   await p.tap('#sceneTable');
   await p.tap('#customToggle');await p.waitForFunction(()=>document.querySelectorAll('#tray button').length===8);
   await verify();
   const box=()=>p.locator('#album').boundingBox();
   for(const name of names.slice(0,8)){
    const tile=p.locator('#tray button').filter({hasText:new RegExp('^'+name+'$')});
    assert.equal(await tile.getAttribute('title'),name);
    await tile.tap();
    assert.equal(await p.locator('#freeStatus').innerText(),name+'を はろう');
    await verify();assert.ok((await box()).height>=90,'full name must leave a playable board');
    await p.tap('#album');assert.equal(await p.locator('#placed .placed-sticker').count(),1);
    await p.tap('#undo');
   }
   await p.selectOption('#customGroup','ABC');await p.waitForFunction(()=>document.querySelectorAll('#tray button').length===1);await p.locator('#tray button').tap();await verify();
   if(process.env.SCREENSHOTS&&width===375)await p.screenshot({path:'/tmp/name253-mobile.png'});
   console.log('PASS standard, 6–60 char custom names, selected status and placing',width,height);await p.context().close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
