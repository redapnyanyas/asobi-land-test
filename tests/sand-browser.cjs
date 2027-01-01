// Serve this checkout on localhost:8000. Run with Playwright and CHROMIUM_PATH.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ASOBI_URL||'http://localhost:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(12000);
  p.on('pageerror',err=>errors.push(err.message));
  p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
  await p.route('https://**/*',r=>r.abort());
  await p.addInitScript(()=>{
   window.clips=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){window.clips.push(this.buffer?.duration);return start.apply(this,args)};
  });
  await p.goto(base);
  await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:60000});
  await ctx.setOffline(true);await p.reload();
  const tap=s=>p.locator(s).tap();
  const enterSand=async()=>{
   const sand=await p.locator('#openSand').evaluate(a=>a.href);
   await tap('#openSand');
   await p.waitForURL(sand,{timeout:6000});
   await tap('#choices button:first-child');
  };

  const home=await p.locator('#openSand img').evaluate(img=>img.src);
  assert.equal(await p.evaluate(()=>AsobiSecurity.storedImage('data:image/png;base64,AA==')),false);
  for(const [id,key] of [['kana','す'],['abc','S']]){
   await tap(id==='kana'?'#openKana':'#openABC');
   await p.evaluate(([id,key])=>{setWordMode(id,true);chooseWord(id,key);setWordExpanded(id,true)},[id,key]);
   const src=await p.locator('#'+id+'Words img[src$="sandbox.webp"]').evaluate(async img=>{await img.decode();return img.src});
   assert.equal(src,home);await tap('#back');
  }
  await enterSand();await p.waitForSelector('#materials button');
  assert.equal(await p.locator('#materials button').count(),16);
  assert.equal(await p.locator('#materials button:visible').count(),16);
  assert.equal(await p.locator('#tools button:visible').count(),5);
  await tap('#materials [aria-label="みず"]');
  assert.equal(await p.locator('#colors button:disabled').count(),13);
  await tap('#materials [aria-label="すな"]');
  await tap('#pause');await tap('#colors button:last-child');await tap('[data-brush="36"]');
  const point=await p.locator('#field').boundingBox();
  const session=await ctx.newCDPSession(p);
  const fingers=[.25,.75].map((n,id)=>({x:point.x+n*point.width,y:point.y+.3*point.height,id}));
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForTimeout(120);
  const pixels=()=>p.evaluate(()=>[.25,.75].map(x=>Array.from(field.getContext('2d').getImageData(field.width*x,field.height*.3,1,1).data)));
  const before=await pixels();
  assert.ok(before.every(a=>a.some((v,i)=>i%4===2&&v<240)));
  for(const [width,height] of [[375,667],[667,375],[852,393],[834,1194],[1194,834],[393,852]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(100);
   assert.deepEqual(await pixels(),before);
   assert.ok(await p.evaluate(()=>{
    const bottom=document.querySelector('#field').getBoundingClientRect().bottom;
    return [...document.querySelectorAll('#tools button')].every(b=>{
     const r=b.getBoundingClientRect();
     return r.top>=bottom&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&
      r.height>=44&&r.width>=44&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
   }));
   assert.ok(await p.evaluate(()=>field.clientWidth>200&&field.clientHeight>180&&!document.querySelector('#materials button:disabled')));
  }
  await tap('#empty');await tap('#settings');await tap('#effects');await tap('#voice');await tap('#audio form button');
  await tap('#tools [aria-label="せんぷうき"]');await tap('#direction');await tap('#field');
  await tap('#tools [aria-label="ばくだん"]');await p.locator('#field').tap({position:{x:60,y:100}});
  const previews=()=>p.locator('#choices img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
   await img.decode();return img.currentSrc.split('/').pop();
  })));
  const thumbnails=await previews();assert.deepEqual(thumbnails,'free bottle house volcano ice flowers rainbow fireworks popcorn thunder maze factory stone'.split(' ').map(k=>'map-'+k+'.webp'));
  const labels=['じゆうあそび','ゆらゆらボトル','かじのおうち','かざんのしま','こおりのうみ','おはなをそだてよう','にじいろのすな','はなびたいかい','ポップコーン','かみなり','かぜのめいろ','おはなのこうじょう','いしをつくろう'];
  assert.deepEqual(await p.locator('#choices button').allTextContents(),labels);
  // Exercise the real touch targets, including a tablet in landscape.
  await p.evaluate(()=>{
   const load=SandScenes.load;
   SandScenes.load=(...args)=>window.testScene=load(...args);
  });
  async function tapCell(x,y){
   const box=await p.locator('#field').boundingBox();
   await p.touchscreen.tap(box.x+box.width*x/180,box.y+box.height*y/150);
  }
  for(let i=0;i<labels.length;i++){
   await tap(i%2?'#scenes':'#back');assert.ok((await previews()).every((src,j)=>src===thumbnails[j]));await tap('#choices button:nth-child('+(i+1)+')');
   assert.equal(await p.locator('#scenes img').getAttribute('src'),'sand/'+thumbnails[i]);
   await tap('#reset');assert.equal(await p.locator('#scenes span').textContent(),await p.locator('#choices button').nth(i).textContent());
   const map=thumbnails[i];
   if(map==='map-free.webp'){
    await tap('#tools [aria-label="たいふう"]');await tapCell(90,75);
    assert.ok(await p.evaluate(()=>testScene.tools.length===1&&testScene.tools[0].t==='typhoon'&&testScene.tools[0].on));
    await tapCell(90,75);assert.ok(await p.evaluate(()=>!testScene.tools[0].on));
    await tap('#tools [aria-label="けしごむ"]');await tapCell(90,75);
    assert.equal(await p.evaluate(()=>testScene.tools.length),0);
   }
   if(map==='map-volcano.webp'){
    const lava=()=>p.evaluate(()=>testScene.grid.filter(t=>t===SandWorld.LAVA).length);
    const n=await lava();await tapCell(90,124);
    await p.waitForFunction(()=>testScene.time>40);
    assert.equal(await lava(),n);
   }
   if(map==='map-maze.webp'){
    assert.equal(await p.evaluate(()=>testScene.tools.filter(t=>!t.on).length),1);
    await tapCell(14,19);
    await p.waitForFunction(()=>testScene.grid.indexOf(SandWorld.SEED)%SandWorld.W>90);
    await tap('#reset');
    assert.ok(await p.evaluate(()=>testScene.tools.some(t=>!t.on)&&testScene.grid[17*SandWorld.W+46]===SandWorld.SEED));
   }
   if(map==='map-factory.webp'){
    for(const [width,height] of [[393,852],[1194,834]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(160);await tap('#reset');
     assert.ok(await p.evaluate(()=>!testScene.grid.includes(SandWorld.BRINE)));
     const stone=(x,y)=>p.evaluate(([x,y])=>testScene.grid[y*SandWorld.W+x]===SandWorld.ROCK,[x,y]);
     for(const [x,y] of [[113,26],[157,26],[124,65]]){
      if(y===65)await p.waitForFunction(()=>testScene.grid[60*SandWorld.W+124]===SandWorld.BRINE,null,{timeout:25000});
      assert.ok(await stone(x,y));await tapCell(x+.5,y+.5);
      assert.ok(!await stone(x,y));
     }
     await p.waitForFunction(()=>testScene.grid.includes(SandWorld.BRINE,93*SandWorld.W));
     assert.ok(!await stone(113,26)&&!await stone(157,26)&&!await stone(124,65));
    }
    await p.setViewportSize({width:393,height:852});
   }
  }
  await tap('#back');await tap('#picker a');await enterSand();await p.waitForSelector('#materials button');
  assert.equal(await p.locator('#scenes span').textContent(),'じゆうあそび');
  // The rain bed and the old pitched lightning crack are independent.
  await p.evaluate(()=>{window.weather=[];
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    weather.push({duration:this.buffer.duration,loop:this.loop,rate:this.playbackRate.value});
    return start.apply(this,args);
   };
  });
  await tap('#back');await tap('[data-map=thunder]');
  await p.waitForFunction(()=>weather.some(c=>c.loop)&&weather.some(c=>!c.loop&&Math.abs(c.rate-.82)<.001&&Math.abs(c.duration-1.5)<.01),null,{timeout:20000});
  await p.goto(base+'hide-find.html');await tap('#places button:first-child');
  await p.waitForSelector('#targets button');
  await p.evaluate(()=>{
   window.hints=[];
   const animate=Element.prototype.animate;
   Element.prototype.animate=function(...args){
    if(this.matches('#scene button canvas'))hints.push(this);
    return animate.apply(this,args);
   };
  });
  await tap('#targets button:first-child');
  assert.ok(await p.locator('#scene button canvas').first().evaluate(c=>hints.length===1&&hints[0]===c));
  await p.waitForFunction(()=>clips.length);
  await p.locator('#scene').tap({position:{x:28,y:25}});
  for(let i=0;i<3;i++)await p.locator('#scene button').nth(i).press('Enter');
  await p.waitForFunction(()=>clips.some(t=>t>4.9&&t<5.1));
  assert.equal(await p.locator('#targets button:disabled').count(),3);
  await tap('#again');await p.waitForSelector('#targets button:enabled');
  await p.goto(base+'blocks.html');await tap('#bounce');await p.waitForFunction(()=>clips.length>0);
  await p.evaluate(()=>BlockSound.impact(true,5,true));await p.waitForTimeout(220);
  await p.evaluate(()=>BlockSound.impact(false,5,true));await p.waitForFunction(()=>clips.length>=3);
  await p.waitForTimeout(200);const n=await p.evaluate(()=>clips.length);
  await tap('#bounce');await p.waitForTimeout(200);assert.equal(await p.evaluate(()=>clips.length),n);
  await tap('#field');await p.waitForFunction(()=>clips.some(t=>Math.abs(t-.4)<.01));
  assert.deepEqual(errors,[]);
  console.log('PASS offline cards, sandbox, two touches, rotation, 13 restarts, sound controls, hide hints, clear audio and trampoline');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
