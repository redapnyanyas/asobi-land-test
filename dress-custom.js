'use strict';
// The game only receives normalized, locally decoded PNGs and bounded transforms.
function setupDressCharacters($,{base,presets,anchors,sets,draw,current,choose}){
 const picker=$('dressPicker'),editor=$('dressEditor'),people=$('dressPeople'),manage=$('dressManage');
 const record=$('dressRecord'),file=$('dressFile'),name=$('dressName'),save=$('dressSave'),remove=$('dressRemove');
 const part=$('dressPart'),preview=$('dressFit'),trial=$('dressTry'),guide=$('dressGuide'),message=$('dressMessage');
 const axes=['dressX','dressY','dressW','dressH'].map($);
 const groups={body:'キャラの画像全体',hat:'帽子・髪飾り',face:'眼鏡',top:'上の服・首飾り',bottom:'下の服',shoe:'靴',hand:'手に持つもの'};
 const normal=()=>[0,0,100,100];
 const initial=()=>Object.fromEntries(Object.keys(anchors).map(k=>[k,normal()]));
 const maxPeople=12,maxData=5*1024*1024,table='characters';
 const validName=value=>typeof value==='string'&&/^[ぁ-ゖァ-ヶーA-Za-z0-9 　]{1,12}$/u.test(value)&&value.trim()!=='';
 let rows=[],draft,drag,full=false,busy=false,generation=0;
 function valid(row){
  if(!row||!Number.isSafeInteger(row.id)||row.id<=0||!Number.isSafeInteger(row.rev)||row.rev<1||!validName(row.name))return false;
  if(!Object.keys(anchors).every(k=>{
   const a=row.fit?.[k];
   return Array.isArray(a)&&a.length===4&&a.every((v,i)=>Number.isInteger(v)&&v>=Number(axes[i].min)&&v<=Number(axes[i].max));
  }))return false;
  const url=row.data;
  if(typeof url!=='string'||url.length>maxData||!url.startsWith('data:image/png;')||!AsobiSecurity.storedImage(url))return false;
  const head=new DataView(Uint8Array.from(atob(url.split(',')[1].slice(0,32)),c=>c.charCodeAt(0)).buffer);
  return head.getUint32(16)===768&&head.getUint32(20)===1152;
 }
 function transaction(mode,work){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('asobi-dress-characters-v1',1);
   r.onupgradeneeded=()=>r.result.createObjectStore(table,{keyPath:'id',autoIncrement:true});
   r.onerror=()=>reject(r.error);
   r.onsuccess=()=>{
    const db=r.result;
    try{
     const tx=db.transaction(table,mode);
     let result;
     tx.oncomplete=()=>resolve(result);
     tx.onabort=()=>reject(tx.error||Error('conflict'));
     work(tx.objectStore(table),value=>{result=value});
    }catch(e){reject(e)}finally{db.close()}
   };
  });
 }
 function write(item,erase=false){
  return transaction('readwrite',(store,done)=>{
   if(!item.id){
    const count=store.count();
    count.onsuccess=()=>{
     if(count.result>=maxPeople)return store.transaction.abort();
     const add=store.add({...item,rev:1});
     add.onsuccess=()=>done({...item,id:add.result,rev:1});
    };
    return;
   }
   // Reject stale edits, including after another tab has removed a character.
   const read=store.get(item.id);
   read.onsuccess=()=>{
    if(read.result?.rev!==item.rev)return store.transaction.abort();
    if(erase){store.delete(item.id);return}
    const changed={...item,rev:item.rev+1};
    store.put(changed);done(changed);
   };
  });
 }
 function renderPeople(){
  people.replaceChildren();
  for(const who of [...presets,...rows]){
   const b=document.createElement('button');b.type='button';
   b.append(draw(who,null,false),document.createTextNode(who.name));
   b.setAttribute('aria-pressed',String(who.id===current().id));
   b.onclick=()=>{choose(who);picker.close();};
   people.append(b);
  }
 }
 $('dressCharacter').onclick=async()=>{
  const task=++generation;
  rows=[];renderPeople();manage.disabled=true;
  $('dressNotice').textContent='よみこみちゅう…';picker.showModal();
  try{
   const data=await transaction('readonly',(store,done)=>{
    const req=store.getAll(null,maxPeople);req.onsuccess=()=>done(req.result);
   });
   const loaded=[];
   for(const row of data){
    if(task!==generation)return;
    if(!valid(row))continue;
    const im=new Image();im.src=row.data;
    try{await im.decode();loaded.push(row)}catch{}
   }
   if(task!==generation)return;
   full=data.length>=maxPeople;rows=loaded;renderPeople();manage.disabled=false;
   $('dressNotice').textContent=loaded.length<data.length?'ひらけない えが あるよ':'';
  }catch{if(task===generation)$('dressNotice').textContent='ほぞんした えを ひらけません'}
 };
 $('dressPickerClose').onclick=()=>picker.close();
 picker.onclose=()=>{generation++;cancelHolds();};
 for(const event of ['blur','pagehide'])window.addEventListener(event,cancelHolds);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelHolds()});
 $('dressDownload').before(AsobiMedia.prompt('dress'));
 $('dressDownload').onclick=async()=>{
  try{
   const im=new Image();im.src=base.data;await im.decode();
   const cv=document.createElement('canvas');cv.width=1024;cv.height=1536;
   cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
   const link=document.createElement('a');link.download='asobi-dress-base.png';link.href=cv.toDataURL();
   document.body.append(link);link.click();link.remove();
  }catch{message.textContent='下絵を開けませんでした。'}
 };
 trial.add(new Option('着替え前',''));
 sets.forEach((label,i)=>trial.add(new Option(label,String(i))));
 for(const [key,label] of Object.entries(groups))part.add(new Option(label,key));
 function fit(){
  const who=draft.data?draft:base;
  const index=trial.value===''?null:Number(trial.value);
  preview.replaceChildren(draw(who,index,guide.checked&&!!draft.data));
  axes.forEach((axis,i)=>{axis.value=draft.fit[part.value][i]});
 }
 function lock(pending){
  busy=pending;
  save.disabled=pending||!draft.data;
  $('dressFitting').disabled=pending||!draft.data;
  for(const field of [record,file,name,remove])field.disabled=pending;
 }
 function reset(){
  generation++;drag=null;
  const old=rows.find(row=>row.id===Number(record.value));
  draft=old?{...old,fit:structuredClone(old.fit)}:{fit:initial()};
  file.value='';name.value=old?.name||'';
  part.value='body';trial.value='';guide.checked=false;remove.hidden=!old;
  message.textContent=old?'試着しながら調整できます。':'画像を選び、名前を付けてください（最大12人）。';
  lock(false);fit();$('dressForm').scrollTop=0;
 }
 record.onchange=reset;
 bindHold(manage,REGISTER_HOLD_MS,()=>{
  if(!picker.open||editor.open)return;
  record.replaceChildren(new Option('新しく登録',''));
  rows.forEach(row=>record.add(new Option(row.name,String(row.id))));
  record.value=rows.some(r=>r.id===current().id)?String(current().id):'';
  reset();editor.showModal();
 });
 let saving=false;
 $('dressCancel').onclick=()=>{if(!saving)editor.close()};
 editor.oncancel=e=>{if(saving)e.preventDefault()};
 editor.onclose=()=>{generation++;file.value='';preview.replaceChildren();drag=null;draft=null;};
 file.onchange=async()=>{
  const input=file.files[0];if(!input)return;
  const task=++generation;
  lock(true);message.textContent='画像を確認しています…';
  let im;
  try{
   im=await AsobiSecurity.bitmap(input);
   if(task!==generation)return;
   const cv=document.createElement('canvas');cv.width=768;cv.height=1152;
   const ctx=cv.getContext('2d'),scale=Math.min(cv.width/im.width,cv.height/im.height);
   const w=im.width*scale,h=im.height*scale;
   ctx.drawImage(im,(cv.width-w)/2,(cv.height-h)/2,w,h);
   const url=cv.toDataURL('image/png');
   if(url.length>maxData||!AsobiSecurity.storedImage(url))throw Error('image');
   draft.data=url;draft.fit=initial();part.value='body';trial.value='0';fit();
   message.textContent='セットを替えて位置を確認してください。';
  }catch{
   if(task===generation)message.textContent='画像を開けません。32MB以下の透過PNGなどを選んでください。';
  }finally{
   im?.close();
   if(task===generation){file.value='';lock(false)}
  }
 };
 trial.onchange=guide.onchange=fit;
 part.onchange=()=>{
  const key=part.value;
  if(key==='face')trial.value='1';
  else if(key==='hand'&&Number(trial.value)<3)trial.value='3';
  else if(key!=='body'&&!trial.value)trial.value='0';
  fit();
 };
 axes.forEach((axis,i)=>axis.oninput=()=>{draft.fit[part.value][i]=axis.valueAsNumber;fit()});
 $('dressFitReset').onclick=()=>{draft.fit[part.value]=normal();fit()};
 preview.onpointerdown=e=>{
  if(!draft.data||busy||!e.isPrimary||e.button!==0)return;
  const matrix=preview.firstElementChild.getScreenCTM();
  if(!matrix)return;
  preview.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:draft.fit[part.value].slice(),scale:matrix.a,key:part.value};
 };
 preview.onpointermove=e=>{
  if(drag?.id!==e.pointerId||drag.key!==part.value)return;
  [e.clientX-drag.x,e.clientY-drag.y].forEach((distance,i)=>{
   axes[i].value=String(Math.round(drag.origin[i]+distance/drag.scale));
   draft.fit[part.value][i]=axes[i].valueAsNumber;
  });
  fit();
 };
 preview.onlostpointercapture=preview.onpointerup=preview.onpointercancel=()=>{drag=null};
 async function commit(erase){
  if(busy||!draft.data)return;
  if(!erase){
   const label=name.value.trim().normalize('NFC');
   if(!validName(label)){message.textContent='名前はかな・英数字で1〜12文字です。';name.focus();return}
   if(!draft.id&&full){message.textContent='登録は12人までです。';return}
   draft.name=label;
  }
  saving=true;lock(true);
  try{
   if(erase&&!await AsobiMedia.confirmRemove(rows.find(r=>r.id===draft.id),'このキャラを削除しますか？'))return;
   const changed=await write(draft,erase);
   if(!erase)choose(changed);
   else if(current().id===draft.id)choose(base);
   editor.close();picker.close();
  }catch{message.textContent='保存できませんでした。空き容量や、別の画面での変更をご確認ください。'}
  finally{saving=false;lock(false)}
 }
 save.onclick=()=>commit(false);remove.onclick=()=>commit(true);
}
