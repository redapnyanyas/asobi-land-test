'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.ASOBI_URL||'http://localhost:8000/';
const baseline=process.env.ASOBI_BEFORE;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[375,667],[393,852],[430,932],[852,393],[834,1194],[1194,834]]){
   const portrait=width<height&&width<700;
   const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const touch=await context.newCDPSession(page);
   const ready=async(url)=>{
    await page.goto(url);
    await page.tap('#start');
    await page.tap('#tiles .tile');
   };
   const start=async(mode,size)=>{
    await page.tap(`#difficulty [data-mode="${mode}"][data-size="${size}"]`);
    await page.waitForFunction(()=>document.querySelector('#referenceImg').naturalWidth>0);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   const metrics=()=>page.evaluate(()=>{
    const rect=e=>{const {x,y,width:w,height:h,right,bottom}=e.getBoundingClientRect();return {x,y,w,h,right,bottom}};
    const selector=s=>document.querySelector(s);
    const visible=e=>{const r=rect(e);return r.x>=0&&r.y>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&e.contains(document.elementFromPoint(r.x+r.w/2,r.y+r.h/2))};
    return {board:rect(selector('#board')),ref:rect(selector('#referenceImg')),tray:rect(selector('#tray')),info:rect(selector('#slideInfo')),
     piece:rect(selector('.piece')||selector('#tray')).w,shown:visible(selector('#referenceImg')),
     all:[...document.querySelectorAll('#tray .piece,#cells .slide-cell:not(.slide-unused)')].every(visible)};
   });
   const olds={};
   if(baseline){
    await ready(baseline);
    for(const mode of ['normal','slide'])for(const size of [2,3,4,5]){
     await start(mode,size);olds[mode+size]=await metrics();await page.tap('#back');
    }
   }
   await ready(origin);
   for(const mode of ['normal','slide'])for(const size of [2,3,4,5]){
    await start(mode,size);
    const m=await metrics();
    assert.ok(m.shown&&m.all&&m.board.right<=width&&m.board.bottom<=height,JSON.stringify({width,height,mode,size,m}));
    assert.ok(Math.abs(m.ref.w-m.ref.h)<1);
    if(portrait){
     assert.ok(m.ref.y>=m.board.bottom,'Example is below board');
     if(mode==='normal'){
      assert.ok(m.tray.y>=m.board.bottom&&m.ref.right<=m.tray.x,'Tray alongside example after board');
      assert.ok(Math.abs(m.tray.y-m.ref.y)<1,JSON.stringify({width,height,mode,size,m}));
     }else assert.ok(m.info.bottom<=m.ref.y&&m.tray.w===0);
     if(olds[mode+size])console.log([width,height,mode,size,...['board','ref'].map(k=>`${olds[mode+size][k].w}→${m[k].w}`),mode==='normal'?`${olds[mode+size].piece}→${m.piece}`:''].join(' '));
    }else if(olds[mode+size]){
     for(const k of ['board','ref','tray'])assert.deepEqual(m[k],olds[mode+size][k],`Geometry changed outside narrow portrait: ${width} ${mode} ${size} ${k}`);
    }
    if(size===3){
     await page.tap('#referenceImg');assert.ok(await page.locator('#bigReference').isVisible());
     await page.tap('#bigReference img');assert.ok(!await page.locator('#bigReference').isVisible());
     if(width===393&&mode==='normal'&&process.env.ASOBI_PUZZLE_SCREENSHOT)await page.screenshot({path:process.env.ASOBI_PUZZLE_SCREENSHOT});
     if(mode==='normal'){
      const piece=page.locator('#tray .piece').first(),id=await piece.getAttribute('data-index');
      const a=await piece.boundingBox(),b=await page.locator(`#cells [data-index="${id}"]`).boundingBox();
      const from={x:a.x+a.width/2,y:a.y+a.height/2},to={x:b.x+b.width/2,y:b.y+b.height/2};
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
      for(let i=1;i<=8;i++)await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/8,y:from.y+(to.y-from.y)*i/8}]});
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForFunction(i=>placed.has(Number(i)),id);
      if(width===393){
       await page.setViewportSize({width:852,height:393});
       await page.waitForFunction(()=>!document.querySelector('#game .play-layout').classList.contains('phone-puzzle'));
       await page.setViewportSize({width,height});
       await page.waitForFunction(i=>document.querySelector('#game .play-layout').classList.contains('phone-puzzle')&&placed.has(Number(i)),id);
      }
     }
     const h=await page.locator('#hint').boundingBox(),pt={x:h.x+h.width/2,y:h.y+h.height/2};
     const hold=async()=>{
      await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
      await page.waitForTimeout(1100);
      await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     };
     if(mode==='slide'){
      await hold();
      assert.deepEqual(await page.evaluate(()=>[slideMoves,getComputedStyle($('ghost')).opacity,$('hintCheck').checked,$('hintHelp').classList.contains('hidden')]),[0,'0',false,true]);
      const old=await page.evaluate(()=>slideTrail.at(-2).empty);
      await page.tap('#hint');
      await page.waitForFunction(()=>slideMoves===1);
      assert.equal(await page.evaluate(()=>slideEmpty),old);
     }else{
      await hold();assert.equal(await page.evaluate(()=>$('hintCheck').checked),true);
      await hold();assert.equal(await page.evaluate(()=>$('hintCheck').checked),false);
     }
     await page.tap('#reset');
     assert.equal(await page.evaluate(()=>puzzleMode==='slide'?slideMoves:placed.size),0);
    }
    await page.tap('#back');
   }
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('PASS phone portraits, unchanged tablet and phone landscape, touch moves, reference, hints, rotation, reset');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
