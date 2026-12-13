'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,n] of [[320,568,2],[393,852,3],[393,852,5],[852,393,4],[834,1194,5],[1194,834,2]]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const page=await ctx.newPage(),input=await ctx.newCDPSession(page);
   await page.goto(origin);
   await page.tap('#start');await page.tap('#tiles .tile');await page.tap(`[data-mode="normal"][data-size="${n}"]`);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   await page.evaluate(()=>{
    window.puzzleReleases=[];
    document.addEventListener('pointerup',e=>window.puzzleReleases.push([e.clientX,e.clientY,e.isTrusted,e.pointerType]),true);
   });
   const piece=id=>page.locator(`#tray .piece[data-index="${id}"]`);
   const cell=id=>page.locator(`#cells .cell[data-index="${id}"]`);
   const send=(type,point)=>input.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
   const center=r=>({x:r.x+r.width/2,y:r.y+r.height/2});
   const touch=async(id,to)=>{
    const start=center(await piece(id).boundingBox());
    await send('touchStart',start);
    for(let i=1;i<=5;i++)await send('touchMove',{x:start.x+(to.x-start.x)*i/5,y:start.y+(to.y-start.y)*i/5});
   };
   const visiblePreview=()=>page.evaluate(()=>{
    const g=$('game').getBoundingClientRect(),r=$('dragPiece').getBoundingClientRect();
    return !drag||r.left>=g.left-.5&&r.top>=g.top-.5&&r.right<=g.right+.5&&r.bottom<=g.bottom+.5;
   });
   const unchanged=async id=>{
    assert.ok(!await page.locator('#dragPiece').isVisible());
    assert.equal(await piece(id).evaluate(e=>getComputedStyle(e).opacity),'1');
    assert.ok(!await page.evaluate(i=>placed.has(i),id));
   };
   const a=center(await cell(0).boundingBox()),b=center(await cell(n-1).boundingBox());
   for(const [id,to] of [[0,{x:-65,y:a.y}],[n-1,{x:width+65,y:b.y}],[0,{x:-80,y:-70}],[n-1,{x:width+70,y:height+70}],[0,{x:1,y:a.y}],[0,{x:a.x,y:3}]]){
    await touch(id,to);
    assert.ok(await visiblePreview(),`Preview overflowed: ${width}×${height} ${JSON.stringify(to)}`);
    await send('touchEnd');
    const release=await page.evaluate(()=>window.puzzleReleases.at(-1));
    assert.deepEqual(release,[to.x,to.y,true,'touch']);
    await unchanged(id);
   }
   await touch(0,a);await send('touchCancel');await unchanged(0);
   if(width===393&&n===3){
    await touch(0,a);
    await page.setViewportSize({width:852,height:393});
    await page.waitForFunction(()=>!drag&&document.querySelector('#game .play-layout').classList.contains('phone-puzzle')===false);
    await send('touchEnd');await unchanged(0);
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelector('#game .play-layout').classList.contains('phone-puzzle'));
   }
   const inside=await cell(0).boundingBox();
   await touch(0,{x:inside.x+inside.width*.72,y:inside.y+inside.height*.53});await send('touchEnd');
   assert.ok(await page.evaluate(()=>placed.has(0)),'An intentionally imperfect but valid drop should still work');
   assert.ok(!await page.locator('#dragPiece').isVisible());
   console.log('PASS bounded preview, outside/edge release, cancel and valid drop',width,height,n);
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
