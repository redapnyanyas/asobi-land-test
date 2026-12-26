'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[393,852],[852,393],[834,1194],[1194,834]]){
   const ctx=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const p=await ctx.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://api.github.com/**',r=>r.abort());
   await p.goto(process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/');
   const tile=p.locator('#openSand'),touch=await ctx.newCDPSession(p);
   const start=async()=>{
    const r=await tile.boundingBox(),point={x:r.x+r.width/2,y:r.y+r.height/2};
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    return point;
   };
   const end=()=>touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const home=async()=>{await tile.waitFor({state:'visible'});assert.ok(await tile.isVisible())};
   await tile.tap();await home();
   await start();await p.waitForTimeout(120);await end();await p.waitForTimeout(2050);await home();
   const q=await start();await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:q.x-25,y:q.y}]});
   await p.waitForTimeout(2050);await end();await home();
   await start();await p.waitForTimeout(700);await home();
   await p.waitForURL('**/sand.html?v=329',{timeout:5000});await end();
   await p.locator('#choices button').first().tap();await p.locator('#materials button').first().waitFor();
   await p.locator('#back').tap();await p.locator('#picker a').tap();await home();
   await tile.tap();await home();
   assert.deepEqual(errors,[]);await ctx.close();
   console.log('PASS',width,height,'short tap, early release, movement, hold, return');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
