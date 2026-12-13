/* Run against a static server at localhost:8000, optionally ASOBI_TEST_ORIGIN. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
const devices=[
 ['iPhone Safari','Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1','iPhone',393,852,true],
 ['iPhone desktop-request','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15','iPhone',852,393,true],
 ['iPad mobile UA','Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1','iPad',834,1194,false],
 ['iPad desktop UA, narrow split view','Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15','MacIntel',393,852,false]
];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 for(const [name,userAgent,platform,width,height,phone] of devices){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,userAgent,serviceWorkers:'block'});
  await c.addInitScript(p=>Object.defineProperty(navigator,'platform',{get:()=>p}),platform);
  const page=await c.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  const el=s=>page.locator(s),tap=s=>el(s).tap();
  await tap('#openTrace');await tap('[data-trace-level="1"]');await el('#traceCanvas').waitFor();
  const cdp=await c.newCDPSession(page);
  const point=x=>page.evaluate(x=>{const r=drawingRect(traceCanvas);return {x:r.left+r.size*x/600,y:r.top+r.size/2}},x);
  const progress=()=>page.evaluate(()=>traceProgress);
  const paint=()=>page.evaluate(()=>ix.getImageData(150,300,1,1).data[3]);
  const path=await Promise.all([130,150,190,230].map(point));
  assert.match(await el('#traceStatus').textContent(),phone?/ゆび/:/Apple Pencil/);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[path[0]]});
  for(const step of path.slice(1))await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[step]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  if(phone){assert.ok(await progress()>60);assert.ok(await paint()>0)}
  else{assert.equal(await progress(),0);assert.equal(await paint(),0);}
  await el('#traceReset').click();await page.waitForFunction(()=>traceProgress===0&&ix.getImageData(150,300,1,1).data[3]===0);
  const pen=async(type,pt,buttons)=>cdp.send('Input.dispatchMouseEvent',{type,pointerType:'pen',x:pt.x,y:pt.y,button:type==='mouseMoved'?'none':'left',buttons,clickCount:1,force:buttons ? 0.7 : 0});
  await pen('mousePressed',path[0],1);
  for(const step of path.slice(1))await pen('mouseMoved',step,1);
  await pen('mouseReleased',path.at(-1),0);
  assert.ok(await progress()>60);assert.ok(await paint()>0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name,phone?'finger and pen accepted':'finger ignored, pen accepted');
  await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
