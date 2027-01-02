'use strict';
// Store the cursor and guided drawings alongside legacy raster sheets. Only
// validated coordinates ever reach a path. No markup or path strings in JSON.
const TraceCustom=(()=>{
 const cursorId='trace-cursor-v1';
 const check=ok=>{if(!ok)throw Error('なぞりデータの形式・件数・大きさを確認してください。')};
 function validate(r){
  check(r&&typeof r.name==='string'&&/^[ぁ-ゖァ-ヶーA-Za-z0-9一-龯 　]{1,20}$/u.test(r.name)&&r.name.trim()===r.name);
  check(typeof r.color==='string'&&/^#[a-f0-9]{6}$/i.test(r.color));
  check(Array.isArray(r.lines)&&r.lines.length>=1&&r.lines.length<=12);
  let count=0,total=0;
  const lines=r.lines.map(line=>{
   check(Array.isArray(line)&&line.length>=2&&line.length<=100);
   let length=0,x,y;
   const points=line.map((p,i)=>{
    check(++count<=400&&Array.isArray(p)&&(i?[2,4,6].includes(p.length):p.length===2));
    for(let k=0;k<p.length;k+=2){
     const a=p[k],b=p[k+1];
     check(Number.isInteger(a)&&Number.isInteger(b)&&a>=24&&a<=576&&b>=90&&b<=570);
     if(x!==undefined)length+=Math.hypot(a-x,b-y);
     x=a;y=b;
    }
    return p.slice();
   });
   total+=length;check(length>=35&&total<=10000);
   const xs=points.flat().filter((_,i)=>i%2===0),ys=points.flat().filter((_,i)=>i%2===1);
   check(Math.max(...xs)-Math.min(...xs)>=20||Math.max(...ys)-Math.min(...ys)>=20);
   return points;
  });
  return {name:r.name,color:r.color,lines};
 }
 function option(drawing){
  const {lines,color,name}=validate(drawing);
  const strokes=lines.map(line=>[line.map((p,i)=>(i?({2:'L',4:'Q',6:'C'})[p.length]:'M')+p.join(' ')).join(' ')]);
  return {label:name,strokes,drawing:true,theme:[parseInt(color.slice(1),16)]};
 }
 function sheet(drawing){
  const o=option(drawing),cv=document.createElement('canvas');cv.width=cv.height=300;
  const ctx=cv.getContext('2d');ctx.scale(.5,.5);ctx.lineWidth=16;
  ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=drawing.color;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  for(const [d] of o.strokes){
   path.setAttribute('d',d);check(path.getTotalLength()>=35);
   ctx.stroke(new Path2D(d));
  }
  return cv.toDataURL('image/png');
 }
 async function cursor(data){
  check(typeof data==='string'&&data.length<=524288&&data.startsWith('data:image/png;')&&AsobiSecurity.storedImage(data));
  const file=new Blob([Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/png'});
  return {id:cursorId,data:await AsobiSecurity.resize(file,256)};
 }
 async function pack(file){
  check(file.size>0&&file.size<=1048576);
  const p=JSON.parse(await file.text());
  check(p?.format==='asobi-trace-v1'&&Array.isArray(p.drawings)&&p.drawings.length>=1&&p.drawings.length<=12);
  const rows=p.drawings.map(r=>{
   const drawing=validate(r);
   return {id:exId(),drawing,data:sheet(drawing)};
  });
  if(p.cursor!==undefined)rows.unshift(await cursor(p.cursor));
  return rows;
 }
 function install(){
  const status=$('traceImportStatus');
  let busy=false;
  async function add(input,parse){
   const file=input.files[0];input.value='';
   if(!file||busy)return;
   busy=true;status.textContent='';
   try{
    const batch=await parse(file);
    if(screen!=='traceParent')return;
    const add=await AsobiMedia.preview(batch,traceCursor?[traceCursor,...traceItems]:traceItems,
     {caption:'使う絵を選んでください。カーソルを選ぶと今の絵と入れ替わります。'});
    if(!add.length)return;
    const remove=add.some(r=>r.id===cursorId)&&traceCursor?[traceCursor]:[];
    await AsobiMedia.commit(exdb,'trace',{add,remove});
    await refreshExtra();status.textContent='登録しました。';
   }catch{status.textContent='登録できませんでした。ファイルの形式・サイズと端末の空き容量を確認してください。'}
   finally{busy=false}
  }
  $('traceBundle').onchange=e=>add(e.target,pack);
  $('traceAvatar').onchange=e=>add(e.target,async file=>[{id:cursorId,data:await AsobiSecurity.resize(file,256)}]);
  $('traceClear').onclick=async()=>{
   const row=traceCursor;
   if(!row||busy||!await AsobiMedia.confirmRemove(row,'カーソルの絵を外しますか？'))return;
   try{await AsobiMedia.commit(exdb,'trace',{remove:[row]});await refreshExtra();status.textContent='絵を外しました。'}
   catch{status.textContent='削除できませんでした。'}
  };
  $('traceCopy').onclick=async()=>{
   const el=$('traceSpec');
   try{await navigator.clipboard.writeText(el.value);status.textContent='依頼文をコピーしました。'}
   catch{el.focus();el.select();status.textContent='長押しでコピーしてください。'}
  };
 }
 return {cursorId,validate,option,install};
})();
