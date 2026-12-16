'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
   const wide=width>=750&&height>=600;
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true});
   const p=await c.newPage(),touch=await c.newCDPSession(p),errors=[];
   p.on('pageerror',e=>errors.push(e.message));await p.goto(origin);
   await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});
   await c.setOffline(true);await p.reload();
   await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await p.tap('#freeMode');
   for(const [scene,first,second,box2,asset] of [
     ['Zoo','left','right',[242,0,358,400],'sticker-zoo-park.webp'],
     ['Aquarium','shallows','river',[300,192,300,168],'sticker-aquarium-walkway.webp?v=293']]){
    const key=scene.toLowerCase();await p.tap('#scene'+scene);
    const map=p.locator('#'+key+'Map'),nav=p.locator('#'+key+'Nav'),stage=p.locator('#mapStage');
    const zoom=!wide&&!(scene==='Zoo'&&width/height>=1.5);
    assert.equal(await nav.isVisible(),zoom);
    await p.evaluate(async asset=>{const i=new Image();i.src=asset;await i.decode();if(i.naturalWidth!==(asset.includes("aquarium")?1536:1050))throw Error(i.naturalWidth);},asset);
    const check=async()=>{
     const xy=await map.evaluate(m=>{const t=m.getScreenCTM();return [t.a,t.d];});assert.ok(Math.abs(xy[0]-xy[1])<.001);
     const bad=await p.evaluate(()=>[...document.querySelectorAll('header button,#freePlay button')].filter(e=>e.checkVisibility()).filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+.5||r.bottom>innerHeight+.5||r.x<0||r.y<0||!e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}).map(e=>e.id||e.textContent));
     assert.deepEqual(bad,[],JSON.stringify({scene,width,height,bad}));assert.equal(await p.evaluate(()=>scrollY),0);
    };
    await check();
    const sticker=p.locator('#tray button').first(),placed=p.locator('#placed .placed-sticker');
    const deposit=async()=>{
     const r=await stage.boundingBox(),s=await sticker.boundingBox(),a={x:s.x+s.width*.5,y:s.y+s.height*.5},z={x:r.x+r.width*.45,y:r.y+r.height*.45};
     const send=(type,pt)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
     await send('touchStart',a);for(let i=1;i<=8;i++)await send('touchMove',{x:a.x+(z.x-a.x)*i/8,y:a.y+(z.y-a.y)*i/8});await send('touchEnd');
     const box=await placed.last().boundingBox();assert.ok(Math.abs(box.x+box.width/2-z.x)<2&&Math.abs(box.y+box.height/2-z.y)<2,JSON.stringify({z,box,width,height}));
    };
    await deposit();assert.equal(await placed.count(),1);
    if(zoom){
     await nav.locator('[data-map-part="'+second+'"]').tap();
     // The adaptive camera must include all of its chosen scene. It can also reveal its surroundings.
     const [x,y,w,h]=(await map.getAttribute('viewBox')).split(' ').map(Number);
     assert.ok(x<=box2[0]&&y<=box2[1]&&x+w>=box2[0]+box2[2]-.001&&y+h>=box2[1]+box2[3]-.001);
     await check();await deposit();assert.equal(await placed.count(),2);
     await nav.locator('[data-map-part="'+first+'"]').tap();
     assert.equal(await placed.count(),2);
     await p.tap('#undo');assert.equal(await placed.count(),1);
    }
    if(process.env.SCREENSHOTS&&(width===393||width===834))await p.screenshot({path:'/tmp/v263-'+key+'-'+width+'.png'});
   }
   assert.deepEqual(errors,[]);await c.close();console.log('PASS offline scenery, crop and full view, touch coordinates',width,height);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
