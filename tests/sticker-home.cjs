'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for(const [width,height] of [[320,568],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
  const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin);await p.evaluate(()=>document.fonts.ready);
  const boxes=await p.locator('#home .home-tile').evaluateAll(nodes=>nodes.map(e=>{
   const art=e.firstElementChild.getBoundingClientRect(),btn=e.getBoundingClientRect(),label=e.lastElementChild.getBoundingClientRect();
   return {w:Math.round(btn.width),h:Math.round(btn.height),r:btn.right,b:btn.bottom,art:Math.round(art.width),artH:Math.round(art.height),
    within:art.bottom<=label.top&&art.top>=btn.top&&label.bottom<=btn.bottom&&e.contains(document.elementFromPoint(btn.x+btn.width/2,btn.y+btn.height/2))};
  }));
  assert.equal(boxes.length,8);
  for(const x of boxes){
   for(const k of ['w','h','art','artH'])assert.ok(Math.abs(x[k]-boxes[0][k])<=1,JSON.stringify({width,height,k,boxes}));
   assert.ok(x.within&&x.r<=width&&x.b<=height,JSON.stringify({width,height,boxes}));
  }
  for(const [key,letter,name] of [['kana','し','しーる'],['abc','S','Sticker']]){
   await p.tap(key==='kana'?'#openKana':'#openABC');
   await p.evaluate(([key,letter])=>{setWordMode(key,true);chooseWord(key,letter);setWordExpanded(key,true);},[key,letter]);
   const card=p.locator('#'+key+'Words .word-card').filter({hasText:name}).locator('img');
   const url=await card.getAttribute('src');assert.ok(url.endsWith('/word-art/sticker.webp'));
   await card.evaluate(el=>el.decode());await p.tap('#back');
  }
  assert.deepEqual(errors,[]);await c.close();
  console.log('PASS eight equal home tiles and sticker word card',width,height);
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
