'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,offline] of [[320,568],[568,320],[393,852,true],[852,393],[834,1194],[1194,834]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
   p.setDefaultTimeout(8000);
   await p.goto(origin);
   if(offline){
    await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:35000});
    await ctx.setOffline(true);
    await p.reload();
   }
   const check=async selector=>assert.deepEqual(await p.locator(selector).evaluateAll(bs=>bs.filter(b=>{
    const r=b.getBoundingClientRect();
    return r.width<44||r.height<44||r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||
     b.scrollWidth>b.clientWidth+1||b.scrollHeight>b.clientHeight+1||!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }).map(b=>b.textContent)),[]);
   const tab=i=>p.locator('#dressTabs button').nth(i).tap();
   const choose=i=>p.locator('#dressChoices button').nth(i).tap();
   const layers=()=>p.locator('#dressStage use').evaluateAll(nodes=>nodes.map(u=>u.getAttribute('href').split('#')[1]));
   await p.tap('#openStickers');
   await p.waitForSelector('#dressMode');await check('.mode-grid button');
   assert.deepEqual(await p.locator('.mode-grid b').allTextContents(),['ぺたぺたひろば','きせかえひろば','くいずひろば','かくれんぼひろば']);
   await p.locator('.plaza-art img, img.plaza-art').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
   assert.ok(await p.locator('#freeMode img[src$="apple-tree.webp"]').count());
   await p.tap('#dressMode');await check('#dressPlay button');
   assert.deepEqual(await layers(),[]);
   for(let i=0;i<12;i++){
    if(i===4||i===8){await p.tap('#dressNext');await check('#dressPlay button')}
    await choose(i%4);
    await p.waitForFunction(()=>[...document.querySelectorAll('#dressStage use')].every(u=>u.getBBox().width>50));
    assert.deepEqual(await layers(),['hat','top','bottom','shoe','extra'].map(k=>k+i));
   }
   assert.ok(await p.isDisabled('#dressNext'));
   await p.tap('#dressPrev');await p.tap('#dressPrev');
   assert.ok(await p.isDisabled('#dressPrev'));
   for(let i=1;i<=5;i++){
    await tab(i);await check('#dressPlay button');
    for(let page=2;page<=3;page++){
     await p.tap('#dressNext');await check('#dressPlay button');
     await p.waitForFunction(()=>[...document.querySelectorAll('#dressChoices use')].every(n=>n.getBBox().width>0));
     assert.deepEqual(await p.locator('#dressChoices svg').evaluateAll(nodes=>nodes.filter(svg=>{
      const v=svg.viewBox.baseVal,b=svg.getBBox();
      return !b.width||!b.height||b.x<v.x||b.y<v.y||b.x+b.width>v.x+v.width||b.y+b.height>v.y+v.height;
     }).map(svg=>svg.parentNode.textContent)),[]);
    }
    await choose(3);assert.equal((await layers()).length,4);
    await p.tap('#dressUndo');assert.ok((await layers())[i-1].endsWith('11'));
    await p.tap('#dressPrev');await p.tap('#dressPrev');
    await choose(0);assert.equal((await layers())[i-1].at(-1),'0');
    await choose(0);assert.equal((await layers()).length,4);
    await p.tap('#dressUndo');assert.equal((await layers()).length,5);
   }
   await tab(0);await choose(1);await p.tap('#dressUndo');
   const original=await layers();assert.ok(original.every(x=>x.endsWith('0')));
   await p.setViewportSize({width:height,height:width});await check('#dressPlay button');
   assert.deepEqual(await layers(),original);
   await p.tap('#dressReset');assert.deepEqual(await layers(),[]);await p.tap('#dressUndo');
   await p.tap('#stickerHelp');await p.tap('#practice');await p.tap('#practiceExit');
   assert.ok(await p.locator('#dressPlay').isVisible());assert.deepEqual(await layers(),original);
   await p.tap('#freeModeBack');await p.tap('#dressMode');assert.deepEqual(await layers(),original);
   await p.tap('#freeModeBack');await p.tap('#hideMode');await p.waitForSelector('#back');
   await p.tap('#back');await p.waitForSelector('#dressMode');await p.tap('#dressMode');
   await p.tap('#homeLink');await p.waitForSelector('#openStickers');
   assert.deepEqual(errors,[]);await ctx.close();console.log('PASS dress-up',width,height,offline?'offline':'online');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
