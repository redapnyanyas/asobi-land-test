'use strict';
// Songs remain local unless family sync is enabled. No URLs, markup, media blobs or executable fields.
// v1 and v2 use 4/4, 12 ticks per quarter. Tracks: [start, length, MIDI pitch].
// Charts: [start, 1=don/2=ka/3=roll, roll length]. All times are ticks.
const TaikoCustom=(()=>{
 const storage='asobi:taiko:1:',limit=30,maxSize=65536,key=storage+'customSongs';
 const songId=name=>'custom:'+name;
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
 const validName=name=>typeof name==='string'&&name.trim()===name&&name.length>0&&name.length<=24&&!/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(name);
 // Both the renderer and the judge use the same elapsed times. A change
 // applies from its tick onward, including inside held notes and rolls.
 function timeline({tempo,tempoChanges=[]}){
  const sections=[{tick:0,time:0,unit:5/tempo}];
  for(const [tick,bpm] of tempoChanges){
   const last=sections[sections.length-1];
   sections.push({tick,time:last.time+(tick-last.tick)*last.unit,unit:5/bpm});
  }
  function section(key,value){
   let lo=0,hi=sections.length;
   while(lo+1<hi){
    const mid=(lo+hi)>>1;
    if(sections[mid][key]<=value)lo=mid;else hi=mid;
   }
   return sections[lo];
  }
  function seconds(tick){
   const s=section('tick',tick);
   return s.time+(tick-s.tick)*s.unit;
  }
  function phase(time){
   const s=section('time',time);
   return (s.tick+(time-s.time)/s.unit)/12;
  }
  const duration=(at,len)=>seconds(at+len)-seconds(at);
  return {seconds,phase,duration};
 }
 function validate(data){
  check(data&&(data.format==='asobi-taiko-v1'||data.format==='asobi-taiko-v2'));
  const {name,tempo,bars,tracks,charts,credit=''}=data;
  check(validName(name));
  check(typeof credit==='string'&&credit.length<=200);
  check(int(tempo,50,200)&&int(bars,1,180));
  const end=bars*48,{tempoChanges=[]}=data;
  check(Array.isArray(tempoChanges)&&tempoChanges.length<end);
  if(data.format==='asobi-taiko-v2'&&!tempoChanges.length)throw Error('テンポ変更の位置とBPMを指定してください。');
  let lastTick=0;
  for(const change of tempoChanges){
   if(!Array.isArray(change)||change.length!==2||!int(change[0],lastTick+1,end-1)||!int(change[1],50,200))
    throw Error('テンポ変更は曲の途中で、開始tickの小さい順にBPMを50〜200で指定してください。');
   lastTick=change[0];
  }
  const clock=timeline(data);
  if(clock.seconds(end)>210+1e-9)throw Error('演奏時間はテンポ変更を含めて3分30秒までです。');
  check(Array.isArray(tracks)&&int(tracks.length,1,2)&&Array.isArray(charts)&&charts.length===4);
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
    check(type===3?len<=48&&at+len<=end&&clock.duration(at,len)>=.45-1e-9:len===0);
    check(clock.seconds(at)-previous>=[.8,.56,.36,.26][level]-.00001);
    previous=clock.seconds(at+len);
   }
  }
  const song={format:data.format,name,tempo,bars,tracks,charts,credit};
  // Older clients must reject a variable-tempo song instead of silently
  // stripping its timing information during a library edit.
  if(tempoChanges.length){
   song.format='asobi-taiko-v2';
   song.tempoChanges=tempoChanges;
  }
  if(data.icon!==undefined){
   check(typeof data.icon==='string'&&(Object.hasOwn(icons,data.icon)||cardId(data.icon)));
   song.icon=data.icon;
  }
  if(tempoChanges.length||data.icon!==undefined)check(JSON.stringify(song).length<=maxSize);
  return song;
 }
 function gameSong(data){
  return {...data,id:songId(data.name),art:Object.hasOwn(icons,data.icon)?data.icon:'ruby'};
 }
 function parseSongs(raw){
  check(typeof raw==='string'&&raw.length<=limit*(maxSize+2)+1);
  const values=JSON.parse(raw);
  check(Array.isArray(values)&&values.length<=limit);
  const valid=values.map(validate);
  check(new Set(valid.map(s=>s.name)).size===valid.length);
  return valid;
 }
 function library(){
  const $=id=>document.getElementById(id);
  const dialog=$('customSongs'),input=$('songFile'),status=$('importStatus'),list=$('mySongs');
  let entries=[],snapshot,blocked=false;
  try{
   snapshot=localStorage.getItem(key);
   entries=parseSongs(snapshot??'[]');
  }catch{blocked=true}
  function checkSnapshot(){
   if(blocked||localStorage.getItem(key)!==snapshot)throw Error('保存内容を確認できません。開き直してください。');
  }
  function commit(next){
   checkSnapshot();
   const raw=JSON.stringify(next);
   try{localStorage.setItem(key,raw)}catch{throw Error('保存できません。端末の空き容量をご確認ください。')}
   snapshot=raw;entries=next;
  }
  // Scores are local and keyed by title. Stage them first so a storage
  // failure never leaves an updated title without its original scores.
  function rename(item,updated){
   checkSnapshot();
   const moves=item.charts.map((_,i)=>{
    const scoreKey=name=>storage+songId(name)+':'+i;
    const from=scoreKey(item.name),to=scoreKey(updated.name);
    return {from,to,value:localStorage.getItem(from),prior:localStorage.getItem(to)};
   });
   const write=(k,v)=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v);
   const changed=[];
   try{
    for(const m of moves)if(m.value!==m.prior){write(m.to,m.value);changed.push(m)}
    commit(entries.map(s=>s===item?updated:s));
   }catch(e){
    for(const m of changed.reverse())write(m.to,m.prior);
    throw e;
   }
   for(const m of moves)localStorage.removeItem(m.from);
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
   const titleDialog=$('songTitleDialog'),title=$('songTitle'),warning=$('titleStatus');
   let pending=null;
   function editName(item,adding=false){
    pending={item,adding};
    $('songTitleLabel').textContent=adding?'登録する曲名':'曲名を変更';
    $('saveTitle').textContent=adding?'登録':'保存';
    title.value=item.name;
    warning.textContent=adding&&entries.some(s=>s.name===item.name)?'同じ曲名があります。別の名前で登録できます。':'';
    titleDialog.showModal();title.focus();title.select();
   }
   $('cancelTitle').onclick=()=>titleDialog.close();
   titleDialog.onclose=()=>{if(!titleDialog.open)pending=null};
   title.oninput=()=>{warning.textContent=''};
   $('songTitleForm').onsubmit=e=>{
    e.preventDefault();
    if(!pending||!titleDialog.open||!dialog.open)return;
    const {item,adding}=pending,name=title.value.trim();
    if(!validName(name)){warning.textContent='1〜24文字で入力してください。山かっこ < > は使えません。';return}
    if(entries.some(s=>s!==item&&s.name===name)){warning.textContent='同じ曲名があります。別の名前にしてください。';return}
    if(!adding&&name===item.name){titleDialog.close();return}
    let updated;
    try{
     updated=validate({...item,name});
     if(JSON.stringify(updated).length>maxSize)throw Error('曲のデータが大きすぎます。名前を短くしてください。');
     if(adding)commit([...entries,updated]);
     else rename(item,updated);
    }catch(e){warning.textContent=e.name==='Error'?e.message:'保存できませんでした。';return}
    titleDialog.close();
    if(adding){
     dialog.close();onChange(entries.map(gameSong),songId(name));pick(updated,true);
    }else{
     redraw();onChange(entries.map(gameSong),null,{from:songId(item.name),to:songId(name)});
     status.textContent='曲名を変更しました。';
    }
   };
   function redraw(){
    list.replaceChildren();
    $('songCount').textContent=entries.length+' / '+limit+'曲';
    for(const [index,item] of entries.entries()){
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
     const renameButton=document.createElement('button');
     renameButton.textContent='曲名変更';renameButton.className='renameSong';
     renameButton.setAttribute('aria-label',item.name+' の曲名変更');
     renameButton.onclick=()=>editName(item);
     const position=document.createElement('select');
     position.setAttribute('aria-label',item.name+' の表示順');
     for(let i=0;i<entries.length;i++)position.add(new Option((i+1)+'番',String(i)));
     position.selectedIndex=index;
     position.disabled=entries.length<2;
     position.onchange=()=>{
      const to=position.selectedIndex;
      if(to<0||to===index)return;
      const next=entries.slice();
      next.splice(index,1);next.splice(to,0,item);
      try{commit(next)}catch(e){position.selectedIndex=index;error(e);return}
      redraw();onChange(entries.map(gameSong));
      const moved=list.children[to];
      moved.querySelector('select').focus({preventScroll:true});
      moved.scrollIntoView({block:'nearest'});
      status.textContent=to+1+'番に移動しました。';
     };
     const heading=document.createElement('div');
     heading.append(position,label);
     row.append(heading,renameButton,edit,remove);list.append(row);
    }
   }
   bindHold($('manageSongs'),REGISTER_HOLD_MS,()=>{
    status.textContent=blocked?'保存済みの曲を確認できません。元のデータは残しています。':'';
    input.disabled=blocked;redraw();dialog.showModal();
   });
   const guide=$('songGuide'),prompt=$('chartRequest'),feedback=$('guideStatus');
   $('guideOpen').onclick=()=>{
    feedback.textContent='';guide.showModal();prompt.scrollTop=0;
   };
   $('guideClose').onclick=()=>guide.close();
   $('guideCopy').onclick=async()=>{
    try{
     await navigator.clipboard.writeText(prompt.value);
     feedback.textContent='コピーしました。楽譜と一緒にAIに送ってください。';
    }catch{
     if(!guide.open)return;
     prompt.focus();prompt.select();
     feedback.textContent='選択した文章を長押ししてコピーしてください。';
    }
   };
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
     if(existing&&JSON.stringify({...existing,icon:undefined})===JSON.stringify({...data,icon:undefined})){
      dialog.close();onChange(entries.map(gameSong),songId(existing.name));return;
     }
     if(entries.length>=limit)throw Error('登録できる曲は'+limit+'曲までです。');
     editName(data,true);
    }catch(e){error(e)}
    finally{input.disabled=false}
   };
  }
  return {songs:entries.map(gameSong),connect};
 }
 return {library,validate,limit,parseSongs,timeline};
})();
