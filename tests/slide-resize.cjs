'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [w,h,newW,newH,hint] of [[1194,834,834,1194,true],[1194,834,852,393,true],[1194,834,834,1194,false],[393,852,852,393,false]]){
   const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const page=await c.newPage(),input=await c.newCDPSession(page);
   await page.goto(origin);
   await page.tap('#start');await page.tap('#tiles .tile');await page.tap('[data-mode="slide"][data-size="2"]');
   const moves=await page.evaluate(()=>{
    // Find a solvable position with the blank in the far-right column.
    for(let i=0;i<120;i++){
     startGame(current);
     if(slideEmpty===1){slideMove(2,true);if(slideFiveHint()?.remaining>1)break;}
    }
    if(slideEmpty!==2||!(slideFiveHint()?.remaining>1))throw Error('Missing setup');
    window.slideFrames=[];
    function observe(){
     const tile=$('cells').querySelector('.slide-moving');
     if(tile&&slideAnimating){
      const r=tile.getBoundingClientRect(),b=$('board').getBoundingClientRect();
      slideFrames.push({w:innerWidth,error:Math.max(0,b.left-r.left,b.top-r.top,r.right-b.right,r.bottom-b.bottom)});
     }
     requestAnimationFrame(observe);
    }
    requestAnimationFrame(observe);
    return slideMoves;
   });
   if(hint){
    await page.tap('#hint');
   }else{
    const s=await page.locator('.slide-cell[data-index="1"]').boundingBox();
    const from={x:s.x+s.width/2,y:s.y+s.height/2};
    await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
    await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+s.width*.45,y:from.y}]});
    await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
   await page.setViewportSize({width:newW,height:newH});
   await page.waitForFunction(m=>slideMoves===m+1&&!slideAnimating,moves);
   const result=await page.evaluate(next=>({blank:slideEmpty,frames:window.slideFrames.filter(f=>f.w===next)}),newW);
   assert.equal(result.blank,1);
   assert.ok(result.frames.length>0,'No animation frame captured after resizing');
   assert.ok(result.frames.every(f=>f.error<=1),JSON.stringify(result));
   console.log('PASS slide within one cell through resize',w,h,'→',newW,newH,hint?'hint':'swipe');
   await c.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
