const sea=[[['クジラ','🐋'],['イルカ','🐬'],['マグロ','🐟'],['タイ','🐠'],['クラゲ','🪼'],['クマノミ','🐠']],[['タコ','🐙'],['ヒトデ','⭐'],['海藻','🌿'],['ナマコ','🪱']],[['カニ','🦀'],['カメ','🐢'],['ヤドカリ','🐚']]];const market=[[['にんじん','🥕'],['だいこん','🥬'],['ほうれんそう','🥬'],['たまねぎ','🧅'],['じゃがいも','🥔'],['さつまいも','🍠']],[['りんご','🍎'],['みかん','🍊'],['ぶどう','🍇'],['いちご','🍓'],['もも','🍑'],['すいか','🍉'],['パイナップル','🍍'],['バナナ','🍌'],['さくらんぼ','🍒']],[['カートのおきゃくさん','🛒'],['かごのおきゃくさん','🧍'],['えらぶおきゃくさん','🧑'],['レジのおきゃくさん','👩']]];let custom=AsobiSecurity.records('asobi_shape_custom',c=>c&&typeof c.name==='string'&&AsobiSecurity.storedImage(c.src)&&['sea','market'].includes(c.scene)&&[0,1,2].includes(c.cat));;let active=[],done=new Set(),positions=[],selectedScene='sea',selectedLevel=3;function showSetup(){cancelDrag();document.getElementById('setup').classList.remove('hidden')}function setScene(s){selectedScene=s;document.querySelectorAll('[data-sc]').forEach(b=>b.classList.toggle('chosen',b.dataset.sc===s))}function setLevel(n){selectedLevel=n;document.querySelectorAll('[data-lv]').forEach(b=>b.classList.toggle('chosen',+b.dataset.lv===n))}const $=id=>document.getElementById(id);function speak(t){try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.9;speechSynthesis.speak(u)}catch{}}let shapeAudio;
function beep(f=520){try{
 const c=shapeAudio??=new(window.AudioContext||window.webkitAudioContext)();
 if(c.state==='suspended')c.resume().catch(()=>{});
 const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=f;g.gain.setValueAtTime(.04,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.15);o.start();o.stop(c.currentTime+.16)}catch{}}function shuffle(a){return [...a].sort(()=>Math.random()-.5)}const rasterItems={"クジラ":"piece-0","マグロ":"fish-small","タイ":"fish-blue","海藻":"piece-3","ナマコ":"piece-4","ヤドカリ":"piece-5","だいこん":"ai-daikon","ほうれんそう":"ai-spinach","たまねぎ":"piece-8","じゃがいも":"piece-9","さつまいも":"piece-10","みかん":"ai-orange","ぶどう":"ai-grapes","もも":"piece-13","すいか":"piece-14","カートのおきゃくさん":"piece-15","かごのおきゃくさん":"piece-16","えらぶおきゃくさん":"piece-17","レジのおきゃくさん":"piece-18","イルカ":"dolphin","クラゲ":"jelly","クマノミ":"ai-clown","タコ":"octopus","ヒトデ":"ai-starfish","カニ":"crab","カメ":"ai-turtle","にんじん":"ai-carrot","りんご":"ai-apple","いちご":"ai-strawberry","パイナップル":"pineapple","バナナ":"ai-banana","さくらんぼ":"deco-cherry"};
function itemNode(item){
 const path=item.src||(rasterItems[item.name]?rasterItems[item.name]+'.png':'');
 if(!path)return document.createTextNode(item.emoji);
 const img=document.createElement('img');img.alt='';img.draggable=false;
 img.style.cssText='width:80%;height:80%;object-fit:contain;pointer-events:none';img.src=path;
 return img;
}
let dragCancel=null,voiceTimer,cheerTimer;
function cancelDrag(){if(dragCancel)dragCancel()}
window.addEventListener('blur',cancelDrag);
window.addEventListener('resize',cancelDrag);
window.addEventListener('pagehide',()=>{cancelDrag();clearTimeout(voiceTimer);clearTimeout(cheerTimer)});
function start(){cancelDrag();clearTimeout(voiceTimer);clearTimeout(cheerTimer);try{speechSynthesis.cancel()}catch{};let sc=selectedScene,level=selectedLevel;let base=sc==='sea'?sea:market;let pool=base.map((group,i)=>shuffle(group.map(([name,emoji])=>({name,emoji,cat:i})).concat(custom.filter(x=>x.scene===sc&&x.cat===i))));let picks=[];for(let i=0;i<3;i++)if(pool[i].length)picks.push(pool[i].shift());if(level===4){let candidates=shuffle(pool.flat());if(candidates.length)picks.push(candidates[0])}if(level===6){for(let i=0;i<3;i++)if(pool[i].length)picks.push(pool[i].shift())}active=shuffle(picks);done=new Set();$('board').className='board '+(sc==='market'?'market':'');$('board').innerHTML='<div class="shelf"></div>';$('tray').innerHTML='';positions=[];active.forEach((item,i)=>{let zone=item.cat;let x=sc==='sea'?[15,22,68][zone]:[13,43,72][zone],y=sc==='sea'?[32,72,3][zone]:[34,34,69][zone];let count=positions.filter(p=>p.cat===zone).length;
if(sc==='sea'){
  const locations=[[[10,24],[33,39]],[[12,64],[36,65]],[[65,3],[78,22]]];
  [x,y]=locations[zone][Math.min(count,1)];
}else{
  const locations=[[[7,21],[24,34]],[[42,21],[58,34]],[[72,56],[82,70]]];
  [x,y]=locations[zone][Math.min(count,1)];
}
x=Math.min(79,Math.max(1,x));y=Math.min(74,Math.max(1,y));
positions.push({cat:zone,x,y});let h=document.createElement('div');h.className='hole'+(level===3?' simple':'');h.style.left=x+'%';h.style.top=y+'%';h.dataset.idx=i;h.dataset.shape=['circle','star','triangle','heart'][i%4];h.innerHTML='';if(level!==3){let path=item.src||(rasterItems[item.name]?rasterItems[item.name]+'.png':'');if(path){h.style.webkitMaskImage=`url("${path}")`;h.style.maskImage=`url("${path}")`;h.style.webkitMaskSize=h.style.maskSize='contain';h.style.webkitMaskRepeat=h.style.maskRepeat='no-repeat';h.style.webkitMaskPosition=h.style.maskPosition='center';h.style.background='#b6dce9';h.style.border='0';h.style.filter='drop-shadow(0 2px 2px #174c70)'} }$('board').append(h);let b=document.createElement('button');b.className='piece'+(level===3?' simple':' natural');b.dataset.shape=['circle','star','triangle','heart'][i%4];b.replaceChildren(itemNode(item));b.setAttribute('aria-label',item.name);b.onpointerdown=e=>dragStart(e,b,i);$('tray').append(b)});$('message').textContent='おなじ かたちに はめてね！'}
function dragStart(e,b,i){
 if(dragCancel||done.has(i)||!e.isPrimary||e.button!==0)return;
 e.preventDefault();beep(390);speak(active[i].name);b.setPointerCapture(e.pointerId);let g=document.createElement('div');g.className='ghost'+(selectedLevel===3?' piece simple':' piece natural');g.dataset.shape=['circle','star','triangle','heart'][i%4];g.replaceChildren(itemNode(active[i]));document.body.append(g);const size=Math.max(48,Math.min(75,b.getBoundingClientRect().width));g.style.width=size+'px';g.style.height=size+'px';g.querySelector('img')?.setAttribute('style','width:100%;height:100%;object-fit:contain');const move=ev=>{
 if(ev.pointerId!==e.pointerId)return;
 g.style.left=ev.clientX-size/2+'px';g.style.top=ev.clientY-size/2+'px'};move(e);b.classList.add('dragging');b.onpointermove=move;
 dragCancel=ev=>{
  if(ev&&ev.pointerId!==e.pointerId)return;
  g.remove();b.classList.remove('dragging');
  b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=dragCancel=null;
 };
 b.onpointercancel=b.onlostpointercapture=dragCancel;
 b.onpointerup=ev=>{
 if(ev.pointerId!==e.pointerId)return;
 cancelDrag();
 let hole=$('board').querySelector(`.hole[data-idx="${i}"]`),r=hole.getBoundingClientRect();let cx=r.left+r.width/2,cy=r.top+r.height/2;if(Math.hypot(ev.clientX-cx,ev.clientY-cy)<Math.max(42,r.width*.6)){done.add(i);hole.classList.add('done');hole.style.removeProperty('-webkit-mask-image');hole.style.removeProperty('mask-image');hole.style.webkitMask='none';hole.style.mask='none';hole.style.background='transparent';hole.style.border='0';hole.replaceChildren(itemNode(active[i]));hole.style.display='grid';hole.style.placeItems='center';hole.querySelector('img')?.setAttribute('style','width:80%;height:80%;max-width:80%;max-height:80%;object-fit:contain;pointer-events:none;transform:none');b.style.visibility='hidden';beep(740);clearTimeout(voiceTimer);voiceTimer=setTimeout(()=>speak(active[i].name),190);if(done.size===active.length){$('board').style.transform='none';$('message').textContent='🎉 ぜんぶ できた！ 🎉';cheerTimer=setTimeout(()=>beep(950),300)}
 }
 };
}
function hint(){let h=$('board').querySelector('.hole:not(.done)');if(h){h.classList.add('hint');setTimeout(()=>h.classList.remove('hint'),1300)}}
function persistShapes(next){
 try{localStorage.setItem('asobi_shape_custom',JSON.stringify(next))}
 catch{alert('保存容量が足りない可能性があります');return false}
 custom=next;manage();start();return true;
}
async function addCustom(){const added=[];let fs=Array.from($('files').files),name=$('customName').value.trim(),c=$('category').value;if(!fs.length||!name){alert('画像と名前を入れてね');return}let scene=c.startsWith('sea')?'sea':'market',cat=+c.slice(-1);for(const f of fs){try{const src=await AsobiSecurity.resize(f,300);added.push({name:fs.length>1?`${name} ${f.name.replace(/\.[^.]+$/, '')}`:name,src,scene,cat})}catch{alert('画像を登録できませんでした')}}if(added.length)persistShapes(custom.concat(added))}
function manage(){$('manage').innerHTML='';custom.forEach((c,i)=>{let b=document.createElement('button');b.textContent=c.name+' ×';b.onclick=()=>{if(confirm(c.name+'を削除する？')){persistShapes(custom.filter((_,idx)=>idx!==i))}};$('manage').append(b)})}manage();start();

document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-command]');
 if(!button || button.disabled)return;
 switch(button.dataset.command){
  case '1': start();break;
  case '2': showSetup();break;
  case '3': hint();break;
  case '4': setScene('sea');break;
  case '5': setScene('market');break;
  case '6': setLevel(3);break;
  case '7': setLevel(4);break;
  case '8': setLevel(6);break;
  case '9': start();document.getElementById('setup').classList.add('hidden');break;
  case '10': addCustom();break;
 }
});
