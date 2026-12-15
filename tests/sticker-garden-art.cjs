'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:375,height:667},hasTouch:true,isMobile:true});
  const p=await ctx.newPage();p.setDefaultTimeout(8000);
  await p.goto(origin);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:25000});
  await ctx.setOffline(true);await p.reload();
  const word=(id,name)=>p.locator('#'+id+'Words .word-card').filter({has:p.locator('.word-label',{hasText:new RegExp('^'+name+'$')})});
  const check=async(locator,file)=>{
   const shape=await locator.evaluate(async el=>{
    await el.decode();
    const c=document.createElement('canvas');c.width=el.naturalWidth;c.height=el.naturalHeight;
    const g=c.getContext('2d');g.drawImage(el,0,0);
    const cornerAlpha=[[0,0],[255,0],[0,255],[255,255]].map(([x,y])=>g.getImageData(x,y,1,1).data[3]);
    return {file:new URL(el.src).pathname,width:c.width,height:c.height,cornerAlpha};
   });
   assert.ok(shape.file.endsWith('/'+file));assert.deepEqual([shape.width,shape.height,...shape.cornerAlpha],[256,256,0,0,0,0]);
  };
  for(const [id,toggle,key,name] of [['kana','#openKana','ひ','ひまわり'],['abc','#openABC','S','Sunflower']]){
   await p.tap(toggle);await p.evaluate(([id,key])=>{setWordMode(id,true);chooseWord(id,key);setWordExpanded(id,true)},[id,key]);
   await check(word(id,name).locator('img'),'word-art/sunflower-clear.webp');await p.tap('#back');
  }
  await p.tap('#openKana');
  for(const [letter,name,asset] of [['は','はな','flower.webp'],['きゅ','きゅうり','words-11.webp'],['さ','さくら','words-02.webp']]){
   await p.evaluate(letter=>{setWordMode('kana',true);chooseWord('kana',letter);setWordExpanded('kana',true)},letter);
   const picture=name==='はな'?p.locator('#kanaWords .word-card img[src$="flower.webp"]'):word('kana',name).locator('img,.word-picture').first();
   const value=await picture.evaluate(el=>el.getAttribute('src')||el.style.backgroundImage);
   assert.ok(value?.includes(asset),JSON.stringify({name,value,asset}));
  }
  await p.tap('#back');
  await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await p.tap('#freeMode');
  await p.locator('#stickerPages button').filter({hasText:'のみもの'}).tap();
  const milk=p.locator('#tray').getByRole('button',{name:'ぎゅうにゅう',exact:true}).locator('img');
  await check(milk,'sticker-art/milk-glass.webp');
  const [glass,liquid]=await milk.evaluate(el=>{
   const c=document.createElement('canvas');c.width=c.height=256;
   const g=c.getContext('2d');g.drawImage(el,0,0);return [48,160].map(y=>g.getImageData(128,y,1,1).data[3]);
  });
  assert.ok(glass<160&&liquid>240,JSON.stringify({glass,liquid}));
  await p.tap('#sceneGarden');
  const tray=n=>p.locator('#tray').getByRole('button',{name:n,exact:true}),screen=p.locator('#mapStage');
  const lay=async(n,file,x,y)=>{
   const tile=tray(n);await check(tile.locator('img'),file);await tile.tap();
   const r=await screen.boundingBox();await p.touchscreen.tap(r.x+r.width*x,r.y+r.height*y);
   await check(p.locator('#placed .placed-sticker img').last(),file);
  };
  await lay('きゅうり','sticker-art/cucumber-vine.webp',.51,.55);
  if(process.env.SCREENSHOTS)await p.screenshot({path:'/tmp/v252-field-screen.png'});
  await p.tap('[data-garden="flowers"]');
  await lay('はな','sticker-art/garden-flowers.webp',.25,.38);
  await lay('ひまわり','word-art/sunflower-clear.webp',.51,.59);
  await lay('さくら','sticker-art/cherry-tree.webp',.73,.48);
  if(process.env.SCREENSHOTS)await p.screenshot({path:'/tmp/v252-flower-screen.png'});
  console.log('PASS offline presets, distinct garden variants, transparent corners and actual placement');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
