/* Run against a static server at localhost:8000, optionally ASOBI_TEST_ORIGIN. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 for(const [phone,width,height] of [[true,393,852],[false,1194,834]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block',
   userAgent:phone?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin);
  const el=s=>p.locator(s);
  await el('#openTrace').tap();await el('[data-trace-level="1"]').tap();await el('#traceCanvas').waitFor();
  const cdp=await c.newCDPSession(p);
  const at=([x,y])=>p.evaluate(([x,y])=>{const r=drawingRect(traceCanvas);return {x:r.left+r.size*x/600,y:r.top+r.size*y/600}},[x,y]);
  const send=async(kind,pos)=>{
   const pt=await at(pos);
   if(phone)await cdp.send('Input.dispatchTouchEvent',{type:kind==='start'?'touchStart':kind==='move'?'touchMove':'touchEnd',touchPoints:kind==='end'?[]:[pt]});
   else await cdp.send('Input.dispatchMouseEvent',{type:kind==='start'?'mousePressed':kind==='move'?'mouseMoved':'mouseReleased',pointerType:'pen',...pt,button:kind==='move'?'none':'left',buttons:kind==='end'?0:1,clickCount:1});
  };
  async function heading(x,y,upright=false){
   await p.waitForFunction(([x,y,upright])=>{
    const g=getComputedStyle(traceCar);if(g.display==='none'||g.transform==='none')return false;
    const m=new DOMMatrixReadOnly(g.transform);
    // The emoji's nose is to the left in its own coordinates.
    return Math.abs(-m.a-x)<.08&&Math.abs(-m.b-y)<.08&&(!upright||m.d>.94);
   },[x,y,upright],{timeout:4000});
  }
  await send('start',[145,300]);await send('move',[190,300]);await send('move',[245,300]);await heading(1,0,true);
  await send('move',[212,300]);await send('move',[170,300]);await heading(-1,0,true);
  await send('end',[170,300]);
  await p.setViewportSize({width:height,height:width});await heading(-1,0,true);
  await el('#traceNext').click();assert.equal(await el('#traceCar').isVisible(),false);
  await send('start',[300,135]);await send('move',[300,200]);await send('move',[300,255]);await heading(0,1);
  await send('move',[300,215]);await send('move',[300,165]);await heading(0,-1);
  await send('end',[300,165]);
  await el('#traceNext').click();
  await send('start',[90,150]);await send('move',[120,220]);await send('move',[150,290]);
  const r=Math.hypot(30,70);await heading(30/r,70/r);
  await send('move',[125,232]);await heading(-30/r,-70/r);await send('end',[125,232]);
  await el('#traceReset').click();assert.equal(await el('#traceCar').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS',phone?'iPhone touch':'iPad pen','right/left upright, vertical, diagonal, rotation and reset');
  await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
