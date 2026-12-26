'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const [width,height,insets] of [[320,568,[12,0,10,0]],[393,852,[44,0,34,0]],[568,320,[0,26,16,26]],[852,393,[0,44,21,44]],[834,1194,[25,0,20,0]],[1194,834,[24,0,20,0]]]){
   const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   await p.route('https://api.github.com/**',route=>route.abort());
   await p.goto(process.env.ASOBI_URL||'http://localhost:8000/');
   await p.waitForFunction(()=>!document.querySelector('#siteUpdated').textContent.includes('確認中'));
   for(const inset of [[0,0,0,0],insets]){
    const style=await p.addStyleTag({content:`#app{padding:${inset.map(x=>x+'px').join(' ')}!important}`});
    for(const update of ['', 'さいしんばんに こうしんしました']){
     await p.evaluate(update=>{document.querySelector('#updateStatus').textContent=update;},update);
     const m=await p.evaluate(([t,r,b,l])=>{
      const root=document.querySelector('#home');
      const cards=[...root.querySelectorAll('.home-tile')];
      const visible=(node,wantHit=true)=>{
       const x=node.getBoundingClientRect();
       return x.top>=t-.5&&x.left>=l-.5&&x.right<=innerWidth-r+.5&&x.bottom<=innerHeight-b+.5&&x.height>0&&x.width>0&&(!wantHit||node.contains(document.elementFromPoint(x.left+x.width/2,x.top+x.height/2)));
      };
      return {size:cards.length,broken:cards.filter(node=>{
       const rect=node.getBoundingClientRect(),art=node.querySelector('.home-art').getBoundingClientRect(),label=node.querySelector('.home-tile-name').getBoundingClientRect();
       return !visible(node)||art.top<rect.top+.1||(getComputedStyle(node).flexDirection==='row'?label.left<art.right-.1:label.top<art.bottom-.1)||label.bottom>rect.bottom||label.width>rect.width;
      }).map(node=>node.id||node.className),
      arts:new Set(cards.map(node=>node.querySelector('.home-art').getBoundingClientRect().width)).size,
      footer:['#siteUpdated','#pagesUpdated','#appUpdate'].every(s=>visible(root.querySelector(s))),
      noScroll:Math.abs(root.scrollHeight-root.clientHeight)<=1&&root.scrollTop===0&&scrollY===0};
     },inset);
     assert.deepEqual(m,{size:10,broken:[],arts:1,footer:true,noScroll:true},JSON.stringify({width,height,inset,update,m}));
     const letters=await p.evaluate(()=>['openKana','openABC'].map(id=>{
      const btn=document.getElementById(id),icon=btn.querySelector('.home-letter-icon'),bounds=btn.getBoundingClientRect();
      const glyphs=[...icon.children],rects=glyphs.map(g=>g.getBoundingClientRect()),slot=icon.getBoundingClientRect();
      const w=Math.max(...rects.map(r=>r.right))-Math.min(...rects.map(r=>r.left));
      const h=Math.max(...rects.map(r=>r.bottom))-Math.min(...rects.map(r=>r.top));
      const centerY=r=>r.top+r.height/2;
      const compact=w/h>.72&&w/h<1.42&&centerY(rects[2])-Math.max(centerY(rects[0]),centerY(rects[1]))>slot.height*.25;
      const texts=glyphs.map(g=>g.querySelector('svg text'));
      return {letters:texts.map(t=>t?.textContent).join(''),compact,liveText:!icon.querySelector('img,image,path')&&texts.every(t=>t!==null),
       fits:rects.every(r=>r.left>=bounds.left&&r.right<=bounds.right&&r.top>=bounds.top&&r.bottom<=bounds.bottom),
       widths:texts.map((t,i)=>{
        if(!t)return 0;
        const style=getComputedStyle(t),em=parseFloat(getComputedStyle(glyphs[i]).fontSize);
        return style.stroke==='rgb(99, 59, 37)'&&style.strokeLinejoin==='round'
         ?parseFloat(style.strokeWidth)*em/t.ownerSVGElement.viewBox.baseVal.width:0;
       })};
     }));
     assert.deepEqual(letters.map(({widths,...letter})=>letter),[
      {letters:'あいう',compact:true,liveText:true,fits:true},
      {letters:'ABC',compact:true,liveText:true,fits:true}
     ]);
     const widths=letters.flatMap(icon=>icon.widths);
     assert.ok(Math.min(...widths)>.5&&Math.max(...widths)-Math.min(...widths)<.02,JSON.stringify({width,height,inset,widths}));

    }
    await style.evaluate(e=>e.remove());
   }
   if(process.env.SCREENSHOTS&&(width===393||width===834))await p.screenshot({path:'/tmp/home257-'+width+'.png'});
   await p.close();console.log('PASS 10 fixed home tiles, equal art and update controls',width,height);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
