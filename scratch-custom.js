// Scratch sheets have their own storage. Only re-encoded raster images cross the file boundary.
window.initScratchLibrary=function(updateGallery){
 'use strict';
 const node=(type,cls='',text='')=>{
  const n=document.createElement(type);if(cls)n.className=cls;if(text)n.textContent=text;return n;
 };
 function button(text,action,cls=''){
  const b=node('button',cls,text);b.type='button';if(action)b.onclick=action;return b;
 }
 const entry=button('🔒 とうろく',null,'scratch-manage');
 entry.id='scratchManage';entry.setAttribute('aria-label','すくらっちの とうろく（1びょう ながおし）');
 const heading=$('scratchGalleryTitle'),head=node('div','scratch-heading');
 heading.before(head);head.append(heading,entry);
 const panel=node('dialog','scratch-library'),toolbar=node('div','scratch-bar'),body=node('div','scratch-body');
 panel.setAttribute('aria-label','すくらっちぬりえの登録');
 const status=node('p','scratch-message');status.role='status';
 toolbar.append(node('strong','','スクラッチの登録'),button('とじる',()=>panel.close()));
 panel.append(toolbar,status,body);document.body.append(panel);
 const tip=text=>{status.textContent=text;status.scrollTop=0};
 let db,records=[],session=0,drag=null,writing=false;
 const open=new Promise((resolve,reject)=>{
  const req=indexedDB.open('asobi-scratch-v1',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('sheets',{keyPath:'id'});
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
 function transact(mode,callback){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('sheets',mode);
   let request;
   tx.oncomplete=()=>resolve(request?.result);tx.onabort=()=>reject(tx.error);
   try{request=callback(tx.objectStore('sheets'))}catch(e){tx.abort();reject(e)}
  });
 }
 const safe=r=>r&&typeof r.id==='string'&&/^[a-f0-9]{64}$/.test(r.id)&&
   typeof r.name==='string'&&r.name.length<=80&&Number.isFinite(r.order)&&
   AsobiSecurity.storedImage(r.color)&&(!r.lines||AsobiSecurity.storedImage(r.lines));
 async function refresh(){
  db=await open;
  const rows=await transact('readonly',s=>s.getAll());
  records=rows.filter(safe).sort((a,b)=>a.order-b.order);
  updateGallery(records);
 }
 const unavailable='この端末で画像を保存できません。空き容量やブラウザの設定をご確認ください。';
 const ready=refresh().then(()=>true,()=>false);
 function shelf(){
  if(!panel.open)return;
  body.replaceChildren();
  const choose=button('＋ 画像を選ぶ',()=>file.click(),'scratch-primary');
  const file=node('input');file.type='file';file.accept='image/*';file.multiple=true;file.hidden=true;file.id='scratchFiles';
  file.onchange=()=>{if(file.files.length)stage([...file.files]);};
  const tips=node('details'),how=node('summary','','カラー画像と線画の組み合わせ方');
  tips.append(how,node('p','','カラー画像だけで線画を自動作成します。線画があれば「くるま-color.png」と「くるま-line.png」のように名前をそろえて一緒に選びます。あとから手動で線画を選び直すこともできます。縦横比と絵の位置が同じ画像をお使いください。'));
  body.append(choose,file,tips);
  const prompt=window.AsobiMedia?.prompt?.('scratch');if(prompt)body.append(prompt);
  if(!records.length)return;
  const list=node('div','scratch-saved'),remove=button('選んだ画像を削除',confirmDelete,'scratch-delete');
  const selected=new Set();
  remove.disabled=true;
  body.append(node('h3','','登録した絵'),node('p','','≡ をドラッグして並べ替え。名前を変更するときは絵の下をタップします。'),list,remove);
  for(const r of records){
   const item=node('div','scratch-item'),mark=node('label'),check=node('input'),move=button('≡',null,'scratch-move');
   check.type='checkbox';check.setAttribute('aria-label',r.name+'を選ぶ');
   check.onchange=()=>{if(check.checked)selected.add(r);else selected.delete(r);remove.disabled=!selected.size;remove.textContent='選んだ画像を削除（'+selected.size+'枚）'};
   mark.append(check,photo(r.color));
   const rename=button(r.name,()=>{
    const text=window.prompt('名前を変更します',r.name)?.trim().slice(0,80);
    if(text&&text!==r.name)write(s=>{s.put({...r,name:text})},'名前を変更しました。');
   },'scratch-name');
   move.setAttribute('aria-label',r.name+'の並べ替え。矢印キーでも移動できます');
   item.append(mark,move,rename);list.append(item);
   move.onpointerdown=e=>{
    if(drag||writing||!e.isPrimary||e.button!==0)return;
    move.setPointerCapture(e.pointerId);drag={id:e.pointerId,item};item.classList.add('is-moving');
   };
   move.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const area=body.getBoundingClientRect();
    if(e.clientY<area.top+36)body.scrollTop-=14;
    if(e.clientY>area.bottom-36)body.scrollTop+=14;
    const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.scratch-item');
    if(hit&&list.contains(hit)){drag.target?.classList.remove('is-target');drag.target=hit;hit.classList.add('is-target')}
   };
   move.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const target=drag.target;cancelDrag();
    if(target&&list.contains(target))reorder(r,[...list.children].indexOf(target));
   };
   move.onpointercancel=move.onlostpointercapture=cancelDrag;
   move.onkeydown=e=>{
    const d={ArrowRight:1,ArrowLeft:-1,ArrowUp:-1,ArrowDown:1}[e.key];
    if(d){e.preventDefault();reorder(r,records.indexOf(r)+d)}
   };
  }
  function reorder(r,i){
   const old=records.indexOf(r);if(old===i||i<0||i>=records.length)return;
   const sorted=records.slice();sorted.splice(old,1);sorted.splice(i,0,r);
   write(s=>sorted.forEach((row,order)=>s.put({...row,order})),'並べ替えました。');
  }
  function confirmDelete(){
   const group=[...selected],images=node('div','scratch-saved');
   for(const r of group)images.append(photo(r.color,r.name));
   body.replaceChildren(node('h3','','この'+group.length+'枚を削除しますか？'),images,
    button('やめる',shelf),button(group.length+'枚を削除する',()=>write(s=>group.forEach(r=>s.delete(r.id)),group.length+'枚を削除しました。'),'scratch-delete'));
   body.scrollTop=0;
  }
 }
 function cancelDrag(){drag?.item.classList.remove('is-moving');drag?.target?.classList.remove('is-target');drag=null}
 function photo(src,name=''){
  const img=node('img');img.alt=name;img.draggable=false;img.src=src;return img;
 }
 async function write(edit,message){
  if(writing)return;
  writing=true;body.inert=true;
  try{await transact('readwrite',edit);await refresh();shelf();tip(message)}
  catch{tip('保存できませんでした。空き容量をご確認ください。別の画面で登録した場合は開き直してください。')}
  finally{writing=false;body.inert=false}
 }
 function canvas(w,h){const cv=node('canvas');cv.width=w;cv.height=h;return cv}
 async function raster(file,match){
  const image=await AsobiSecurity.load(file);
  const scale=Math.min(1,1024/Math.max(image.width,image.height));
  const w=match?.w||Math.max(1,Math.round(image.width*scale)),h=match?.h||Math.max(1,Math.round(image.height*scale));
  if(match&&Math.abs((image.width/image.height)/(w/h)-1)>.01)throw Error('縦横比の違う線画です。');
  if(Math.max(w,h)>Math.min(w,h)*20)throw Error('縦横比が大きすぎます。');
  const cv=canvas(w,h),ctx=cv.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);
  const data=cv.toDataURL('image/png');
  if(!AsobiSecurity.storedImage(data))throw Error('画像を保存できません。');
  if(match)return data;
  const hash=await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,w,h).data);
  const id=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  return {id,w,h,color:data};
 }
 function stem(file){
  const raw=file.name.replace(/\.[^.]+$/,'').normalize('NFKC').trim();
  const suffix=raw.match(/(?:[ _.-]+)(color|colour|カラー|いろ|線画|せんが|line|lines|outline|dry|lineart)$/i);
  const name=(suffix?raw.slice(0,suffix.index):raw)||'すくらっち';
  return {file,name:name.slice(0,80),key:name.toLowerCase(),line:!!suffix&&!/^(?:color|colour|カラー|いろ)$/i.test(suffix[1])};
 }
 async function stage(files){
  const ticket=++session;
  if(files.reduce((s,f)=>s+f.size,0)>80*1024*1024||files.length>32){tip('一度に選ぶ画像を32枚・合計80MB以内に分けてください。');return}
  body.replaceChildren();tip('画像を確認中…');
  const group=files.map(stem),selected=[],seen=new Set(records.map(r=>r.id));
  let duplicates=0,failures=0,used=0,lineErrors=0,bytes=0;
  for(const entry of group.filter(f=>!f.line)){
   if(ticket!==session)return;
   try{
    const row=await raster(entry.file);
    if(seen.has(row.id)){duplicates++;continue}
    seen.add(row.id);row.name=entry.name;row.use=true;
    const pair=group.find(f=>f.line&&f.key===entry.key);
    if(pair){
     used++;
     try{row.lines=await raster(pair.file,row)}catch{lineErrors++}
    }
    bytes+=row.color.length+(row.lines?.length||0);
    if(bytes>96000000)throw Error('too many');
    selected.push(row);
   }catch{failures++}
  }
  if(ticket!==session)return;
  const unused=group.filter(f=>f.line).length-used;
  tip([duplicates?'重複 '+duplicates+'枚を除外。':'',failures?'読み込めない画像 '+failures+'枚。':'',lineErrors?'線画 '+lineErrors+'枚はサイズ等を確認してください。自動線画を表示中です。':'',unused?'対応するカラー画像のない線画 '+unused+'枚。':''].join(''));
  if(!selected.length){shelf();return}
  const list=node('div','scratch-review'),save=button('登録する',()=>{
   const keep=selected.filter(r=>r.use);
   if(!keep.length)return;
   const start=records.reduce((n,r)=>Math.max(n,r.order+1),0);
   write(s=>keep.forEach(({id,name,color,lines},i)=>s.add({id,name,color,lines,order:start+i})),keep.length+'枚を登録しました。'+(duplicates?'重複 '+duplicates+'枚を除外しました。':''));
  },'scratch-primary');
  let processing=0;
  const count=()=>{const n=selected.filter(r=>r.use).length;save.disabled=!n||processing>0;save.textContent=n+'枚を登録する'};
  const actions=node('div','scratch-stage-actions');
  actions.append(button('やめる',()=>{session++;tip('');shelf()}),save);
  body.append(node('p','','不要な画像はチェックを外します。白黒の絵をこすると仕上がりを試せます。'),list,actions);
  body.scrollTop=0;
  for(const row of selected){
   const tile=node('section'),check=node('input'),label=node('label'),caption=node('p');
   check.type='checkbox';check.checked=true;check.onchange=()=>{row.use=check.checked;count()};
   label.append(check,document.createTextNode(row.name));
   const paint=node('div','scratch-test'),dry=canvas(300,300),wet=canvas(300,300);
   paint.append(wet,dry);
   const color=photo(row.color),lineChoice=node('input');
   lineChoice.type='file';lineChoice.accept='image/*';lineChoice.hidden=true;
   const auto=button('自動線画に戻す',()=>{row.lines=null;redraw()});
   const change=button('線画を選ぶ',()=>lineChoice.click());
   lineChoice.onchange=async()=>{
    const file=lineChoice.files?.[0];if(!file)return;
    lineChoice.value='';processing++;count();change.disabled=auto.disabled=true;
    try{const data=await raster(file,row);if(ticket!==session)return;row.lines=data;await redraw()}
    catch{tip('線画を使えません。画像の形式や縦横比を確認してください。')}
    finally{processing--;change.disabled=false;auto.disabled=!row.lines;count()}
   };
   async function redraw(){
    const c=wet.getContext('2d'),d=dry.getContext('2d');
    const scale=300/Math.max(row.w,row.h),w=row.w*scale,h=row.h*scale,x=(300-w)/2,y=(300-h)/2;
    c.fillStyle='white';c.fillRect(0,0,300,300);c.drawImage(color,x,y,w,h);
    d.fillStyle='white';d.fillRect(0,0,300,300);
    if(row.lines){
     const line=photo(row.lines);await line.decode();d.drawImage(line,x,y,w,h);
     c.save();c.globalCompositeOperation='multiply';c.drawImage(dry,0,0);c.restore();
    }else d.drawImage(drawScratchOutline(wet),0,0);
    auto.disabled=!row.lines;caption.textContent=row.lines?'指定した線画':'自動線画';
   }
   let finger;
   function rub(e){
    const b=dry.getBoundingClientRect(),ctx=dry.getContext('2d');
    ctx.save();ctx.globalCompositeOperation='destination-out';ctx.beginPath();
    ctx.arc((e.clientX-b.left)*300/b.width,(e.clientY-b.top)*300/b.height,25.5,0,Math.PI*2);ctx.fill();ctx.restore();
   }
   dry.onpointerdown=e=>{if(e.isPrimary){dry.setPointerCapture(e.pointerId);finger=e.pointerId;rub(e)}};
   dry.onpointermove=e=>{if(finger===e.pointerId)rub(e)};
   dry.onlostpointercapture=dry.onpointercancel=dry.onpointerup=()=>{finger=null};
   const pair=node('div','scratch-pair');pair.append(color,paint);
   tile.append(label,pair,caption,button('もう一度試す',redraw),lineChoice,change,auto);list.append(tile);
   processing++;count();
   try{await color.decode();await redraw()}catch{row.use=false;check.checked=false;check.disabled=true;caption.textContent='画像を確認できません。'}
   finally{processing--;count()}
   if(ticket!==session)return;
  }
 }
 bindHold(entry,REGISTER_HOLD_MS,async()=>{
  if(panel.open)return;
  session++;body.replaceChildren();panel.showModal();tip('読み込み中…');
  if(!await ready){tip(unavailable);return}
  if(panel.open){tip('');shelf()}
 });
 panel.addEventListener('close',()=>{session++;cancelDrag();body.replaceChildren()});
 document.addEventListener('asobi-leave',()=>{if(panel.open)panel.close()});
};
