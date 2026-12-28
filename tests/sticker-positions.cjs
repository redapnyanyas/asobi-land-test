'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://localhost:8000/';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[320,568],[393,852],[568,320],[834,1194]]){
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const p=await c.newPage(),touch=await c.newCDPSession(p),errors=[];
   p.setDefaultTimeout(6500);
   p.on('pageerror',e=>errors.push(e.message));
   const el=s=>p.locator(s);
   const center=async a=>{const r=await a.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
   const send=(type,v)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:v?[v]:[]});
   const letGoAt=async(a,b)=>{
    const start=await center(a);await send('touchStart',start);
    for(let i=1;i<=8;i++)await send('touchMove',{x:start.x+(b.x-start.x)*i/8,y:start.y+(b.y-start.y)*i/8});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   };
   const near=(a,b)=>assert.ok(Math.abs(a-b)<=1,JSON.stringify({a,b,width,height}));
   const same=async (node,box,point)=>{
    const r=await node.boundingBox();near(r.width,box.width);near(r.height,box.height);
    near(r.x+r.width/2,point.x);near(r.y+r.height/2,point.y);
   };
   await p.goto(origin);await p.tap('#openStickers');await p.waitForURL('**/stickers.html?*');await p.tap('#quizMode');
   await p.getByRole('button',{name:'えらぶ',exact:true}).tap();await p.tap('[data-group=season]');
   await p.getByText('おしょうがつ と クリスマス',{exact:true}).tap();
   const hand=el('.quiz-card'),target=name=>el('.sort-target[data-category="'+name+'"]');
   const category=label=>/もち|おせち|かどまつ|だるま/.test(label)?'newyear':'christmas';
   const sampleNames=async()=>Promise.all(['newyear','christmas'].map(async side=>{
    const area=target(side),image=area.locator('.quiz-example .art');
    assert.equal(await image.count(),2);
    await image.evaluateAll(nodes=>Promise.all(nodes.map(el=>{
     if(el instanceof HTMLImageElement)return el.decode();
     const atlas=new Image();atlas.src=el.style.backgroundImage.slice(5,-2);return atlas.decode();
    })));
    const label=await area.getAttribute('aria-label');
    return label.split('みほんは ')[1].split('、').slice(0,2);
   }));
   const checkExamples=async()=>{
    const samples=await sampleNames(),cards=(await hand.allTextContents()).map(text=>text.trim());
    assert.equal(new Set(samples.flat()).size,4);
    assert.ok(samples[0].every(s=>category(s)==='newyear')&&samples[1].every(s=>category(s)==='christmas'));
    assert.ok(samples.flat().every(example=>!cards.includes(example)),JSON.stringify({samples,cards}));
    assert.equal(await el('.quiz-placed').count(),0);
    const accepts=await el('.quiz-example').evaluateAll(nodes=>nodes.every(node=>{
     const r=node.getBoundingClientRect();
     return node.closest('.sort-target')===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.sort-target');
    }));
    assert.ok(accepts,'example artwork does not block the sorting area');
    return samples;
   };
   const liveExamples=await checkExamples();

   const board=await el('.quiz-board').evaluate(node=>{
    const [l,r]=[...node.querySelectorAll('.sort-target')];
    const a=l.getBoundingClientRect(),b=r.getBoundingClientRect();
    const divider={x:(a.right+b.left)/2,y:a.y+a.height/2};
    const style=e=>{const x=getComputedStyle(e);return [x.backgroundColor,x.borderRadius,x.boxShadow];};
    return {labels:[...node.querySelectorAll('.quiz-board-labels span')].map(n=>n.textContent),
     empty:[l.textContent,r.textContent],matching:JSON.stringify(style(l))===JSON.stringify(style(r)),
     flat:style(l).slice(1),divider,blocked:!document.elementFromPoint(divider.x,divider.y)?.closest('.sort-target'),
     gap:b.left-a.right,equal:Math.abs(a.width-b.width)<1&&a.height===b.height};
   });
   assert.deepEqual(board.labels,['おしょうがつ','クリスマス']);assert.deepEqual(board.empty,['','']);
   assert.ok(board.matching&&board.blocked&&board.equal&&board.gap===2,JSON.stringify(board));
   assert.deepEqual(board.flat,['0px','none']);
   if(process.env.SCREENSHOTS&&width===393)await p.screenshot({path:'/tmp/flatquiz245.png'});

   const newyear=[];for(let i=0;i<4;i++)if(category(await hand.nth(i).innerText())==='newyear')newyear.push(i);
   assert.equal(newyear.length,2);
   const [f,g]=newyear,first=hand.nth(f),second=hand.nth(g);
   const r=await target('newyear').boundingBox(),size=await first.locator('.art').boundingBox();
   const a={x:r.x+8,y:r.y+r.height*.34};
   await letGoAt(first,a);await same(el('.drag-ghost .art'),size,a);await send('touchEnd');
   const pasted=el('.quiz-placed[data-quiz-index="'+f+'"]');await same(pasted,size,a);
   const sameNode=await pasted.elementHandle();
   await letGoAt(second,board.divider);await send('touchEnd');assert.equal(await el('.quiz-placed').count(),1);assert.ok(await second.isVisible());
   const h=await target('christmas').boundingBox(),wrong={x:h.x+h.width/2,y:h.y+h.height/2};
   await letGoAt(second,wrong);await send('touchEnd');assert.match(await el('#quizStatus').innerText(),/おしい/);assert.equal(await el('.quiz-placed').count(),1);assert.ok(await second.isVisible());
   await same(pasted,size,a);
   // Overlapping correct placements are held at the exact chosen points.
   const q={x:14,y:Math.round(r.height*.34)+8};
   const originAbs=await target('newyear').evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x+e.clientLeft,y:b.y+e.clientTop};});
   const secondSize=await second.locator('.art').boundingBox();assert.equal(await second.getAttribute('aria-pressed'),'true');await target('newyear').tap({position:q});
   await same(el('.quiz-placed[data-quiz-index="'+g+'"]'),secondSize,{x:originAbs.x+q.x,y:originAbs.y+q.y});
   await same(pasted,size,a);assert.ok(await pasted.evaluate((node,saved)=>node===saved,sameNode));
   await p.tap('#stickerHelp');await p.tap('#practiceQuiz');
   assert.equal(await hand.count(),1);await checkExamples();
   await hand.first().tap();await target('newyear').tap();await p.tap('#practiceExit');
   assert.equal(await el('.quiz-placed').count(),2);await same(pasted,size,a);
   assert.deepEqual(await sampleNames(),liveExamples);
   // Preserve the printed size and proportional location when reoriented.
   if(width===393){
    const layer=await el('.sort-target.year .sorted').boundingBox();
    await p.setViewportSize({width:852,height:393});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const next=await el('.sort-target.year .sorted').boundingBox();
    await same(pasted,size,{x:next.x+(a.x-layer.x)*next.width/layer.width,y:next.y+(a.y-layer.y)*next.height/layer.height});
    await p.setViewportSize({width,height});
   }
   for(let i=0;i<4;i++)if(!newyear.includes(i)){
    await hand.nth(i).tap();await target('christmas').tap();
   }
   assert.match(await el('#quizStatus').innerText(),/ぜんぶ/);assert.equal(await el('.quiz-placed').count(),4);
   await same(pasted,size,a);await p.tap('#restart');assert.equal(await el('.quiz-placed').count(),0);
   await checkExamples();
   await el('#freeModeBack').tap();await p.tap('#freeMode');await p.tap('#sceneTown');
   assert.deepEqual(await el('#album [data-parking]').evaluateAll(nodes=>nodes.map(n=>n.dataset.parking)),['police','fire','hospital','factory','public']);
   assert.equal(await el('#album [data-place="bus-stop"]').count(),1);
   const pick=el('#tray button').first(),album=el('#album');
   await pick.tap();await album.tap();assert.equal(await el('#placed .flipped').count(),0);
   await p.tap('#flipSticker');assert.equal(await el('#flipSticker').getAttribute('aria-pressed'),'true');assert.ok(await pick.locator('.flipped').isVisible());
   await letGoAt(pick,await center(album));assert.ok(await el('.drag-ghost .flipped').isVisible());await send('touchEnd');
   assert.equal(await el('#placed .flipped').count(),1);
   await p.tap('#flipSticker');assert.equal(await pick.locator('.flipped').count(),0);assert.equal(await el('#placed .flipped').count(),1);
   await p.tap('#flipSticker');await p.tap('#stickerHelp');await p.tap('#practice');
   assert.equal(await el('#flipSticker').getAttribute('aria-pressed'),'false');await p.tap('#practiceExit');
   assert.equal(await el('#flipSticker').getAttribute('aria-pressed'),'true');assert.equal(await el('#placed .flipped').count(),1);
   assert.deepEqual(errors,[]);await c.close();console.log('PASS quiz exact geometry, wrong return, overlap, restart, separate practice, flip snapshot, town lots and bus stop',width,height);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
