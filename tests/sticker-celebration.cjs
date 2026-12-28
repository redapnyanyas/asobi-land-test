'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const newyear=/^(かがみもち|かどまつ|おせちりょうり|だるま)$/;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,soft,offline] of [[320,568,false,false],[393,852,false,true],[568,320,true,false],[852,393,false,false],[834,1194,true,false],[1194,834,false,false]]){
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:soft?'reduce':'no-preference',serviceWorkers:offline?'allow':'block'});
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
    window.clips=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){window.clips.push(this.buffer.duration);return start.apply(this,args)};
   });
   await p.goto(origin);
   if(offline){await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});await c.setOffline(true);await p.reload();}
   async function classic(){
    await p.tap('#quizMode');
    await p.getByRole('button',{name:'えらぶ',exact:true}).tap();
    await p.tap('[data-group=season]');
    await p.getByText('おしょうがつ と クリスマス',{exact:true}).tap();
   }
   await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await classic();
   const cards=p.locator('#quizCard button'),fx=p.locator('#quizEffects'),status=p.locator('#quizStatus'),replay=p.locator('#restart');
   const season=async tile=>newyear.test(await tile.locator('span:not(.art)').textContent())?'newyear':'christmas';
   const target=k=>p.locator('.sort-target[data-category="'+k+'"]');
   const answer=async i=>{const tile=cards.nth(i);await tile.tap();await target(await season(tile)).tap();};
   const placement=()=>p.locator('.quiz-placed').count();
   const reset=async()=>{await replay.tap();assert.equal(await placement(),0);assert.equal(await fx.locator(':scope > div').count(),0);};
   const first=cards.first();const kind=await season(first);
   await first.tap();await target(kind==='newyear'?'christmas':'newyear').tap();
   assert.equal(await placement(),0);assert.equal(await fx.locator(':scope > div').count(),0);assert.match(await status.textContent(),/おしい/);
   const targetBefore=await target(kind).boundingBox();await target(kind).tap();
   assert.equal(await placement(),1);assert.equal(await fx.locator('.quiz-spark').count(),1);assert.match(await status.textContent(),/せいかい/);
   assert.deepEqual(await target(kind).boundingBox(),targetBefore);
   if(soft)assert.equal(await fx.locator('.quiz-spark').evaluate(e=>getComputedStyle(e).animationName),'none');
   await p.waitForFunction(()=>clips.some(duration=>duration>.4&&duration<.7));
   await answer(1);await answer(2);await answer(3);
   assert.equal(await placement(),4);
   assert.equal(await fx.locator('.quiz-spark').count(),0);
   assert.equal(await fx.locator('.quiz-grand span').count(),soft?0:46);
   await p.waitForFunction(()=>clips.some(duration=>duration>4.9&&duration<5.1));
   await p.waitForTimeout(380);
   const banner=await fx.locator('strong').boundingBox();
   assert.ok(banner.x>=0&&banner.x+banner.width<=width+.5&&banner.y>=0&&banner.y+banner.height<=height+.5,JSON.stringify({banner,width,height}));
   assert.equal(await replay.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),true);
   assert.match(await status.textContent(),/ぜんぶ できたね/);assert.equal(await replay.textContent(),'もういちど');
   if(process.env.SCREENSHOTS&&(width===393||width===568))await p.screenshot({path:'/tmp/v264-celebration-'+width+'.png'});
   await reset();await answer(0);await p.locator('#freeModeBack').tap();
   assert.equal(await fx.locator(':scope > div').count(),0);await classic();
   assert.equal(await placement(),1);assert.equal(await fx.locator(':scope > div').count(),0);
   await p.tap('#stickerHelp');await p.tap('#practiceQuiz');await answer(0);
   assert.equal(await fx.locator('.quiz-spark').count(),1);assert.equal(await fx.locator('.quiz-grand').count(),0);
   await p.tap('#practiceExit');assert.equal(await placement(),1);assert.equal(await fx.locator(':scope > div').count(),0);
   assert.equal(await p.evaluate(()=>scrollY),0);assert.deepEqual(errors,[]);
   await c.close();console.log('PASS quiz celebration, wrong answer, rapid play, replay, guide, reduced motion',width,height,offline?'offline':'online');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
