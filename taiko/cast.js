'use strict';
// Keep only ordered identifiers. The picture-card and stamp libraries own the images.
function TaikoCast({art,read,save,choose}){
 const $=id=>document.getElementById(id),picker=$('picker'),limit=10;
 const animals=art.defaults.map((key,i)=>({id:'animals:'+key,art:key,name:['うさぎ','くま','ペンギン','きつね','パンダ','いぬ','ねこ','ひよこ'][i]}));
 const validKey=k=>typeof k==='string'&&k.length>0&&k.length<200;
 function clean(row){
  const seen=new Set();
  return Array.from({length:limit},(_,i)=>{
   const id=Array.isArray(row)?row[i]:null;
   if(typeof id!=='string'||id.length>206||!(/^(cards|stamps):.+/.test(id)||animals.some(a=>a.id===id))||seen.has(id))return null;
   seen.add(id);return id;
  });
 }
 const pref=read('castSets',null),legacy=clean(read('cast',[]));
 const stored=Array.isArray(pref?.sets)&&pref.sets.length===4;
 let sets=Array.from({length:4},(_,i)=>clean(stored?pref.sets[i]:i?[]:legacy));
 let active=stored&&Number.isInteger(pref.active)&&pref.active>=0&&pref.active<=4?pref.active:legacy.some(Boolean)?1:0;
 let cast=art.defaults,recommended=[],draft,which,source,page,selected,drag,session=0;
 const catalog={animals},rows=new Map(),cache=new Map();
 // A missing library is normal on a new device. Never create an empty database.
 function library(source,selected){
  const [name,store]=source==='cards'?['asobi-custom-word-cards','cards']:['asobi-land-extra-v1','stamp'];
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open(name);let absent=false;
   req.onupgradeneeded=()=>{absent=true;req.transaction.abort()};
   req.onerror=()=>absent?resolve([]):reject(req.error);
   req.onblocked=()=>reject(Error('blocked'));
   req.onsuccess=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains(store)){db.close();resolve([]);return}
    const result=[],cursor=db.transaction(store).objectStore(store).openCursor();db.close();
    let bytes=0;
    cursor.onerror=()=>reject(cursor.error);
    cursor.onsuccess=()=>{
     const cur=cursor.result;
     if(!cur||result.length>=(source==='cards'?2000:100)){resolve(AsobiMedia.sorted(result));return}
     const v=cur.value,key=source==='cards'?v?.key:v?.id;
     if(!validKey(key)){cur.continue();return}
     const id=source+':'+key,data=source==='cards'?v?.value:v?.data;
     if((!selected||selected.has(id))&&typeof data==='string'&&data.length<=8388608&&bytes+data.length<=67108864&&AsobiSecurity.storedImage(data)){
      bytes+=data.length;
      result.push({id,data,rank:v.rank,name:typeof v.name==='string'?v.name.slice(0,80):source==='cards'?key:'スタンプ'});
     }
     cur.continue();
    };
   };
  });
 }
 function picture(row){
  if(!row)return Promise.resolve(null);
  if(row.art)return Promise.resolve(row.art);
  if(!cache.has(row)){
   if(cache.size>=40)cache.delete(cache.keys().next().value);
   cache.set(row,art.custom(row.data).catch(()=>null));
  }
  return cache.get(row);
 }
 async function actors(list,map){
  const result=[];
  for(const id of list){
   const image=id&&await picture(map.get(id));
   if(image)result.push(image);
   if(result.length>=limit)break;
  }
  return result;
 }
 async function load(){
  const ids=sets[active-1]?.filter(Boolean)||[],filter=new Set(ids);
  const map=new Map(animals.map(row=>[row.id,row]));
  for(const source of ['stamps','cards']){
   if(!ids.some(id=>id.startsWith(source+':')))continue;
   for(const row of await library(source,filter))map.set(row.id,row);
  }
  const list=await actors(ids,map);
  if(!list.length){
   const stamps=await library('stamps');
   list.push(...await actors(stamps.map(r=>r.id),new Map(stamps.map(row=>[row.id,row]))));
  }
  cast=list.length?list:art.defaults;
  cache.clear();
 }
 const lineup=()=>which?draft[which-1]:recommended;
 function change(){
  if(which)return true;
  const i=draft.findIndex(row=>!row.some(Boolean));
  if(i<0){$('amount').textContent='セットを えらんでね';return false}
  draft[i]=recommended.slice();which=i+1;return true;
 }
 function place(id,to){
  if(!id||to<0||to>=limit||!change())return;
  const row=lineup(),from=row.indexOf(id);
  if(from>=0)row[from]=row[to];
  row[to]=id;selected=-1;render();
 }
 function tapSlot(i){
  const row=lineup();
  if(selected===i)selected=-1;
  else if(selected>=0&&row[selected])return place(row[selected],i);
  else selected=i;
  render();
 }
 function add(id){
  const row=lineup(),i=row.indexOf(id);
  if(selected>=0)return place(id,selected);
  if(i>=0){selected=i;render();return}
  const target=row.indexOf(null);
  if(target<0){$('amount').textContent='いれかえる わくを おしてね';return}
  place(id,target);
 }
 function stopDrag(){
  drag?.ghost?.remove();drag?.over?.classList.remove('over');drag=null;
 }
 function tile(id,index){
  const b=document.createElement('button'),row=rows.get(id),slot=index!==undefined;
  b.type='button';
  const text=document.createElement('span');
  text.textContent=slot?String(index+1):row.name;
  b.append(text);
  if(slot){
   b.dataset.slot=index;
   b.setAttribute('aria-label',(index+1)+'ばん '+(row?.name||(id?'みつからない':'あき')));
   b.classList.toggle('chosen',selected===index);
  }else b.setAttribute('aria-pressed',String(lineup().includes(id)));
  let moved=false;
  b.onclick=e=>{if(!moved||!e.detail)slot?tapSlot(index):add(id)};
  if(!id)return b;
  const cv=document.createElement('canvas');b.prepend(cv);
  picture(row).then(img=>{
   if(!cv.isConnected)return;
   if(img)art.icon(cv,img);
   else{cv.replaceWith(document.createTextNode('？'));if(!slot)b.disabled=true}
  });
  b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||drag)return;
   moved=false;b.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  b.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
   if(!moved){
    moved=true;
    const ghost=drag.ghost=document.createElement('canvas');
    ghost.width=ghost.height=140;ghost.className='castGhost';
    ghost.getContext('2d').drawImage(cv,0,0,140,140);picker.append(ghost);
   }
   const rect=picker.getBoundingClientRect();
   drag.ghost.style.left=(e.clientX-rect.left)+'px';drag.ghost.style.top=(e.clientY-rect.top)+'px';
   drag.over?.classList.remove('over');
   drag.over=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
   drag.over?.classList.add('over');
  };
  b.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-slot]');
   stopDrag();
   if(moved&&target)place(id,Number(target.dataset.slot));
  };
  b.onpointercancel=b.onlostpointercapture=e=>{if(drag?.id===e.pointerId)stopDrag()};
  return b;
 }
 function render(){
  stopDrag();
  const row=lineup();
  [...$('sets').children].forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===which));
   b.classList.toggle('saved',!!i&&draft[i-1].some(Boolean));
  });
  $('slots').replaceChildren(...row.map((id,i)=>tile(id,i)));
  $('amount').textContent=selected>=0?(selected+1)+'ばん　いれかえよう':'わくに うごかそう';
  $('remove').disabled=!row[selected];
  $('save').disabled=!!which&&!row.some(Boolean);
  for(const b of $('sources').children)b.setAttribute('aria-pressed',String(b.id===source));
  const list=catalog[source],size=matchMedia('(max-height: 490px) and (orientation: landscape)').matches?8:10;
  const pages=Math.max(1,Math.ceil(list.length/size));
  page=Math.min(page,pages-1);
  $('library').replaceChildren(...list.slice(page*size,page*size+size).map(r=>tile(r.id)));
  if(!list.length)$('library').textContent='まだ とうろく されていないよ';
  $('prev').disabled=page===0;$('next').disabled=page===pages-1;
  $('page').textContent=(page+1)+' / '+pages;
 }
 async function open(){
  const ticket=++session;
  picker.showModal();$('save').disabled=true;$('amount').textContent='よみこみちゅう…';
  picker.classList.add('loading');
  try{
   const [stamps,cards]=await Promise.all([library('stamps'),library('cards')]);
   if(ticket!==session||!picker.open)return;
   Object.assign(catalog,{stamps,cards});
   for(const r of [...stamps,...cards,...animals])rows.set(r.id,r);
   recommended=clean((stamps.length?stamps:animals).map(r=>r.id));
   draft=sets.map(a=>a.slice());which=active;selected=-1;
   source=stamps.length?'stamps':cards.length?'cards':'animals';page=0;
   picker.classList.remove('loading');render();
  }catch{if(ticket===session)$('amount').textContent='よみこめませんでした'}
 }
 [...$('sets').children].forEach((b,i)=>b.onclick=()=>{which=i;selected=-1;render()});
 for(const b of $('sources').children)b.onclick=()=>{source=b.id;page=0;render()};
 $('remove').onclick=()=>{if(selected>=0&&change()){lineup()[selected]=null;selected=-1;render()}};
 $('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()};
 $('cancel').onclick=()=>picker.close();
 picker.onclose=()=>{
  session++;stopDrag();rows.clear();cache.clear();delete catalog.cards;delete catalog.stamps;
  $('slots').replaceChildren();$('library').replaceChildren();
 };
 window.addEventListener('resize',()=>{if(picker.open&&!picker.classList.contains('loading'))render()});
 $('save').onclick=async()=>{
  const ticket=session,number=which,next=draft.map(a=>a.slice());
  $('save').disabled=true;
  const list=await actors(lineup().slice(),rows);
  if(ticket!==session||!picker.open)return;
  if(which!==number||!$('save').disabled)return;
  if(!list.length||!save('castSets',{sets:next,active:number})){
   $('amount').textContent=list.length?'ほぞん できませんでした':'なかまを えらびなおしてね';
   $('save').disabled=false;return;
  }
  active=number;sets=next;cast=list;picker.close();choose();
 };
 return {open,load,get active(){return active},get cast(){return cast}};
}
