'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[393,852],[568,320],[834,1194],[1194,834]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'});
   p.setDefaultTimeout(7000);
   await p.addInitScript(()=>{
    window.stickerNamesHeard=[];
    Object.defineProperty(window,'speechSynthesis',{value:{
     getVoices:()=>[{lang:'ja-JP',localService:false},{lang:'ja-JP',localService:true}],
     cancel:()=>{},speak:utterance=>stickerNamesHeard.push([utterance.text,utterance.voice.localService])
    }});
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
   });
   await p.goto(process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/');
   await p.tap('#openStickers');await p.tap('#freeMode');await p.tap('#sceneTown');
   const tray=p.locator('#tray');
   const geometry=await tray.getByRole('button').evaluateAll(buttons=>buttons.map(b=>{
    const art=b.querySelector('.art').getBoundingClientRect(),box=b.getBoundingClientRect();
    return {name:b.getAttribute('aria-label'),text:b.textContent.trim(),width:art.width,inside:art.left>=box.left&&art.right<=box.right&&art.top>=box.top&&art.bottom<=box.bottom};
   }));
   assert.ok(geometry.length>=5);
   assert.ok(geometry.every(x=>x.name&&!x.text&&x.inside&&x.width>=22&&Math.abs(x.width-geometry[0].width)<.1),JSON.stringify(geometry));
   const police=tray.getByRole('button',{name:'ぱとかー',exact:true});
   await police.tap();await p.waitForFunction(()=>stickerNamesHeard.length===1);
   assert.deepEqual(await p.evaluate(()=>stickerNamesHeard),[['ぱとかー',true]]);
   await p.tap('#mapStage');assert.equal(await p.locator('#placed .placed-sticker').count(),1);
   await p.tap('#flipSticker');await p.waitForTimeout(100);
   assert.equal(await p.evaluate(()=>stickerNamesHeard.length),1);
   await p.tap('#undo');assert.equal(await p.locator('#placed .placed-sticker').count(),0);
   if(process.env.SCREENSHOTS&&width===393)await p.screenshot({path:'/tmp/v261-town.png'});
   await p.close();console.log('PASS image-only town shelf and local name on tap',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
