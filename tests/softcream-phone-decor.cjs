'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const expected=[[320,568,146],[375,667,null],[393,852,363],[568,320,null],[667,375,null],[852,393,324],[834,1194,null],[1194,834,null]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,old] of expected){
   const compact=width<height?width<=700:height<=550;
   const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(origin+'softcream.html');
   const tap=(s)=>page.locator(s).tap();
   const visible=s=>page.locator(s).isVisible();
   const frame=()=>page.evaluate(()=>{
    const get=r=>({x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom});
    const zone=document.getElementById('trashZone'),preview=document.getElementById('preview');
    const coords=preview.getBoundingClientRect(),b=scoopAssetBounds(),top=svgToStage(b.x,b.y),bottom=svgToStage(b.x+b.w,b.y+b.h);
    const scoop={x:coords.left+top.x,y:coords.top+top.y,right:coords.left+bottom.x,bottom:coords.top+bottom.y};
    return {zone:get(zone.getBoundingClientRect()),stage:get(coords),scoop,writing:getComputedStyle(zone.querySelector('.trash-label')||zone).writingMode};
   });
   const toggle='#decorMenuToggle',menu='section.menu';
   const designs=()=>page.evaluate(()=>JSON.parse(JSON.stringify(decors)));
   const pick=id=>tap(`#choices [data-choice-index="${id}"]`);
   const send=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
   const grip=async(id,target)=>{
    const source=await page.locator(`#decorLayer [data-decor-id="${id}"]`).boundingBox();
    const from={x:source.x+source.width/2,y:source.y+source.height/2};
    await send('touchStart',from);
    for(let i=1;i<=9;i++)await send('touchMove',{x:from.x+(target.x-from.x)*i/9,y:from.y+(target.y-from.y)*i/9});
   };
   const reachable=selector=>page.locator(selector).evaluate(e=>{
    const r=e.getBoundingClientRect();
    return r.width>=42&&r.height>=42&&r.x>=0&&r.y>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   });
   await tap('#steps button:nth-child(5)');
   await pick(0);
   const starting=await frame(), item=(await designs())[0];
   if(!compact){
    assert.equal(await visible(toggle),false);
    assert.equal(starting.writing,'horizontal-tb');
    assert.ok(Math.abs(starting.stage.w/width-.43)<.03 && starting.zone.w>100);
    await ctx.close();continue;
   }
   assert.match(starting.writing,/^vertical/);
   assert.ok(await reachable(toggle));
   assert.ok(await reachable('#trashZone'));
   assert.ok(starting.zone.x>=starting.stage.x&&starting.zone.right<=starting.stage.right+.5);
   assert.ok(starting.zone.x-starting.scoop.right>=6,`Trash overlaps food region: ${width}×${height} ${JSON.stringify(starting)}`);
   if(old!=null)assert.ok(Math.abs((width<height?starting.stage.h:starting.stage.w)-old)<4,'Default work area changed');
   // Approaching the right side of the ice must be a normal placement,
   // even with a much larger decoration than the default.
   const dropNearFood=async(id,f)=>({x:f.scoop.right-10,y:(f.scoop.y+f.scoop.bottom)/2});
   await page.evaluate(()=>{decors[0].scale=2.3;render()});
   await grip(item.id,await dropNearFood(item.id,starting));await send('touchEnd');
   assert.ok((await designs()).some(d=>d.id===item.id&&d.rx>item.rx));
   const before=await designs();
   await tap(toggle);
   await page.waitForFunction(()=>document.getElementById('decorMenuToggle').getAttribute('aria-expanded')==='false');
   assert.equal(await visible(menu),false);
   assert.ok(await reachable(toggle));
   const expanded=await frame();
   assert.ok((width<height?expanded.stage.h-starting.stage.h:expanded.stage.w-starting.stage.w)>130);
   assert.ok(expanded.zone.x-expanded.scoop.right>=6,`Expanded zone too close: ${width}×${height} ${JSON.stringify(expanded)}`);
   assert.deepEqual(await designs(),before);
   assert.equal(await page.evaluate(()=>activeToppingId),item.id);
   if(width===393&&process.env.ASOBI_DECOR_SHOT){
    await page.evaluate(()=>{decors[0].scale=1;render()});
    await page.screenshot({path:process.env.ASOBI_DECOR_SHOT});
   }
   await grip(item.id,{x:expanded.zone.x+expanded.zone.w/2,y:expanded.zone.y+expanded.zone.h/2});
   await page.waitForFunction(()=>document.getElementById('trashZone').classList.contains('hot'));
   await send('touchCancel');
   assert.equal((await designs()).length,1);
   assert.ok(!await page.locator('#trashZone').evaluate(e=>e.classList.contains('hot')));
   await grip(item.id,{x:expanded.zone.x+expanded.zone.w/2,y:expanded.zone.y+expanded.zone.h/2});
   await send('touchEnd');
   assert.deepEqual(await designs(),[]);
   await tap(toggle);
   assert.equal(await visible(menu),true);
   await pick(4);
   await page.locator('#trashZone').click();
   assert.deepEqual(await designs(),[]);
   await page.locator('#steps button:nth-child(3)').click();
   assert.equal(await visible(toggle),false);
   assert.equal(await visible(menu),true);
   if(width===393){
    await page.goto(origin+'softcream.html?adjust=decor');
    await page.waitForFunction(()=>document.body.dataset.step==='4');
    await pick(0);
    const saved=await designs();
    await tap(toggle);
    await page.setViewportSize({width:852,height:393});
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('section.menu')).visibility==='hidden');
    assert.deepEqual(await designs(),saved);
    await tap(toggle);
    assert.equal(await visible('#presetManage'),true);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'trash positioning, touch placement/delete, menu collapse and restore');
   await ctx.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
