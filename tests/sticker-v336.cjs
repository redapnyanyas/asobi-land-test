'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,offline] of [[320,568,false],[393,852,true],[568,320,false],[852,393,false],[834,1194,false],[1194,834,false]]){
   const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
   await p.goto(origin);
   if(offline){await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:35000});await c.setOffline(true);await p.reload();}
   const loc=s=>p.locator(s),pick=name=>loc('#tray').getByRole('button',{name,exact:true});
   const within=async selector=>{
    const boxes=await loc(selector).evaluateAll(nodes=>nodes.filter(e=>e.checkVisibility()).map(e=>{const r=e.getBoundingClientRect();return {id:e.id,x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height}}));
    assert.ok(boxes.every(r=>r.x>=-.5&&r.y>=-.5&&r.r<=width+.5&&r.b<=height+.5&&r.w>0&&r.h>0),JSON.stringify({width,height,boxes}));
   };
   await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await loc('#freeMode').waitFor();await within('.mode-grid button');
   assert.deepEqual(await loc('.mode-grid button').evaluateAll(bs=>bs.map(b=>b.id)),['freeMode','dressMode','quizMode','hideMode']);
   await p.tap('#freeMode');await within('.tabs button,.tabs .art');
   const tabs=await loc('.tabs button').evaluateAll(bs=>Promise.all(bs.map(async b=>{
    const art=b.querySelector('.art'),r=art.getBoundingClientRect(),box=b.getBoundingClientRect();
    const img=new Image();img.src=art.style.backgroundImage.slice(5,-2);await img.decode();
    return b.scrollWidth<=b.clientWidth+1&&box.height>=44&&r.width>=26&&r.top>=box.top&&r.bottom<=box.bottom&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   })));
   assert.deepEqual(tabs,Array(5).fill(true),JSON.stringify({width,height,tabs}));
   for(const [id,key] of [['Zoo','zoo'],['Aquarium','aquarium'],['Garden','field'],['Table','table'],['Town','town']]){
    await p.tap('#scene'+id);assert.equal(await loc('#album').getAttribute('data-scene'),key);
    assert.equal(await loc('.tabs [aria-pressed=true]').getAttribute('id'),'scene'+id);
   }
   assert.equal(await loc('#album').getAttribute('data-scene'),'town');assert.ok(await pick('ぱとかー').isVisible());
   await pick('ぱとかー').tap();await loc('#album').tap();assert.equal(await loc('#placed .placed-sticker').count(),1);
   await p.tap('#freeModeBack');await p.tap('#quizMode');await p.getByRole('button',{name:'12まい',exact:true}).tap();await p.getByRole('button',{name:'えらぶ',exact:true}).tap();await p.tap('[data-group=rides]');await p.tap('[data-problem=sirens]');
   assert.equal(await loc('.sq-example').count(),2);assert.equal(await loc('.sq-tile').count(),12);
   const examples=(await loc('.sq-board').getAttribute('aria-label')).split('おてほんは ')[1].split('、');
   assert.equal(examples.length,2);assert.equal(new Set(examples).size,2);assert.ok(examples.every(Boolean));
   assert.ok((await loc('.sq-tile').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))).every(name=>!examples.includes(name)));
   await within('.sq-footer button,.sq-example,.sq-tile');await p.tap('.sq-replay');
   assert.ok(await loc('.sq-example .art').evaluateAll(arts=>arts.every(art=>
    getComputedStyle(art).transform==='none'&&art.getAnimations().every(a=>a.effect.getKeyframes().every(k=>!k.transform)))));
   assert.ok(await loc('.sq-replay').evaluate(el=>el.getBoundingClientRect().height>=44));
   assert.equal(await loc('.sq-cars .art').count(),1);
   const answers=new Set(['しょうぼうしゃ','ぱとかー','きゅうきゅうしゃ','はしごしょうぼうしゃ']);
   for(const tile of await loc('.sq-tile').all()){
    if(answers.has(await tile.getAttribute('aria-label'))){await tile.tap();await loc('.sq-board').tap();}
   }
   assert.ok(await loc('.sq-finished').isVisible());assert.equal(await loc('.sq-stuck').count(),2);await within('.sq-footer button');
   await p.tap('.sq-cars');
   assert.equal(await loc('#album').getAttribute('data-scene'),'town');assert.equal(await loc('#placed .placed-sticker').count(),1);
   await p.tap('#sceneTable');await loc('#stickerPages button').getByText('おやつ',{exact:true}).tap();
   assert.ok(await pick('ぜりー').isVisible());await pick('ぜりー').tap();await loc('#album').tap();
   await p.tap('#sceneGarden');const wide=width>=750&&height>=600;
   if(wide)await p.tap('[data-garden-shelf="field"]');
   const drop=async region=>{
    const layer=loc('#gardenPlaced [data-garden-region="'+region+'"]');
    const r=await (await layer.isVisible()?layer:loc('#mapStage')).boundingBox();
    await p.touchscreen.tap(r.x+r.width*.5,r.y+r.height*.5);
   };
   await pick('きゃべつ').tap();await drop('field');
   await loc('.placed-sticker img[src$="cabbage-planted.webp"]').evaluate(el=>el.decode());
   await p.tap(wide?'[data-garden-shelf="orchard"]':'[data-garden="orchard"]');
   for(const [name,file] of [['ばなな','banana-plant'],['ぶどう','grape-trellis']]){
    assert.equal(await pick(name).locator('.atlas').count(),1);
    await pick(name).tap();await drop('orchard');
    await loc('.placed-sticker img[src$="'+file+'.webp"]').evaluate(el=>el.decode());
   }
   await p.tap('#freeModeBack');await p.tap('#quizMode');await p.getByRole('button',{name:'えらぶ',exact:true}).tap();await p.tap('[data-group=season]');await p.getByText('おしょうがつ と クリスマス',{exact:true}).tap();
   assert.equal(await loc('.quiz-card').count(),4);assert.equal(await loc('.quiz-example .art').count(),4);
   const names=(await loc('.sort-target').evaluateAll(nodes=>nodes.flatMap(n=>n.getAttribute('aria-label').split('みほんは ')[1].split('、'))));
   assert.equal(names.length,4);assert.ok((await loc('.quiz-card').allTextContents()).every(n=>!names.includes(n)));
   assert.deepEqual(errors,[]);await c.close();console.log('PASS v336',width,height,offline?'offline':'online');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
