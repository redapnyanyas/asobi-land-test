'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[393,852],[834,1194]]){
   const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin);
   await page.waitForFunction(()=>navigator.serviceWorker.controller);
   if(width===393)await context.setOffline(true);
   await page.locator('a.soft').tap();
   for(let i=0;i<6;i++){
    await page.locator(`#choices [data-choice-index="${i}"]`).tap();
    const read=()=>page.evaluate(()=>['coneBack','coneFront','mainIceSvg'].map(id=>document.getElementById(id).innerHTML));
    const colors=page.locator('#sleeveRail button');
    await colors.first().tap();
    const bare=await read();
    await colors.nth(4).tap();
    assert.equal(await page.locator('#coneLipSvg image').last().getAttribute('href'),`sleeve-print-${i}.png`);
    const result=await page.evaluate(async i=>{
     const w=1086,h=1448,{x,y,w:sw,h:sh}=paperFrame(i);
     const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});ctx.canvas.width=w;ctx.canvas.height=h;
     const layers=['coneBack','coneFront'];
     async function draw(markups){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`${x} ${y} ${sw} ${sh}`);svg.setAttribute('preserveAspectRatio','none');
      svg.setAttribute('width',w);svg.setAttribute('height',h);svg.innerHTML=markups.join('');
      await Promise.all(Array.from(svg.querySelectorAll('image'),async node=>{
       const blob=await fetch(node.getAttribute('href')).then(r=>r.blob());
       const src=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob);});
       node.setAttribute('href',src);
      }));
      const im=new Image(),url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
      try{im.src=url;await im.decode();ctx.clearRect(0,0,w,h);ctx.drawImage(im,0,0,w,h);return ctx.getImageData(0,0,w,h).data;}finally{URL.revokeObjectURL(url);}
     }
     const original=await draw([coneSvg(i,false),coneSvg(i,true)]);
     const actual=await draw(layers.map(id=>document.getElementById(id).innerHTML));
     const paper=await draw([paperSleeve(i)]);
     const [lx,ly,a,b,c,d,rx,ry]=paperTopArcs[i];
     const rim=new Float64Array(w);
     for(let col=0;col<w;col++){
      if(col<=lx){rim[col]=ly;continue}if(col>=rx){rim[col]=ry;continue}
      let lo=0,hi=1;
      for(let j=0;j<17;j++){const t=(lo+hi)/2,u=1-t;
       if(u*u*u*lx+3*u*u*t*a+3*u*t*t*c+t*t*t*rx<col)lo=t;else hi=t;
      }
      const t=(lo+hi)/2,u=1-t;rim[col]=u*u*u*ly+3*u*u*t*b+3*u*t*t*d+t*t*t*ry;
     }
     let beyond=0,above=0,visible=0,originalFringe=0;
     for(let row=0;row<h;row++)for(let col=0;col<w;col++){
      const j=(row*w+col)*4;
      if(row>rim[col]+7){
       if(actual[j+3]>paper[j+3]+3)beyond++;
       if(original[j+3]>paper[j+3]+32)originalFringe++;
       if(paper[j+3]>200)visible++;
      }else if(row<rim[col]-3&&original[j+3]>16&&Math.abs(actual[j+3]-original[j+3])>3)above++;
     }
     return {beyond,above,visible,originalFringe};
    },i);
    assert.equal(result.beyond,0,JSON.stringify(result));
    assert.equal(result.above,0,JSON.stringify(result));
    assert(result.visible>60000&&result.originalFringe>1000,JSON.stringify(result));
    assert.equal((await read())[2],bare[2], 'ice is unchanged');
    const jpeg=await page.evaluate(async()=> (await renderIcePhoto(false)).toDataURL('image/jpeg').slice(0,32));
    assert(jpeg.startsWith('data:image/jpeg;base64,/9j/'));
    await colors.first().tap();
    assert.deepEqual(await read(),bare,'paper-off markup must be identical');
    console.log('PASS',width,height,i,'removed fringe pixels',result.originalFringe);
   }
   assert.deepEqual(errors,[]);await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
