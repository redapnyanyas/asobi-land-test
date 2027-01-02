// Shared controls only. Each game owns its records and decides where to save them.
window.AsobiMedia=(()=>{
 'use strict';
 const node=(tag,cls,text)=>{
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;
  return el;
 };
 const button=(text,fn,cls='')=>{
  const b=node('button',cls,text);b.type='button';b.onclick=fn;return b;
 };
 const illustrationStyle='あそびらんどの統一イラストルール';
 const kinds={
  puzzle:['パズル','絵本風','全体を使った正方形の風景。中央の主役を大きく、周囲にも小物や目印を散りばめ、分割してもどの場所か分かるように。単色が広く続く場所は避ける。分割線やパズルの輪郭は描かない。'],
  color:['ぬりえ','くっきり線画','白い背景に黒い連続した太い線で、色のない線画を作成。輪郭を閉じて塗りつぶしが漏れないように。幼児が指で塗れる広い面に分け、ハッチング、灰色、影、ベタの黒い面は避ける。'],
  trace:['なぞりがき','くっきり線画','白地に黒い太線だけで描く。幼児が線をなぞれるよう、少ない曲線で大きく単純な輪郭を作り、細部や重なる線を省く。'],
  stamp:['スタンプ',illustrationStyle,'中央に大きく1つ、全体を収める。背景は透明。512px四方でもくっきり見える輪郭。'],
  word:['絵カード',illustrationStyle,'中央に1つ。透明背景の正方形PNG。識別に必要な特徴は残し、周囲に余白をとる。256px四方でも判別しやすくする。'],
  dress:['きせかえのキャラ',illustrationStyle,'添付の下絵と同じ縦横比（幅2対高さ3）と余白で、透明背景のPNG。全身を正面向きで1人。両目を開けた笑顔。頭頂・両肩・腰・両手・足裏を下絵に合わせ、腕と胴、両足の間にすきまを残す。無地の白いタンクトップと脚に沿った水色の短パン、白い靴下。帽子・靴・持ち物・影は描かない。'],
  sticker:['シール',illustrationStyle,'透明な背景に主役を1つ。小さく表示しても判別できる輪郭で白い縁や影を付けず、全体が収まるよう四辺に少し余白をとる。'],
  soft:['ソフトクリームの飾り','写真風','トッピング用の食材を1つだけ。切り抜き済みの透明背景で、正面から見た自然な質感。食器や台、接地影は描かない。'],
  scratch:['スクラッチ','絵本風','鮮やかなカラー画像。主役を大きく配置し、物の輪郭と面の境には明確な黒線を入れる。ファイル名は「題材-color.png」の形式。']
 };
 const styles={
  '絵本風':'丸みのある形と鮮やかで優しい色で、幼児向け絵本のように。',
  [illustrationStyle]:'幼児図鑑と絵本の中間の画風。主線は濃い茶色（#633B25、256px四方で7〜10px程度）、実物に近い色と控えめな陰影で、丸いシルエットを明瞭に。',
  '写真風':'写真のように自然で、光の反射と素材の質感がよく見える仕上がり。',
  'くっきり線画':'親しみやすい丸みのある輪郭。','図鑑の線画':'実物の特徴や比率がよく分かる簡潔な線画。'
 };
 function prompt(kind,alternate){
  const wrap=node('details','media-prompt'),[label]=kinds[kind];
  const summary=node('summary','',alternate?'AIで絵カード・シールを作る':'AIで'+label+'の画像を作る');
  const form=node('div','media-prompt-form'),subject=node('input'),style=node('select'),type=node('select');
  const result=node('textarea'),status=node('p','media-message');
  result.readOnly=true;result.hidden=true;result.setAttribute('aria-label','画像生成用の依頼文');
  status.setAttribute('role','status');
  subject.placeholder='例　きゅうきゅうしゃ';subject.maxLength=160;subject.setAttribute('aria-label','作りたいもの');
  style.setAttribute('aria-label','画風');type.setAttribute('aria-label','用途');
  for(const id of [kind,alternate].filter(Boolean))type.add(new Option(kinds[id][0],id));
  type.hidden=!alternate;
  const reset=()=>{result.hidden=true;status.textContent=''};
  type.onchange=()=>{
   const selected=kinds[type.value][1];
   style.replaceChildren();style.add(new Option(selected===illustrationStyle?selected:'おまかせ（'+selected+'）',selected));
   for(const name of Object.keys(styles))if(name!==selected&&name.endsWith('線画')===selected.endsWith('線画'))style.add(new Option(name,name));
   reset();
  };
  type.onchange();subject.oninput=style.onchange=reset;
  async function copy(lines){
   const title=subject.value.trim();
   if(!title){status.textContent='作りたいものを入力してください。';subject.focus();return}
   const text=lines?
    '添付した「'+title+'」のカラー画像をスクラッチぬりえ用の白黒線画にしてください。元画像の黒線の位置と太さ、画像の縦横比・解像度・構図を厳密に保ち、線以外は白くしてください。新たに描き直したり、拡大縮小や余白追加をしないでください。ファイル名はカラー版と同じ名前の末尾を-color.pngから-line.pngに変更してください。':
    '幼児向けの'+kinds[type.value][0]+'用に「'+title+'」の画像を作ってください。'+(kind==='dress'?'':'正方形で、')+'文字・記号・ロゴ・枠なし。'+styles[style.value]+kinds[type.value][2]+(kind==='scratch'?' 色付きの面は丁寧に描き込み、輪郭線は黒のまま。':'');
   result.value=text;
   try{await navigator.clipboard.writeText(text);result.hidden=true;status.textContent='コピーしました。ChatGPTに貼り付けてください。'}
   catch{result.hidden=false;result.focus();result.select();status.textContent='依頼文を長押ししてコピーしてください。'}
  }
  form.append(type,subject,style,button(kind==='scratch'?'① カラー用の依頼文をコピー':'依頼文をコピー',()=>copy(false)));
  if(kind==='scratch')form.append(node('p','','線画も用意する場合は、作ったカラー画像と次の依頼文を一緒に送ります。例　くるま-color.png と くるま-line.png'),button('② 線画用の依頼文をコピー',()=>copy(true)));
  form.append(result,status);wrap.append(summary,form);return wrap;
 }
 const source=r=>r.value||r.data;
 function thumb(record){
  const im=node('img');im.alt='';im.loading='lazy';im.decoding='async';
  const url=source(record);if(AsobiSecurity.storedImage(url))im.src=url;
  return im;
 }
 const rank=r=>Number.isFinite(r.rank)?r.rank:Infinity;
 const sorted=rows=>rows.sort((a,b)=>rank(a)-rank(b));
 function commit(db,table,{add=[],remove=[],ordered=[]}){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(table,'readwrite'),store=tx.objectStore(table);
   tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error||Error('保存できませんでした。'));
   try{
    for(const item of remove)store.delete(item.id);
    for(const row of add)store.add(row);
    ordered.forEach((row,i)=>{
     const req=store.get(row.id??row.key);
     req.onsuccess=()=>{
      if(!req.result){tx.abort();return}
      store.put({...req.result,rank:i});
     };
    });
   }catch(e){tx.abort();reject(e)}
  });
 }
 // Preview changes locally. A cancelled dialog never touches storage.
 function choose(items,{mode='add',duplicates=0,caption='',named=false,validateName,selectedOnly=false}={}){
  return new Promise(resolve=>{
   const add=mode==='add',confirmOnly=mode==='confirm';
   const box=node('dialog','media-window');
   const top=node('div','media-head'),title=node('strong'),close=button('閉じる',()=>box.close());
   const message=node('div','media-message'),grid=node('div','media-grid'),actions=node('div','media-actions');
   const original=items.slice(),order=items.slice(),selected=new Set(add||confirmOnly?items:[]),names=new Map();
   let answer=null,drag=null,raf=0;
   box.setAttribute('aria-label',add?'登録前の確認':'画像の管理');
   message.setAttribute('role','status');
   top.append(title,close);box.append(top,message,grid,actions);document.body.append(box);
   const finish=data=>{answer=data;box.close()};
   function stop(){
    cancelAnimationFrame(raf);
    if(!drag)return;
    drag.el.classList.remove('is-dragging');drag.over?.classList.remove('is-target');
    if(drag.el.hasPointerCapture?.(drag.id))drag.el.releasePointerCapture(drag.id);
    drag=null;
   }
   box.onclose=()=>{stop();box.remove();resolve(answer)};
   function tick(){
    if(!drag)return;
    const r=grid.getBoundingClientRect();
    if(drag.y<r.top+35)grid.scrollTop-=8;
    if(drag.y>r.bottom-35)grid.scrollTop+=8;
    const over=document.elementFromPoint(drag.x,drag.y)?.closest('.media-item');
    if(over!==drag.over){
     drag.over?.classList.remove('is-target');drag.over=over&&grid.contains(over)?over:null;
     drag.over?.classList.add('is-target');
    }
    raf=requestAnimationFrame(tick);
   }
   function move(from,to){
    if(from===to||to<0||to>=order.length)return;
    const [row]=order.splice(from,1);order.splice(to,0,row);
    const tile=grid.children[from];grid.insertBefore(tile,grid.children[to+(from<to?1:0)]||null);
    message.textContent=(from+1)+'枚目を'+(to+1)+'番に移動しました。';
   }
   function sortable(el,item){
    el.onpointerdown=e=>{
     if(drag||e.button!==0)return;
     el.setPointerCapture(e.pointerId);
     drag={id:e.pointerId,el,x:e.clientX,y:e.clientY};
     el.classList.add('is-dragging');tick();
    };
    el.onpointermove=e=>{if(drag?.id===e.pointerId){drag.x=e.clientX;drag.y=e.clientY}};
    el.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return;
     const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.media-item');
     stop();if(target)move(order.indexOf(item),Array.from(grid.children).indexOf(target));
    };
    el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.id===e.pointerId)stop()};
    el.onkeydown=e=>{
     if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
     e.preventDefault();const from=order.indexOf(item);
     move(from,from+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1));el.focus();
    };
   }
   function render(){
    const sorting=mode==='sort',removing=mode==='remove',confirming=mode==='confirm';
    grid.replaceChildren();actions.replaceChildren();
    grid.classList.toggle('media-sort',sorting);
    title.textContent=add?'登録する画像':sorting?'並べ替え':removing?'削除する画像':'この画像を削除しますか？';
    const save=button('',()=>{
     if(sorting){finish({ordered:order});return}
     if(removing){mode='confirm';render();return}
     if(confirming){finish({remove:order.filter(x=>selected.has(x))});return}
     const chosen=order.filter(x=>selected.has(x));
     try{
      const used=new Set();
      for(const item of chosen)if(named){
       const raw=names.get(item).value.trim();
       if(!raw)throw Error('登録する画像に名前を付けてください。');
       item.name=validateName?validateName(raw):raw;
       const key=item.name.toLowerCase();if(used.has(key))throw Error('同じ名前があります。');used.add(key);
      }
     }catch(e){message.textContent=e.message;return}
     finish({add:chosen});
    },confirming?'media-danger':'media-primary');
    if(!add&&!confirmOnly&&!selectedOnly){
     actions.append(button(sorting?'削除に切替':confirming?'選び直す':'並べ替え',()=>{
      if(sorting){order.splice(0,order.length,...original);mode='remove'}
      else if(confirming)mode='remove';else mode='sort';render();
     }));
    }
    actions.append(save);
    const update=()=>{
     save.disabled=!sorting&&!selected.size;
     save.textContent=sorting?'順番を保存':selected.size+'枚を'+(add?'登録':confirming?'削除':'確認');
    };
    update();
    message.textContent=add?(duplicates?'重複 '+duplicates+'枚を除外。':'')+'タップで登録から外せます。'+caption:sorting?'画像を移動先までドラッグして、順番を保存します。':removing?'削除する画像をタップしてください。':selected.size+'枚を削除します。元に戻せません。'+caption;
    for(const item of order){
     if(confirming&&!selected.has(item))continue;
     const cell=node('div','media-item'),tile=button('',()=>{},'media-choice');
     const label=item.name||'画像 '+(grid.children.length+1);
     tile.setAttribute('aria-label',label);tile.append(thumb(item));cell.append(tile);
     if(sorting)sortable(tile,item);
     else if(!confirming){
      tile.setAttribute('aria-pressed',String(selected.has(item)));
      tile.onclick=()=>{
       if(selected.has(item))selected.delete(item);else selected.add(item);
       tile.setAttribute('aria-pressed',String(selected.has(item)));update();
       if(names.has(item))names.get(item).disabled=!selected.has(item);
      };
     }else tile.disabled=true;
     if(named){
      const input=node('input');input.type='text';input.value=item.name||'';
      input.placeholder='名前';input.maxLength=60;input.setAttribute('aria-label',label+'の名前');
      names.set(item,input);cell.append(input);
     }else if(item.name)cell.append(node('span','',item.name));
     grid.append(cell);
    }
    grid.scrollTop=0;
   }
   render();box.showModal();
  });
 }
 async function preview(rows,existing,options={}){
  const known=new Set(existing.map(source)),pending=[];let duplicates=0;
  for(const row of rows){
   const data=source(row);
   if(!AsobiSecurity.storedImage(data))throw Error('保存できない形式の画像です。');
   if(known.has(data)){duplicates++;continue}
   known.add(data);pending.push(row);
  }
  if(!pending.length){alert('重複 '+duplicates+'枚を除外しました。');return []}
  const result=await choose(pending,{...options,duplicates});
  return result?.add||[];
 }
 async function prepare(files,convert){
  if(files.length>200||files.reduce((sum,f)=>sum+f.size,0)>256*1024*1024)throw Error('画像を何回かに分けて選んでください。');
  const rows=[];let total=0;
  for(const file of files){
   const row=await convert(file);
   total+=source(row).length;
   if(total>96*1024*1024)throw Error('画像を何回かに分けて選んでください。');
   rows.push(row);
  }
  return rows;
 }
 function install(before,kind,read,save){
  const tools=node('div','media-tools');
  const manage=button('並べ替え・まとめて削除',async()=>{
   const rows=read();if(!rows.length){alert('登録した画像がありません。');return}
   const result=await choose(rows,{mode:rows.length>1?'sort':'remove'});
   if(result)try{await save(result)}catch{alert('保存できませんでした。もう一度お試しください。')}
  });
  tools.append(prompt(kind,kind==='word'?'sticker':null),manage);
  before.before(tools);
  return tools;
 }
 async function confirmRemove(row,caption=''){return !!(await choose([row],{mode:'confirm',caption}))}
 return {prompt,preview,prepare,install,confirmRemove,sorted,commit};
})();
