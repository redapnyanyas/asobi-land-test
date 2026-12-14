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
       return !visible(node)||art.top<rect.top+.1||label.top<art.bottom||label.bottom>rect.bottom||label.width>rect.width;
      }).map(node=>node.id||node.className),
      arts:new Set(cards.map(node=>node.querySelector('.home-art').getBoundingClientRect().width)).size,
      footer:['#siteUpdated','#pagesUpdated','#appUpdate'].every(s=>visible(root.querySelector(s))),
      noScroll:Math.abs(root.scrollHeight-root.clientHeight)<=1&&root.scrollTop===0&&scrollY===0};
     },inset);
     assert.deepEqual(m,{size:8,broken:[],arts:1,footer:true,noScroll:true},JSON.stringify({width,height,inset,update,m}));
    }
    await style.evaluate(e=>e.remove());
   }
   await p.close();console.log('PASS 8 fixed home tiles, equal art and update controls',width,height);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
