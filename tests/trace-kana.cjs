'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const letters=[...'あいうえおかきくけこさしすせそ'];
const fontPath='trace-font/tehon-hiragana.otf';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,offline] of [[393,852,false],[834,1194,false],[393,852,true]]){
   const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
   const p=await c.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin);
   if(offline){
    await p.waitForFunction(()=>navigator.serviceWorker.controller);
    assert.equal(await p.evaluate(path=>caches.has('asobi-v225-test-trace-kana-20261213').then(async ok=>ok&&!!(await caches.match(new URL(path,location.href)))),fontPath),true);
    await c.setOffline(true);
    await p.reload();
   }
   await p.tap('#openTrace');await p.tap('[data-trace-level="4"]');
   await p.locator('#traceTiles .tile').nth(18).waitFor();
   assert.deepEqual(await p.locator('#traceTiles .tile').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label'))),[...letters,'はな','たいよう','おうち','くるま']);
   assert.ok(await p.evaluate(()=>[...document.fonts].some(f=>f.family==='AsobiTraceKana'&&f.status==='loaded')));
   for(const letter of ['き','さ','そ']){
    await p.getByRole('button',{name:letter,exact:true}).tap();
    await p.waitForFunction(()=>traceReference&&traceReference.some((v,i)=>i%4===3&&v===255));
    assert.equal(await p.locator('#traceLabel').textContent(),letter);
    assert.equal(await p.locator('#traceLabel').evaluate(el=>getComputedStyle(el).fontFamily),'AsobiTraceKana');
    const glyph=await p.evaluate(ch=>{
     const source=document.createElement('canvas');source.width=source.height=600;
     const ctx=source.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,600,600);
     ctx.font='440px AsobiTraceKana';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#111';ctx.fillText(ch,300,310);
     const expected=ctx.getImageData(0,0,600,600).data,actual=tx.getImageData(0,0,600,600).data;
     let foreground=0,disagree=0,outside=0;
     for(let i=0;i<expected.length;i+=4){
      if(traceReference[i+3]){
       foreground++;
       if(actual[i]>252)disagree++;
       const q=i/4,x=q%600,y=Math.floor(q/600);
       if(x<65||x>535||y<65||y>535)outside++;
      }
     }
     return {foreground,disagree,outside};
    },letter);
    assert.ok(glyph.foreground>3200&&glyph.disagree===0&&glyph.outside===0,JSON.stringify(glyph));
    if(width===393&&!offline&&letter==='き'&&process.env.TRACE_SHOT)await p.screenshot({path:process.env.TRACE_SHOT});
    await p.tap('#back');
   }
   await p.getByRole('button',{name:'はな',exact:true}).tap();
   await p.waitForFunction(()=>traceReference!==null);
   assert.equal(await p.locator('#traceLabel').evaluate(el=>el.style.fontFamily),'');
   await p.tap('#back');await p.tap('#back');
   await p.tap('[data-trace-level="5"]');
   assert.ok(!await p.locator('#traceKanaCredit').isVisible());
   assert.equal(await p.locator('#traceTiles .tile').count(),0);
   assert.deepEqual(errors,[]);
   console.log('PASS letter guide and mask, pictures, custom gallery',width,height,offline?'offline':'online');
   await c.close();
  }
  const c=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await c.newPage();
  await p.route('**/'+fontPath,r=>r.abort());
  await p.goto(origin);
  await p.tap('#openTrace');await p.tap('[data-trace-level="4"]');
  await p.getByText(/もじを よみこめなかったよ/).waitFor();
  await p.unroute('**/'+fontPath);
  await p.tap('#back');await p.tap('[data-trace-level="4"]');await p.locator('#traceTiles .tile').nth(18).waitFor();
  console.log('PASS font unavailable report and retry');
  await c.close();
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
