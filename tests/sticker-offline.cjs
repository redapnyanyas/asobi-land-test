'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await b.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
  const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(7000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:22000});
  await ctx.setOffline(true);await p.reload();
  await p.locator('#openStickers img').evaluate(el=>el.decode());
  for(const [selector,file] of [['.home-tile.soft img','home-softserve-brown.webp'],['#openTrace img','home-pencil-brown.webp']]){
   const dimensions=await p.locator(selector).evaluate(async img=>{await img.decode();return [img.src.split('/').at(-1),img.naturalWidth,img.naturalHeight]});
   assert.deepEqual(dimensions,[file,256,256]);
  }
  const seasonCards=[
   ['kana','か','かどまつ','kadomatsu-card'],['kana','く','くりすますりーす','christmas-wreath-card'],
   ['abc','K','Kadomatsu','kadomatsu-card'],['abc','C','Christmas wreath','christmas-wreath-card']
  ];
  for(const [id,letter,word,file] of seasonCards){
   await p.tap(id==='kana'?'#openKana':'#openABC');
   await p.evaluate(([id,letter])=>{setWordMode(id,true);chooseWord(id,letter);setWordExpanded(id,true);},[id,letter]);
   const picture=p.locator('#'+id+'Words .word-card').filter({hasText:word}).locator('img');
   const result=await picture.evaluate(async img=>{await img.decode();return [img.getAttribute('src'),img.naturalWidth,img.naturalHeight];});
   assert.ok(result[0].endsWith('/word-art/'+file+'.webp'));
   assert.deepEqual(result.slice(1),[256,256]);
   await p.tap('#back');
  }

  await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');
  await p.tap('#freeMode');
  const place=()=>p.locator('#mapStage').tap();
  const tray=p.locator('#tray .sticker-choice');
  assert.equal(await tray.count(),8);
  await tray.first().tap();await place();
  assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  // The shared, versioned atlas also exists in the wholly offline install.
  const decodeArt=card=>card.locator('.art').evaluate(async el=>{
   if(el.tagName==='IMG')return el.decode();
   const url=getComputedStyle(el).backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
   const im=new Image();im.src=url;await im.decode();if(im.naturalWidth<1024)throw Error('Atlas did not decode');
  });
  await decodeArt(tray.first());
  await p.tap('#stickerHelp');await p.tap('#practice');
  assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await tray.nth(1).tap();await place();assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#practiceExit');
  assert.equal(await tray.first().getAttribute('aria-label'),'おにぎり');
  assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#sceneZoo');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await tray.first().tap();await place();assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#sceneAquarium');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  const checkSeaArt=async file=>{
   const image=tray.locator('img[src="sticker-art/'+file+'.webp"]');
   assert.deepEqual(await image.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}),[256,256]);
  };
  for(const name of ['dolphin-bold','jellyfish-bold','clownfish-bold'])await checkSeaArt(name);
  await p.locator('#stickerPages button').last().tap();
  await checkSeaArt('starfish-bold');
  assert.match(await tray.first().getAttribute('aria-label'),/たこ/);
  await p.tap('#sceneTown');
  assert.equal(await p.locator('#album .town').isVisible(),true);
  assert.match(await tray.first().getAttribute('aria-label'),/ぱとかー/);
  await p.tap('#sceneTable');assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('#undo');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await p.locator('#stickerPages button').getByText('ぱん',{exact:true}).tap();
  await tray.locator('img').first().evaluate(el=>el.decode());
  await p.tap('#sceneGarden');assert.equal(await p.locator('#gardenMap').getAttribute('viewBox'),'0 0 600 480');
  await p.tap('[data-garden="orchard"]');assert.equal(await p.locator('#gardenMap').getAttribute('viewBox'),'600 0 720 960');
  await tray.first().tap();
  const garden=await p.locator('#mapStage').boundingBox();
  await p.touchscreen.tap(garden.x+garden.width/2,garden.y+garden.height/2);
  assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.tap('[data-garden="flowers"]');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
  await p.tap('[data-garden="orchard"]');assert.equal(await p.locator('#placed .placed-sticker').count(),1);
  await p.locator('#freeModeBack').tap();await p.tap('#quizMode');
  await p.getByRole('button',{name:'えらぶ',exact:true}).tap();await p.tap('[data-group=season]');
  await p.getByText('おしょうがつ と クリスマス',{exact:true}).tap();
  const target=k=>p.locator('.sort-target[data-category='+k+']');
  for(const file of ['kadomatsu-card','christmas-wreath-card']){
   const picture=p.locator('#quizPlay img[src="word-art/'+file+'.webp"]').first();
   await picture.evaluate(img=>img.decode());
  }

  const hand=()=>p.locator('#quizCard .quiz-card:not(.spent)');
  assert.equal(await hand().count(),4);
  for(let n=0;n<4;n++){
   const card=hand().last(),name=(await card.innerText()).trim();
   const right=['かがみもち','おせちりょうり','かどまつ','だるま'].includes(name)?'newyear':'christmas';
   await decodeArt(card);await card.tap();
   if(n===0){
    await target(right==='newyear'?'christmas':'newyear').tap();
    assert.match(await p.locator('#quizStatus').innerText(),/おしい/);
    assert.equal(await hand().count(),4);
   }
   await target(right).tap();
  }
  assert.match(await p.locator('#quizStatus').innerText(),/ぜんぶ/);
  await p.tap('#restart');assert.equal(await hand().count(),4);
  await p.tap('#stickerHelp');await p.tap('#practiceQuiz');assert.equal(await hand().count(),1);
  await hand().first().tap();await target('newyear').tap();assert.match(await p.locator('#quizStatus').innerText(),/ぜんぶ/);
  await p.tap('#practiceExit');assert.equal(await hand().count(),4);
  await p.tap('#homeLink');await p.waitForURL('**/index.html');
  assert.equal(await p.locator('.home-tile').count(),10);assert.deepEqual(errors,[]);
  console.log('PASS installed PWA completely offline: home, four albums and pages, multi-sticker quiz, practice restoring and return');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
