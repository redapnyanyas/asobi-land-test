'use strict';
// Only these stores participate. Never copy preferences, credentials or other origin data.
const FamilyData=(()=>{
 const tables=[
  ['パズル','asobi-land-v1','pictures'],['ぬりえ','asobi-land-extra-v1','color'],
  ['なぞりがき','asobi-land-extra-v1','trace'],['スタンプ','asobi-land-extra-v1','stamp'],
  ['絵カード','asobi-custom-word-cards','cards'],['スクラッチ','asobi-scratch-v1','sheets'],
  ['きせかえ','asobi-dress-characters-v1','characters'],['太鼓のカスタム曲'],['ソフトクリームのかざり'],['かずつみきの顔・模様']
 ];
 const vault='asobi-family-v1:'+new URL('.',location.href).pathname;
 const bytes=s=>new TextEncoder().encode(s);
 const check=(ok,msg='登録データの形式を確認してください。')=>{if(!ok)throw Error(msg)};
 async function digest(s){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function transaction(i,mode,work){
  return new Promise((resolve,reject)=>{
   const [,name,table]=tables[i]||['',vault,'state'];
   const open=indexedDB.open(name,i>=1&&i<=3?2:1);
   open.onupgradeneeded=()=>{
    const db=open.result;
    for(const key of name===tables[1][1]?['color','trace','stamp']:[table]){
     if(!db.objectStoreNames.contains(key))db.createObjectStore(key,i===-1?undefined:{keyPath:i===4?'key':'id',autoIncrement:i===6});
    }
   };
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>{
    const db=open.result;
    try{
     const tx=db.transaction(table,mode);
     tx.onabort=()=>reject(tx.error||Error('保存内容が変わりました。もう一度同期してください。'));
     const result=work(tx.objectStore(table),tx);
     tx.oncomplete=()=>resolve(result?.result);
    }catch(e){reject(e)}finally{db.close()}
   };
  });
 }
 const has=k=>transaction(-1,'readonly',s=>s.count(k));
 const get=k=>transaction(-1,'readonly',s=>s.get(k));
 const save=updates=>transaction(-1,'readwrite',s=>{
  for(const [k,v] of Object.entries(updates))v==null?s.delete(k):s.put(v,k);
 });
 const songKey='asobi:taiko:1:customSongs';
 function songs(raw){
  check(raw.length<=10*65538+1);
  const rows=JSON.parse(raw);
  check(Array.isArray(rows)&&rows.length<=10&&new Set(rows.map(r=>r.name)).size===rows.length);
  return rows.map(r=>TaikoCustom.validate(r));
 }
 const softKey='soft_customs';
 const softRaw=()=>localStorage.getItem(softKey)??'[]';
 async function toppings(raw){
  const rows=JSON.parse(raw);
  check(Array.isArray(rows)&&rows.length<=2500);
  const result=[],used=new Set();
  for(const [rank,r] of rows.entries()){
   check(r&&AsobiSecurity.storedImage(r.data));
   // Legacy decorations have no ID. Keep it across browser image re-encoding.
   let id=r.id??await digest(r.data);
   while(used.has(id))id=await digest(id);
   used.add(id);
   result.push(clean(8,{...r,id,rank}));
  }
  return result;
 }
 // One replaceable skin. The local visibility switch is intentionally excluded.
 function skins(){
  const raw=localStorage.getItem(BlockSkin.key);
  return raw===null?[]:[clean(9,{id:'active',data:raw})];
 }
 const read=()=>Promise.all(tables.slice(0,7).map((_,i)=>transaction(i,'readonly',s=>s.getAll())).concat([songs(localStorage.getItem(songKey)??'[]'),toppings(softRaw()),skins()]));
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const key=(i,r)=>i===7?r.name:i===4?r.key:r.id;
 function clean(i,r){
  check(r&&typeof r==='object'&&!Array.isArray(r));
  if(i===9){
   check(r.id==='active');
   try{return {id:'active',data:JSON.stringify(BlockSkin.validate(r.data))}}
   catch{throw Error('かずつみきの顔・模様の形式を確認してください。')}
  }
  if(i===7){
   const song=TaikoCustom.validate(r);
   check(JSON.stringify(song).length<=65570);
   return song;
  }
  let item;
  if(i===8){
   check(typeof r.id==='string'&&/^[a-f0-9]{64}$/.test(r.id)&&Number.isSafeInteger(r.rank)&&r.rank>=0&&r.rank<2500);
   check(typeof r.name==='string'&&r.name.length<=128&&typeof r.data==='string'&&r.data.length<=524288);
   item={id:r.id,name:r.name,data:r.data,rank:r.rank};
  }else if(i===4){
   check(customWordName(r.name)===r.name&&customWordKey(r.name)===r.key);
   item={key:r.key,name:r.name,value:r.value};
  }else if(i===5){
   check(typeof r.id==='string'&&/^[a-f0-9]{64}$/.test(r.id)&&typeof r.name==='string'&&r.name.length<=80&&Number.isFinite(r.order));
   item={id:r.id,name:r.name,order:r.order,color:r.color,lines:r.lines??null};
  }else if(i===6){
   check(Number.isSafeInteger(r.id)&&r.id>0&&r.id<1e9&&Number.isSafeInteger(r.rev)&&r.rev>0&&
    typeof r.name==='string'&&r.name.trim()&&/^[ぁ-ゖァ-ヶーA-Za-z0-9 　]{1,12}$/u.test(r.name));
   const fit={};
   for(const k of ['body','hat','face','top','bottom','shoe','hand']){
    const a=r.fit?.[k];
    check(Array.isArray(a)&&a.length===4&&a.every((v,j)=>Number.isInteger(v)&&v>=[-360,-480,50,50][j]&&v<=[360,480,165,165][j]));
    fit[k]=a;
   }
   item={id:r.id,name:r.name,rev:r.rev,fit,data:r.data};
  }else{
   check(typeof r.id==='string'&&/^[a-zA-Z0-9._-]{1,100}$/.test(r.id));
   item={id:r.id,data:r.data};
   if(i===2){
    if(r.id===TraceCustom.cursorId)check(!r.drawing&&typeof r.data==='string'&&r.data.length<=524288&&r.data.startsWith('data:image/png;'));
    else if(r.drawing!==undefined)item.drawing=TraceCustom.validate(r.drawing);
   }
   if(i===0&&Number.isFinite(r.created))item.created=r.created;
  }
  if(i<5&&Number.isFinite(r.rank))item.rank=r.rank;
  for(const k of fields(i,item))check(AsobiSecurity.storedImage(item[k]));
  if(i===6)check(item.data.startsWith('data:image/png;')&&item.data.length<=5242880);
  return item;
 }
 const fields=(i,r)=>i===5?(r.lines==null?['color']:['color','lines']):[i===4?'value':'data'];
 async function receive(i,raw){
  const r=clean(i,raw);if(i===7||i===9)return r;
  for(const k of fields(i,r)){
   const [head,payload]=r[k].split(',');
   const file=new Blob([Uint8Array.from(atob(payload),c=>c.charCodeAt(0))],{type:head.slice(5,-7)});
   const tail=new Uint8Array(await file.slice(-12).arrayBuffer());
   if(file.type==='image/png')check(tail.join(',')==='0,0,0,0,73,69,78,68,174,66,96,130');
   if(file.type==='image/jpeg')check(tail[10]===255&&tail[11]===217);
   if(file.type==='image/webp')check(new DataView(await file.slice(0,8).arrayBuffer()).getUint32(4,true)+8===file.size);
   const im=await AsobiSecurity.load(file),c=document.createElement('canvas');
   check(im.width<=4096&&im.height<=4096&&im.width*im.height<=16777216);
   if(i===2&&r.id===TraceCustom.cursorId)check(im.width<=256&&im.height<=256);
   if(i===8)check(im.width<=240&&im.height<=240);
   if(i===6)check(im.width===768&&im.height===1152);
   c.width=im.width;c.height=im.height;
   c.getContext('2d').drawImage(im,0,0);
   r[k]=c.toDataURL(file.type,.97);c.width=c.height=1;
  }
  return clean(i,r);
 }
 const limits=(n,size)=>check(n<=2500&&size<=160*1024*1024,'同期上限（2,500件・160MB）を超えています。');
 async function entry(i,r){
  const row=clean(i,r),data=JSON.stringify(row);
  const id=i+':'+await digest(String(key(i,row)));
  return {i,id,row,source:r,hash:await digest(data),size:bytes(data).length};
 }
 async function inspect(all){
  const map=new Map();let size=0;
  for(const [i,rows] of all.entries())for(const row of rows){
   const e=await entry(i,row);size+=e.size;map.set(e.id,e);limits(map.size,size);
  }
  return map;
 }
 // Compare in the same write transaction. Never clear a store on an outdated read.
 async function replace(i,was,next){
  if(i===9){
   check(next.length<=1 && same(skins(),was),'かずつみきの顔・模様が変わりました。再同期してください。');
   if(next.length)localStorage.setItem(BlockSkin.key,clean(i,next[0]).data);
   else localStorage.removeItem(BlockSkin.key);
   return;
  }
  if(i===8){
   const raw=softRaw();
   check(same(await toppings(raw),was)&&raw===softRaw(),'かざりが変更されました。再同期してください。');
   try{localStorage.setItem(softKey,JSON.stringify(next))}
   catch{throw Error('かざりを保存できません。端末の空き容量を確認してください。')}
   return;
  }
  if(i===7){
   check(same(songs(localStorage.getItem(songKey)??'[]'),was));
   const raw=JSON.stringify(next);songs(raw);localStorage.setItem(songKey,raw);return;
  }
  return transaction(i,'readwrite',(s,tx)=>{
   const q=s.getAll();
   q.onsuccess=()=>{
    if(!same(q.result,was)){tx.abort();return}
    s.clear();for(const r of next)s.add(r);
   };
  });
 }
 function ordered(i,rows){
  if(i===8)return rows.sort((a,b)=>a.rank-b.rank).map((r,rank)=>{r.rank=rank;return r});
  return i===7?rows:rows.sort((a,b)=>indexedDB.cmp(key(i,a),key(i,b)))}
 async function recover(){
  const journal=await get('journal');if(!journal)return;
  await inspect(journal.before);
  const now=await read();
  for(const [i,old] of journal.before.entries()){
   if(same(now[i],old))continue;
   if(!same(old,journal.after[i])){
    check(same(now[i],journal.after[i]),'復旧中に別の変更がありました。自動同期を停止しています。');
    await replace(i,now[i],old);
   }
  }
  await save({journal:null});
 }
 async function apply(before,after,updates){
  const changed=after.map((rows,i)=>!same(before[i],ordered(i,rows)));
  if(!changed.some(Boolean)){await save(updates);return false}
  check(same(await read(),before),'別の画面で変更がありました。再同期してください。');
  await save({journal:{before,after}});
  try{
   for(const [i,different] of changed.entries())if(different)await replace(i,before[i],after[i]);
   await save({...updates,journal:null});
  }catch(e){await recover();throw e}
  return true;
 }
 return {tables,key,read,has,get,save,entry,inspect,receive,apply,recover,check,limits,digest,bytes};
})();
