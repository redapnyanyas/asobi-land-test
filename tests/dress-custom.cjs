'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:393,height:852},isMobile:true,hasTouch:true,acceptDownloads:true});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy/.test(m.text()))errors.push('CSP')});
  p.setDefaultTimeout(7000);
  const tap=id=>p.tap('#'+id);
  const picker=async()=>{await tap('dressCharacter');await p.waitForSelector('#dressManage:enabled')};
  const editor=async()=>{
   await p.locator('#dressManage').click({delay:1080});
   await p.waitForSelector('#dressEditor[open]');
  };
  const people=p.locator('#dressPeople button');
  const enter=async()=>{await tap('openStickers');await tap('dressMode')};
  await p.goto(origin);
  await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:40000});
  await ctx.setOffline(true);await p.reload();await enter();
  await tap('dressNext');
  const choice=p.locator('#dressChoices button');
  assert.deepEqual(await choice.allTextContents(),['しょうぼうし','けいさつかん','おいしゃさん','にんじゃ']);
  const checkSet=async(selector,i)=>p.waitForFunction(([selector,i])=>{
   const items=[...document.querySelectorAll(selector+' use')];
   return items.length===5&&items.every(n=>n.getAttribute('href').endsWith(String(i))&&n.getBBox().width>25);
  },[selector,i]);
  const toggleHat=async()=>{
   await p.locator('#dressTabs button').nth(1).tap();
   await choice.nth(3).tap();
   assert.equal(await p.locator('#dressStage use').count(),4);
   await tap('dressUndo');await checkSet('#dressStage',7);
   await p.locator('#dressTabs button').first().tap();
  };
  for(let i=0;i<3;i++){
   await choice.nth(i).tap();await picker();
   assert.equal(await people.count(),4);await people.nth(i+1).tap();
   await checkSet('#dressStage',i+4);
   assert.ok(await p.locator('#dressStage image[href$="dress-faces.webp"]').count());
  }
  for(let i=1;i<=5;i++){
   await p.locator('#dressTabs button').nth(i).tap();await tap('dressNext');
   assert.equal(await choice.count(),4);await choice.nth(0).tap();
   assert.ok(await p.locator('#dressStage use').nth(i-1).getAttribute('href').then(s=>s.endsWith('4')));
  }
  await p.locator('#dressTabs button').first().tap();
  assert.equal(await p.innerText('#dressPage'),'2 / 3');
  for(let person=0;person<4;person++){
   await picker();await people.nth(person).tap();
   await choice.nth(3).tap();await checkSet('#dressStage',7);await toggleHat();
   await tap('dressNext');
   assert.deepEqual(await choice.allTextContents(),['くるま','さっかー','きょうりゅう','でんしゃ']);
   for(let i=8;i<=11;i++){await choice.nth(i-8).tap();await checkSet('#dressStage',i)}
   await tap('dressPrev');
  }
  await picker();await tap('dressManage');await p.waitForTimeout(1050);
  assert.ok(!await p.isVisible('#dressEditor'));
  const target=await p.locator('#dressManage').boundingBox();
  await p.mouse.move(target.x+40,target.y+20);await p.mouse.down();await p.mouse.move(target.x+60,target.y+20);
  await p.waitForTimeout(1100);await p.mouse.up();assert.ok(!await p.isVisible('#dressEditor'));
  await editor();
  const download=p.waitForEvent('download');await tap('dressDownload');
  const result=await download;assert.equal(result.suggestedFilename(),'asobi-dress-base.png');
  const bytes=fs.readFileSync(await result.path());assert.equal(bytes.readUInt32BE(16),1024);assert.equal(bytes.readUInt32BE(20),1536);
  for(const buffer of [Buffer.from('<svg></svg>'),bytes.subarray(0,36)]){
   await p.setInputFiles('#dressFile',{name:'broken.png',mimeType:'image/png',buffer});
   await p.waitForSelector('#dressFile:enabled');
   assert.ok(await p.isDisabled('#dressSave'));assert.match(await p.innerText('#dressMessage'),/開けません/);
  }
  await p.setInputFiles('#dressFile',await result.path());await p.waitForSelector('#dressSave:enabled');
  await p.fill('#dressName','<tag>');await tap('dressSave');assert.match(await p.innerText('#dressMessage'),/名前/);
  await p.fill('#dressName','あお');
  assert.equal(await p.locator('#dressTry option').count(),13);
  for(let i=7;i<=11;i++){
   await p.selectOption('#dressTry',String(i));await checkSet('#dressFit',i);
  }
  await p.selectOption('#dressTry','4');await p.selectOption('#dressPart','hat');
  await p.check('#dressGuide');assert.equal(await p.locator('#dressFit image').count(),2);
  const area=await p.locator('#dressFit').boundingBox();
  await p.mouse.move(area.x+100,area.y+70);await p.mouse.down();await p.mouse.move(area.x+115,area.y+75);await p.mouse.up();
  const x=await p.inputValue('#dressX');assert.ok(Number(x)>0);
  await p.locator('#dressW').press('ArrowLeft');
  await p.setViewportSize({width:852,height:393});assert.equal(await p.inputValue('#dressX'),x);
  await tap('dressSave');await p.waitForSelector('#dressPicker',{state:'hidden'});
  await choice.nth(3).tap();await checkSet('#dressStage',7);await toggleHat();
  await tap('dressNext');await choice.nth(2).tap();await checkSet('#dressStage',10);
  assert.match(await p.locator('#dressStage use').first().getAttribute('transform'),/scale\(0.99 1\)/);
  await p.reload();await tap('dressMode');await picker();
  assert.equal(await people.count(),5);await people.last().tap();
  await picker();await editor();
  assert.equal(await p.inputValue('#dressName'),'あお');await p.selectOption('#dressPart','hat');
  assert.equal(await p.inputValue('#dressX'),x);
  await p.fill('#dressName','はな');await tap('dressSave');await picker();
  assert.equal(await people.last().textContent(),'はな');await editor();
  await tap('dressRemove');await p.tap('.media-window .media-head button');await p.waitForSelector('#dressSave:enabled');
  await tap('dressCancel');await p.waitForSelector('#dressEditor',{state:'hidden'});
  assert.equal(await people.count(),5);
  await editor();await tap('dressRemove');await p.tap('.media-danger');
  await p.waitForSelector('#dressPicker',{state:'hidden'});await picker();assert.equal(await people.count(),4);
  assert.deepEqual(errors,[]);console.log('PASS offline outfits, characters, long press, template, bad files, drag, resize, reload, edit, cancel and delete');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
