'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,offline] of [[320,568,false],[393,852,true],[568,320,false],[852,393,false],[834,1194,false],[1194,834,false]]){
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:offline?'allow':'block'});
   const p=await c.newPage(),touch=await c.newCDPSession(p),errors=[];
   p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));
   await p.goto(origin);
   if(offline){
    await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});
    await c.setOffline(true);await p.reload();
   }
   const decoded=async (img,suffix)=>{
    assert.ok((await img.getAttribute('src')).endsWith(suffix));
    const dims=await img.evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight];});
    assert.deepEqual(dims,[256,256]);
   };
   if(width===393){
    for(const [id,k,word] of [['kana','か','かれーらいす'],['abc','C','Curry rice']]){
     await p.tap(id==='kana'?'#openKana':'#openABC');
     await p.evaluate(([id,k])=>{setWordMode(id,true);chooseWord(id,k);setWordExpanded(id,true);},[id,k]);
     const card=p.locator('#'+id+'Words .word-card').filter({hasText:word});
     await decoded(card.locator('img'),'/curry-rice-bold.webp');await p.tap('#back');
    }
    await p.tap('#openKana');
    await p.evaluate(()=>{setWordMode('kana',true);chooseWord('kana','み');setWordExpanded('kana',true);});
    const water=p.locator('#kanaWords .word-card').filter({has:p.locator('.word-label').getByText(/^みず$/)});
    assert.match(await water.locator('img').getAttribute('src'),/words-05\.webp\?v=2$/);
    await p.tap('#back');
   }
   await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await p.tap('#freeMode');
   const board=p.locator('#album'),tray=p.locator('#tray button'),placed=p.locator('#placed .placed-sticker');
   const room=board.locator('#tableMap image');
   assert.equal(await room.getAttribute('href'),'sticker-dining-room.webp');
   await room.evaluate(async el=>{
    const img=new Image();img.src=el.href.baseVal;await img.decode();
    if(img.naturalWidth!==1024||img.naturalHeight!==1536)throw Error('dining room size');
   });
   if(await p.locator('#tableNav').isVisible())await p.tap('#tableNav [data-map-part="plates"]');
   const album=await p.locator('#mapStage').boundingBox();
   assert.ok(album.width>0&&album.height>0);
   const view=await p.locator('#tableMap').evaluate(el=>[el.viewBox.baseVal.y,el.viewBox.baseVal.height]);
   assert.ok(view[0]<=473&&view[0]+view[1]>=874,'full plate area in view');
   await tray.first().tap();await p.locator('#mapStage').tap({position:{x:Math.round(album.width*.27),y:Math.round(album.height*.50)}});
   assert.equal(await placed.count(),1);
   const left=await placed.first().boundingBox();
   assert.ok(left.x+left.width<album.x+album.width*.5,'sticker on the left side of the place setting');
   const curry=p.locator('#tray').getByRole('button',{name:'かれーらいす',exact:true});await decoded(curry.locator('img'),'/sticker-curry-ramen-style.webp');
   const bowl=p.locator('#tray').getByRole('button',{name:'かつどん',exact:true}).locator('img');
   await decoded(bowl,'/sticker-katsudon-ramen-style.webp');
   await decoded(p.locator('#tray').getByRole('button',{name:'ぎょうざ',exact:true}).locator('img'),'/sticker-gyoza-ramen-style.webp');
   const appearance=async img=>img.evaluate(async el=>{
    await el.decode();
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d');ctx.drawImage(el,0,0);const pixels=ctx.getImageData(0,0,256,256).data;
    let l=255,t=255,r=0,b=0;
    for(let y=0;y<256;y++)for(let x=0;x<256;x++)if(pixels[(y*256+x)*4+3]>64){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
    const box=el.getBoundingClientRect(),slot=el.parentElement.getBoundingClientRect();
    return {width:(r-l+1)*box.width/256,height:(b-t+1)*box.height/256,noOverlap:box.top+box.height*(b+1)/256<=slot.bottom+.5,noClip:box.left+box.width*l/256>=slot.left-.5&&box.left+box.width*(r+1)/256<=slot.right+.5};
   });
   const dish=await appearance(curry.locator('img')),reference=await appearance(bowl);
   assert.ok(dish.width>=reference.width*.9&&dish.height>=reference.height*.72&&dish.noOverlap&&dish.noClip,JSON.stringify({width,height,dish,reference}));
   const r=await curry.boundingBox(),a={x:r.x+r.width/2,y:r.y+r.height/2},z={x:album.x+album.width*.74,y:album.y+album.height*.53};
   const send=(type,v)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:v?[v]:[]});
   await send('touchStart',a);for(let i=1;i<=8;i++)await send('touchMove',{x:a.x+(z.x-a.x)*i/8,y:a.y+(z.y-a.y)*i/8});await send('touchEnd');
   assert.equal(await placed.count(),2);
   await decoded(placed.last().locator('img'),'/sticker-curry-ramen-style.webp');
   const xy=await placed.last().boundingBox();assert.ok(xy.x+xy.width/2>album.x+album.width/2);
   assert.equal(await placed.last().locator('img').evaluate(el=>getComputedStyle(el).transform),'none');
   const riceball=await placed.first().boundingBox();
   const dumpling=p.locator('#tray').getByRole('button',{name:'ぎょうざ',exact:true});
   await dumpling.tap();await p.locator('#mapStage').tap({position:{x:Math.round(album.width*.42),y:Math.round(album.height*.72)}});
   assert.equal(await placed.count(),3);
   assert.ok(Math.abs((await placed.last().boundingBox()).width-riceball.width)<=.5,'placed gyoza is medium-sized');
   if(process.env.SCREENSHOTS&&width===393)await p.screenshot({path:'/tmp/table258-food.png'});
   await p.locator('#stickerPages button').getByText('のみもの').tap();
   await decoded(p.locator('#tray').getByRole('button',{name:'みず',exact:true}).locator('img'),'/drinking-water.webp');
   if(process.env.SCREENSHOTS&&width===393)await p.screenshot({path:'/tmp/table246-final.png'});
   await p.tap('#sceneGarden');await p.tap(width>=750&&height>=600?'[data-garden-shelf="orchard"]':'[data-garden="orchard"]');
   assert.deepEqual(await tray.evaluateAll(els=>els.map(e=>e.getAttribute('aria-label'))),['りんご','みかん','なし','もも','れもん','ばなな','ぶどう']);
   const mandarin=p.locator('#tray').getByRole('button',{name:'みかん',exact:true}).locator('.atlas');
   assert.match(await mandarin.evaluate(e=>e.style.backgroundImage),/words-05\.webp\?v=2/);
   assert.equal(await mandarin.evaluate(e=>e.style.backgroundPosition),'33.3333% 100%');
   assert.deepEqual(errors,[]);assert.equal(await p.evaluate(()=>scrollY),0);
   await c.close();console.log('PASS table placement, card art sharing, drinking water, whole fruit',width,height,offline?'offline':'online');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
