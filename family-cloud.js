'use strict';
const FamilyCloud=(()=>{
 const {check,save,get,entry,inspect,receive,apply,limits,bytes,digest,tables}=FamilyData;
 const callback=new URL('family-login.html',location.href).href;
 const identity='https://identitytoolkit.googleapis.com/v1/accounts:';
 const uid=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{20,128}$/.test(x);
 const random=()=>crypto.randomUUID().replaceAll('-','');
 const validPart=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
 function config(raw){
  check(typeof raw==='string'&&raw.length<=8192,'ウェブ用の設定を貼り付けてください。');
  let obj;
  try{obj=JSON.parse(raw)}catch{
   obj={};for(const m of raw.matchAll(/\b(projectId|apiKey)["']?\s*:\s*["']([\w-]+)["']/g))obj[m[1]]=m[2];
  }
  check(/^AIza[\w-]{35}$/.test(obj?.apiKey)&&/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(obj.projectId),'Firebase のウェブ用設定を確認してください。');
  const cfg={apiKey:obj.apiKey,projectId:obj.projectId};
  if(obj.owner){check(uid(obj.owner));cfg.owner=obj.owner}
  if(obj.invite){check(cfg.owner&&validPart(obj.invite));cfg.invite=obj.invite}
  return cfg;
 }
 async function request(url,body,token,optional=false){
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),30000);
  try{
   const form=body instanceof URLSearchParams;
   const headers={'Content-Type':form?'application/x-www-form-urlencoded':'application/json'};
   if(token)headers.Authorization='Bearer '+token;
   const res=await fetch(url,{headers,method:body?'POST':'GET',body:form?body:body?JSON.stringify(body):undefined,
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:abort.signal});
   if(optional&&res.status===404)return null;
   if(res.status===403)throw Error('アクセスできません。ルールの公開・家族の承認を確認してください。');
   if(res.status===409||res.status===412)throw Error('別の端末で更新されました。再同期してください。');
   check(res.ok,token?'同期できません。接続先・権限・更新状況を確認してください。':'ログインできません。設定を確認し、Googleで再ログインしてください。');
   return await res.json();
  }finally{clearTimeout(timer)}
 }
 async function login(cfg){
  const win=window.open('about:blank','_blank','popup,width=500,height=650');
  check(win,'ポップアップを許可してください。');
  try{
   const auth=(method,data)=>request(identity+method+'?key='+cfg.apiKey,data);
   const flow=await auth('createAuthUri',{providerId:'google.com',continueUri:callback,authFlowType:'CODE_FLOW',customParameter:{prompt:'select_account'}});
   const dest=new URL(flow.authUri);
   check(dest.origin==='https://accounts.google.com'&&flow.sessionId);
   const requestUri=await new Promise((resolve,reject)=>{
    const end=Date.now()+240000;
    function stop(){clearInterval(timer);removeEventListener('message',onMessage)}
    function onMessage(e){
     if(e.source!==win||e.origin!==location.origin||typeof e.data?.asobiLogin!=='string'||!e.data.asobiLogin.startsWith(callback+'?'))return;
     stop();resolve(e.data.asobiLogin);
    }
    const timer=setInterval(()=>{if(Date.now()>end||win.closed){stop();reject(Error('ログインが中断されました。'))}},1000);
    addEventListener('message',onMessage);win.location.replace(dest.href);
   });
   const result=await auth('signInWithIdp',{requestUri,sessionId:flow.sessionId,returnSecureToken:true});
   check(uid(result.localId)&&result.refreshToken&&result.providerId==='google.com'&&result.email);
   return {...cfg,owner:cfg.owner||result.localId,user:result.localId,email:result.email,refresh:result.refreshToken};
  }finally{win.close()}
 }
 const fields=obj=>Object.fromEntries(Object.entries(obj).map(([k,stringValue])=>[k,{stringValue}]));
 async function connect(account){
  const {apiKey,projectId}=config(JSON.stringify({apiKey:account.apiKey,projectId:account.projectId}));
  check(uid(account.user)&&uid(account.owner));
  const t=await request('https://securetoken.googleapis.com/v1/token?key='+apiKey,new URLSearchParams({grant_type:'refresh_token',refresh_token:account.refresh}));
  check(t.user_id===account.user&&t.id_token,'アカウントが違います。');
  if(t.refresh_token&&t.refresh_token!==account.refresh){account.refresh=t.refresh_token;await save({account})}
  const root='projects/'+projectId+'/databases/(default)/documents';
  const api=(path,body,optional)=>request('https://firestore.googleapis.com/v1/'+root+path,body,t.id_token,optional);
  const read=(p,optional)=>api('/'+p,null,optional);
  const write=writes=>api(':commit',{writes});
  const put=(p,obj,currentDocument)=>({update:{name:root+'/'+p,fields:fields(obj)},currentDocument});
  const remove=p=>({delete:root+'/'+p});
  const invite=async()=>{
   const id=random(),w=put('asobiInvites/'+id,{},{exists:false});
   w.updateTransforms=[{fieldPath:'created',setToServerValue:'REQUEST_TIME'}];await write([w]);return id;
  };
  const join=async()=>{
   check(validPart(account.invite));
   await write([put('asobiInvites/'+account.invite,{uid:account.user,email:account.email},{exists:true})]);
  };
  async function list(collection){
   const rows=[];let page='';
   do{
    const res=await api('/'+collection+'?pageSize=100&pageToken='+encodeURIComponent(page));
    for(const d of res.documents||[])rows.push({id:d.name.split('/').pop(),email:d.fields.email?.stringValue,user:d.fields.uid?.stringValue,time:d.updateTime});
    page=res.nextPageToken;
   }while(page&&rows.length<500);
   return rows;
  }
  async function manage(row,kind,approve){
   check(kind==='asobiInvites'?validPart(row.id):kind==='asobiMembers'&&uid(row.id));
   const ops=[{...remove(kind+'/'+row.id),currentDocument:{updateTime:row.time}}];
   if(approve){check(uid(row.user)&&row.email);ops.push(put('asobiMembers/'+row.user,{email:row.email}))}
   await write(ops);
  }
  return {read,write,put,remove,invite,join,list,manage};
 }
 const partSize=650000,head='asobiLibrary/current';
 const path=(e,n)=>'asobiParts/'+e.part+'_'+n;
 function parse(manifest){
  check(typeof manifest==='string'&&bytes(manifest).length<=900000);
  const list=JSON.parse(manifest),map=new Map();let size=0;
  check(Array.isArray(list));
  const parts=new Set();let skin=false,songs=0;
  for(const e of list){
   check(e&&typeof e.id==='string'&&/^[0-9]:[a-f0-9]{64}$/.test(e.id)&&!map.has(e.id)&&
    typeof e.hash==='string'&&/^[a-f0-9]{64}$/.test(e.hash)&&validPart(e.part)&&!parts.has(e.part)&&
    Number.isSafeInteger(e.size)&&e.size>0&&e.size<=33556000&&Number.isInteger(e.n)&&e.n===Math.ceil(e.size/partSize));
   if(e.id.startsWith('7:'))check(++songs<=TaikoCustom.limit);
   if(e.id.startsWith('9:')){
    check(!skin && e.size<=300000);
    skin=true;
   }
   size+=e.size;parts.add(e.part);map.set(e.id,e);limits(map.size,size);
  }
  return map;
 }
 async function download(db,e){
  let data='';
  for(let j=0;j<e.n;j++){
   const s=(await db.read(path(e,j))).fields.data.stringValue;
   check(typeof s==='string'&&s.length<=partSize&&data.length+s.length<=e.size);
   data+=s;
  }
  check(bytes(data).length===e.size&&await digest(data)===e.hash,'画像の取得に失敗しました。');
  const i=Number(e.id[0]),row=await receive(i,JSON.parse(data)),result=await entry(i,row);
  check(result.id===e.id);return result;
 }
 // Three-way comparison. The iPad wins simultaneous edits, including deletions.
 // Re-encoding on import can change bytes, so remember both hashes.
 async function sync(account,mode,progress,ready){
  const db=await connect(account),cloud=await db.read(head,true);
  const first=!account.active,seed=first&&mode==='seed';
  check(cloud||seed,'先にiPadで共有を開始してください。');
  check(!seed||(!cloud&&account.user===account.owner),'既存の共有があります。「受け取る」を選んでください。');
  const remote=cloud?parse(cloud.fields.manifest.stringValue):new Map();
  const saved=first?[]:await get('base');
  check(Array.isArray(saved),'同期履歴がありません。連携を解除し、受け取り直してください。');
  const base=new Map(saved);
  const before=await FamilyData.read(),local=await inspect(before);
  const next=new Map(remote),after=tables.map(()=>[]),history=[],uploads=[],deletes=[];
  const primary=seed||account.primary;
  const keys=new Set([...remote.keys(),...local.keys(),...base.keys()]);
  // Song order lives in the manifest and sync history. Moving a song
  // only rewrites the manifest, never the chart or the local score keys.
  const songIds=map=>[...map.keys()].filter(id=>id.startsWith('7:'));
  const mineOrder=songIds(local),theirOrder=songIds(remote),oldOrder=songIds(base);
  const reordered=(ids,map)=>{
   const prior=oldOrder.filter(id=>map.has(id));
   return prior.some((id,i)=>ids[i]!==id);
  };
  const mineMoved=!first&&reordered(mineOrder,local);
  const theirsMoved=!first&&reordered(theirOrder,remote);
  const useMine=seed||(mineMoved&&(!theirsMoved||primary));
  const preferred=useMine?mineOrder:theirOrder;
  const order=new Set([...preferred,...(useMine?theirOrder:mineOrder)]);
  for(const id of order)keys.delete(id);
  for(const id of order)keys.add(id);
  let count=0,conflict=mineMoved&&theirsMoved&&mineOrder.join()!==theirOrder.join();
  for(const id of keys){
   const r=remote.get(id),l=local.get(id),b=base.get(id);
   const mine=l?.hash!==b?.local,theirs=r?.hash!==b?.cloud;
   let item=l,meta=r;
   progress('素材を確認中 '+(++count)+' / '+keys.size);
   if(!first&&mine&&theirs&&l?.hash!==r?.hash)conflict=true;
   if((seed||(!first&&mine&&(!theirs||primary)))&&l?.hash!==r?.hash){
    if(r)for(let j=0;j<r.n;j++)deletes.push(db.remove(path(r,j)));
    if(l){
     meta={id,hash:l.hash,part:random(),size:l.size,n:Math.ceil(l.size/partSize)};
     next.set(id,meta);uploads.push([meta,l]);
    }else{next.delete(id);continue}
   }else{
    if(!r)continue;
    if(l?.hash!==r.hash&&(first||mine||theirs))item=await download(db,r);
   }
   check(item&&meta);history.push([id,{local:item.hash,cloud:meta.hash}]);
   after[item.i].push(!first&&item===l?l.source:item.row);
  }
  check(after[3].length<=100&&after[6].length<=12&&after[7].length<=TaikoCustom.limit,'スタンプ100枚・きせかえ12人・太鼓'+TaikoCustom.limit+'曲の上限を確認してください。');
  const songOrder=[...order].filter(id=>next.has(id));
  const moved=songOrder.join()!==theirOrder.join();
  if(moved)for(const id of songOrder){
   const value=next.get(id);next.delete(id);next.set(id,value);
  }
  const manifest=JSON.stringify([...next.values()]);parse(manifest);
  const updates={base:history};
  if(first)updates.original=before;
  if(conflict)updates.conflict=before;
  if(!first&&[...local.keys()].some(id=>!next.has(id)))updates.deleted=before;
  check(ready(),'トップに戻ったらもう一度同期します。');
  for(const [index,[e,l]] of uploads.entries()){
   progress('送信中 '+(index+1)+' / '+uploads.length);
   const data=JSON.stringify(l.row);
   let start=0;
   for(let j=0;j<e.n;j++){
    let end=start+partSize;
    if(/[\uD800-\uDBFF]/.test(data.charAt(end-1)))end--;
    await db.write([db.put(path(e,j),{data:data.slice(start,end)},{exists:false})]);
    start=end;
   }
  }
  if(seed||moved||uploads.length||deletes.length){
   const guard=cloud?{updateTime:cloud.updateTime}:{exists:false};
   await db.write([db.put(head,{manifest},guard),...deletes.slice(0,400)]);
   for(let i=400;i<deletes.length;i+=400)await db.write(deletes.slice(i,i+400)).catch(()=>{});
  }
  check(ready(),'トップに戻ったらもう一度同期します。');
  const size=[...next.values()].reduce((n,e)=>n+e.size,0);
  updates.account={...account,active:true,primary,last:Date.now(),size};
  return apply(before,after,updates);
 }
 return {callback,config,login,connect,sync};
})();
