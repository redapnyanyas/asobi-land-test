/* Run from the test checkout served on localhost:8000, as for smoke.cjs. */
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const origin='http://localhost:8000/';
const sizes=[[393,852],[852,393],[834,1194],[1194,834]];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:393,height:852},screen:{width:393,height:852}});
  page.setDefaultTimeout(7000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.route('https://**/*',route=>route.abort());
  const el=sel=>page.locator(sel),tap=sel=>el(sel).tap();
  const home=()=>page.goto(origin+'index.html');
  const resize=(width,height)=>page.setViewportSize({width,height});
  await page.addInitScript(()=>{
   window.wordsSpoken=[];
   Object.defineProperty(window,'speechSynthesis',{value:{
    speak:u=>wordsSpoken.push(u.text),cancel:()=>{window.stopped=true},getVoices:()=>[],addEventListener:()=>{}
   }});
  });
  for(const [w,h] of sizes){
   await resize(w,h);
   await home();await tap('#openColor');
   assert.equal(await el('#playGuide').isVisible(),false);
   await tap('#playHelp');assert.equal(await page.evaluate(()=>wordsSpoken.length),0);
   await tap('#guideRead');await tap('#guideClose');
   await tap('#colorTiles [aria-label="はくし"]');await tap('[data-tool=pen]');await tap('[data-brush="16"]');
   const centers=sel=>el(sel).evaluateAll(keys=>keys.map(key=>{
    const r=key.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];
   }));
   if(Math.min(w,h)>=600){
    const rail=await centers('[data-brush]'),paper=await el('#paintCanvas').boundingBox();
    await tap('[data-tool=stamp]');await tap('[data-stamp-size="150"]');
    for(const tab of ['#stampShapes','#stampCustom']){
     await tap(tab);assert.deepEqual(await centers('[data-stamp-size]'),rail);
     assert.deepEqual(await el('#paintCanvas').boundingBox(),paper);
    }
    await tap('[data-tool=pen]');
    assert.deepEqual(await centers('[data-brush]'),rail);
    assert.deepEqual(await page.evaluate(()=>[brush,stampSize]),[16,150]);
   }
   await tap('#paintCanvas');
   const snap=()=>page.evaluate(()=>[paintTool,brush,paintColor,paintHistory.length,paintFuture.length,paintLayer.toDataURL(),stampMode,stampSelected,stampSize]);
   await tap('#paintCanvas');await tap('#paintUndo');
   const before=await snap();assert.ok(before[3]>0&&before[4]>0);
   await tap('#playHelp');await tap('#guideTry');
   assert.ok(await el('#paintLesson').isVisible());
   assert.equal(await el('#playGuide').isVisible(),false);
   const stage=async index=>{
    assert.equal(await el('#paintLesson').getAttribute('data-step'),String(index));
    await page.waitForFunction(()=>!paintLessonState.frame);
    const bubble=el('#paintLessonBubble');
    assert.ok(await bubble.isVisible());
    const visible=await bubble.evaluate(node=>{
     const b=node.getBoundingClientRect(),tip=$('paintLessonTip'),exit=$('paintLessonExit');
     const target=document.querySelector('#coloring .paint-lesson-target')||(!$('paintLessonMarker').hidden?$('paintLessonMarker'):exit);
     const clear=el=>{const r=el.getBoundingClientRect();return b.top>=r.bottom||b.bottom<=r.top||b.right<=r.left||b.left>=r.right};
     return tip.contains(node)&&b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&
      getComputedStyle(node).pointerEvents==='none'&&clear(target)&&clear(exit)&&clear($('paintLessonSay'));
    });
    assert.ok(visible,'bubble must stay on screen and clear of controls on step '+index);
   };
   const marked=()=>tap('#coloring .paint-lesson-target');
   const car=async(x,y)=>{
    const point=await el('#paintCanvas').evaluate((can,[x,y])=>{const r=drawingRect(can);return [r.left+r.size*x/600,r.top+r.size*y/600]},[x,y]);
    await page.touchscreen.tap(...point);
   };
   const pixel=(x,y)=>el('#paintCanvas').evaluate((can,[x,y])=>[...can.getContext('2d').getImageData(x*2,y*2,1,1).data],[x,y]);
   const chooseColor=async(name,index)=>{
    if(await el('#paintColors.paint-lesson-target').count()){await marked();await stage(index)}
    assert.equal(await el('#palette .paint-lesson-target').getAttribute('aria-label'),name);
    await marked();
   };
   await stage(0);await tap('[data-tool=eraser]');await stage(0);
   await chooseColor('あお',0);await stage(1);await marked();await stage(2);
   await car(510,50);await stage(2); // Wrong place cannot stain the practice sheet.
   await car(206,346);await stage(3);
   assert.deepEqual(await pixel(206,346),[40,118,203,255]);
   assert.deepEqual(await pixel(394,346),[255,255,255,255]);
   assert.deepEqual(await pixel(300,346),[242,138,41,255]);
   await chooseColor('あか',3);await stage(4);await marked();await stage(5);
   await car(394,346);await stage(6);
   for(const x of [206,300,394])assert.deepEqual(await pixel(x,346),[233,52,50,255]);
   assert.deepEqual(await pixel(69,346),[57,45,48,255]);
   await marked();await stage(7);await marked();await stage(8);await marked();await stage(9);
   await car(300,118);await stage(10);
   assert.equal(await page.evaluate(()=>paintHistory.length),3);
   await marked();await stage(11);
   assert.deepEqual(await pixel(300,118),[255,255,255,255]);
   assert.ok((await el('#paintLessonTip').textContent()).includes('できたね'));
   await page.evaluate(()=>window.stopped=false);
   await tap('#paintLessonExit');await page.waitForFunction(()=>window.stopped);
   assert.deepEqual(await snap(),before);
   assert.equal(await el('#paintLesson').isVisible(),false);
   assert.equal(await el('#paintLessonBubble').isVisible(),false);
   await tap('#paintRedo');assert.equal((await snap())[4],0);
   await page.reload();await tap('#openColor');assert.equal(await el('#playGuide').isVisible(),false);
   await tap('#playHelp');await tap('#guideRead');await tap('#guideFromRead');
   await stage(0);await tap('#paintLessonExit');assert.ok(await el('#colorGallery:not(.hidden)').isVisible());
   await tap('#back');await tap('#openKana');
   await el('#kanaGrid button:not(:disabled)').first().tap();
   const text=await el('#kanaText').textContent();assert.ok(text.length);
   await tap('#playHelp');await tap('#guideClose');assert.equal(await el('#kanaText').textContent(),text);
   console.log('PASS help and drawing state',w,h);
  }
  await home();await page.waitForFunction(()=>!!db);
  await page.evaluate(async()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=840;
   await transact('readwrite',s=>s.put({id:'legacy',data:canvas.toDataURL('image/jpeg'),created:1}));
  });
  await page.reload();await tap('#start');await el('#tiles .tile').filter({has:el('img[src^="data:image/jpeg"]')}).tap();
  await tap('[data-mode=normal][data-size="3"]');
  assert.ok((await el('#referenceImg').getAttribute('src')).startsWith('data:image/jpeg;'));
  await tap('#referenceImg');await tap('#bigReference img');assert.ok(!await el('#bigReference').isVisible());
  await tap('#back');await tap('#back');
  await page.evaluate(()=>show('parent'));
  const picture=async(size,fallback)=>{
   const buffer=Buffer.from(await page.evaluate(w=>{
    const canvas=document.createElement('canvas');canvas.width=w+12;canvas.height=w;
    return canvas.toDataURL().split(',')[1];
   },size),'base64');
   if(fallback)await page.evaluate(()=>{
    const original=HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL=function(type,...rest){
     return original.call(this,type==='image/webp'?'image/png':type,...rest);
    };
   });
   await el('#file').setInputFiles({name:'crop.png',mimeType:'image/png',buffer});
   await tap('#cropSave');
   await el('#cropModal').waitFor({state:'hidden'});
   const stored=await page.evaluate(async()=>{
    const last=(await transact('readonly',s=>s.getAll())).sort((a,b)=>b.created-a.created)[0];
    const img=new Image();img.src=last.data;await img.decode();
    return [img.width,img.height,last.data.slice(0,last.data.indexOf(';'))];
   });
   const edge=Math.min(2048,size);assert.deepEqual(stored,[edge,edge,'data:image/'+(fallback?'jpeg':'webp')]);
  };
  await picture(2120,false);await picture(318,false);await picture(427,true);
  assert.ok(await page.evaluate(async()=>!!(await transact('readonly',s=>s.get('legacy')))));
  console.log('PASS legacy JPEG, crop source cap and WebP/JPEG fallback');

  await home();await tap('a.soft');
  await page.waitForURL('**/softcream.html*');
  for(const [w,h] of sizes){
   await resize(w,h);const tablet=Math.min(w,h)>600;
   const widths=[];
   for(let i=0;i<5;i++){
    const key=el('#steps button').nth(i);
    assert.ok(await key.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));
    await key.tap();
    if(i===2){await tap('#mixTwo');assert.equal(await el('#choices button').count(),20)}
    const size=await el('#photoOpen').boundingBox();widths.push([size.width,size.height]);
    for(const s of ['#steps','.menu','#choices']){
     const scroll=await el(s).evaluate(b=>[b.scrollWidth-b.clientWidth,b.scrollHeight-b.clientHeight]);
     assert.ok(Math.max(...scroll)<=1,JSON.stringify({w,h,s,i,scroll}));
    }
   }
   assert.ok(widths.every(([w,h])=>Math.abs(w-widths[0][0])<1&&h===widths[0][1]));
   if(!tablet){assert.ok(!await el('#decorPresetButtons').isVisible());await tap('#presetOpen');await tap('#presetDialog [data-close]')}
   console.log('PASS steps and grids',w,h);
  }
  await resize(393,852);
  await tap('#steps button:first-child');await tap('#sleeveRail button:nth-of-type(2)');
  await tap('#sceneOpen');await tap('#sceneGrid button:nth-child(2)');
  await tap('#steps button:nth-child(5)');await tap('#choices button:nth-child(3)');
  await page.evaluate(()=>{
   Object.defineProperty(navigator,'canShare',{value:()=>true});
   Object.defineProperty(navigator,'share',{value:async()=>{throw new DOMException('blocked','NotAllowedError')}});
  });
  const download=async(selector,name)=>{
   const [file]=await Promise.all([page.waitForEvent('download'),tap(selector)]);
   assert.equal(file.suggestedFilename(),name);
   const bytes=await fs.readFile(await file.path());
   assert.deepEqual([...bytes.slice(0,3)],[255,216,255]);assert.ok(bytes.length>5000);
  };
  await tap('button[onclick="save()"]');await tap('#saveShare');
  await download('#saveDirect','softcream.jpg');
  await tap('#saveWall');await tap('#wallPattern button:nth-child(2)');await tap('#wallColors button:nth-child(3)');
  await download('#saveDirect','softcream-wallpaper.jpg');
  assert.deepEqual(await el('#savePreview').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}),[1080,2341]);
  await tap('#saveDialog [data-close]');
  await page.evaluate(()=>{
   const cv=document.createElement('canvas');cv.width=320;cv.height=240;
   const context=cv.getContext('2d');window.stream=cv.captureStream(5);
   const interval=setInterval(()=>{context.fillStyle='#acccee';context.fillRect(0,0,320,240);
    if(!stream.active)clearInterval(interval);
   },120);
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>stream}});
  });
  await tap('#photoOpen');await tap('#photoSnap:not([disabled])');await tap('#photoSave');
  await download('#photoDirect','ice-portrait.jpg');assert.ok(await page.evaluate(()=>!stream.active));
  await tap('#photoClose');
  console.log('PASS failed share fallback, portrait wallpaper and camera release');

  await page.evaluate(()=>localStorage.setItem('asobi-test-soft-decor-v1',JSON.stringify([
   {name:'bad',items:[{rx:Infinity,ry:0,layer:'front',index:-1,key:'not-a-picture'}]}
  ])));
  await page.goto(origin+'softcream-adjust.html');await tap('a[href="softcream.html?adjust=decor"]');
  await tap('#choices button:first-child');await tap('#presetManage');
  assert.equal(await el('#presetList button').count(),0);
  await el('#presetName').fill('<b>カフェ</b>');await tap('#presetSave');
  await el('#presetList strong').waitFor();assert.equal(await el('#presetList b').count(),0);
  await page.reload();await tap('#presetOpen');await tap('.saved-preset');
  await el('#decorLayer .decor').first().waitFor();
  assert.equal(await page.evaluate(()=>decors[0].kind),'biscuit');
  await tap('#presetManage');await el('#presetList button').first().tap();
  await tap('#choices button:nth-child(3)');
  await page.evaluate(()=>toggleCustomPanel());await tap('#presetManage');
  await el('#presetList button').nth(1).tap();await page.waitForFunction(()=>arrangements[0]?.items.length===2);
  await el('#presetList button').nth(2).tap();assert.equal(await el('#presetList button').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS saved preset create/reload/apply/edit/delete and invalid input');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
