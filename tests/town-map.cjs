'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const c=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const p=await c.newPage(),touch=await c.newCDPSession(p),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8500);
 await p.goto(origin);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});
 await c.setOffline(true);await p.reload();
 await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await p.tap('#freeMode');await p.tap('#sceneTown');
 const map=p.locator('#townMap'),board=p.locator('#mapStage'),work=p.locator('[data-town-part="work"]'),bus=p.locator('[data-town-part="bus"]');
 const placed=p.locator('#placed .placed-sticker'),painter=p.locator('#tray button');
 const sameState=()=>placed.evaluateAll(es=>es.map(el=>({x:parseFloat(el.style.getPropertyValue('--x')),y:parseFloat(el.style.getPropertyValue('--y'))})));
 const capture=async f=>{await p.screenshot({path:f});};
 const near=(a,b)=>assert.ok(Math.abs(a-b)<=1.5,JSON.stringify({a,b}));
 const rect=async el=>el.boundingBox();
 const touchAt=(type,pt)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
 const dragTo=async(el,x,y)=>{
  const src=await rect(el),r=await rect(board);
  const a={x:src.x+src.width/2,y:src.y+src.height/2},z={x:r.x+r.width*x,y:r.y+r.height*y};
  await touchAt('touchStart',a);
  for(let i=1;i<=8;i++)await touchAt('touchMove',{x:a.x+(z.x-a.x)*i/8,y:a.y+(z.y-a.y)*i/8});
  await touchAt('touchEnd');
 };
 assert.equal(await map.getAttribute('viewBox'),'0 0 432 436');
 assert.deepEqual(await map.locator('[data-parking]').evaluateAll(nodes=>nodes.map(n=>n.dataset.parking).sort()),['factory','fire','hospital','police','public']);
 assert.equal(await map.locator('[data-place="bus-stop"]').count(),1);
 await dragTo(painter.first(),.24,.46);
 const coords1=await sameState();assert.equal(coords1.length,1);near(coords1[0].x,17.28);near(coords1[0].y,46);
 const original=await rect(placed.first());const shown=await rect(board);
 assert.ok(Math.abs(shown.width/shown.height-432/436)<.001,'town crop includes the lower road at its native ratio');
 assert.ok(original.x>shown.x);
 await bus.tap();
 assert.equal(await map.getAttribute('viewBox'),'168 0 432 436');
 assert.deepEqual(await sameState(),coords1);
 assert.ok((await rect(placed.first())).x+(await rect(placed.first())).width<shown.x,'sticker outside crop does not spill over');
 await dragTo(painter.nth(1),.78,.46);
 const coords2=await sameState();assert.equal(coords2.length,2);near(coords2[1].x,84.16);near(coords2[1].y,46);
 await work.tap();assert.equal(await map.getAttribute('viewBox'),'0 0 432 436');near((await rect(placed.first())).x,original.x);
 if(process.env.SCREENSHOTS)await capture('/tmp/town244-work.png');
 await bus.tap();if(process.env.SCREENSHOTS)await capture('/tmp/town244-bus.png');
 for(const [width,height,wide] of [[834,1194,true],[1194,834,true],[852,393,true],[568,320,true],[320,568,true],[393,852,false]]){
  await p.setViewportSize({width,height});
  await p.waitForFunction(w=>document.querySelector('#townNav').hidden===w,wide);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const view=await map.evaluate(m=>{const {x,y,width,height}=m.viewBox.baseVal;return {x,y,width,height}});
  assert.equal(view.y,0);assert.equal(view.height,436);near(view.x+view.width,600);
  if(wide)assert.equal(view.width,600);else assert.ok(view.width>=432&&view.width<600);
  assert.deepEqual(await sameState(),coords2);
  const scale=await map.evaluate(m=>{const t=m.getScreenCTM();return [t.a,t.d];});
  assert.ok(Math.abs(scale[0]-scale[1])<.0001,JSON.stringify({width,height,scale}));
  if(wide){
   const box=await rect(board),base=await p.locator('#placed').boundingBox();
   for(let i=0;i<2;i++){
    const piece=await rect(placed.nth(i));
    near(piece.x+piece.width/2,base.x+base.width*coords2[i].x/100);
    assert.ok(piece.x>box.x&&piece.x+piece.width<box.x+box.width);
   }
   if(process.env.SCREENSHOTS&&width===834)await capture('/tmp/town244-wide.png');
  }
  const outside=await p.evaluate(()=>[...document.querySelectorAll('header a,header button,#freePlay button')].filter(e=>e.checkVisibility({visibilityProperty:true})).filter(e=>{const r=e.getBoundingClientRect();return r.x<0||r.y<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5;}).map(e=>e.id||e.textContent));
  assert.deepEqual(outside,[],JSON.stringify({width,height,outside}));
  assert.equal(await p.evaluate(()=>scrollY),0);
 }
 await p.tap('#sceneGarden');assert.equal(await p.locator('#townNav').isVisible(),false);
 assert.equal(await p.locator('#gardenMap').getAttribute('viewBox'),'0 0 600 480');
 await p.tap('#sceneTown');assert.equal(await map.getAttribute('viewBox'),'168 0 432 436');
 assert.deepEqual(await sameState(),coords2);
 await p.tap('#stickerHelp');await p.tap('#practice');await p.tap('#practiceExit');
 assert.deepEqual(await sameState(),coords2);
 await p.tap('#undo');assert.deepEqual(await sameState(),coords1);
 assert.deepEqual(errors,[]);
 console.log('PASS one town map fully offline, shared coordinates, crop/overview, rotations, garden, tutorial and undo');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
