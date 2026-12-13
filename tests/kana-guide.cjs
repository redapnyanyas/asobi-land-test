/* Start a static server from the checkout, then run this with Playwright. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[568,320],[393,852],[834,1194],[1194,834]]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin);const el=s=>page.locator(s),tap=s=>el(s).tap();
   await tap('#openKana');
   assert.equal(await el('#kanaLesson').isVisible(),false);
   await tap('[data-kana-tab=combo]');await tap('#kanaGrid [data-word-key="しゃ"]');
   await tap('#kanaScript');await tap('#kanaHiraToggle');
   const snapshot=()=>page.evaluate(()=>[
    kanaUnits.slice(),kanaTab,katakana,kanaHiraHint,wordMode.kana,wordChoice.kana,wordExpanded.kana,speakEnabled,
    $('kanaDictation').value,$('kanaDictationWrap').hidden,$('kanaText').textContent
   ]);
   const saved=await snapshot();
   for(const mode of ['letters','words','practice','advanced']){
    await tap('#playHelp');await tap('[data-kana-lesson="'+mode+'"]');
    await el('#kanaLessonBubble').waitFor({state:'visible'});
    assert.equal(await el('#playGuide').isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>[katakana,kanaUnits.length]),[false,0]);
    const tapCurrent=async()=>{
     const target=el('#kana .kana-lesson-target');
     await target.waitFor({state:'visible'});
     const bubble=el('#kanaLessonBubble');
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const rect=await target.boundingBox(),b=await bubble.boundingBox();
     const view=await page.evaluate(()=>[innerWidth,innerHeight]);
     assert.ok(b.x>=-1&&b.y>=-1&&b.x+b.width<=view[0]+1&&b.y+b.height<=view[1]+1);
     assert.equal(await bubble.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
     assert.ok(rect.x+rect.width<=b.x+1||b.x+b.width<=rect.x+1||rect.y+rect.height<=b.y+1||b.y+b.height<=rect.y+1,
      JSON.stringify({width,height,mode,rect,b}));
     await target.tap();
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    };
    for(let i=0;i<25&&!(await el('#kanaLessonBubble').textContent()).match(/できた|でたね/);i++)await tapCurrent();
    assert.match(await el('#kanaLessonBubble').textContent(),/できた|でたね/);
    if(mode==='advanced')assert.equal(await el('#kanaText').textContent(),'ぴっかぴかのじてんしゃ');
    if(mode==='letters')assert.equal(await el('#kanaText').textContent(),'いぬ');
    if(mode==='practice')assert.equal(await el('#kana .practice-progress .practice-complete').count(),2);
    await tap('#kanaLessonExit');
    assert.equal(await el('#kanaLesson').isVisible(),false);
    assert.deepEqual(await snapshot(),saved);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',width,height,'four Kana tutorials, accessible controls and restored composition');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
