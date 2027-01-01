'use strict';
// Songs remain local unless family sync is enabled. No URLs, markup, media blobs or executable fields.
// v1 uses 4/4, 12 ticks per quarter. Tracks: [start, length, MIDI pitch].
// Charts: [start, 1=don/2=ka/3=roll, roll length]. All times are ticks.
const TaikoCustom=(()=>{
 const limit=10,maxSize=65536,key='asobi:taiko:1:customSongs';
 const icons={
  ruby:'ルビー',star:'ほし',rabbit:'うさぎ',bear:'くま',penguin:'ペンギン',fox:'きつね',panda:'パンダ',dog:'いぬ',cat:'ねこ',chick:'ひよこ',
  car:'くるま',fire:'しょうぼうしゃ',police:'パトカー',ambulance:'きゅうきゅうしゃ',bus:'バス',
  'sports-car':'スポーツカー','monster-truck':'モンスタートラック','gold-dump':'ダンプカー',
  partyCake:'ケーキ','chocolate-cake':'チョコレートケーキ','deluxe-parfait':'パフェ',
  'rainbow-diamond':'にじの ダイヤ','rainbow-heart':'にじの ハート',brooch:'ブローチ',
  ghost:'おばけ',bat:'こうもり',witchCat:'まほうねこ',bell:'すず',deer:'トナカイ'
 };
 const cardId=id=>typeof id==='string'&&id.length<=66&&/^cards:(?:[ぁ-ゖー]+|[a-z][a-z '-]*)$/u.test(id);
 const check=ok=>{if(!ok)throw Error('形式が正しくないか、対応していない曲です。')};
 const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 function rows(data){
  check(Array.isArray(data)&&int(data.length,1,2400));
  for(const row of data)check(Array.isArray(row)&&row.length===3&&row.every(Number.isSafeInteger));
  return data;
 }
 function validate(data){
  check(data&&data.format==='asobi-taiko-v1');
  const {name,tempo,bars,tracks,charts,credit=''}=data;
  check(typeof name==='string'&&name.trim()===name&&name.length>0&&name.length<=24&&!/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name));
  check(typeof credit==='string'&&credit.length<=200);
  check(int(tempo,50,200)&&int(bars,1,180)&&bars*240/tempo<=180);
  check(Array.isArray(tracks)&&int(tracks.length,1,2)&&Array.isArray(charts)&&charts.length===4);
  const end=bars*48,unit=5/tempo;
  for(const track of tracks){
   let last=-1,active=[];
   for(const [at,len,pitch] of rows(track)){
    check(at>=0&&at>=last&&int(len,1,96)&&at+len<=end&&int(pitch,24,96));
    active=active.filter(t=>t>at);
    check(active.length<3);
    active.push(at+len);last=at;
   }
  }
  for(const [level,chart] of charts.entries()){
   let previous=-Infinity;
   for(const [at,type,len] of rows(chart)){
    check(at>=0&&int(type,1,level<2?1:3)&&at<end);
    check(type===3?len*unit>=.45&&len<=48&&at+len<=end:len===0);
    check((at-previous)*unit>=[.8,.56,.36,.26][level]-.00001);
    previous=at+len;
   }
  }
  const song={format:data.format,name,tempo,bars,tracks,charts,credit};
  if(data.icon!==undefined){
   check(typeof data.icon==='string'&&(Object.hasOwn(icons,data.icon)||cardId(data.icon)));
   song.icon=data.icon;
   check(JSON.stringify(song).length<=maxSize);
  }
  return song;
 }
 function gameSong(data){
  return {...data,id:'custom:'+data.name,art:Object.hasOwn(icons,data.icon)?data.icon:'ruby'};
 }
 function library(){
  const $=id=>document.getElementById(id);
  const dialog=$('customSongs'),input=$('songFile'),status=$('importStatus'),list=$('mySongs');
  let entries=[],snapshot,blocked=false;
  try{
   snapshot=localStorage.getItem(key);
   check(snapshot===null||snapshot.length<=limit*(maxSize+2)+1);
   const values=JSON.parse(snapshot??'[]');
   check(Array.isArray(values)&&values.length<=limit);
   const valid=values.map(validate);
   check(new Set(valid.map(s=>s.name)).size===valid.length);
   entries=valid;
  }catch{blocked=true}
  function commit(next){
   if(blocked||localStorage.getItem(key)!==snapshot)throw Error('保存内容を確認できません。開き直してください。');
   const raw=JSON.stringify(next);
   try{localStorage.setItem(key,raw)}catch{throw Error('保存できません。端末の空き容量をご確認ください。')}
   snapshot=raw;entries=next;
  }
  function error(e){
   status.textContent=e.name==='Error'?e.message:'ファイルを読み込めませんでした。';
  }
  function connect(onChange,crew){
   const picker=$('songIcons'),grid=$('iconList'),message=$('iconStatus');
   let observer;
   picker.onclose=()=>{observer?.disconnect();observer=null;grid.replaceChildren()};
   $('closeIcons').onclick=()=>picker.close();
   async function pick(item,added=false){
    grid.replaceChildren();message.textContent='';
    $('closeIcons').textContent=added?'あとで':'もどる';
    picker.showModal();
    const rows=new Map();
    const watch=observer=new IntersectionObserver(changes=>{
     for(const {target,isIntersecting} of changes){
      if(!isIntersecting){target.firstChild.width=1;continue}
      const row=rows.get(target);
      crew.picture(row).then(image=>{
       if(!target.isConnected)return;
       if(image){TaikoArt.icon(target.firstChild,image);target.disabled=false}
       else{watch.unobserve(target);target.disabled=true;target.textContent="？"}
      });
     }
    },{root:grid});
    function add(row){
     const b=document.createElement('button'),canvas=document.createElement('canvas');
     b.setAttribute('aria-label',row.name);b.setAttribute('aria-pressed',String(row.id===(item.icon||'ruby')));
     canvas.width=canvas.height=1;b.disabled=!row.art;
     b.append(canvas);grid.append(b);rows.set(b,row);watch.observe(b);
     b.onclick=()=>{
      try{
       const updated=validate({...item,icon:row.id});
       commit(entries.map(s=>s===item?updated:s));
       picker.close();redraw();onChange(entries.map(gameSong));
      }catch(e){message.textContent=e.message}
     };
    }
    const cards=await crew.library().catch(()=>null);
    if(observer!==watch||!picker.open)return;
    if(!cards)message.textContent='絵カードを読み込めませんでした。';
    if(cards?.length){
     const heading=document.createElement('h3');heading.textContent='カスタム えカード';grid.append(heading);
     for(const row of cards)if(cardId(row.id))add(row);
     const end=document.createElement('h3');end.textContent='いつもの え';grid.append(end);
    }
    for(const [id,name] of Object.entries(icons))add({id,name,art:id});
    grid.scrollTop=0;
   }
   function redraw(){
    list.replaceChildren();
    for(const item of entries){
     const row=document.createElement('div'),label=document.createElement('span'),remove=document.createElement('button');
     label.textContent=item.name;remove.textContent='削除';
     remove.setAttribute('aria-label',item.name+' を削除');
     remove.onclick=()=>{
      if(!confirm('「'+item.name+'」を削除しますか？ 家族の同期中は共有先からも消えます。'))return;
      try{
       commit(entries.filter(s=>s!==item));
       redraw();onChange(entries.map(gameSong));status.textContent='削除しました。';
      }catch(e){error(e)}
     };
     const edit=document.createElement('button');edit.textContent='アイコン';
     edit.setAttribute('aria-label',item.name+' のアイコン');edit.onclick=()=>pick(item);
     row.append(label,edit,remove);list.append(row);
    }
   }
   bindHold($('manageSongs'),REGISTER_HOLD_MS,()=>{
    status.textContent=blocked?'保存済みの曲を確認できません。元のデータは残しています。':'';
    input.disabled=blocked;redraw();dialog.showModal();
   });
   $('closeSongs').onclick=()=>dialog.close();
   input.onchange=async()=>{
    const file=input.files[0];input.value='';
    if(!file||blocked)return;
    input.disabled=true;
    try{
     if(!/\.json$/i.test(file.name)||!int(file.size,1,maxSize))throw Error('64 KBまでの登録用JSONを選んでください。');
     const data=validate(JSON.parse(await file.text()));
     if(!dialog.open)return;
     const existing=entries.find(s=>s.name===data.name);
     if(existing){
      if(JSON.stringify({...existing,icon:undefined})!==JSON.stringify({...data,icon:undefined}))throw Error('同じ名前の別の曲があります。上書きしませんでした。');
     }else{
      if(entries.length>=limit)throw Error('登録できる曲は10曲までです。');
      commit([...entries,data]);
     }
     dialog.close();
     onChange(entries.map(gameSong),'custom:'+data.name);
     if(!existing)pick(data,true);
    }catch(e){error(e)}
    finally{input.disabled=false}
   };
  }
  return {songs:entries.map(gameSong),connect};
 }
 return {library,validate};
})();
