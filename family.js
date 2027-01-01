'use strict';
(()=>{
 const D=FamilyData,C=FamilyCloud,panel=$('familyPanel'),body=$('familyBody'),button=$('familyOpen');
 const scope='asobi-family:'+new URL('.',location.href).pathname;
 const home=()=>$('app').dataset.screen==='home'&&!document.hidden;
 const size=n=>n<1048576?Math.ceil(n/1024)+' KB':(n/1048576).toFixed(1)+' MB';
 let busy=false,timer,lastError='',connected=false;
 function status(text){$('familyStatus').textContent=text}
 function element(parent,tag,text,cls){
  const e=document.createElement(tag);if(cls)e.className=cls;
  e.textContent=text;parent.append(e);return e;
 }
 const note=(parent,text)=>element(parent,'p',text);
 function section(name){const d=element(body,'details','');element(d,'summary',name);return d}
 function action(parent,text,fn,primary=false){
  const b=element(parent,'button',text,primary?'primary':'');
  b.type='button';b.onclick=()=>run(fn);return b;
 }
 function box(parent,title,value){
  const label=element(parent,'label',title),field=element(label,'textarea','');
  field.rows=3;field.autocomplete='off';field.spellcheck=false;
  if(value){
   field.value=value;field.readOnly=true;
   action(parent,'コピー',async()=>{
    try{await navigator.clipboard.writeText(value);status('コピーしました。')}
    catch{field.select();status('選択した文字をコピーしてください。')}
   });
  }
  return field;
 }
 function lock(fn){
  return navigator.locks?navigator.locks.request(scope,{ifAvailable:true},l=>{
   D.check(l,'ほかのタブで同期中です。');return fn();
  }):fn();
 }
 function setBusy(v){
  busy=v;for(const b of body.querySelectorAll('button'))b.disabled=v;
 }
 async function run(fn){
  if(busy)return;
  setBusy(true);
  try{await lock(async()=>{await D.recover();await fn()})}
  catch(e){
   lastError=!navigator.onLine?'オフラインです。端末に保存し、接続後に再試行します。':
    e.name==='QuotaExceededError'?'端末の空き容量が足りません。':
    e instanceof TypeError||e instanceof SyntaxError||e instanceof DOMException?'通信または保存に失敗しました。再試行してください。':e.message;
   status(lastError);if(connected)button.dataset.state='wait';
  }finally{
   if(panel.open&&!body.childElementCount)await render().catch(()=>{});
   setBusy(false);
  }
 }
 async function sync(mode){
  const a=await D.get('account');
  if(!a||(!a.active&&!mode)||!home())return;
  status('クラウドに接続中…');button.dataset.state='wait';
  const changed=await C.sync(a,mode,status,home);
  connected=true;lastError='';button.dataset.state='ok';
  if(changed){
   if(panel.open)sessionStorage.setItem(scope,'show');
   location.reload();return;
  }
  if(panel.open)await render();
 }
 function schedule(ms=1800){
  clearTimeout(timer);
  if(connected&&home())timer=setTimeout(()=>{
   if(!home())return;
   if(busy||panel.open){schedule(5000);return}
   run(()=>sync());
  },ms);
 }
 async function restore(key){
  if(!confirm('連携を解除し、この端末の登録素材を控えに戻します。クラウドの内容は変わりません。'))return;
  const before=await D.read(),old=await D.get(key);
  D.check(old);await D.inspect(old);
  await D.apply(before,old,{account:null,base:null,manual:before});location.reload();
 }
 async function localInfo(){
  const d=section('この端末の保存データ・復元');
  action(d,'件数と容量を確認',async()=>{
   const rows=await D.read();let total=0;const group=element(d,'div','');
   rows.forEach((a,i)=>{
    const n=a.length?D.bytes(JSON.stringify(a)).length:0;total+=n;
    const row=element(group,'div','','familyRow');element(row,'span',D.tables[i][0]);element(row,'span',a.length+' 件　'+size(n));
   });
   note(group,'合計 約 '+size(total));
  });
  action(d,'今の素材を端末に控える',async()=>{
   const rows=await D.read();await D.inspect(rows);await D.save({manual:rows});await render();status('端末に控えを保存しました。');
  });
  for(const [k,label] of [['original','初回連携前'],['conflict','同時変更の反映前'],['deleted','削除の反映前'],['manual','手動の控え']]){
   if(await D.has(k))action(d,label+'に戻す',()=>restore(k));
  }
  note(d,'控えは種類ごとに最新版をこの端末内に保存します。サイトデータの消去で控えも消えます。');
 }
 function family(a){
  const d=section('自分の別端末・家族の招待と解除');
  const setup={apiKey:a.apiKey,projectId:a.projectId,owner:a.owner};
  note(d,'自分の別端末は下の設定を貼り付け、同じGoogleアカウントでログインします。');
  box(d,'自分用の設定',JSON.stringify(setup));
  note(d,'家族は承認後、登録素材の閲覧・追加・編集・削除ができます。解除しても取得済みの画像は相手の端末に残ります。');
  const output=element(d,'div','');
  action(d,'招待コードを作る',async()=>{
   const invite=await (await C.connect(a)).invite();
   output.replaceChildren();box(output,'本人だけに送ってください（24時間・1人用）',JSON.stringify({...setup,invite}));
  });
  action(d,'申請・メンバーを確認',async()=>{
   const db=await C.connect(a);output.replaceChildren();
   for(const group of ['asobiInvites','asobiMembers']){
    const pending=group==='asobiInvites',rows=await db.list(group);
    note(output,(pending?'招待・申請 ':'共有中 ')+rows.length+'件');
    for(const r of rows){
     const row=element(output,'div','');note(row,r.email||'申請待ち '+new Date(r.time).toLocaleString('ja-JP'));
     async function change(approve){
      if(!confirm((r.email||'この招待')+(approve?' を承認しますか？':' を解除しますか？')))return;
      await db.manage(r,group,approve);row.remove();status(approve?'承認しました。':'解除しました。');
     }
     if(pending&&r.user)action(row,'承認',()=>change(true));
     action(row,pending?'取り消す':'共有を解除',()=>change(false));
    }
   }
  });
 }
 async function render(){
  body.replaceChildren();const a=await D.get('account');
  connected=!!a?.active;
  if(!a){
   delete button.dataset.state;status('この端末だけに保存中');
   note(body,'同期するのはパズル、ぬりえ、なぞりがき、スタンプ、絵カード、スクラッチ、きせかえの登録素材、ソフトクリーム屋さんのカスタムかざり、かずつみきの顔・模様、太鼓のカスタム曲（演奏・4難易度の譜面）です。顔・模様の表示設定や音量、難易度は端末別です。');
   const d=section('最初のiPadでの準備');
   note(d,'専用の無料Firebaseプロジェクトにウェブアプリを追加。Authentication の Google を有効にし、承認済みドメインに '+location.hostname+' を追加します。Firestore は標準・本番モードで作成します。');
   note(d,'Google Cloud のウェブ用 OAuth クライアントに次の承認済みリダイレクトURIを追加します。');
   box(d,'リダイレクトURI',C.callback);
   note(d,'Firebase のウェブ用 firebaseConfig を下に貼り付けます。秘密鍵は不要です。トイトレ用のプロジェクトは使わないでください。');
   const field=box(body,'ウェブ用設定・自分用の設定・家族の招待コード');
   const login=action(body,'Googleでログイン',()=>{},true);
   login.onclick=()=>{
    if(busy)return;
    try{
     const cfg=C.config(field.value);
     if(!confirm('接続先は '+cfg.projectId+' です。ご自身または家族のプロジェクトですか？'))return;
     const promise=C.login(cfg);promise.catch(()=>{});
     run(async()=>{
      D.check(!await D.get('account'),'別の画面でログイン済みです。');
      const user=await promise;
      D.check(!cfg.owner||cfg.invite||user.user===user.owner,'自分用の設定には同じGoogleアカウントを使用してください。');
      await D.save({account:user});await render();
     });
    }catch{status('設定の形式を確認してください。')}
   };
  }else{
   const owner=a.user===a.owner;
   status(lastError||(a.active?'同期済み　'+new Date(a.last).toLocaleString('ja-JP'):'端末保存のみ・同期開始前'));
   note(body,a.email+' ／ '+a.projectId);
   if(a.active){
    note(body,(a.primary?'基準端末':'連携端末')+' ・共有素材 約 '+size(a.size)+'（上限160 MB）');
    action(body,'今すぐ同期',()=>sync(),true);
    if(owner)family(a);
   }else{
    if(owner){
     const d=section('初回のみ・Firestoreのルール');
     note(d,'あそびランド専用の空のプロジェクトで、次のルールを公開してから開始してください。');
     const rules=await (await fetch('family.rules')).text();
     D.check(rules.includes('OWNER_UID')&&/^[\w-]{20,128}$/.test(a.user));
     box(d,'Firestore ルール',rules.replace('OWNER_UID',a.user));
     action(body,'このiPadを基準に共有を開始',()=>sync('seed'),true);
    }else{
     note(body,'初回は参加申請を送り、オーナーが承認したら「受け取る」を押してください。');
     action(body,'参加を申請',async()=>{await (await C.connect(a)).join();status('申請しました。オーナーに承認を依頼してください。')});
    }
    note(body,'受け取ると、この端末の登録素材を控えに保存し、共有中の素材に置き換えます。以後は追加・変更・削除を自動同期します。同時変更時は基準端末を優先します。');
    action(body,'共有中の素材を受け取る',()=>sync('pull'),!owner);
   }
   const again=action(body,'再ログイン',()=>{});
   again.onclick=()=>{
    if(busy)return;
    const login=C.login({projectId:a.projectId,apiKey:a.apiKey,owner:a.owner});login.catch(()=>{});
    run(async()=>{
     const user=await login,now=await D.get('account');
     D.check(now&&now.user===user.user&&now.projectId===user.projectId,'同じGoogleアカウントを選んでください。');
     await D.save({account:{...now,refresh:user.refresh,email:user.email}});
     lastError='';await render();
    });
   };
   action(body,'連携解除・ログアウト',async()=>{
    if(!confirm('この端末だけ同期を停止します。取得済みの画像は残ります。'))return;
    await D.save({account:null,base:null});lastError='';await render();
   });
  }
  await localInfo();
 }
 bindHold(button,1000,()=>{
  if(!home()||panel.open)return;
  if(busy){panel.showModal();status('同期中…');return}
  panel.showModal();run(render);
 });
 $('familyClose').onclick=()=>panel.close();
 panel.onclose=()=>{body.replaceChildren();schedule(3000)};
 new MutationObserver(()=>schedule()).observe($('app'),{attributes:true,attributeFilter:['data-screen']});
 addEventListener('online',()=>schedule());addEventListener('pageshow',()=>schedule());
 document.addEventListener('visibilitychange',()=>schedule());
 setInterval(()=>{if(!busy&&!panel.open)schedule(100)},90000);
 run(async()=>{
  connected=!!(await D.get('account'))?.active;
  if(connected)button.dataset.state='wait';
  if(sessionStorage.getItem(scope)){
   sessionStorage.removeItem(scope);panel.showModal();await render();
  }
  schedule();
 });
})();
