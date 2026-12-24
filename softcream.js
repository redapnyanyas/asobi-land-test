const steps=['コーン','まき','あじ','かける','かざる'];let step=0, page=0, decors=[],serial=0;
const cones=[['ワッフル','🧇','#d4a36d'],['チョコワッフル','🍫','#78432c'],['カラフル','🌈','#efaf67'],['フラワー','🌼','#e3b77c'],['ビッグ','🍦','#d5a067'],['ワッフルカップ','🧇','#d7a46b']];
const shapes=[['まるまる','☁️'],['ぐるぐる','🍦'],['クレミアふう','🧵']];
if(new URLSearchParams(location.search).get("photo")!== "on")document.getElementById("preview").classList.add("photo-tone-off");
const flavors=[['バニラ','🥛','#fff0d2'],['いちご','🍓','#f5a0bc'],['ラズベリー','🍓','#e93649'],['まっちゃ','🍃','#91ba72'],['チョコ','🍫','#794534'],['ラムネ','🫧','#85d8f2'],['みかん','🍊','#ff9934'],['ラベンダー','🪻','#bba3dd'],['レモン','🍋','#f4e34f'],['キャラメル','🍮','#dfb383']];
const sauces=[['ソースなし','🚫'],['パリパリチョコ','🍫'],['パリパリホワイトチョコ','🥛'],['カラースプレー','🌈'],['パリパリいちごチョコ','🩷'],['いちごソース','🍓']];
sauces[18]=['とろとろチョコソース','🍫'];sauces[19]=['キャラメルソース','🍮'];
const sprinkleKinds=[
 {id:3,name:'カラースプレー レインボー',kind:'rainbow',colors:['#ed556d','#ee91b0','#f39c41','#f2d554','#68b869','#fff3dd','#895337']},
 {id:7,name:'カラースプレー あか',kind:'rod',colors:['#e94768','#f18aab','#bd274c','#ffe0e5']},
 {id:8,name:'カラースプレー きいろ',kind:'rod',colors:['#f2cb32','#ed9635','#fbe99b','#fff4d8']},
 {id:9,name:'カラースプレー あお',kind:'rod',colors:['#398dca','#81cadc','#5472c1','#d4eaf6']},
 {id:10,name:'チョコチップ',kind:'chip',colors:['#66402e','#49291f','#83523c']},
 {id:11,name:'ドライいちご',kind:'berry',colors:['#c64255','#e46c77','#f19391']},
 {id:12,name:'ナッツ',kind:'nut',colors:['#bc8b4e','#e2bd86','#9d6b37','#f1d5aa']},
 {id:13,name:'アラザン',kind:'pearl',colors:['#bfc5d0','#dee2e9','#a1abba','#f4f5f9']},
 {id:14,name:'アラザン ピンク',kind:'pearl',colors:['#e8a2c4']},
 {id:15,name:'アラザン あお',kind:'pearl',colors:['#78b9e2']},
 {id:16,name:'ほしシュガー',kind:'sugar',colors:['#f6da87','#f3b7d3','#a8dcc2','#ceb9e9']},
 {id:17,name:'ハートシュガー',kind:'sugar',colors:['#f4bbd1','#ef94b5','#f7b6a6','#d4bde8']}
];
function selectedSprinkle(){return sprinkleKinds.find(k=>k.id===(state.sprinkles===true?3:state.sprinkles));}
const decorations=[['ビスケット','🍪'],['いちごの だんめん','🍓'],['いちご','🍓'],['ハートチョコ','💗'],['マカロン','🍬'],['ミント','🌿'],['しらかばチョコ','🍫'],['ブルーベリー','🫐'],['ラズベリー','🍇']];

const toppingColors=[['あか','#e85053'],['ピンク','#f6a2c7'],['きいろ','#efce48'],['きみどり','#a9d77a'],['みずいろ','#86d7e9'],['むらさき','#b19ce0'],['チョコ','#77422e'],['しろ','#f6f1e6']];
let activeToppingId=null,customPanelOpen=false;
const toppingArtKinds=['biscuit','strawberry-cut','strawberry-whole','heart','macaron','mint','birch','blueberry','raspberry'];
const toppingKindNames=['ビスケット','いちごの だんめん','いちご','ハートチョコ','マカロン','ミント','しらかばチョコ','ブルーベリー','ラズベリー'];
const colorToppingKinds=new Set(['heart','macaron']);
const insertableToppingKinds=new Set(['biscuit','birch']);
const insertableExistingNames=new Set();
function initialToppingLayer(kind,label){
 return insertableToppingKinds.has(kind)||insertableExistingNames.has(label)?'back':'front';
}
function toppingLayerControls(d){
 const box=document.getElementById('toppingLayerControls');
 if(!d){box.style.display='none';box.innerHTML='';return;}
 box.style.display='flex';
 const selected=d.layer||initialToppingLayer(d.kind,d.label);
 box.innerHTML='<button type="button" class="'+(selected==='back'?'active':'')+'" data-command="11">うしろ</button>'+
 '<button type="button" class="'+(selected==='front'?'active':'')+'" data-command="12">まえ</button>';
}
function changeToppingLayer(side){
 const d=decors.find(item=>item.id===activeToppingId);
 if(!d||!['back','front'].includes(side))return;
 d.layer=side;beep(570);render();
}
const artCache={};
function colorVariant(hex,factor){
 const a=hex.replace('#','');
 const values=[0,2,4].map(i=>parseInt(a.slice(i,i+2),16));
 const v=values.map(n=>Math.max(0,Math.min(255,Math.round(factor>0?n+(255-n)*factor:n*(1+factor)))));
 return '#'+v.map(n=>n.toString(16).padStart(2,'0')).join('');
}
function toppingSvg(kind,index=0){
 const base=toppingColors[index%toppingColors.length][1],bright=colorVariant(base,.38),shadow=colorVariant(base,-.38);
 let object='';
 if(kind==='biscuit'){
 object='<g transform="rotate(-12 60 60)"><rect x="22" y="24" width="77" height="75" rx="11" fill="#a56d37" stroke="#865329" stroke-width="4"/><rect x="25" y="20" width="72" height="73" rx="10" fill="url(#cookie)" stroke="#d5a76b" stroke-width="3"/>'+
 Array.from({length:5},(_,j)=>Array.from({length:5},(_,i)=>'<rect x="'+(34+i*11)+'" y="'+(29+j*11)+'" width="8.5" height="8.5" rx="1.3" fill="#b5783e" stroke="#f1c687" stroke-width="1.4"/>').join('')).join('')+
 '<path d="M31 28H89" stroke="#fff0bc" stroke-width="2" opacity=".55"/></g>';
 }else if(kind==='strawberry-cut'){
 object='<g transform="rotate(-20 60 64)"><path d="M60 12 C28 17 11 52 33 84 Q48 107 61 114 Q89 84 95 56 C103 32 84 11 60 12Z" fill="#ef343e" stroke="#bd2137" stroke-width="4"/><path d="M60 23 C36 29 25 50 41 77 Q54 96 60 100 Q76 82 85 56 C91 36 76 24 60 23Z" fill="#ffe4d2"/><path d="M60 32 C41 36 36 55 49 74 L60 88 Q76 68 78 53 C81 41 70 32 60 32Z" fill="#f26469"/><path d="M60 30 V100" stroke="#fff9de" stroke-width="3"/><g fill="#ffd99d">'+Array.from({length:9},(_,i)=>'<ellipse cx="'+(43+(i%3)*11)+'" cy="'+(45+Math.floor(i/3)*13)+'" rx="2" ry="3" transform="rotate(30 '+(43+(i%3)*11)+' '+(45+Math.floor(i/3)*13)+')"/>').join('')+'</g><path d="M35 41 Q48 18 69 20" fill="none" stroke="#fff4e0" opacity=".8" stroke-width="4"/></g>';
 }else if(kind==='strawberry-whole'){
 object='<g transform="rotate(15 60 60)"><path d="M57 23 C31 12 14 43 26 70 Q42 101 60 114 Q82 89 96 60 C106 33 81 14 57 23Z" fill="url(#berry)" stroke="#ab2032" stroke-width="3"/><path d="M57 25 Q29 22 32 49" fill="none" stroke="#ffadb3" stroke-width="5" opacity=".7"/><g fill="#ffd9a2">'+Array.from({length:26},(_,i)=>{const row=Math.floor(i/5),col=i%5;return '<ellipse cx="'+(40+col*10+(row%2)*3)+'" cy="'+(45+row*11)+'" rx="1.4" ry="2.8" transform="rotate(26 '+(40+col*10+(row%2)*3)+' '+(45+row*11)+')"/>'}).join('')+'</g><path d="M58 27 Q33 14 26 27 Q42 33 51 34 Q44 40 46 44 Q58 39 61 34 Q75 44 84 36 Q79 29 69 27 Q84 28 92 19 Q71 17 61 25" fill="#3d9146"/><path d="M61 27L63 12" stroke="#488844" stroke-width="5"/></g>';
 }else if(kind==='heart'){
 object='<path d="M60 105 C45 91 13 70 14 44 C14 19 41 12 60 30 C79 12 106 19 106 44 C107 70 75 93 60 105Z" fill="url(#tint)" stroke="'+shadow+'" stroke-width="3"/><path d="M26 42 C30 24 49 23 60 39 C72 25 90 31 94 43" fill="none" stroke="'+bright+'" stroke-width="8" stroke-linecap="round"/><path d="M26 53 Q37 79 58 92" fill="none" stroke="'+shadow+'" opacity=".42" stroke-width="5"/><path d="M31 36 Q40 27 47 36" fill="none" stroke="#fff" stroke-width="3" opacity=".75"/>';
 }else if(kind==='macaron'){
 object='<g transform="rotate(-16 60 60)"><ellipse cx="63" cy="87" rx="47" ry="21" fill="'+shadow+'"/><rect x="18" y="51" width="90" height="35" rx="17" fill="'+shadow+'"/><path d="M18 64 Q61 80 109 61 L109 76 Q60 96 18 77Z" fill="#fff2d8"/><path d="M18 69 Q64 90 109 68" fill="none" stroke="#dfcfbd" stroke-width="3" stroke-dasharray="3 4"/><ellipse cx="63" cy="49" rx="47" ry="29" fill="url(#tint)" stroke="'+shadow+'" stroke-width="2"/><path d="M27 39 Q48 21 69 28" fill="none" stroke="'+bright+'" stroke-width="6" stroke-linecap="round"/><path d="M19 60 Q57 79 108 59" fill="none" stroke="'+shadow+'" stroke-width="4" stroke-dasharray="2 3"/></g>';
 }else if(kind==='mint'){
 object='<g><path d="M61 103 Q31 82 20 44 Q32 16 63 28 Q78 5 100 26 Q112 73 61 103Z" fill="url(#leaf)" stroke="#276541" stroke-width="3"/><path d="M58 99 Q62 51 82 28" fill="none" stroke="#c7f0b3" stroke-width="3"/>'+Array.from({length:5},(_,i)=>'<path d="M'+(57+i*3)+' '+(88-i*12)+' Q'+(38+i*3)+' '+(73-i*12)+' '+(29+i*4)+' '+(66-i*12)+'" stroke="#a7dc9e" stroke-width="2" fill="none"/>').join('')+'<path d="M61 103 Q71 78 78 61" stroke="#275c37" stroke-width="3"/></g>';
 }else if(kind==='birch'){
 object='<g transform="rotate(-31 60 60)"><rect x="32" y="16" width="56" height="94" rx="12" fill="#78442a" stroke="#5e321d" stroke-width="3"/><rect x="32" y="15" width="53" height="91" rx="10" fill="#fff4df"/>'+Array.from({length:6},(_,i)=>'<path d="M32 '+(25+i*14)+' Q58 '+(12+i*14)+' 85 '+(28+i*14)+'" fill="none" stroke="#855139" stroke-width="7"/>').join('')+'<path d="M41 19V99" stroke="#fff" stroke-width="5" opacity=".7"/><ellipse cx="59" cy="16" rx="26" ry="7" fill="#fff9ef" stroke="#8a5d44" stroke-width="3"/><ellipse cx="59" cy="16" rx="12" ry="3" fill="#7b4a31"/></g>';
 }else if(kind==='blueberry'){
 object='<circle cx="60" cy="62" r="43" fill="url(#blue)" stroke="#25315c" stroke-width="3"/><path d="M54 28 Q35 32 31 52" stroke="#a9b6ec" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/><path d="M44 49 L55 54 L61 43 L70 54 L80 50 L74 64 L63 69 L49 64Z" fill="#222955"/><circle cx="60" cy="58" r="6" fill="#414d85"/>';
 }else if(kind==='raspberry'){
 object='<g>'+Array.from({length:4},(_,row)=>Array.from({length:row===0?3:row===3?3:4},(_,col)=>{let x=30+col*18+(row%2?0:9),y=24+row*20;return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="url(#rasp)" stroke="#a8274b" stroke-width="1.5"/><ellipse cx="'+(x-4)+'" cy="'+(y-5)+'" rx="4" ry="3" fill="#ffadc0" opacity=".75"/>'}).join('')).join('')+'<path d="M57 17Q60 7 68 17" fill="none" stroke="#47874b" stroke-width="5"/></g>';
 }
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><defs>'+
 '<linearGradient id="tint" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="'+bright+'"/><stop offset=".48" stop-color="'+base+'"/><stop offset="1" stop-color="'+shadow+'"/></linearGradient>'+
 '<linearGradient id="cookie" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe1a0"/><stop offset=".55" stop-color="#d69c56"/><stop offset="1" stop-color="#b6763f"/></linearGradient>'+
 '<radialGradient id="berry" cx=".32" cy=".2"><stop stop-color="#ff8290"/><stop offset=".65" stop-color="#e82b43"/><stop offset="1" stop-color="#9f122c"/></radialGradient>'+
 '<radialGradient id="blue" cx=".3" cy=".22"><stop stop-color="#a1adf2"/><stop offset=".4" stop-color="#4b60ac"/><stop offset="1" stop-color="#242c59"/></radialGradient>'+
 '<radialGradient id="rasp" cx=".3" cy=".2"><stop stop-color="#ffb1c3"/><stop offset=".5" stop-color="#dd3e72"/><stop offset="1" stop-color="#a82452"/></radialGradient>'+
 '<linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b5e69d"/><stop offset=".6" stop-color="#4d9b60"/><stop offset="1" stop-color="#2d6a46"/></linearGradient>'+
 '</defs>'+object+'</svg>';
 return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}
// Prefer photoreal PNGs once they are uploaded to the site; preserve the
// lightweight SVG as a fallback so existing players never see broken images.
const photoToppingReady=new Set();
const photoToppingKinds=['biscuit','strawberry-cut','strawberry-whole','mint','birch','blueberry','raspberry'];
function photoToppingPath(kind,color=0){
 return kind==='mint'?'topping-mint.webp':'topping-'+kind+(colorToppingKinds.has(kind)?'-'+color:'')+(kind==='heart'&&color===6?'.svg':'.png');
}
function toppingArt(kind,color=0){
 if(kind==='heart')return 'topping-heart-light-'+color+'.webp';
 if(kind==='birch')return 'topping-birch-high.PNG';
 return photoToppingPath(kind,color);
}
function toppingPalette(){
 const box=document.getElementById('toppingPalette');
 const d=decors.find(item=>item.id===activeToppingId);
 toppingLayerControls(d);
 if(!d||!colorToppingKinds.has(d.kind)){box.style.display='none';box.innerHTML='';return;}
 box.style.display='flex';
 box.innerHTML=toppingColors.slice(0,d.kind==='heart'?8:6).map((c,i)=>'<button type="button" aria-label="'+c[0]+'" title="'+c[0]+'" class="topping-dot '+(d.color===i?'active':'')+'" style="--tone:'+c[1]+'" data-command="13" data-choice="'+i+'" ></button>').join('');
}
function changeToppingColor(i){
 const d=decors.find(item=>item.id===activeToppingId);
 if(!d||!colorToppingKinds.has(d.kind)||i<0||i>=(d.kind==='heart'?8:6))return;
 d.color=i;d.src=toppingArt(d.kind,i);beep(550);render();
}

let state={cone:0,shape:1,flavor:0,flavor2:4,mix:false,sauce:0,sprinkles:false};
let customs=AsobiSecurity.records('soft_customs',c=>c&&typeof c.name==='string'&&AsobiSecurity.storedImage(c.data));
function speak(t){try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(t);u.lang='ja-JP';u.rate=.85;speechSynthesis.speak(u)}catch{}}
let soundContext;
function beep(freq=500){try{
 const a=soundContext??=new (window.AudioContext||window.webkitAudioContext)();
 if(a.state==='suspended')a.resume().catch(()=>{});
 const o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=freq;g.gain.setValueAtTime(.045,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.13);o.start();o.stop(a.currentTime+.14)}catch{}}
const compactStudio=matchMedia('(max-width:700px) and (orientation:portrait), (max-height:550px) and (orientation:landscape)');
const wideDecorLayout=matchMedia("(min-width: 850px) and (orientation: landscape)");
function choicePageSize(){return step===4?(compactStudio.matches?10:wideDecorLayout.matches?30:15):10;}
wideDecorLayout.addEventListener("change",()=>{if(step===4){page=0;render();}});
function pageChange(d){page=Math.max(0,Math.min(page+d,Math.ceil(currentOptions().length/(choicePageSize()))-1));render()}function toggleCustomPanel(){if(step!==4)return;customPanelOpen=!customPanelOpen;render();if(customPanelOpen)requestAnimationFrame(()=>document.getElementById('customArea').scrollIntoView({block:'nearest'}));}
const customToggle=document.getElementById('customToggle');
let customHold=null,customPointer=null;
function cancelCustomHold(){clearTimeout(customHold);customHold=null;customPointer=null;customToggle.classList.remove('holding');}
customToggle.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||customPointer)return;
 customPointer={id:e.pointerId,x:e.clientX,y:e.clientY};customToggle.classList.add('holding');
 customHold=setTimeout(()=>{cancelCustomHold();toggleCustomPanel()},1000);
});
customToggle.addEventListener('pointermove',e=>{if(customPointer?.id===e.pointerId&&Math.hypot(e.clientX-customPointer.x,e.clientY-customPointer.y)>12)cancelCustomHold()});
for(const type of ['pointerup','pointercancel','pointerleave','lostpointercapture'])customToggle.addEventListener(type,e=>{if(customPointer?.id===e.pointerId)cancelCustomHold()});
customToggle.addEventListener('contextmenu',e=>e.preventDefault());
customToggle.addEventListener('click',e=>{e.preventDefault();if(e.detail===0&&e.pointerType!=='touch')toggleCustomPanel()});
window.addEventListener('blur',cancelCustomHold);
document.addEventListener('visibilitychange',cancelCustomHold);
let flavorHintDismissed=false,lastHintStep=-1;
function currentOptions(){return [cones,shapes,flavors,sauces,decorations.concat(customs.map(c=>[c.name,'🖼️',c.data]))][step]}// Touch selection must not depend on a synthetic click surviving a DOM rebuild.
let lastChoiceTouch=null,choicePointer=null;
const choiceArea=document.getElementById('choices');
choiceArea.addEventListener('pointerdown',e=>{
 const b=e.target.closest('[data-choice-index]');
 choicePointer=b?{index:Number(b.dataset.choiceIndex),x:e.clientX,y:e.clientY,id:e.pointerId}:null;
},{passive:true});
choiceArea.addEventListener('pointerup',e=>{
 if(e.pointerType!=='touch'||!choicePointer||e.pointerId!==choicePointer.id)return;
 const b=e.target.closest('[data-choice-index]');
 const p=choicePointer;choicePointer=null;
 if(!b||Number(b.dataset.choiceIndex)!==p.index||Math.hypot(e.clientX-p.x,e.clientY-p.y)>16)return;
 lastChoiceTouch={index:p.index,time:Date.now()};
 e.preventDefault();choose(p.index);
},{passive:false});
choiceArea.addEventListener('pointercancel',()=>{choicePointer=null});
choiceArea.addEventListener('click',e=>{
 const b=e.target.closest('[data-choice-index]');if(!b)return;
 const i=Number(b.dataset.choiceIndex);
 if(lastChoiceTouch&&lastChoiceTouch.index===i&&Date.now()-lastChoiceTouch.time<700){e.preventDefault();return;}
 choose(i);
});
function setMix(value){if(value&&!state.mix){state.flavor=0;state.flavor2=4;}state.mix=value;render();}
function choose(i){beep();if(step===0){state.cone=i;speak(cones[i][0]+'コーン')}if(step===1){state.shape=i;speak(shapes[i][0])}if(step===2){const right=i>=100;const n=right?i-100:i;if(n<0||n>=flavors.length)return;flavorHintDismissed=true;if(right&&state.mix)state.flavor2=n;else state.flavor=n;speak(flavors[n][0])}if(step===3){if(i===6){state.sprinkles=false;speak('ふりかけ なし')}else if(sprinkleKinds.some(k=>k.id===i)){const k=sprinkleKinds.find(k=>k.id===i);state.sprinkles=selectedSprinkle()?.id===i?false:i;speak(k.name)}else if([0,1,2,4,5,18,19].includes(i)){state.sauce=i;speak(sauces[i][0])}}if(step===4){let items=currentOptions();if(decors.length>=20){document.getElementById('toast').textContent='かざりは 20こまで！';return}let item=items[i],kind=i<toppingArtKinds.length?toppingArtKinds[i]:null;
 let d={id:++serial,label:item[0],emoji:item[1],kind,color:0,scale:1,rotation:kind==='strawberry-cut'||kind==='strawberry-whole'?180:0,layer:initialToppingLayer(kind,item[0]),src:kind?toppingArt(kind,0):(item[2]||''),rx:.23+(decors.length%3)*.27,ry:.32+Math.floor(decors.length/3)*.12};
 decors.push(d);activeToppingId=d.id;speak(item[0]);}render()}

// Back layer provides the cone body; the forward lip is re-drawn after the ice.
// Keeping both layers sourced from the same image avoids mismatched textures.
const softcreamApprovedSettings={"commonCone":{"cw":120,"ch":120,"cx":0,"cy":0,"iw":80,"ih":80,"ix":0,"iy":21},"commonColor":{"blend":"auto","tint":null,"opacity":100,"saturation":100,"contrast":100,"brightness":100},"coneOverrides":{"ビッグ":{"cw":126,"ch":133,"cx":0,"cy":-15,"iw":80,"ih":80,"ix":0,"iy":0},"ワッフルカップ":{"cw":88,"ch":112,"cx":0,"cy":0,"iw":80,"ih":80,"ix":0,"iy":31}},"flavorOverrides":{"いちご":{"blend":"multiply","tint":"#ff83b0","opacity":72,"saturation":100,"contrast":100,"brightness":100},"ラズベリー":{"blend":"auto","tint":"#f98db5","opacity":80,"saturation":90,"contrast":200,"brightness":80},"抹茶":{"blend":"auto","tint":"#8f9e61","opacity":90,"saturation":90,"contrast":200,"brightness":100},"チョコ":{"blend":"multiply","tint":"#673519","opacity":90,"saturation":100,"contrast":110,"brightness":100},"ラムネ":{"blend":"multiply","tint":"#64ccff","opacity":70,"saturation":100,"contrast":100,"brightness":100},"みかん":{"blend":"multiply","tint":"#ff9a38","opacity":80,"saturation":100,"contrast":100,"brightness":105},"ラベンダー":{"blend":"multiply","tint":"#bb91f8","opacity":66,"saturation":100,"contrast":100,"brightness":100},"レモン":{"blend":"multiply","tint":"#ffe04a","opacity":76,"saturation":100,"contrast":100,"brightness":104},"キャラメル":{"blend":"multiply","tint":"#c88c4e","opacity":78,"saturation":100,"contrast":100,"brightness":106}}};
const softcreamConeNames=['ワッフル','チョコワッフル','カラフル','フラワー','ビッグ','ワッフルカップ'];
const softcreamFlavorNames=['バニラ','いちご','ラズベリー','抹茶','チョコ','ラムネ','みかん','ラベンダー','レモン','キャラメル'];
function approvedConeSettings(i=state.cone){
 return softcreamApprovedSettings.coneOverrides[softcreamConeNames[i]]||softcreamApprovedSettings.commonCone;
}
function approvedFlavorSettings(i){
 return softcreamApprovedSettings.flavorOverrides[softcreamFlavorNames[i]]||softcreamApprovedSettings.commonColor;
}
const coneGeometry=[
 {x:43,y:196,w:164,h:193,lip:222},
 {x:43,y:196,w:164,h:193,lip:222},
 {x:43,y:196,w:164,h:193,lip:223},
 {x:43,y:196,w:164,h:193,lip:223},
 {x:37,y:191,w:176,h:200,lip:222},
 {x:34,y:174,w:182,h:171,lip:234}
];
// WebP assets are optional. Keep the original PNGs as a zero-risk fallback.
const compressedWebP=new Set(['soft-round.png','soft-classic.png','soft-fine.png',...Array.from({length:5},(_,i)=>'cone-raster-'+i+'.png'),...Array.from({length:5},(_,i)=>'cone-raster-'+i+'-back.png'),...Array.from({length:5},(_,i)=>'cone-raster-'+i+'-front.png'),'cone-waffle-cup-raster.png','cone-waffle-cup-raster-back.png','cone-waffle-cup-raster-front.png']);
function compressedAsset(file){return compressedWebP.has(file)?file.replace(/\.png$/,'.webp'):file;}
function coneAsset(i=state.cone){
 return i===5?'cone-waffle-cup-raster.png':'cone-raster-'+Math.min(i,4)+'.png';
}
// Separate, full-resolution front and rear PNGs. The rear image keeps the
// entire cone; the foreground repeats ONLY the near-facing wall and rim.
// This prevents the ice image from erasing the body of the cone.
// Until both new assets exist, the old single-image rendering stays active.
// Foreground and rear cone images are shipped together in this build.
function coneSvg(i=state.cone,foreground=false){
 const base=coneGeometry[i],v=approvedConeSettings(i),src=coneAsset(i);
 const w=base.w*v.cw/100,h=base.h*v.ch/100;
 const x=base.x+(base.w-w)/2+v.cx,y=base.y+(base.h-h)/2+v.cy;
 const cropped=false;
 const file=cropped?'cone-raster-0-back-cropped.webp':compressedAsset(src.replace(/\.png$/,foreground?'-front.png':'-back.png'));
 return '<image href="'+file+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+(cropped?h*579/1448:h)+'" preserveAspectRatio="none"/>';
}
function tint(hex,factor){
 let a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 return '#'+a.map(v=>Math.max(0,Math.min(255,Math.round(factor>0?v+(255-v)*factor:v*(1+factor)))).toString(16).padStart(2,'0')).join('');
}

// Keep the original generated vanilla artwork unchanged. Other flavours retain the
// original photographed highlights and shadows instead of multiplying RGB by a tint.
// Colour is blended over the original photographic ice instead of replacing
// its grayscale values. CSS 'color' blend keeps the underlying luminosity.
function flavorFilter(n){return '';}
const iceFiles=['soft-round.png','soft-classic.png','soft-fine.png'];

// The three neutral swirls include the same fine grain and lower extension
// as the cocoa, mandarin and caramel layers. Only the visible 908 rows
// are used for positioning sauce and mix seams.
const creamFiles=['soft-cream-0.webp','soft-cream-1.webp','soft-cream-2.webp'];
function creamImageGeometry(p){
 return {...p,h:p.h*1108/908};
}
function prepareSprinkleMasks(){
 creamFiles.forEach((file,shape)=>{
  const im=new Image();
  im.onload=()=>{
   try{
    const w=im.naturalWidth,h=im.naturalHeight;
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const ctx=cv.getContext('2d');ctx.drawImage(im,0,0);
    const rgba=ctx.getImageData(0,0,w,h).data;
    const mask=new Uint8Array(w*h);
    for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4+3];
    sprinkleAlpha[shape]={w,h,mask};
   }catch(error){console.warn('sprinkle mask unavailable',error);return}
   if(shape===state.shape&&state.sprinkles)updatePreview();
  };
  im.src=file;
 });
}

// High-resolution artwork contains transparent padding. Align the visible
// bottom of each swirl with the top of the cone (not the PNG canvas edge).
const icePlacement=[
 {x:41,y:44,w:168,h:224}, // round: lower silhouette in the source canvas
 {x:41,y:39,w:168,h:224}, // classic
 {x:41,y:30,w:168,h:224}  // fine: taller, higher tip
];
function approvedIceBounds(shape=state.shape){
 const p=icePlacement[shape]||icePlacement[1];
 const v=approvedConeSettings();
 const cup=state.cone===5;
 const iw=cup?p.w-8:p.w, ih=cup?p.h-12:p.h;
 const w=iw*v.iw/100, h=ih*v.ih/100;
 return {x:(cup?p.x+4:p.x)+(iw-w)/2+v.ix,
         y:p.y+(p.h-ih)/2+v.iy+(cup?45:0),w,h};
}
// Map neutral luminance to colored shadows, creamy midtones and bright highlights.
const scoopTonePalettes={
 1:['#a82d58','#dc608c','#f5a6c4','#fff2f6'],
 2:['#65152f','#9e3056','#c85d80','#e9a1b5'],
 3:['#465019','#81852c','#b8bb57','#e9e9a2'],
 5:['#257a8c','#60b9c7','#a2e1e6','#effeff'],
 7:['#514866','#85779f','#b9accb','#eee7f5'],
 8:['#a68a19','#d6bc3e','#f6e47a','#fffde2']
};
function scoopColorTransfer(n){
 const palette=scoopTonePalettes[n].map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
 const stops=[0,.58,.83,1];
 const values=Array.from({length:33},(_,i)=>{const x=i/32;let j=0;while(j<2&&x>stops[j+1])j++;const t=(x-stops[j])/(stops[j+1]-stops[j]);return palette[j].map((v,k)=>v+(palette[j+1][k]-v)*t)});
 return '<feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+['R','G','B'].map((ch,k)=>'<feFunc'+ch+' type="table" tableValues="'+values.map(v=>v[k].toFixed(4)).join(' ')+'"/>').join('')+'</feComponentTransfer>';
}
// Pre-tinted versions keep their own flavor-specific texture strength.
const texturedScoops={
 4:['soft-cocoa-0.webp','soft-cocoa-1.webp','soft-cocoa-2.webp'],
 6:['soft-mikan-0.webp?v=grain1','soft-mikan-1.webp?v=grain1','soft-mikan-2.webp?v=grain1'],
 9:['soft-caramel-0.webp?v=grain1','soft-caramel-1.webp?v=grain1','soft-caramel-2.webp?v=grain1']
};
function icePicture(n,shape=state.shape,thumbnail=false){
 const p=approvedIceBounds(shape), ext=thumbnail?p:creamImageGeometry(p);
 const photo=thumbnail?null:texturedScoops[n]?.[shape];
 const src=photo||(thumbnail?compressedAsset(iceFiles[shape]):creamFiles[shape]);
 const art='<image href="'+src+'" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" preserveAspectRatio="none"/>';
 if(photo)return art;
 if(n!==0&&scoopTonePalettes[n]){
  const toneId='scoopTone_'+n+'_'+shape;
  return '<defs><filter id="'+toneId+'" filterUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" color-interpolation-filters="sRGB">'+scoopColorTransfer(n)+'</filter></defs><g filter="url(#'+toneId+')">'+art+'</g>';
 }
 const fl=approvedFlavorSettings(n);
 const contrast=fl.contrast/100,brightness=fl.brightness/100;
 const slope=contrast*brightness,intercept=.5*(1-contrast)*brightness;
 const id='colorCorrection_'+n+'_'+shape;
 const maskId='scoopAlpha_'+n+'_'+shape;
 const mode=fl.blend==='auto'?([2,3,4,9].includes(n)?'multiply':'color'):fl.blend;
 const tintColor=fl.tint||flavors[n][2];
 const filter='<filter id="'+id+'" filterUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" color-interpolation-filters="sRGB">'+
 '<feColorMatrix type="saturate" values="'+(fl.saturation/100)+'"/>'+
 '<feComponentTransfer><feFuncR type="linear" slope="'+slope+'" intercept="'+intercept+'"/><feFuncG type="linear" slope="'+slope+'" intercept="'+intercept+'"/><feFuncB type="linear" slope="'+slope+'" intercept="'+intercept+'"/></feComponentTransfer></filter>';
 const tint=n===0?'':('<g mask="url(#'+maskId+')" style="mix-blend-mode:'+mode+'"><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" fill="'+tintColor+'" opacity="'+(fl.opacity/100)+'"/></g>');
 return '<defs>'+filter+'<filter id="scoopShade_'+n+'_'+shape+'" color-interpolation-filters="sRGB">'+(n===0?'':'<feColorMatrix type="saturate" values="0"/>')+'<feComponentTransfer><feFuncR type="table" tableValues="'+(n===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(n)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/><feFuncG type="table" tableValues="'+(n===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(n)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/><feFuncB type="table" tableValues="'+(n===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(n)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/></feComponentTransfer></filter><mask id="'+maskId+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" style="mask-type:alpha">'+art+'</mask></defs>'+
 '<g filter="url(#'+id+')" style="isolation:isolate"><g filter="url(#scoopShade_'+n+'_'+shape+')">'+art+'</g>'+tint+'</g>';
}
function oneScoop(n,shape=state.shape,thumbnail=false){
 return '<defs>'+flavorFilter(n)+'</defs>'+icePicture(n,shape,thumbnail);
}
// A winding edge follows the folds of the soft serve rather than a straight
// vertical split. Both halves use the *same* artwork, so their ridges align.
// Three seams traced against the actual scoop artwork, in source-image coordinates.
const mixSeams=["M 207 35 L 156.5 49 C 129.5 64.5 147.5 67.5 131 88.5 C 109.1484375 112.921875 94 110.5 85 129 C 82.5 138 81 149.5 82.5 154.5 C 90 154 99.25 153.5 120.5 149.5 C 143.5 145 162 141 164 139 C 145.5 155 131.5 159 109.5 173.5 C 86.19 187.93 83 205.5 81.5 219 C 91.5 218.5 91.56 218.02 103 217.5 C 137.5 216.5 138.5 215 171.5 210.5 C 148.793 218.852 121.16928065549999 227.88350973299998 105 241.5 C 85.2375458655 258.14237699299997 79.3020286 279.5843316 79.5 289.5 C 104 290.5 110 292 163.5 291 L 97 316 L 155 400","M 218.5 40 L 202 109 L 183.5 105.5 C 197 67.5 181.5 65 164.5 61.5 C 152.5 62.5 144.03125 69.0625 137.5625 72.75 C 124.5 85 113.25 91.25 102.5 117.5 C 98 134 92 141 114.5 156.5 C 132 168 147 164 178 186.5 C 156.88 177.22 131.2544 169.5784 113.050752 168.81808 C 109.4320943232 168.666937888 103 168 90.5 173.5 C 80.5 166 86.5 149 71.5 162.5 C 69.5 168 73.5 171.5 78 174 C 102.26060800000002 187.797376 151.58 204.48 169.5 216 C 181 223.5 193.525536 234.334944 193 242.5 C 180.5 240 166.29 235.97 132 233 C 126.06 236.52 117.6032 235.5872 106.118496 233.310816 C 96.76368255999999 231.45659776 85 228 72 222.5 C 57 214.5 49.15412971042099 207.521811617339 49 207.5 C 49 215 54.5 217.5 62 225.5 C 76.025 235.7 183.665953 279.1222705 215.5 292 C 203.5 297 188.97840000000002 296.7392 164.460384 297.30944 C 91.5 303 80 287.5 56 280 L 139 400","M 132 0 L 132 35 C 137 80 144 121.5 145.5 170 C 148 208 120.5 228 110.5 244.5 C 103 265.5 120.5 279 136 282.5 C 152.5 289 165 296.5 176 307.5 L 176 335 L 158 400"];
const mixBlur=[0.2,0.2,0.4];
function iceSvg(){
 if(state.mix&&state.flavor2!==null&&state.flavor2>=0){
  const p=approvedIceBounds(),g=creamImageGeometry(p),seam=mixSeams[state.shape];
  const transform=`translate(${p.x} ${p.y}) scale(${p.w/250} ${p.h/333})`;
  const sigma=mixBlur[state.shape]*p.w/250;
  return '<defs><filter id="mixSeamBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="'+sigma+'"/></filter><mask id="scoopLeft" maskUnits="userSpaceOnUse" x="0" y="0" width="250" height="430" style="mask-type:alpha"><g filter="url(#mixSeamBlur)"><path fill="white" transform="'+transform+'" d="'+seam+' L -20 400 L -20 0 Z"/></g></mask></defs>'+
   oneScoop(state.flavor2)+'<g mask="url(#scoopLeft)">'+oneScoop(state.flavor)+'</g>';
 }
 return oneScoop(state.flavor);
}
function toppingBounds(){return approvedIceBounds(state.shape);}
// Shell reflections and contact shading are part of each transparent
// photograph. Keep its coordinates identical to the unextended swirl.
function sauceSvg(){
 const v=state.sauce;
 if(![1,2,4,5,18,19].includes(v))return '';
 const p=toppingBounds();
 const src=[1,2,4].includes(v)?`shell-photo-${state.shape}-${v}.webp?v=${v===1?'cold1':'milk2'}`:
  `${v===19?'sauce-approved':'sauce-flow'}-${state.shape}-${v}.webp?v=${v===19?'baked4':v===5?'jam6':'flow14'}`;
 const source=[1,2,4,18].includes(v)?` data-sauce-original="${src}"`:'';
 return `<image href="${src}"${source} x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>`;
}
// Whole photographic grains: sample the cream silhouette before placement.
const sprinkleAlpha={};
function sprinkleGrain(k,i,x,y,angle,width=8,length=1,burial=0,uid='preview',tilt=1){
 const src=sprinkleImages[k.id][i%sprinkleImages[k.id].length],rod=k.kind==='rod'||k.kind==='rainbow',r=width/2;
 // Rods are lit together after placement. Other pieces keep their own finish.
 const image=`<image href="${src}" x="${-r}" y="${-r}" width="${width}" height="${width}" transform="rotate(${angle}) scale(${length} ${rod?1.18:tilt})"/>`;
 const clip=burial>0?`<defs><clipPath id="bury-${uid}"><path d="M ${-r*2} ${-r*2} H ${r*2} V ${r*(1-burial)} Q 0 ${r*(.68-burial)} ${-r*2} ${r*(1-burial)} Z"/></clipPath></defs>`:'';
 const glint=(k.kind==='nut'||k.kind==='sugar')?`<defs><mask id="shine-${uid}" maskUnits="userSpaceOnUse" x="${-r*2}" y="${-r*2}" width="${r*4}" height="${r*4}" style="mask-type:alpha">${image}</mask><linearGradient id="light-${uid}" gradientUnits="userSpaceOnUse" x1="0" y1="${-r}" x2="0" y2="${r}"><stop stop-color="white" stop-opacity=".32"/><stop offset=".48" stop-color="white" stop-opacity="0"/><stop offset=".80" stop-color="#fff6e1" stop-opacity=".20"/><stop offset="1" stop-color="#ffe9c8" stop-opacity=".32"/></linearGradient></defs><rect x="${-r*2}" y="${-r*2}" width="${r*4}" height="${r*4}" fill="url(#light-${uid})" mask="url(#shine-${uid})"/>`:'';
 return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">${clip}<g ${burial>0?'clip-path="url(#bury-'+uid+')"':''}>${image}${glint}</g></g>`;
}
function sprinkleScatter(k,g,alpha,shape){
 if(!alpha)return [];
 let seed=(shape+1)*7919+k.id*31337;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const opaque=(x,y)=>{
  const ix=Math.floor(x*alpha.w),iy=Math.floor(y*alpha.h);
  return ix>=0&&iy>=0&&ix<alpha.w&&iy<alpha.h&&alpha.mask[iy*alpha.w+ix]>180;
 };
 const rows=[];
 for(let iy=0;iy<alpha.h;iy+=Math.max(1,Math.floor(alpha.h/180))){
  let l=-1,r=-1;
  for(let ix=0;ix<alpha.w;ix+=Math.max(1,Math.floor(alpha.w/180)))if(opaque((ix+.5)/alpha.w,(iy+.5)/alpha.h)){if(l<0)l=ix;r=ix;}
  if(l>=0&&r>l)rows.push({y:(iy+.5)/alpha.h,l:l/alpha.w,r:r/alpha.w});
 }
 if(!rows.length)return [];
 const rod=k.kind==='rod'||k.kind==='rainbow',pearl=k.kind==='pearl',chip=k.kind==='chip',sugar=k.kind==='sugar';
 const count=rod?100:pearl?52:sugar?34:38,points=[];
 // Counts per height band, not merely probability: the bottom is genuinely sparse.
 const weights=rod?[.49,.31,.15,.05,0]:[.35,.35,.22,.08,0],size0=rod?8.4:pearl?4.5:chip?13.4:sugar?10.5:10.2;
 for(let band=0;band<weights.length;band++){
  const target=Math.round(count*weights[band]),start=points.length;
  const bandRows=rows.slice(Math.floor(rows.length*band/5),Math.floor(rows.length*(band+1)/5));
  if(!bandRows.length)continue;
  for(let j=0;j<2500&&points.length-start<target;j++){
   const row=bandRows[Math.floor(rand()*bandRows.length)],y=row.y;
   const edge=rand()<.23,side=rand()<.5?-1:1;
   const size=size0*(rod||pearl||sugar?1:chip?.55+rand()*.95:.75+rand()*.55);
   const inset=size*(.06+rand()*.16)/g.w;
   const x=edge?(side<0?row.l+inset:row.r-inset):row.l+rand()*(row.r-row.l);
   if(!opaque(x,y))continue;
   let inside=0;
   for(let n=0;n<8;n++){const a=n*Math.PI/4,r=size*.37;if(opaque(x+Math.cos(a)*r/g.w,y+Math.sin(a)*r/g.h))inside++;}
   if(inside<(edge?3:7))continue;
   const px=g.x+x*g.w,py=g.y+y*g.h;
   if(points.some(q=>Math.hypot(q.x-px,q.y-py)<(rod?4.7:6.2)))continue;
   const angle=pearl?0:Math.round(rand()*(rod?180:360)),length=rod?.38+rand()*1.07:1;
   const burial=!rod&&!pearl&&!sugar&&rand()<.48?.20+rand()*.42:0;
   const tilt=sugar?(rand()<.06?.24:.72+rand()*.28):1;
   points.push({x:px,y:py,size,angle,length,burial,tilt,edge,variant:Math.floor(rand()*sprinkleImages[k.id].length)});
  }
 }
 return points;
}
function edgeSprinklesSvg(){return '';}
// See SOFTCREAM_ART.md for the palette and lighting checks.
// Apply a single soft light after rotation. The warm edge is clipped to
// the sugar itself, so there is no moving cast shadow on the ice.
function lightSprinkles(k,art,scope){
 if(!art||(k.kind!=='rod'&&k.kind!=='rainbow'))return art;
 const id='sugarLight-'+scope+'-'+k.id;
 return `<defs><filter id="${id}" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation=".32" result="edge"/>
  <feOffset in="edge" dx=".27" dy=".44" result="inside"/>
  <feFlood flood-color="#fff8e6" flood-opacity=".21"/>
  <feComposite in2="inside" operator="out"/>
  <feComposite in2="SourceGraphic" operator="atop" result="lit"/>
  <feOffset in="edge" dx="-.18" dy="-.28" result="opposite"/>
  <feFlood flood-color="#77351d" flood-opacity=".08"/>
  <feComposite in2="opposite" operator="out"/>
  <feComposite in2="lit" operator="atop"/>
 </filter></defs><g filter="url(#${id})">${art}</g>`;
}
function sprinklesSvg(){
 const k=selectedSprinkle();if(!k)return '';
 const g=creamImageGeometry(toppingBounds());
 const points=sprinkleScatter(k,g,sprinkleAlpha[state.shape],state.shape);
 const art=points.map((q,i)=>sprinkleGrain(k,q.variant,q.x,q.y,q.angle,q.size,q.length,q.burial,"grain-"+i,q.tilt)).join('');
 return lightSprinkles(k,art,'ice');
}
// Optional side-view chrome stand, shown on top of the cone only after stand.png
// is committed. The cup intentionally has no stand.
let standImageReady=false;
function loadStandImage(){
 const image=new Image();
 image.onload=()=>{standImageReady=true;render();};
 image.onerror=()=>{standImageReady=false;render();};
 image.src='stand.png?asset=side-view-1';
}
function standSvg(){
 if(state.cone===5||!standImageReady)return '';
 // Align the front horizontal ring with the cone wall, and the base with
 // the former pedestal's foot; drawn AFTER the cone-front and toppings.
 return '<image href="stand.png?asset=side-view-1" x="56" y="264" width="138" height="137" preserveAspectRatio="none"/>';
}
// Crop unused SVG top/bottom margins on portrait phones without changing
// any image's own coordinates, masks, or stand/cone alignment.
let decorZoom=1;
function fitPhonePreview(){
 const svgs=document.querySelectorAll('.preview > svg');
 const portrait=window.matchMedia('(max-width:700px) and (orientation:portrait)').matches;
 const expanded=document.body.classList.contains('decor-expanded');
 // Leave room for the tip of the longest cone (y=407) on portrait phones.
 const box=portrait||expanded?'0 34 250 382':'0 0 250 430';
 svgs.forEach(svg=>svg.setAttribute('viewBox',box));
 // Match the swirl in screen space, including rotation and the expanded menu.
 // The stored scale is always the child's pinch multiplier.
 const matrix=document.getElementById('mainIceSvg').getScreenCTM();
 decorZoom=compactStudio.matches&&matrix?approvedIceBounds().w*matrix.a*.26/52:1;
}
function alignPreviewDecorations(){
 fitPhonePreview();
 for(const d of decors){
  const el=document.querySelector('.decors-layer [data-decor-id="'+d.id+'"]');
  // The pointer handler owns this pair until its release/cancel.
  if(!el||el.onpointermove)continue;
  const pos=decorStagePoint(d),transform=decorTransform(d);
  const visual=document.querySelector('[data-visual-id="'+d.id+'"]');
  for(const node of [el,visual])if(node){
   node.style.left=pos.x+'px';node.style.top=pos.y+'px';node.style.transform=transform;
  }
 }
}
window.addEventListener('resize',()=>{
 if(step===4&&compactStudio.matches&&typeof ResizeObserver==='function')return;
 requestAnimationFrame(alignPreviewDecorations);
},{passive:true});

/* Store topping positions relative to the current ice artwork, rather than
   to the screen or cone. This keeps toppings attached when BIG/cup/shape moves. */
function scoopAssetBounds(){
 const p=approvedIceBounds(state.shape);
 return {x:p.x,y:p.y,w:p.w,h:creamImageGeometry(p).h};
}
function svgToStage(x,y){
 const svg=document.getElementById('mainIceSvg'),rect=document.getElementById('preview').getBoundingClientRect();
 const matrix=svg.getScreenCTM();
 if(!matrix)return {x:rect.width*.5,y:rect.height*.45};
 const point=svg.createSVGPoint();point.x=x;point.y=y;
 const mapped=point.matrixTransform(matrix);
 return {x:mapped.x-rect.left,y:mapped.y-rect.top};
}
function stageToSvg(clientX,clientY){
 const svg=document.getElementById('mainIceSvg'),matrix=svg.getScreenCTM();
 if(!matrix)return null;
 const pt=svg.createSVGPoint();pt.x=clientX;pt.y=clientY;
 return pt.matrixTransform(matrix.inverse());
}
function decorStagePoint(d){
 const b=scoopAssetBounds();
 if(typeof d.rx==='number'&&typeof d.ry==='number')
  return svgToStage(b.x+b.w*d.rx,b.y+b.h*d.ry);
 // Legacy in-memory decorations before relative positions were introduced.
 const r=document.getElementById('preview').getBoundingClientRect();
 return {x:d.x/100*r.width,y:d.y/100*r.height};
}
function setDecorAtTouch(d,clientX,clientY){
 const pt=stageToSvg(clientX,clientY);if(!pt)return;
 const b=scoopAssetBounds();
 d.rx=Math.max(-.5,Math.min(1.5,(pt.x-b.x)/b.w));
 d.ry=Math.max(-.5,Math.min(1.5,(pt.y-b.y)/b.h));
}

function toppingTrashHit(x,y,rect,item){
 // On phones a large topping can overlap the bin while the finger is still on the ice.
 if(compactStudio.matches)return x>=rect.left&&x<=rect.right&&y>=rect.top&&y<=rect.bottom;
 const pad=24;
 if(x>=rect.left-pad&&x<=rect.right+pad&&y>=rect.top-pad&&y<=rect.bottom+pad)return true;
 const overlapW=Math.max(0,Math.min(rect.right,item.right)-Math.max(rect.left,item.left));
 const overlapH=Math.max(0,Math.min(rect.bottom,item.bottom)-Math.max(rect.top,item.top));
 const area=Math.min((rect.right-rect.left)*(rect.bottom-rect.top),(item.right-item.left)*(item.bottom-item.top));
 return area>0&&overlapW*overlapH>=area*.25;
}
function deleteTopping(id){
 if(!decors.some(item=>item.id===id))return;
 decors=decors.filter(item=>item.id!==id);
 if(activeToppingId===id)activeToppingId=null;
 document.getElementById('trashZone').classList.remove('hot');
 beep(240);render();
}
function renderSauceGroups(){
 const card=(i,selected,label,emoji)=>`<button type="button" class="choice ${selected?'selected':''}" data-choice-index="${i}" aria-pressed="${selected}"><span class="emoji">${emoji}</span><span>${label}</span></button>`;
 return '<h3 class="pour-title">ソース</h3>'+[0,1,2,4,5,18,19].map(i=>card(i,state.sauce===i,sauces[i][0],sauces[i][1])).join('')+'<h3 class="pour-title">ふりかけ</h3>'+card(6,!state.sprinkles,'なし','🚫')+sprinkleKinds.map(k=>{
 const art=Array.from({length:8},(_,i)=>sprinkleGrain(k,i,9+(i*13)%31,9+(i*17)%25,(k.kind==="rod"||k.kind==="rainbow")?(i*57)%180:0,10,1,0,"preview-"+k.id+"-"+i)).join('');
 const selected=selectedSprinkle()?.id===k.id;
 return `<button type="button" class="choice ${selected?'selected':''}" data-choice-index="${k.id}" aria-pressed="${selected}"><svg viewBox="0 0 50 42" aria-hidden="true">${lightSprinkles(k,art,'menu')}</svg><span>${k.name}</span></button>`;
 }).join('');
}
function renderMixChoices(){
 return [[0,"ひだり",state.flavor],[100,"みぎ",state.flavor2]].map(([offset,label,selected])=>
  '<h3 class="mix-side-title">'+label+'</h3>'+flavors.map((f,i)=>
   `<button type="button" class="choice ${i===selected?'selected':''}" data-choice-index="${offset+i}" aria-pressed="${i===selected}" style="background:${f[2]}"><span class="emoji">${f[1]}</span><span>${f[0]}</span></button>`).join('')).join('');
}
// Rebuild only the layers affected by the current change.
const layerKeys=new Map();
let menuKey='',customRevision=0;
function updateLayer(id,key,markup){
 if(layerKeys.get(id)===key)return;
 document.getElementById(id).innerHTML=markup();
 layerKeys.set(id,key);
}
function updatePreview(){
 const {cone,shape,flavor,flavor2,mix,sprinkles,sauce}=state;
 const scoop=cone+'/'+shape;
 updateLayer('coneBack',cone+'/'+Boolean(sleeveColor),()=>coneAbovePaper(cone,false));
 updateLayer('coneFront',cone+'/'+sleeveColor,()=>coneAbovePaper(cone,true)+paperSleeve(cone));
 updateLayer('ice',[scoop,flavor,flavor2,mix].join('/'),iceSvg);
 updateLayer('sauce',scoop+'/'+sauce,sauceSvg);
 updateLayer('sprinkle',[scoop,sprinkles,!!sprinkleAlpha[shape]].join('/'),sprinklesSvg);
 updateLayer('edgeSprinkles',scoop+'/'+sprinkles,()=>sprinkles?edgeSprinklesSvg(shape,toppingBounds()):'');
}
const stepBar=document.getElementById('steps');
steps.forEach((label,index)=>{
 const button=document.createElement('button');
 button.type='button';button.textContent=(index+1)+'. '+label;
 button.onclick=()=>{step=index;page=0;render()};
 stepBar.append(button);
});
function updateSteps(){
 for(const [i,btn] of Array.from(stepBar.children).entries()){
  btn.classList.toggle('active',step===i);
  if(step!==i){btn.removeAttribute('aria-current');continue}
  btn.setAttribute('aria-current','step');
  const r=btn.getBoundingClientRect(),b=stepBar.getBoundingClientRect();
  if(r.left<b.left||r.right>b.right)stepBar.scrollLeft+=r.left-b.left-(b.width-r.width)/2;
 }
}
function isSelected(i){
 if(step===0)return state.cone===i;
 if(step===1)return state.shape===i;
 if(step===2)return i>=100?state.mix&&state.flavor2===i-100:state.flavor===i;
 if(step===3)return i===6?!state.sprinkles:state.sauce===i||selectedSprinkle()?.id===i;
 return false;
}
function render(){
 syncStudio();
 document.getElementById('decorPresets').style.display=step===4?'flex':'none';document.getElementById('clearDecor').style.display=step===4?'inline-flex':'none';document.getElementById('clearDecor').disabled=!decors.length;document.getElementById('photoOpen').style.display='inline-flex';
 if(step!==4)cancelCustomHold();
 if(lastHintStep!==step)document.querySelector('.menu').scrollTop=0;
 fitPhonePreview();updatePreview();updateSteps();
 document.getElementById('legacyStand').style.display='none';
 document.getElementById('heading').textContent=['コーンを えらぼう','まきかたを えらぼう','あじを えらぼう','すきなものを かけよう','すきな かざりを のせよう'][step];document.getElementById('mixControls').style.display=step===2?'flex':'none';document.getElementById('mixOne').classList.toggle('active',!state.mix);document.getElementById('mixTwo').classList.toggle('active',state.mix);
 document.getElementById('mixOne').setAttribute('aria-pressed',!state.mix);
 document.getElementById('mixTwo').setAttribute('aria-pressed',state.mix);
 let opts=currentOptions(),pages=step===4?Math.max(1,Math.ceil(opts.length/choicePageSize())):1;
 page=Math.min(page,pages-1);document.getElementById('pageNav').style.display=pages>1?'flex':'none';document.getElementById('pageCount').textContent=(page+1)+' / '+pages;document.getElementById('choices').classList.toggle('sauce-groups',step===3);document.getElementById('choices').classList.toggle('decor-grid',step===4);document.getElementById('choices').classList.toggle('mix-grid',step===2&&state.mix);document.getElementById('choices').classList.toggle('flavor-grid',step===2);
 const key=[step,page,choicePageSize(),compactStudio.matches,step===2&&state.mix,step===1&&state.cone,customRevision].join('/');
 if(key!==menuKey){
  choicePointer=null;lastChoiceTouch=null;
  choiceArea.innerHTML=step===2&&state.mix?renderMixChoices():step===3?renderSauceGroups():opts.slice(page*(choicePageSize()),(page+1)*(choicePageSize())).map((o,j)=>{let i=j+page*(choicePageSize());
   let sel=isSelected(i);let bg=step===2?o[2]:'#fff0d6';let decorArt=step===4?(i<toppingArtKinds.length?toppingArt(toppingArtKinds[i],0):null):null;let previewSvg=step===1?'<svg class="scoop-thumb" xmlns="http://www.w3.org/2000/svg" viewBox="'+swirlViewBox(i)+'">'+oneScoop(0,i,true)+'</svg>':step===0?coneThumbnail(i):null;
   return `<button type="button" class="choice ${sel?'selected':''}" data-choice-index="${i}" style="background:${bg}">${o[2]&&step===4?'<img alt="">':decorArt?`<img src="${decorArt}" alt="" style="width:62px;height:62px;object-fit:contain">`:previewSvg?previewSvg:`<span class="emoji">${o[1]}</span>`}<span class="choice-name"></span></button>`}).join('');
  for(const label of choiceArea.querySelectorAll('.choice-name')){
   const button=label.parentElement,option=opts[Number(button.dataset.choiceIndex)];
   label.textContent=option[0];
   if(step===0&&option[0].length>4){
    const split=option[0].startsWith('チョコ')?3:4;
    label.replaceChildren(option[0].slice(0,split),document.createElement('wbr'),option[0].slice(split));
   }
   if(step===4&&option[2])button.querySelector('img').src=option[2];
  }
  if(step===3&&compactStudio.matches){
   const names=['なし','パリパリ\nチョコ','パリパリ\nしろ','にじ','パリパリ\nいちご','いちご','なし','あか','きいろ','あお','チョコ\nチップ','ドライ\nいちご','ナッツ','アラザン','ピンク','あお','ほし','ハート','とろとろ\nチョコ','キャラ\nメル'];
   for(const b of choiceArea.querySelectorAll('[data-choice-index]')){
    const label=b.lastElementChild;
    b.setAttribute('aria-label',label.textContent);
    label.textContent=names[Number(b.dataset.choiceIndex)];
   }
  }
  choiceArea.scrollTop=0;
  menuKey=key;
 }
 for(const b of choiceArea.querySelectorAll('[data-choice-index]')){
  const selected=isSelected(Number(b.dataset.choiceIndex));
  b.classList.toggle('selected',selected);
  if(step!==4)b.setAttribute('aria-pressed',selected);
 }
 document.querySelector('.menu').classList.toggle('custom-open',step===4&&customPanelOpen);document.getElementById('customArea').style.display=step===4&&customPanelOpen?'block':'none';document.getElementById('customToggle').style.display=step===4?'inline-flex':'none';document.getElementById('customToggle').setAttribute('aria-expanded',String(step===4&&customPanelOpen));if(step===4&&customPanelOpen)manageCustom();document.getElementById('trashZone').style.display=decors.length?'block':'none';if(lastHintStep!==step){lastHintStep=step;flavorHintDismissed=false;}const note=document.getElementById('note');note.textContent=step===4?'おまかせで かざれるよ。かざりは20こまで。':step===2&&state.mix?'ひだり と みぎ の あじを えらんでね':step===2&&!flavorHintDismissed?'えらぶと アイスが かわるよ。':'';note.hidden=!note.textContent;let layer=document.getElementById('decorLayer'),backLayer=document.getElementById('decorLayerBack');layer.innerHTML='';backLayer.innerHTML='';decors.forEach(d=>{let el=document.createElement('div');el.className='decor'+(activeToppingId===d.id?' active':'');el.dataset.decorId=d.id;const pos=decorStagePoint(d);el.style.cssText=`left:${pos.x}px;top:${pos.y}px;pointer-events:auto;transform:${decorTransform(d)}`;
 if(d.src){
  const img=document.createElement('img');img.draggable=false;img.alt=d.label;img.src=d.src;el.append(img);
 }else el.textContent=d.emoji;
 el.title=d.label+'（タップでいろをかえる・ゴミ箱にドラッグでけす）';el.ondragstart=e=>e.preventDefault();el.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||toppingTwoFingerActive)return;
 activeToppingId=d.id;toppingPalette();toppingLayerControls(d);
 document.querySelectorAll('.decors-layer .decor.active').forEach(node=>node.classList.remove('active'));
 e.preventDefault();el.setPointerCapture(e.pointerId);el.classList.add('active');beep(380);
 const trash=document.getElementById('trashZone'),preview=document.getElementById('preview');
 const initial=decorStagePoint(d),r=preview.getBoundingClientRect(),offsetX=initial.x-(e.clientX-r.left),offsetY=initial.y-(e.clientY-r.top);
 let moved=false,finished=false;
 const visual=backLayer.querySelector('[data-visual-id="'+d.id+'"]');
 const move=(ev)=>{
  const frame=preview.getBoundingClientRect();
  const x=ev.clientX-frame.left+offsetX,y=ev.clientY-frame.top+offsetY;
  el.style.left=x+'px';el.style.top=y+'px';
  if(visual){visual.style.left=x+'px';visual.style.top=y+'px'}
  return {x:x+frame.left,y:y+frame.top};
 };
 const hit=ev=>toppingTrashHit(ev.clientX,ev.clientY,trash.getBoundingClientRect(),el.getBoundingClientRect());
 const finish=(ev,cancel=false)=>{
  if(finished||ev.pointerId!==e.pointerId)return;
  finished=true;el.onpointermove=el.onpointerup=el.onpointercancel=el.onlostpointercapture=null;
  if(!cancel&&!toppingTwoFingerActive){
   moved=moved||Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)>=3;
   if(moved){const pos=move(ev);if(hit(ev)){deleteTopping(d.id);return;}setDecorAtTouch(d,pos.x,pos.y);}
  }
  trash.classList.remove('hot');
  // Dragging changes only this topping's geometry, not the food or other decorations.
  const pos=decorStagePoint(d);el.style.left=pos.x+'px';el.style.top=pos.y+'px';el.style.transform=decorTransform(d);
  if(visual){visual.style.left=pos.x+'px';visual.style.top=pos.y+'px';visual.style.transform=decorTransform(d);}
 };
 el.onpointermove=ev=>{
  if(ev.pointerId!==e.pointerId||toppingTwoFingerActive)return;
  if(!moved&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<3)return;
  moved=true;move(ev);trash.classList.toggle('hot',hit(ev));
 };
 el.onpointerup=ev=>finish(ev);
 el.onpointercancel=el.onlostpointercapture=ev=>finish(ev,true);
};(d.layer||initialToppingLayer(d.kind,d.label))==='back'?(()=>{const visual=el.cloneNode(true);visual.removeAttribute('data-decor-id');visual.dataset.visualId=d.id;visual.style.pointerEvents='none';backLayer.append(visual);el.classList.add('decor-hit');layer.append(el)})():layer.append(el)});toppingPalette();}
// Two fingers rotate the selected topping; no extra onscreen controls.
let toppingTwoFingerActive=false,rotateStartAngle=0,rotateStartValue=0,scaleStartDistance=1,scaleStartValue=1;
function twoFingerAngle(t){return Math.atan2(t[1].clientY-t[0].clientY,t[1].clientX-t[0].clientX)*180/Math.PI;}
function twoFingerDistance(t){return Math.hypot(t[1].clientX-t[0].clientX,t[1].clientY-t[0].clientY);}
// Give the compositor a full-size texture, not a 52px layer to enlarge.
function decorTransform(d){
 const scale=decorZoom*(d.scale||1)/(d.src?3:1);
 return 'translate(-50%,-50%) rotate('+(d.rotation||0)+'deg) scale('+scale+')';
}
const toppingPreview=document.getElementById('preview');
// Only expand a near miss on empty space. Direct touches on another decoration
// or a control still take priority even in a crowded arrangement.
toppingPreview.addEventListener('pointerdown',e=>{
 if(!compactStudio.matches||e.pointerType!=='touch'||!e.isPrimary||
    e.target.closest('button,.decor,#trashZone,#toppingPalette,#toppingLayerControls'))return;
 let closest=null,distance=22;
 for(const el of document.querySelectorAll('#decorLayer [data-decor-id]')){
  const r=el.getBoundingClientRect(),d=Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
  if(d<distance){closest=el;distance=d}
 }
 if(closest)closest.onpointerdown(e);
});
document.getElementById('trashZone').addEventListener('click',()=>{if(activeToppingId!=null)deleteTopping(activeToppingId);});
toppingPreview.addEventListener('touchstart',e=>{
 if(e.touches.length<2)return;
 const d=decors.find(x=>x.id===activeToppingId);if(!d)return;
 toppingTwoFingerActive=true;rotateStartAngle=twoFingerAngle(e.touches);rotateStartValue=d.rotation||0;scaleStartDistance=twoFingerDistance(e.touches)||1;scaleStartValue=d.scale||1;e.preventDefault();
},{passive:false,capture:true});
toppingPreview.addEventListener('touchmove',e=>{
 if(!toppingTwoFingerActive||e.touches.length<2)return;
 const d=decors.find(x=>x.id===activeToppingId);if(!d)return;
 d.rotation=rotateStartValue+twoFingerAngle(e.touches)-rotateStartAngle;d.scale=Math.max(.45,Math.min(3,scaleStartValue*twoFingerDistance(e.touches)/scaleStartDistance));
 const el=Array.from(document.querySelectorAll('.decors-layer .decor')).find(el=>Number(el.dataset.decorId)===d.id);
 if(el)el.style.transform=decorTransform(d);const visual=document.querySelector('[data-visual-id="'+d.id+'"]');if(visual)visual.style.transform=decorTransform(d);
 e.preventDefault();
},{passive:false,capture:true});
toppingPreview.addEventListener('touchend',e=>{if(e.touches.length<2)toppingTwoFingerActive=false},{passive:true,capture:true});
toppingPreview.addEventListener('touchcancel',()=>{toppingTwoFingerActive=false},{passive:true,capture:true});
function next(){if(step<4){step++;page=0;render()}else{beep(800);speak('できあがり！');document.getElementById('toast').textContent='✨ できあがり！ ✨'}}function back(){step=Math.max(0,step-1);page=0;render()}function reset(){setScene(0);sleeveColor=0;state={cone:0,shape:1,flavor:0,flavor2:4,mix:false,sauce:0,sprinkles:false};decors=[];activeToppingId=null;customPanelOpen=false;step=0;page=0;render()}
// Curated layouts. Coordinates are relative to the existing cream artwork.
const decorPresets=[
 {name:'おかし',items:[[0,.32,.39,.93,-18,0],[6,.70,.36,.92,22,0],[4,.42,.67,.74,-12,2],[3,.68,.70,.65,12,6]]},
 {name:'フルーツ',items:[[2,.50,.34,.80,160,0],[1,.30,.59,.76,145,0],[5,.68,.48,.62,18,0],[7,.68,.70,.49,0,0],[8,.49,.77,.53,0,0]]},
 {name:'かわいい',items:[[3,.48,.36,.86,-16,1],[4,.30,.60,.70,-18,4],[4,.70,.58,.70,15,1],[3,.51,.77,.66,12,5]]},
 {name:'もりもり',items:[[0,.28,.41,.90,-22,0],[6,.72,.37,.89,23,0],[2,.51,.33,.78,180,0],[1,.28,.64,.72,150,0],[4,.71,.62,.74,18,3],[3,.48,.58,.58,-8,1],[7,.39,.79,.48,0,0],[8,.65,.79,.49,0,0]]}
];
function applyDecorPreset(i){
 const preset=decorPresets[i];if(!preset)return;
 // Replace the previous automatic arrangement; leave hand-placed decorations alone.
 decors=decors.filter(d=>!d.autoPreset);
 const b=scoopAssetBounds(),p=approvedIceBounds(),ratio=p.h/b.h;
 for(const [k,rx,ry,scale,rotation,color] of preset.items.slice(0,Math.max(0,20-decors.length))){
  const kind=toppingArtKinds[k],item=decorations[k];
  // Tall fine swirl has a narrower top, so bring the upper decorations inward.
  const x=state.shape===2&&ry<.5?.5+(rx-.5)*.72:rx;
  decors.push({id:++serial,label:item[0],emoji:item[1],kind,color,scale,rotation,layer:initialToppingLayer(kind,item[0]),src:toppingArt(kind,color),rx:x,ry:ry*ratio,autoPreset:true});
 }
 activeToppingId=null;render();beep(650);speak(preset.name);
}
document.getElementById('decorPresetButtons').innerHTML=decorPresets.map((p,i)=>'<button type="button" data-command="14" data-choice="'+i+'" ><span class="preset-art">'+p.items.slice(0,3).map(([k,,,,,c])=>'<img alt="" src="'+toppingArt(toppingArtKinds[k],c)+'">').join('')+'</span><span>'+p.name+'</span></button>').join('');
function clearDecorations(){decors=[];activeToppingId=null;render();beep();}
function randomize(){
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const first=Math.floor(Math.random()*flavors.length);
 state={cone:Math.floor(Math.random()*cones.length),shape:Math.floor(Math.random()*shapes.length),flavor:first,flavor2:pick(flavors.map((_,i)=>i).filter(i=>i!==first)),mix:Math.random()<.5,sauce:pick([0,1,2,4,5,18,19]),sprinkles:pick([false,...sprinkleKinds.map(k=>k.id)])};
 sleeveColor=Math.floor(Math.random()*paperColors.length);
 activeToppingId=null;page=0;render();beep(700);speak('ランダム！');
}
function manageCustom(){let area=document.getElementById('customManage');area.innerHTML='';customs.forEach((c,i)=>{let b=document.createElement('button');b.textContent='× '+c.name;b.title=c.name+'を削除';b.onclick=async()=>{if(await AsobiMedia.confirmRemove(c,'この飾りを使った保存済みの配置は再生できなくなります。')){if(!saveCustoms(customs.filter((_,idx)=>idx!==i)))return;page=0;render()}};area.append(b)})}
async function resizeData(file){return AsobiSecurity.resize(file,240)}
function saveCustoms(next){
 try{localStorage.setItem('soft_customs',JSON.stringify(next))}
 catch{alert('かざりを ほぞんできませんでした。あきようりょうを かくにんしてください。');return false}
 customs=next;customRevision++;renderSavedPresets();return true;
}
AsobiMedia.install(document.getElementById('customManage'),'soft',()=>customs,async changes=>{
 const next=changes.ordered||customs.filter(x=>!changes.remove.includes(x));
 if(saveCustoms(next)){page=0;render()}
});
document.getElementById('upload').onchange=async e=>{
 const input=e.target,files=Array.from(input.files);input.value='';if(!files.length)return;
 input.disabled=true;
 try{
  const batch=await AsobiMedia.prepare(files,async file=>({name:'',data:await resizeData(file)}));
  const added=await AsobiMedia.preview(batch,customs,{named:true,validateName:name=>Array.from(name).slice(0,24).join(''),caption:'飾りの名前を付けてください。'});
  if(!added.length||!saveCustoms(customs.concat(added)))return;
  if(step===4)page=Math.max(0,Math.ceil(currentOptions().length/choicePageSize())-1);
  render();
 }catch(err){alert(err.message||'画像を登録できませんでした。')}
 finally{input.disabled=false}
};
async function renderIcePhoto(transparent){
 const background=sceneFiles[sceneIndex],motif=sceneMotif(),color=sceneColor;
 const rect=document.getElementById('preview').getBoundingClientRect();
 if(!rect.width||!rect.height)throw Error('preview not visible');
 const ratio=rect.width/rect.height;
 // Snapshot geometry and markup together, even if the next tap changes the preview.
 const layers=['coneBaseSvg','mainIceSvg','coneLipSvg'].map(id=>document.getElementById(id).cloneNode(true));
 const toppings=decors.map(d=>({...d,scale:d.scale*decorZoom,point:decorStagePoint(d)}));
 const sources=new Map(),images=new Map();
 function asDataUrl(href){
  if(!sources.has(href))sources.set(href,fetch(href).then(async response=>{
   if(!response.ok)throw Error('missing image');
   const blob=await response.blob();
   return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);
   });
  }));
  return sources.get(href);
 }
 async function svgImage(svg){
  svg.setAttribute('width',canvas.width);svg.setAttribute('height',canvas.height);
  await Promise.all(Array.from(svg.querySelectorAll('image'),async node=>{
   const original=node.dataset.sauceOriginal;
   const href=original||node.getAttribute('href');
   if(original){
    const pixelScale=Math.min(canvas.width/250,canvas.height/430);
    const resampled=await SauceResample.data(original,Number(node.getAttribute('width'))*pixelScale,Number(node.getAttribute('height'))*pixelScale).catch(()=>null);
    if(resampled){node.setAttribute('href',resampled);return}
   }
   if(href&&!href.startsWith('data:'))node.setAttribute('href',await asDataUrl(href));
  }));
  const blob=new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'});
  const url=URL.createObjectURL(blob),img=new Image();
  try{img.src=url;await img.decode();return img;}
  finally{URL.revokeObjectURL(url);}
 }
 const canvas=document.createElement('canvas');
 canvas.height=Math.min(1200,Math.floor(2400/ratio));canvas.width=Math.max(1,Math.round(canvas.height*ratio));
 const ctx=canvas.getContext('2d');
 ctx.imageSmoothingQuality='high';
 async function paintDecors(side){
  const scale=canvas.height/rect.height;
  for(const d of toppings){
   if((d.layer||initialToppingLayer(d.kind,d.label))!==side)continue;
   ctx.save();
   ctx.translate(d.point.x*scale,d.point.y*scale);
   ctx.rotate((d.rotation||0)*Math.PI/180);
   ctx.scale(scale*(d.scale||1),scale*(d.scale||1));
   if(d.src){
    if(!images.has(d.src)){
     const im=new Image();im.src=d.src;await im.decode();images.set(d.src,im);
    }
    const im=images.get(d.src),k=52/Math.max(im.naturalWidth,im.naturalHeight);
    const w=im.naturalWidth*k,h=im.naturalHeight*k;
    ctx.drawImage(im,-w/2,-h/2,w,h);
   }else{ctx.font='32px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(d.emoji,0,0)}
   ctx.restore();
  }
 }
 const [base,cream,lip]=await Promise.all(layers.map(svgImage));
 ctx.drawImage(base,0,0,canvas.width,canvas.height);
 await paintDecors('back');
 ctx.drawImage(cream,0,0,canvas.width,canvas.height);
 await paintDecors('front');
 ctx.drawImage(lip,0,0,canvas.width,canvas.height);
 if(!document.getElementById('preview').classList.contains('photo-tone-off')){const image=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=image.data,table=[.018,.245,.49,.735,.975];for(let j=0;j<pixels.length;j+=4){if(!pixels[j+3])continue;for(let k=0;k<3;k++){const n=pixels[j+k]/255*4,lo=Math.min(3,Math.floor(n));pixels[j+k]=255*(table[lo]+(table[lo+1]-table[lo])*(n-lo));}}ctx.putImageData(image,0,0);}if(!transparent){ctx.globalCompositeOperation='destination-over';
  if(motif)paintPattern(canvas,motif,color);
  else if(background){
   const image=new Image();image.src=background;await image.decode();
   const scale=Math.max(canvas.width/image.width,canvas.height/image.height);
   ctx.drawImage(image,(canvas.width-image.width*scale)/2,(canvas.height-image.height*scale)/2,image.width*scale,image.height*scale);
  }else{ctx.fillStyle='#fff7e7';ctx.fillRect(0,0,canvas.width,canvas.height)}
  ctx.globalCompositeOperation='source-over';return canvas;}
 const a=ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let l=canvas.width,t=canvas.height,r=0,b=0;
 for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(a[(y*canvas.width+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
 if(r<l||b<t)throw Error('empty ice');
 const crop=document.createElement('canvas');crop.width=r-l+1;crop.height=b-t+1;crop.getContext('2d').drawImage(canvas,l,t,crop.width,crop.height,0,0,crop.width,crop.height);return crop;
}
const photoDialog=document.getElementById('photoDialog'),photoCanvas=document.getElementById('photoCanvas'),photoCtx=photoCanvas.getContext('2d');
const photoVideo=document.createElement('video');photoVideo.playsInline=true;photoVideo.muted=true;photoVideo.setAttribute('aria-hidden','true');photoVideo.style.cssText='position:absolute;width:1px;height:1px;opacity:0;pointer-events:none';photoDialog.append(photoVideo);
const photoStatus=document.getElementById('photoStatus'),photoSnap=document.getElementById('photoSnap'),photoSave=document.getElementById('photoSave'),photoRetake=document.getElementById('photoRetake'),photoScale=document.getElementById('photoScale');
let photoStream=null,photoIce=null,photoFrame=0,photoToken=0,photoFrozen=false,photoBlob=null,photoX=.32,photoY=.59,photoDrag=null;
function resetPhotoPosition(){photoX=.32;photoY=.59;photoScale.value='55';}
function releasePhotoCamera(){cancelAnimationFrame(photoFrame);photoFrame=0;photoStream?.getTracks().forEach(t=>t.stop());photoStream=null;photoVideo.srcObject=null;}
function closePhoto(){photoOutput.clear();++photoToken;releasePhotoCamera();photoIce=null;photoBlob=null;photoDrag=null;photoDialog.close();document.getElementById('photoOpen').focus();}
function drawPhoto(){
 if(!photoDialog.open||photoFrozen||!photoStream)return;
 const vw=photoVideo.videoWidth,vh=photoVideo.videoHeight;
 if(vw&&vh&&photoIce&&photoVideo.readyState>=2){
 const stage=document.getElementById('photoStage'),ratio=stage.clientWidth/Math.max(1,stage.clientHeight);
 const w=ratio>=1?1280:Math.round(1280*ratio),h=ratio>=1?Math.round(1280/ratio):1280;
 if(photoCanvas.width!==w||photoCanvas.height!==h){photoCanvas.width=w;photoCanvas.height=h;}
 const k=Math.max(w/vw,h/vh);
 photoCtx.save();photoCtx.translate(w,0);photoCtx.scale(-1,1);photoCtx.drawImage(photoVideo,(w-vw*k)/2,(h-vh*k)/2,vw*k,vh*k);photoCtx.restore();
 const ih=h*Number(photoScale.value)/100,iw=ih*photoIce.width/photoIce.height;
 photoCtx.drawImage(photoIce,w*photoX-iw/2,h*photoY-ih/2,iw,ih);
 photoSnap.disabled=false;
 }
 photoFrame=requestAnimationFrame(drawPhoto);
}
async function openPhoto(retake=false){
 if(photoDialog.open&&retake!==true)return;
 if(retake!==true)resetPhotoPosition();
 photoOutput.clear();
 photoFrozen=false;photoBlob=null;photoSnap.disabled=true;photoSnap.hidden=false;photoSave.hidden=photoRetake.hidden=true;photoScale.disabled=false;document.getElementById('photoReset').disabled=false;
 if(!photoDialog.open)photoDialog.showModal();
 photoStatus.textContent='カメラを じゅんびしているよ…';const token=++photoToken;
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error('camera unavailable');
 const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});
 if(token!==photoToken){stream.getTracks().forEach(t=>t.stop());return;}
 photoStream=stream;photoVideo.srcObject=stream;await photoVideo.play();
 if(token!==photoToken)return;
 const photo=retake===true&&photoIce?photoIce:await renderIcePhoto(true);
 if(token!==photoToken)return;
 photoIce=photo;
 photoStatus.textContent='アイスを うごかして いっしょに とろう！';drawPhoto();
 }catch(e){if(token===photoToken){releasePhotoCamera();photoStatus.textContent='カメラを つかえないよ。カメラの きょかを かくにんしてね。';}}
}
document.getElementById('photoOpen').onclick=openPhoto;
document.getElementById('photoClose').onclick=closePhoto;
document.getElementById('photoReset').onclick=resetPhotoPosition;
photoDialog.addEventListener('cancel',e=>{e.preventDefault();closePhoto();});
window.addEventListener('pagehide',()=>{if(photoDialog.open)closePhoto();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&photoDialog.open&&!photoFrozen)closePhoto();});
photoCanvas.addEventListener('pointerdown',e=>{if(photoFrozen||!photoIce||!e.isPrimary)return;photoCanvas.setPointerCapture(e.pointerId);photoDrag={id:e.pointerId,x:e.clientX,y:e.clientY,px:photoX,py:photoY};});
photoCanvas.addEventListener('pointermove',e=>{if(!photoDrag||photoDrag.id!==e.pointerId)return;const r=photoCanvas.getBoundingClientRect();photoX=Math.max(.05,Math.min(.95,photoDrag.px+(e.clientX-photoDrag.x)/r.width));photoY=Math.max(.05,Math.min(.95,photoDrag.py+(e.clientY-photoDrag.y)/r.height));});
for(const event of ['pointerup','pointercancel','lostpointercapture'])photoCanvas.addEventListener(event,()=>photoDrag=null);
photoSnap.onclick=()=>{if(photoSnap.disabled||photoFrozen)return;photoFrozen=true;photoDrag=null;releasePhotoCamera();photoSnap.hidden=true;photoScale.disabled=true;document.getElementById('photoReset').disabled=true;photoRetake.hidden=false;photoStatus.textContent='とれたよ！';const token=photoToken;photoCanvas.toBlob(blob=>{if(token!==photoToken||!photoFrozen)return;if(!blob){photoStatus.textContent='もういちど とってね';return}photoBlob=blob;photoOutput.prepare(blob,'ice-portrait.jpg');},'image/jpeg',.92);};
photoRetake.onclick=()=>openPhoto(true);

document.addEventListener('click',event=>{
 const button=event.target.closest('button[data-command]');
 if(!button || button.disabled)return;
 switch(button.dataset.command){
  case '1': randomize();break;
  case '2': reset();break;
  case '3': setMix(false);break;
  case '4': setMix(true);break;
  case '5': pageChange(-1);break;
  case '6': pageChange(1);break;
  case '7': back();break;
  case '8': next();break;
  case '9': save();break;
  case '10': clearDecorations();break;
  case '11': changeToppingLayer('back');break;
  case '12': changeToppingLayer('front');break;
  case '13': changeToppingColor(Number(button.dataset.choice));break;
  case '14': applyDecorPreset(Number(button.dataset.choice));break;
 }
});
