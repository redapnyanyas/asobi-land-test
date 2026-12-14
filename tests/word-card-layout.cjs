const assert=require('node:assert/strict'),{chromium}=require('playwright');
const origin=process.env.ASOBI_TEST_ORIGIN||'http://127.0.0.1:8000/';
const names=['たぬき','ひょう','ひょう（雹）','りゃま','ひゅうがなつ','けむし','ちょうちんあんこう','りゅうせい','りゅう','さかな','ひよこ','たまご','どんぐり','まめ','きょうりゅう','かまめし','しょくぱん','りょうり','たこ','たこ（凧）','はな','はな（鼻）','ぱずる','かきごおり','かれーらいす','かどまつ','くりすますりーす'];
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});try{
 for (const [width,height] of [[320,568],[393,852],[568,320],[852,393],[834,1194],[1194,834]]){
  const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const p=await c.newPage();await p.goto(origin);await p.locator('#openKana').tap();await p.locator('#kanaWordToggle').tap();await p.evaluate(()=>document.fonts.ready);
  const layout=await p.evaluate(names=>{
    const r=[];for(const mode of [false,true]){
     setWordExpanded('kana',mode);
     for(const name of names){
      const k=Object.keys(wordTables.kana).find(k=>wordTables.kana[k].some(v=>v[0]===name));chooseWord('kana',k);
      const nodes=[...$('kanaWords').querySelectorAll('.word-card-group')];
      const badge=wordHomographHints.get(name)?.[0],shown=wordDisplay('kana',name);
      const box=nodes.find(e=>e.querySelector('.word-label')?.textContent===shown+(badge?'（'+badge+'）':''));
      if(!box){r.push([mode,name,'MISSING']);continue;}
      for(const cls of ['.word-label','.word-explain']){
       const node=box.querySelector(cls);
       if(node.scrollHeight>node.clientHeight+1||node.scrollWidth>node.clientWidth+1)r.push([mode,name,cls,node.clientWidth,node.scrollHeight,node.clientHeight,node.textContent]);
      }
     }
    }
    return r;
  },names);assert.deepEqual(layout,[],JSON.stringify({width,height,layout}));console.log('PASS',width,height,'definitions and homograph hints fit');await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
