'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const atlas=(name,sheet,cell)=>({name,sheet,cell});
 // Keep the harvested picture in the tray; show the planted art from drag onward.
 const crop=(name,sheet,cell,plant)=>({...atlas(name,sheet,cell),planted:"sticker-art/"+plant+".webp",scale:1.14});
 const fruitTree=(name,sheet,cell,plant)=>({...atlas(name,sheet,cell),planted:"sticker-art/"+plant+".webp",scale:1.85});
 const pictures={
  table:[
   {label:'ごはん',tabArt:'おにぎり',items:[atlas('おにぎり',0,12),atlas('らーめん',7,4),atlas('ぴざ',10,11),{name:'ぎょうざ',file:'sticker-gyoza-ramen-style'},atlas('たまご',2,14),{name:'かれーらいす',file:'sticker-curry-ramen-style'},{name:'かつどん',file:'sticker-katsudon-ramen-style'},StickerArt['えほうまき']]},
   {label:'ぱん',tabArt:'しょくぱん',items:[atlas('ぱん',8,5),atlas('しょくぱん',11,10),{name:'あんぱん',file:'anpan'},{name:'かれーぱん',file:'curry-bread'},{name:'めろんぱん',file:'melon-bread'},{name:'くりーむぱん',file:'cream-bun'},{name:'ろーるぱん',file:'bread-roll'}]},
   {label:'おやつ',tabArt:'ぷりん',shelfKey:'snacks',items:[
    atlas('いちご',0,3),atlas('りんご',7,5),atlas('ばなな',9,15),atlas('ぷりん',10,12),atlas('ぜりー',9,5),{name:'どーなつ',asset:'word-art/donut-clear.png'},atlas('けーき',1,8),atlas('ほっとけーき',5,8),atlas('ぱふぇ',20,9),
    ...['かしわもち','ちまき','ひしもち','ふくまめ','りんごあめ','おたんじょうびけーき'].map(name=>StickerArt[name])
   ]},
   {label:'のみもの',tabArt:'みず',items:[{name:'ぎゅうにゅう',asset:'sticker-art/milk-glass.webp'},atlas('じゅーす',12,9),atlas('おちゃ',13,1),{name:'みず',asset:'sticker-art/drinking-water.webp'}]}
  ],
  zoo:[
   {label:'その１',items:[atlas('きりん',1,2),atlas('ぞう',9,6),atlas('ぱんだ',10,9),atlas('らいおん',7,2),atlas('とら',3,10),{name:'さる',asset:'sticker-art/monkey-clear.png'},atlas('しまうま',2,2),atlas('ぺんぎん',10,15)]},
   {label:'その２',items:[atlas('こあら',1,11),atlas('ごりら',8,14),atlas('ぶた',10,4),atlas('うさぎ',0,6),atlas('しろくま',2,1),atlas('あひる',0,1),atlas('わに',16,4),atlas('つる',3,4)]}
  ],
  aquarium:[
   {label:'その１',items:[atlas('さかな',1,14),atlas('まんぼう',5,10),{name:'いるか',asset:'sticker-art/dolphin-bold.webp'},{name:'くらげ',asset:'sticker-art/jellyfish-bold.webp'},{name:'くまのみ',asset:'sticker-art/clownfish-bold.webp'},atlas('らっこ',13,0)]},
   {label:'その２',items:[atlas('たこ',16,1),atlas('かに',16,0),atlas('えび',0,9),{name:'ひとで',asset:'sticker-art/starfish-bold.webp'},atlas('ちょうちんあんこう',18,0)]}
  ],
  town:[
   {label:'はたらく くるま',items:[atlas('ぱとかー',23,4),atlas('しょうぼうしゃ',17,10),atlas('きゅうきゅうしゃ',11,5),atlas('ばす',10,0),atlas('ごみしゅうしゅうしゃ',22,8),atlas('とらっく',20,2)]},
   {label:'こうじの くるま',items:[atlas('だんぷかー',22,12),{name:'しょべるかー',asset:'sticker-art/excavator-clear.png'},atlas('ぶるどーざー',23,1),atlas('くれーんしゃ',23,9),atlas('ろーどろーらー',24,3),atlas('ふぉーくりふと',24,0)]},
   {label:'くるま',items:[atlas('あかい くるま',1,5),...['きいろい','ピンクの','きみどりの','オレンジの','あおい','くろい','しろい'].map((color,cell)=>({name:color+' くるま',atlasAsset:'sticker-art/car-colors.webp',cell}))]},
   {label:'のりもの',items:[atlas('ばいく',22,15),atlas('じてんしゃ',9,2)]}
  ],
  field:[{label:'はたけ',items:[
   crop('にんじん',3,15,'carrot-in-soil'),crop('だいこん',9,7,'daikon-in-soil'),crop('とまと',3,9,'tomato-plant'),
   crop('なす',3,12,'eggplant-plant'),crop('きゅうり',11,4,'cucumber-vine'),crop('じゃがいも',12,8,'potato-in-soil'),
   crop('きゃべつ',11,2,'cabbage-planted'),crop('かぼちゃ',20,4,'pumpkin-vine-card'),crop('いちご',0,3,'strawberry-plant'),
   {name:'さつまいも',asset:'sticker-art/sweet-potato-harvested.webp',planted:'sticker-art/sweet-potato-in-soil.webp',scale:1.14},
   crop('すいか',2,4,'watermelon-vine'),
   {name:'とうもろこし',asset:'sticker-art/corn-harvested.webp',planted:'sticker-art/corn-plant.webp',scale:1.32},
   {name:'たまねぎ',asset:'sticker-art/onion-harvested.webp',planted:'sticker-art/onion-in-soil.webp',scale:1.14}
  ]}],
  flowers:[{label:'はなのにわ',items:[{name:'ひまわり',file:'sunflower-clear'},atlas('ちゅーりっぷ',3,2),{name:'さくら',asset:'sticker-art/cherry-tree.webp',planted:'sticker-art/cherry-tree-planted.webp',scale:1.85},atlas('ちょうちょ',3,0),atlas('てんとうむし',3,7),atlas('はち',4,13),
   {name:'ぱんじー',file:'pansy-flat',planted:'sticker-art/pansy-planted-flat.webp',scale:1.14},
   {name:'ばら',file:'rose-flat',planted:'sticker-art/rose-planted-flat.webp',scale:1.62}
  ]}],
  orchard:[{label:'かじゅえん',items:[
   fruitTree('りんご',7,5,'apple-tree'),fruitTree('みかん',5,13,'mandarin-tree'),fruitTree('なし',3,13,'pear-tree'),
   fruitTree('もも',6,6,'peach-tree'),fruitTree('れもん',7,10,'lemon-tree'),fruitTree('ばなな',9,15,'banana-plant'),fruitTree('ぶどう',10,3,'grape-trellis')
  ]}],
  quiz:[
   {name:'かがみもち',file:'mochi',category:'newyear'},
   {name:'くりすますつりー',file:'christmas-tree',category:'christmas'},
   {name:'おせちりょうり',file:'osechi',category:'newyear'},
   {name:'さんたさん',file:'santa',category:'christmas'},
   {name:'かどまつ',file:'kadomatsu-card',category:'newyear'},
   {name:'くりすますりーす',file:'christmas-wreath-card',category:'christmas'},
   {...StickerArt['だるま'],category:'newyear'},
   {...StickerArt['となかい'],category:'christmas'}
  ]
 };
 // Three friendly sizes, not a literal scale model. Unlisted and custom art stays medium.
 const smallStickers=new Set(['いちご','たまご','ぷりん','ぜりー','かに','えび','ひとで','くまのみ','ちょうちょ','てんとうむし','はち','れもん','みかん']);
 const largeStickers=new Set(['ぱふぇ','ぴざ','ほっとけーき','らーめん','かれーらいす','かつどん','しょくぱん','きりん','ぞう','しろくま','ごりら','いるか','ばす','しょうぼうしゃ','とらっく','しょべるかー','ぶるどーざー','くれーんしゃ']);
 // The dump truck's solid body reads larger than the crane's thin boom.
 const stickerScale=item=>item.data?1:item.scale??(item.name==='だんぷかー'?1.10:smallStickers.has(item.name) ? .72 : largeStickers.has(item.name) ? 1.24 : 1);
 const categories={newyear:'おしょうがつ',christmas:'クリスマス'};
 const shuffled=items=>{
  const arr=items.slice();
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
 };
 // A recognizable picture in each area works as a clue before children can read.
 const quizExampleNames={newyear:['かがみもち','かどまつ'],christmas:['くりすますつりー','さんたさん']};
 function newQuizRound(practice=false){
  const quizExamples=Object.fromEntries(Object.keys(categories).map(category=>{
   const names=quizExampleNames[category];
   const candidates=pictures.quiz.filter(item=>item.category===category&&(!practice||item!==pictures.quiz[0]));
   // Choose a familiar first example and a different example; never offer either as an answer.
   const recognizable=candidates.filter(item=>names.includes(item.name));
   const first=shuffled(recognizable)[0];
   return [category,[first,shuffled(candidates.filter(item=>item!==first))[0]]];
  }));
  const quiz=practice?pictures.quiz.slice(0,1):shuffled(Object.keys(categories).flatMap(category=>
   shuffled(pictures.quiz.filter(item=>item.category===category&&!quizExamples[category].includes(item))).slice(0,2)));
  return {quiz,quizExamples};
 }
 const quizHint='シールを えらんで、あう ほうに はろう';
 let renderedHand=null;
 const gardenAreas={
  field:{x:0,y:0,w:600,h:480},
  flowers:{x:0,y:480,w:600,h:480},
  orchard:{x:600,y:0,w:720,h:960}
 };
 const garden=new Set(Object.keys(gardenAreas));
 const fullGarden={x:0,y:0,w:1320,h:960};
 const fullTown={x:0,y:0,w:600,h:436};
 // The road in the middle is visible from both sides, so the crops meet naturally.
 const townCrops={work:{x:0,y:0,w:432,h:436},bus:{x:168,y:0,w:432,h:436}};
 const fullPicture={x:0,y:0,w:600,h:400};
 // One dining room, trimmed only above the tea stand and below the front chairs.
 const fullTable={x:0,y:0,w:1024,h:1320};
 const pictureCrops={
  table:{
   tea:{x:0,y:0,w:1024,h:473},plates:{x:0,y:473,w:1024,h:401},plain:{x:0,y:874,w:1024,h:446}
  },
  zoo:{left:{x:0,y:0,w:358,h:400},right:{x:242,y:0,w:358,h:400}},
  aquarium:{
   // Split at the walkway. Include the outer rim so top/bottom edge placements
   // remain in the corresponding tank when turning the phone sideways.
   shallows:{x:0,y:0,w:300,h:192},deep:{x:300,y:0,w:300,h:192},
   ice:{x:0,y:192,w:300,h:208},river:{x:300,y:192,w:300,h:208}
  }
 };
 const mapFamily=scene=>scene==='town'||Object.hasOwn(pictureCrops,scene);
 const wideMap=window.matchMedia('(min-width:750px) and (min-height:600px)');
 // Fit square buttons to the actual shelf, including split view and page zoom.
 function shelfGrid(){
  if(!wideMap.matches)return [4,2];
  const tray=$('tray'),w=tray.clientWidth,h=tray.clientHeight;
  if(innerWidth<=innerHeight){
   return [Math.min(13,Math.max(7,Math.round(w/94))),innerHeight>=1380?4:innerHeight>=930?3:2];
  }
  const cols=Math.min(6,Math.max(3,Math.round(w/79)));
  const rows=Math.min(12,Math.max(3,Math.round(h/Math.max(65,w/cols))));
  return [cols,rows];
 }
 function shelfCapacity(){
  const [cols,rows]=shelfGrid();
  return cols*rows;
 }
 // A wide phone can show the whole park too, without switching to a tablet-sized shelf.
 const panorama=window.matchMedia('(min-width:750px) and (min-height:600px), (orientation:landscape) and (min-aspect-ratio:3/2)');
 const gardenView=()=>panorama.matches?fullGarden:gardenAreas[state.scene];
 const fullScenery=()=>state.scene==='town'?fullTown:state.scene==='table'?fullTable:fullPicture;
 let sceneryView;
 function fitScenery(ratio){
  const full=fullScenery();
  if(!ratio)return full;
  const focus=state.scene==='town'?townCrops[state.townPart]:pictureCrops[state.scene][state.picturePart[state.scene]];
  const w=Math.min(full.w,Math.max(focus.w,focus.h*ratio));
  const h=Math.min(full.h,Math.max(focus.h,focus.w/ratio));
  const x=Math.max(0,Math.min(full.w-w,focus.x+(focus.w-w)/2));
  const y=Math.max(0,Math.min(full.h-h,focus.y+(focus.h-h)/2));
  return {x,y,w,h};
 }
 const sceneKeys=Object.keys(pictures).filter(key=>key!=='quiz');
 const perScene=make=>Object.fromEntries(sceneKeys.map(key=>[key,make()]));
 const library=stickerLibrary(pictures);
 const pictureCard=(name,planted=false)=>art(library.cards.get(name),false,planted);
 const sceneTabs=[
  ['sceneTable','table','ちゃわん'],['sceneZoo','zoo','うさぎ'],
  ['sceneAquarium','aquarium','さかな'],['sceneTown','town','くるま'],
  ['sceneGarden','garden','ちゅーりっぷ']
 ];
 const allStock=Object.fromEntries(sceneKeys.map(key=>[key,pictures[key].flatMap(p=>p.items)]));
 allStock.garden=[...garden].flatMap(key=>allStock[key]);
 for(const tab of pictures.table)if(tab.shelfKey)allStock[tab.shelfKey]=tab.items;
 const stockSlices=new Map();

 // Main play state is always retained while optional practice uses its own state.
 const initial=()=>({custom:{active:false,index:null,group:'',page:0,size:shelfCapacity(),cards:[],choice:null,loading:false,error:false,request:0},scene:'table',gardenLast:'field',townPart:'work',picturePart:{table:'tea',zoo:'left',aquarium:'shallows'},flipped:false,albums:perScene(()=>[]),lastCleared:perScene(()=>null),stock:{filter:{},page:{},item:{},size:shelfCapacity()},pages:perScene(()=>0),chosen:perScene(()=>null),...newQuizRound(),sorted:new Map(),quizChoice:null,note:quizHint,wrong:null});
 const live=initial();
 // Draw at each entrance, including when the menu survives a back navigation.
 // Keep the per-scene placements, and never override a tutorial or a direct link.
 const sceneKey='asobi-land:plaza:last-start';
 let lastStart;
 try{lastStart=sessionStorage.getItem(sceneKey)}catch{}
 function enterPlaza(){
  const candidates=sceneTabs.filter(([,scene])=>scene!==lastStart);
  lastStart=candidates[Math.floor(Math.random()*candidates.length)][1];
  try{sessionStorage.setItem(sceneKey,lastStart)}catch{}
  live.scene=lastStart==='garden'?live.gardenLast:lastStart;
  show('free');
 }
 let state=live,mode='menu',tutorial=null;
 const currentPage=()=>state.pages[state.scene];
 const stockKey=()=>garden.has(state.scene)?'garden':state.scene;
 const wideStock=()=>wideMap.matches&&!tutorial&&!state.custom.active;
 const allShowing=()=>wideStock()&&!state.stock.filter[stockKey()];
 // Keep a category's page and selection independent of the tablet's ぜんぶ view.
 const pagedKey=()=>allShowing()?stockKey():pictures[state.scene][currentPage()]?.shelfKey;
 const stockPages=()=>Math.ceil(allStock[pagedKey()].length/state.stock.size);
 const stockPage=()=>state.stock.page[pagedKey()]||0;
 function fullShelf(){
  const key=pagedKey(),size=state.stock.size,page=stockPage(),cacheKey=key+':'+size+':'+page;
  if(!stockSlices.has(cacheKey))stockSlices.set(cacheKey,allStock[key].slice(size*page,size*(page+1)));
  return stockSlices.get(cacheKey);
 }
 // Keep the phone's two rows and paginate the field itself, not the whole garden.
 const compactField=window.matchMedia('(orientation:landscape) and (max-width:654px) and (max-height:440px)');
 const fieldShelfSize=()=>compactField.matches?8:Math.max(10,state.stock.size);
 const fieldPages=()=>Math.ceil(allStock.field.length/fieldShelfSize());
 const fieldPage=()=>Math.min(currentPage(),fieldPages()-1);
 function fieldShelf(){
  const size=fieldShelfSize(),page=fieldPage(),key='field-only:'+size+':'+page;
  if(!stockSlices.has(key))stockSlices.set(key,allStock.field.slice(size*page,size*(page+1)));
  return stockSlices.get(key);
 }
 const sceneItems=()=>state.custom.active?state.custom.cards:pagedKey()?fullShelf():state.scene==='field'?fieldShelf():pictures[state.scene][currentPage()].items;
 const placements=()=>state.albums[state.scene];
 function getChoice(){
  if(state.custom.active)return state.custom.choice;
  const key=pagedKey();
  if(!key)return state.chosen[state.scene];
  const n=fullShelf().indexOf(state.stock.item[key]);
  return n<0?null:n;
 }
 function setChoice(value){
  if(state.custom.active){state.custom.choice=value;return;}
  const key=pagedKey();
  if(key)state.stock.item[key]=fullShelf()[value]||null;
  else state.chosen[state.scene]=value;
 }
 let renderedPages=null,renderedWideStock=null;
 const practiceStep=(kind,step)=>tutorial?.kind===kind&&tutorial.step===step;
 const section={new:$('qNew'),menu:$('modeMenu'),dress:$('dressPlay'),free:$('freePlay'),quiz:$('quizPlay')};
 const targets=[...document.querySelectorAll('.sort-target')];
 const help=$('helpDialog');
 // One pointer sequence owns one action. Keyboard and AT keep native click;
 // touch commits on pointerup rather than depending on synthesized post-drag clicks.
 const input=new WeakMap();
 let pointer=null;
 const stickerSpeech=window.speechSynthesis;
 stickerSpeech?.getVoices();
 let speaking=null,speechTimer=0;
 function stopStickerName(){
  clearTimeout(speechTimer);speechTimer=0;
  if(!speaking)return;
  speaking=null;
  stickerSpeech.cancel();
 }
 function speakStickerName(name){
  if(!stickerSpeech||!window.SpeechSynthesisUtterance)return;
  try{
   stopStickerName();
   const lang=/^[A-Za-z]/.test(name)?'en':'ja';
   // Only on-device voices, including for names from custom picture cards.
   const voice=stickerSpeech.getVoices().find(v=>v.localService&&v.lang.toLowerCase().split(/[-_]/)[0]===lang);
   if(!voice)return;
   const utterance=new SpeechSynthesisUtterance(name);
   utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.92;
   speechTimer=setTimeout(()=>{
    speaking=utterance;
    utterance.onend=utterance.onerror=()=>{if(speaking===utterance)speaking=null;};
    try{stickerSpeech.speak(utterance);}catch{speaking=null;}

   },60);
  }catch{}
 }

 function bind(button,action,source=null){
  button.dataset.stickerInput='';
  input.set(button,{action,source});
  button.addEventListener('click',e=>{
   if(button.disabled)return;
   if(!window.PointerEvent||e.detail===0)action(e,e.detail===0);
   else e.preventDefault();
  });
 }
 function resetPointer(){
  const old=pointer;if(!old)return;
  pointer=null;old.preview?.remove();
  if(old.grab)old.grab.node.style.visibility='';
  old.button.classList.remove('dragging');
  if(old.button.hasPointerCapture?.(old.id))old.button.releasePointerCapture(old.id);
 }
 const under=(x,y)=>document.elementFromPoint(x,y);
 const artSize=button=>{
  const {width,height}=button.querySelector('.art').getBoundingClientRect();
  return {width,height};
 };
 const sourceSlot=index=>$('quizCard').querySelector('[data-quiz-index="'+index+'"]');
 const usesMap=()=>mapFamily(state.scene)||garden.has(state.scene);
 const artBoard=()=>$(usesMap()?'mapStage':'album');
 // The dining plates each occupy about 16% of the room width.
 const widthPercent=()=>state.scene==='table'?15:19;
 function freePreview(item,x,y){
  const point=item.planted?albumPoint(x,y):null;
  let layer=artBoard();
  if(mapFamily(state.scene))layer=$('placed');
  else if(garden.has(state.scene)&&panorama.matches){
   const region=(point||albumPoint(x,y))?.scene||state.scene;
   layer=$('gardenPlaced').querySelector('[data-garden-region="'+region+'"]')||layer;
  }
  // A planted preview uses the same garden region, scale and inset as
  // .placed-sticker. This shows where the whole plant fits before release.
  const bounds=point?layer.getBoundingClientRect():null;
  const width=bounds?.width??layer.clientWidth,height=bounds?.height??layer.clientHeight;
  const size=Math.min(72,width*widthPercent()/100,height*.26)*stickerScale(item);
  const half=size/2;
  const center=(value,start,length)=>Math.max(start+half,Math.min(start+length-half,value));
  return {width:size,height:size,x:bounds?center(x,bounds.left,width):null,y:bounds?center(y,bounds.top,height):null};
 }
 function dropTarget(x,y,source){
  const hit=under(x,y);
  return source.kind==='free'?(hit?.closest('#album')&&albumPoint(x,y)?$('album'):null):hit?.closest('.sort-target:not(:disabled)');
 }
 // The layers are click-through. Pick the topmost visible sticker just once,
 // recording the actual point held (including any CSS edge clamping).
 function grabSticker(x,y){
  if(!albumPoint(x,y))return null;
  const stickers=$('album').querySelectorAll('.placed-sticker');
  for(let i=stickers.length-1;i>=0;i--){
   const node=stickers[i],r=node.getBoundingClientRect();
   if(!r.width||x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
   const scene=node.parentElement.dataset.gardenRegion||state.scene;
   const index=[...node.parentElement.children].indexOf(node);
   return {node,scene,index,record:state.albums[scene][index],width:r.width,height:r.height,
    dx:r.left+r.width/2-x,dy:r.top+r.height/2-y};
  }
  return null;
 }
 document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||pointer)return;
  const button=e.target.closest('[data-sticker-input]');
  const control=button&&!button.disabled&&input.get(button);
  if(!control)return;
  const source=control.source;
  const size=source?.kind==='quiz'?artSize(button):null;
  const grab=button===$('album')?grabSticker(e.clientX,e.clientY):null;
  pointer={id:e.pointerId,startX:e.clientX,startY:e.clientY,button,control,size,grab,flip:source?.kind==='free'&&state.flipped,moved:false,preview:null};
 });
 document.addEventListener('pointermove',e=>{
  const p=pointer;
  if(!p||p.id!==e.pointerId)return;
  if(Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>=9)p.moved=true;
  const {source}=p.control,grab=p.grab;
  if(!p.moved||(!source&&!grab))return;
  const quiz=source?.kind==='quiz';
  if(!p.preview){
   p.preview=document.createElement('span');p.preview.className=quiz?'drag-ghost is-quiz':'drag-ghost';
   p.preview.setAttribute('aria-hidden','true');
   if(grab){
    p.preview.append(grab.node.firstElementChild.cloneNode(true));
    grab.node.style.visibility='hidden';
   }else p.preview.append(art(source.item,p.flip,source.kind==='free'));
   document.body.append(p.preview);p.button.classList.add('dragging');
   if(e.pointerType==='mouse')p.button.setPointerCapture?.(e.pointerId);
  }
  const x=e.clientX+(grab?.dx||0),y=e.clientY+(grab?.dy||0);
  const {clientWidth:width,clientHeight:height}=document.documentElement;
  // Quiz placement and existing stickers track the exact center.
  const size=grab||(quiz?p.size:freePreview(source.item,x,y));
  p.preview.style.width=size.width+'px';p.preview.style.height=size.height+'px';
  const halfX=size.width/2,halfY=size.height/2;
  p.preview.style.left=(quiz||grab?x:size.x??Math.max(halfX,Math.min(width-halfX,x)))+'px';
  p.preview.style.top=(quiz||grab?y:size.y??Math.max(halfY,Math.min(height-halfY,y)))+'px';
 });
 document.addEventListener('pointerup',e=>{
  const p=pointer;if(!p||p.id!==e.pointerId)return;
  const {clientX:x,clientY:y}=e,source=p.control.source;
  const moved=p.moved||Math.hypot(x-p.startX,y-p.startY)>=9;
  const target=moved&&source?dropTarget(x,y,source):under(x,y);
  resetPointer();
  if(p.grab){
   if(moved){
    if(p.button.contains(target)&&albumPoint(x,y))moveSticker(p.grab,x+p.grab.dx,y+p.grab.dy);
    return;
   }
   // A tap on the last stamp should not silently duplicate it. Other
   // deliberately selected stickers can still be layered by tapping.
   const selected=sceneItems()[getChoice()],{item,flipped}=p.grab.record;
   if(!selected||(selected===item&&flipped===state.flipped))return;
  }
  if(!moved){
   if(p.button.contains(target)&&!p.button.disabled)p.control.action(e,false);
   return;
  }
  if(!target||!source)return;
  if(source.kind==='free'&&mode==='free'&&state.scene===source.scene&&sceneItems()===source.list){
   setChoice(source.index);if(place(source.index,x,y,p.flip))speakStickerName(source.item.name);
  }
  if(source.kind==='quiz'&&mode==='quiz')answer(target,source.index,x,y,p.size);
 });
 for(const event of ['pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
  if(pointer?.id===e.pointerId)resetPointer();
 });
 window.addEventListener('blur',resetPointer);
 window.addEventListener('pagehide',()=>{resetPointer();stopStickerName();});
 function fitShelf(){
  if(mode!=='free')return;
  const tray=$('tray'),layout=shelfGrid().join('x');
  const active=state.custom.active?state.custom:state.stock;
  if(tray.dataset.layout===layout&&active.size===shelfCapacity())return;
  resetPointer();if(!syncCustomCapacity())renderFree();
 }
 new ResizeObserver(fitShelf).observe($('tray'));
 window.addEventListener('resize',()=>{resetPointer();fitShelf()});
 panorama.addEventListener('change',()=>{resetPointer();if(mode==='free')renderFree();});
 wideMap.addEventListener('change',()=>{resetPointer();if(mode==='free'&&!syncCustomCapacity())renderFree();});
 compactField.addEventListener('change',()=>{
  resetPointer();state.chosen.field=null;
  if(mode==='free'&&state.scene==='field'&&!state.custom.active)renderFree();
 });
 window.visualViewport?.addEventListener('resize',resetPointer);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetPointer();stopStickerName();clearQuizCelebration();}});
 function art(item,flipped=false,placed=false){
  if(placed&&item.planted)item={asset:item.planted};
  if(item.file||item.asset||item.data){
   const img=document.createElement('img');
   img.className=flipped?'art flipped':'art';img.alt='';img.draggable=false;
   if(item.data)AsobiWordCardArt.transparentBackground(item.data).then(value=>{img.src=value;});
   else img.src=item.asset||'word-art/'+item.file+'.webp';
   return img;
  }
  const span=document.createElement('span');span.className=flipped?'art atlas flipped':'art atlas';
  const sheet=item.atlasAsset||('word-art/words-'+String(item.sheet).padStart(2,'0')+'.webp?v=2');
  span.style.backgroundImage='url("'+sheet+'")';
  span.style.backgroundPosition=(item.cell%4)*100/3+'% '+Math.floor(item.cell/4)*100/3+'%';
  span.setAttribute('aria-hidden','true');return span;
 }
 function show(which,focus=true){
  cancelHolds();resetPointer();stopStickerName();clearQuizCelebration();mode=which;
  for(const [key,el] of Object.entries(section))el.hidden=key!==which;
  const free=which==='free',menu=which==='menu';
  $('freeTitle').hidden=!free;
  $('dressTitle').hidden=which!=='dress';
  if(which==='dress'&&!$('dressStage').childElementCount)setupDressUp($);
  $('quizTitle').hidden=which!=='quiz'&&which!=='new';
  $('freeModeBack').hidden=menu;
  // Back steps up one level. Keep the direct home link a separate, labelled target.
  $('homeLink').textContent=menu?'← あそびランド':'トップ';
  $('homeLink').setAttribute('aria-label',menu?'あそびランドへ もどる':'トップ（あそびランド）');
  $('homeLink').hidden=Boolean(tutorial);
  $('homeLink').closest('header').classList.toggle('is-playing',!menu);
  $('practiceBar').hidden=!tutorial;
  $('stickerHelp').hidden=Boolean(tutorial);
  $('playLabel').hidden=!menu;
  if(free){syncStockCapacity();if(!syncCustomCapacity())renderFree();}
  if(which==='quiz')renderQuiz();
  if(focus){
   const title=$(menu?'menuTitle':free?'freeTitle':which==='dress'?'dressTitle':'quizTitle');title.tabIndex=-1;title.focus({preventScroll:true});
  }
 }
 function setFreeStatus(message){
  const status=$('freeStatus');
  status.textContent=message;status.hidden=!message;
 }
 function refreshFree(){
  const selected=getChoice();
  $('album').dataset.scene=state.scene;
  $('album').classList.toggle('selected',selected!==null);
  const inGarden=garden.has(state.scene);
  const activeTab=inGarden?'garden':state.scene;
  for(const [id,scene] of sceneTabs)$(id).setAttribute('aria-pressed',String(scene===activeTab));
  $('gardenNav').hidden=!inGarden||wideMap.matches;
  $('gardenShelf').hidden=!inGarden||!wideMap.matches||state.custom.active;
  $('townNav').hidden=state.scene!=='town'||panorama.matches;
  for(const button of $('townNav').children)button.setAttribute('aria-pressed',String(button.dataset.townPart===state.townPart));
  for(const scene of Object.keys(pictureCrops)){
   const nav=$(scene+'Nav');
   nav.hidden=state.scene!==scene||wideMap.matches||(scene==='zoo'&&panorama.matches);
   for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.mapPart===state.picturePart[scene]));
  }
  for(const button of $('gardenNav').children)button.setAttribute('aria-pressed',String(button.dataset.garden===state.scene));
  for(const button of $('gardenShelf').children)button.setAttribute('aria-pressed',String(button.hasAttribute('data-wide-all')?allShowing():!allShowing()&&button.dataset.gardenShelf===state.scene));
  $('flipSticker').setAttribute('aria-pressed',String(state.flipped));
  for(const b of $('tray').children){
   b.setAttribute('aria-pressed',String(Number(b.dataset.sticker)===selected));
   b.querySelector('.art').classList.toggle('flipped',state.flipped);
  }
  const empty=!placements().length,canRestore=empty&&!!state.lastCleared[state.scene];
  $('clearScene').disabled=empty;
  $('undo').disabled=empty&&!canRestore;
  $('undo').textContent=canRestore?'↶ ぜんぶ もどす':'↶ もどす';
  $('undo').setAttribute('aria-label',canRestore?'ぜんぶ もどす':'ひとつ もどす');
  const custom=state.custom;
  setFreeStatus(practiceStep('free',0)?'':canRestore?'ぜんぶ はがしたよ。もどせるよ':practiceStep('free',2)?'はれたね！':
   custom.active&&custom.loading?'えカードを よみこみちゅう…':
   custom.active&&custom.error?'えカードを よみこめなかったよ':
   custom.active&&!sceneItems().length?'とうろくした えカードが ないよ':'');
  $('selectTip').hidden=!practiceStep('free',0);
  $('placeTip').hidden=!practiceStep('free',1);
  $('tray').classList.toggle('is-guided',practiceStep('free',0));
  $('album').classList.toggle('is-guided',practiceStep('free',1));
  renderAlbum();
 }
 function drawPlacement({item,x,y,flipped,heightScale,widthScale}){
  const sticker=document.createElement('span');sticker.className='placed-sticker';
  sticker.style.setProperty('--sticker-scale',stickerScale(item));
  if(heightScale&&panorama.matches)sticker.style.setProperty('--size','calc(min(72px,'+19*widthScale+'cqw,'+26*heightScale+'cqh) * var(--sticker-scale))');
  sticker.style.setProperty('--x',x+'%');sticker.style.setProperty('--y',y+'%');
  if(mapFamily(state.scene))keepOnPage(sticker);
  sticker.append(art(item,flipped,true));return sticker;
 }
 // Keep visible stickers whole near the edge after a rotation. Their saved
 // coordinates stay in the full landscape, and off-page stickers never snap in.
 function keepOnPage(sticker){
  const view=sceneryView,full=fullScenery();
  const x=parseFloat(sticker.style.getPropertyValue('--x'))*full.w/100;
  const y=parseFloat(sticker.style.getPropertyValue('--y'))*full.h/100;
  sticker.classList.toggle('in-frame',x>=view.x&&x<=view.x+view.w&&y>=view.y&&y<=view.y+view.h);
 }
 // A single camera drives the SVG, the projected sticker layer and tap coordinates.
 // During rotation or Safari toolbar changes only the projection changes, never the artwork or records.
 function fitAlbum(){
  const stage=$('mapStage'),album=$('album');
  if(mode!=='free'||stage.hidden||!album.clientHeight||!album.clientWidth)return;
  const inScenery=mapFamily(state.scene);
  if(inScenery){
   // Measure the parent (which includes any chooser), not the board whose own
   // height changes when a redundant chooser disappears in a short browser.
   const full=fullScenery(),height=album.parentElement.clientHeight-4;
   const fullHeight=album.clientWidth*full.h/full.w;
   const sides=state.scene==='town'||state.scene==='zoo';
   const overview=wideMap.matches||(state.scene==='table'&&fullHeight<=height)
    ||(sides&&(panorama.matches||fullHeight>=height-$('sceneTable').offsetHeight));
   $(state.scene+'Nav').hidden=overview;
   sceneryView=overview?full:fitScenery(album.clientWidth/album.clientHeight);
  }
  const {x,y,w,h}=inScenery?sceneryView:gardenView();
  stage.style.setProperty('--map-ratio',w/h);
  const map=$(inScenery?state.scene+'Map':'gardenMap');
  const box=x+' '+y+' '+w+' '+h;
  if(map.getAttribute('viewBox')!==box)map.setAttribute('viewBox',box);
  if(inScenery){
   const full=fullScenery(),placed=$('placed');
   placed.style.left=(-x/w*100)+'%';placed.style.width=(full.w/w*100)+'%';
   placed.style.top=(-y/h*100)+'%';placed.style.height=(full.h/h*100)+'%';
   placed.style.setProperty('--view-left',x/full.w*100+'%');
   placed.style.setProperty('--view-right',(x+w)/full.w*100+'%');
   placed.style.setProperty('--view-top',y/full.h*100+'%');
   placed.style.setProperty('--view-bottom',(y+h)/full.h*100+'%');
   for(const sticker of placed.children)keepOnPage(sticker);
  }
 }
 new ResizeObserver(fitAlbum).observe($('album'));
 function renderAlbum(){
  const inGarden=garden.has(state.scene),inScenery=mapFamily(state.scene),big=inGarden&&panorama.matches;
  const stage=$('mapStage');
  stage.hidden=!inGarden&&!inScenery;
  const placed=$('placed');
  placed.style.setProperty('--width-limit',widthPercent()+'cqw');
  const parent=stage.hidden?$('album'):stage;
  if(placed.parentElement!==parent)parent.append(placed);
  placed.classList.toggle('town-placed',inScenery);
  if(!inScenery)for(const prop of ['left','width','top','height'])placed.style.removeProperty(prop);
  fitAlbum();
  placed.hidden=big;$('gardenPlaced').hidden=!big;
  if(!big){
   $('placed').replaceChildren(...placements().map(drawPlacement));
   if($('gardenPlaced').children.length)$('gardenPlaced').replaceChildren();
   return;
  }
  if($('placed').children.length)$('placed').replaceChildren();
  const sheet=$('gardenPlaced');
  if(!sheet.children.length){
   sheet.append(...Object.entries(gardenAreas).map(([name,a])=>{
    const layer=document.createElement('span');layer.className='garden-region';layer.dataset.gardenRegion=name;
    layer.style.left=a.x/fullGarden.w*100+'%';layer.style.top=a.y/fullGarden.h*100+'%';
    layer.style.width=a.w/fullGarden.w*100+'%';layer.style.height=a.h/fullGarden.h*100+'%';
    return layer;
   }));
  }
  for(const layer of sheet.children)layer.replaceChildren(...state.albums[layer.dataset.gardenRegion].map(drawPlacement));
 }
 function renderFree(){
  syncStockCapacity();
  const scenePages=pictures[state.scene],nav=$('stickerPages'),withAll=wideStock()&&!garden.has(state.scene);
  if(renderedPages!==scenePages||renderedWideStock!==withAll){
   renderedPages=scenePages;renderedWideStock=withAll;
   nav.classList.toggle('table-tabs',scenePages===pictures.table);
   nav.replaceChildren(...[...(withAll?[{label:'ぜんぶ',all:true}]:[]),...scenePages].map(({label,all,tabArt,items},i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;
    const icon=tabArt&&items.find(item=>item.name===tabArt);
    if(icon)b.prepend(art(icon));
    if(all)b.dataset.wideAll='';else b.dataset.stockIndex=i-Number(withAll);
    bind(b,all?showAllStock:()=>changePage(Number(b.dataset.stockIndex)));return b;
   }));
  }
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.hasAttribute('data-wide-all')?allShowing():!allShowing()&&Number(b.dataset.stockIndex)===currentPage()));
  const list=sceneItems();
  showShelfControls(list.length);
  $('tray').replaceChildren(...list.map((item,n)=>{
   const b=document.createElement('button');b.type='button';b.className='sticker-choice';
   b.dataset.sticker=n;
   b.setAttribute('aria-label',item.name);
   const picture=art(item);
   b.append(picture);
   bind(b,()=>choose(n),{kind:'free',item,index:n,scene:state.scene,list});
   return b;
  }));
  refreshFree();
 }
 function choose(n){
  const next=getChoice()===n&&!tutorial?null:n;
  setChoice(next);
  if(next!==null)speakStickerName(sceneItems()[next].name);else stopStickerName();
  if(practiceStep('free',0))tutorial.step=1;
  refreshFree();
 }
 function gardenPoint(x,y){
  if(!garden.has(state.scene)||!panorama.matches)return {scene:state.scene,x,y};
  const gx=x*fullGarden.w,gy=y*fullGarden.h;
  const scene=gx>=gardenAreas.orchard.x?'orchard':gy>=gardenAreas.flowers.y?'flowers':'field';
  const area=gardenAreas[scene];
  return {scene,x:(gx-area.x)/area.w,y:(gy-area.y)/area.h};
 }
 function albumPoint(x,y){
  const r=artBoard().getBoundingClientRect();
  if(!r.width||!r.height)return null;
  const nx=(x-r.left)/r.width,ny=(y-r.top)/r.height;
  if(usesMap()&&(nx<0||nx>1||ny<0||ny>1))return null;
  if(mapFamily(state.scene)){
   const view=sceneryView,full=fullScenery();
   return {scene:state.scene,x:(view.x+nx*view.w)/full.w,y:(view.y+ny*view.h)/full.h};
  }
  return gardenPoint(nx,ny);
 }
 // A move replaces the original, not a second sticker. The new top layer
 // holds one reversible step, including its old stacking order and region.
 const moveOrigins=new WeakMap();
 function moveSticker({node,record,scene,index},x,y){
  const from=state.albums[scene],point=albumPoint(x,y);
  if(!point||!node.isConnected||from[index]!==record)return;
  const to=state.albums[point.scene];
  if(to!==from&&to.length>=150){setFreeStatus('シールで いっぱい！');return;}
  const layer=to===from?node.parentElement:$('gardenPlaced').querySelector('[data-garden-region="'+point.scene+'"]');
  const r=layer.getBoundingClientRect();
  const next={...record,x:100*(x-r.left)/r.width,y:100*(y-r.top)/r.height};
  // Preserve the original size when moving between different garden regions.
  if(to!==from){
   next.widthScale=(record.widthScale||1)*gardenAreas[scene].w/gardenAreas[point.scene].w;
   next.heightScale=(record.heightScale||1)*gardenAreas[scene].h/gardenAreas[point.scene].h;
  }
  moveOrigins.set(next,{record,scene,index});
  from.splice(index,1);to.push(next);
  if(point.scene!==state.scene)changeScene(point.scene);else refreshFree();
 }
 function place(n,x,y,flipped=state.flipped){
  const point=albumPoint(x,y),item=sceneItems()[n];
  if(!point||!item)return false;
  const scope=state.albums[point.scene];
  const clamp=value=>Math.min(100,Math.max(0,value*100));
  if(scope.length>=150){setFreeStatus('シールで いっぱい！ ひとつ もどせるよ');return false;}
  scope.push({item,x:clamp(point.x),y:clamp(point.y),flipped});
  if(tutorial?.kind==='free')tutorial.step=2;
  // After a cross-region placement, Undo acts on the area just edited.
  if(point.scene!==state.scene)changeScene(point.scene);else refreshFree();
  return true;
 }
 // Reuse the word-card database without writing to it. Enumerate keys only;
 // at most one page of image data is read and decoded at a time.
 const customKey=name=>name.normalize('NFKC').trim().replace(/ +/g,' ')
  .replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).toLowerCase();
 const customNameOk=name=>typeof name==='string'&&name.length<=60&&(/^[ぁ-ゖァ-ヶー]+$/u.test(name)||/^[A-Za-z][A-Za-z ' -]*$/.test(name));
 const lineNames=['あ','か','さ','た','な','は','ま','や','ら','わ','ABC'];
 const lineChars=['ぁあぃいぅうぇえぉおゔ','かがきぎくぐけげこごゕゖ','さざしじすずせぜそぞ','ただちぢっつづてでとど','なにぬねの','はばぱひびぴふぶぷへべぺほぼぽ','まみむめも','ゃやゅゆょよ','らりるれろ','ゎわゐゑをんー'];
 function groupFor(key){
  if(/^[a-z]/.test(key))return 'ABC';
  return lineNames[lineChars.findIndex(chars=>chars.includes(key[0]))]||'わ';
 }
 function cardDB(){
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open('asobi-custom-word-cards');
   let empty=false;
   r.onupgradeneeded=e=>{
    if(e.oldVersion===0){empty=true;r.transaction.abort();}
   };
   r.onsuccess=()=>{if(!r.result.objectStoreNames.contains('cards')){r.result.close();resolve(null);}else resolve(r.result);};
   r.onerror=()=>empty?resolve(null):reject(r.error);
  });
 }
 const resultOf=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
 async function fetchCustomKeys(){
  const db=await cardDB(), index=new Map(lineNames.map(n=>[n,[]]));
  if(db)try{
   const keys=await resultOf(db.transaction('cards','readonly').objectStore('cards').getAllKeys());
   for(const k of keys)if(customNameOk(k)&&k===customKey(k))index.get(groupFor(k)).push(k);
   for(const list of index.values())list.sort((a,b)=>a.localeCompare(b,'ja'));
  }finally{db.close();}
  return index;
 }
 async function fetchCustomCards(keys){
  if(!keys.length)return [];
  const db=await cardDB();if(!db)return [];
  try{
   const store=db.transaction('cards','readonly').objectStore('cards');
   const records=await Promise.all(keys.map(k=>resultOf(store.get(k))));
   return records.flatMap((r,i)=>r&&r.key===keys[i]&&customNameOk(r.name)&&customKey(r.name)===r.key&&AsobiSecurity.storedImage(r.value)
    ?[{name:r.name,data:r.value}]:[]);
  }finally{db.close();}
 }
 function syncCustomCapacity(){
  const custom=state.custom,size=shelfCapacity();
  if(!custom.active||custom.size===size)return false;
  const keys=custom.index?.get(custom.group)||[];
  const selected=custom.cards[custom.choice];
  const keep=selected?customKey(selected.name):null;
  const anchor=keep?keys.indexOf(keep):custom.page*custom.size;
  custom.page=Math.floor(Math.max(0,anchor)/size);
  custom.size=size;loadCustomPage(state,keep);return true;
 }
 async function loadCustomPage(scope,keep=null){
  const custom=scope.custom,id=++custom.request;
  custom.loading=true;custom.error=false;custom.cards=[];custom.choice=null;
  if(scope===state&&mode==='free'&&custom.active)renderFree();
  try{
   const index=custom.index||await fetchCustomKeys();
   if(id!==custom.request)return;
   custom.index=index;
   if(!index.get(custom.group)?.length)custom.group=lineNames.find(n=>index.get(n).length)||'';
   const keys=index.get(custom.group)||[];
   const cards=await fetchCustomCards(keys.slice(custom.page*custom.size,(custom.page+1)*custom.size));
   if(id===custom.request){
    custom.cards=cards;
    const choice=keep===null?-1:cards.findIndex(item=>customKey(item.name)===keep);
    custom.choice=choice<0?null:choice;
   }
  }catch{if(id===custom.request)custom.error=true;}
  finally{
   if(id===custom.request){
    custom.loading=false;
    if(scope===state&&mode==='free'&&custom.active)renderFree();
   }
  }
 }
 function changeCustomPage(offset){
  const custom=state.custom, count=custom.index?.get(custom.group)?.length||0;
  const next=custom.page+offset;
  if(custom.loading||next<0||next>=Math.ceil(count/custom.size))return;
  resetPointer();custom.page=next;loadCustomPage(state);
 }
 function showShelfControls(count){
  const custom=state.custom,paged=pagedKey(),size=shelfCapacity(),tray=$('tray');
  $('stickerPages').hidden=custom.active||garden.has(state.scene);
  $('customPages').hidden=!custom.active;
  tray.classList.toggle('is-wide-shelf',wideMap.matches);
  tray.classList.toggle('is-custom',custom.active);
  const toggle=$('customToggle');
  toggle.hidden=Boolean(tutorial);
  toggle.textContent=custom.active?'きほん':'カスタム';
  toggle.setAttribute('aria-label',custom.active?'きほんのシール':'カスタムシール');
  toggle.setAttribute('aria-pressed',String(custom.active));
  const field=!paged&&state.scene==='field';
  const pages=custom.active?Math.ceil((custom.index?.get(custom.group)?.length||0)/size):paged?stockPages():field?fieldPages():0;
  const page=custom.active?custom.page:field?fieldPage():paged?stockPage():0,loading=custom.active&&custom.loading;
  $('shelfPager').hidden=pages<2;
  let [cols,rows]=shelfGrid();
  tray.dataset.layout=cols+'x'+rows;
  // A single short collection can use larger tiles without changing pagination.
  if(wideMap.matches&&innerWidth>innerHeight&&pages<2&&count){
   const w=tray.clientWidth,h=tray.clientHeight;
   let best=Math.min(w/cols,h/rows,122);
   for(let c=cols-1;c>=3;c--){
    const r=Math.max(Math.ceil(count/c),Math.round(h/Math.min(122,w/c)));
    const side=Math.min(w/c,h/r,122);
    if(side>best){cols=c;rows=r;best=side}
   }
  }
  tray.style.setProperty('--cols',wideMap.matches?String(cols):'');
  tray.style.setProperty('--rows',wideMap.matches?String(rows):'');
  $('shelfPrev').disabled=loading||page<=0;
  $('shelfNext').disabled=loading||page+1>=pages;
  $('shelfCount').textContent=pages?(page+1)+' / '+pages:'';
  if(!custom.active)return;
  for(const b of $('customPages').children){
   const group=b.dataset.customGroup;
   b.disabled=!custom.index?.get(group)?.length;
   b.setAttribute('aria-pressed',String(group===custom.group));
  }
 }
 function toggleCustom(){
  if(tutorial)return;
  resetPointer();
  const custom=state.custom;custom.active=!custom.active;
  if(!custom.active){renderFree();return;}
  if(syncCustomCapacity())return;
  if(custom.index&&!custom.error&&!custom.loading){renderFree();return;}
  loadCustomPage(state);
 }
 function changeScene(scene){
  resetPointer();stopStickerName();if(garden.has(scene))state.gardenLast=scene;state.scene=scene;renderFree();
 }
 function syncStockCapacity(){
  const size=shelfCapacity(),stock=state.stock;
  if(size===stock.size)return false;
  for(const [key,items] of Object.entries(allStock)){
   const current=items.indexOf(stock.item[key]);
   const first=current>=0?current:(stock.page[key]||0)*stock.size;
   stock.page[key]=Math.min(Math.max(0,Math.ceil(items.length/size)-1),Math.floor(first/size));
  }
  if(Math.max(10,stock.size)!==Math.max(10,size)){
   state.pages.field=Math.min(state.pages.field,Math.ceil(allStock.field.length/Math.max(10,size))-1);
   state.chosen.field=null;
  }
  stock.size=size;return true;
 }
 function showAllStock(){
  if(!wideStock()||allShowing())return;
  resetPointer();state.stock.filter[stockKey()]=false;renderFree();
 }
 function turnStockPage(offset){
  const key=pagedKey();
  if(!key){
   if(state.scene!=='field')return;
   const next=fieldPage()+offset;
   if(next<0||next>=fieldPages())return;
   resetPointer();state.pages.field=next;state.chosen.field=null;renderFree();
   return;
  }
  const next=stockPage()+offset;
  if(next<0||next>=stockPages())return;
  resetPointer();state.stock.page[key]=next;state.stock.item[key]=null;renderFree();
 }
 function changePage(i){
  if((i===currentPage()&&!allShowing())||!pictures[state.scene][i])return;
  resetPointer();
  const key=pictures[state.scene][i].shelfKey;
  if(wideStock()||key)state.stock.filter[stockKey()]=true;
  if(key){state.stock.page[key]=0;state.stock.item[key]=null;}
  state.pages[state.scene]=i;state.chosen[state.scene]=null;renderFree();
 }
 function selectQuiz(n){
  if(state.sorted.has(n))return;
  state.quizChoice=state.quizChoice===n?null:n;
  state.note=state.quizChoice===null?quizHint:state.quiz[n].name+'は どっちかな？';
  state.wrong=null;
  renderQuiz();
 }
 function renderQuiz(){
  const wrap=$('quizCard'),done=state.sorted.size===state.quiz.length;
  if(renderedHand!==state.quiz){
   renderedHand=state.quiz;
   for(const b of targets){
    b.querySelector('.sorted').replaceChildren();
    const items=state.quizExamples[b.dataset.category];
    const example=b.querySelector('.quiz-example');
    example.replaceChildren(...items.map(item=>art(item)));
   }
   wrap.replaceChildren(...state.quiz.map((item,n)=>{
    const tile=document.createElement('button');tile.type='button';tile.className='quiz-card';
    tile.dataset.quizIndex=n;
    const name=document.createElement('span');name.textContent=item.name;
    tile.append(art(item),name);
    bind(tile,()=>selectQuiz(n),{kind:'quiz',item,index:n});
    return tile;
   }));
  }
  for(const tile of wrap.children){
   const n=Number(tile.dataset.quizIndex),spent=state.sorted.has(n);
   tile.disabled=spent;tile.classList.toggle('spent',spent);
   tile.setAttribute('aria-pressed',String(n===state.quizChoice));
  }
  for(const b of targets){
   const category=b.dataset.category;
   b.disabled=done;
   b.classList.toggle('try-again',state.wrong===category);
   const finished=[...state.sorted].filter(([,spot])=>spot.category===category);
   const layer=b.querySelector('.sorted');
   const already=new Set([...layer.children].map(sticker=>Number(sticker.dataset.quizIndex)));
   for(const [n,spot] of finished){
    if(already.has(n))continue;
    const sticker=art(state.quiz[n]);
    sticker.classList.add('quiz-placed');
    sticker.dataset.quizIndex=n;
    sticker.style.left=spot.x+'%';sticker.style.top=spot.y+'%';
    sticker.style.width=spot.width+'px';sticker.style.height=spot.height+'px';
    layer.append(sticker);
   }
   b.setAttribute('aria-label',categories[category]+'、みほんは '+state.quizExamples[category].map(item=>item.name).join("、")+
    (finished.length?'、はった シール：'+finished.map(([n])=>state.quiz[n].name).join('、'):''));
  }
  $('quizStatus').textContent=state.note;
  const practicing=practiceStep('quiz',0), tip=$('quizTip');
  tip.hidden=!practicing||Boolean(state.wrong);
  tip.textContent=state.quizChoice===null?'シールを ひとつ えらぼう':'あう ほうに はってみよう';
  wrap.classList.toggle('is-guided',practicing&&state.quizChoice===null);
  targets[0].parentElement.classList.toggle('is-guided',practicing&&state.quizChoice!==null);
  $('restart').textContent=done?'もういちど':'さいしょから';
 }
 let quizEffectTimer=0;
 function clearQuizCelebration(){
  GameCues.stop();
  clearTimeout(quizEffectTimer);
  $('quizEffects').replaceChildren();
 }
 function celebrateQuiz(grand,x,y){
  clearQuizCelebration();if(grand)GameCues.clear();else GameCues.play('found');
  const layer=$('quizEffects'),effect=document.createElement('div');
  effect.className=grand?'quiz-grand':'quiz-spark';
  const soft=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(grand){
   const banner=document.createElement('strong');
   banner.textContent='🎉 すごい！ ぜんぶ できたね！ 🎉';
   effect.append(banner);
   if(!soft){
    const symbols=['⭐','✨','🎊','💛','🩷','🎉'];
    for(let i=0;i<46;i++){
     const bit=document.createElement('span');bit.textContent=symbols[i%symbols.length];
     bit.style.setProperty('--left',(i*67%97+1)+'%');
     bit.style.setProperty('--delay',(i%10*.058)+'s');
     bit.style.setProperty('--fall',(1.65+i%7*.14)+'s');
     bit.style.setProperty('--twist',(i%2?'-':'')+(160+i%5*40)+'deg');
     effect.append(bit);
    }
   }
  }else{
   const r=layer.getBoundingClientRect(),edge=Math.min(r.width/2,35);
   effect.style.left=Math.max(edge,Math.min(r.width-edge,x-r.left))+'px';
   effect.style.top=Math.max(28,Math.min(r.height-25,y-r.top))+'px';
   for(const glyph of ['✦','⭐','✦']){
    const star=document.createElement('span');star.textContent=glyph;effect.append(star);
   }
  }
  layer.append(effect);
  quizEffectTimer=setTimeout(()=>effect.remove(),grand?3300:740);
 }
 function answer(target,index,x,y,size=null){
  const category=target.dataset.category;
  const item=index!==null&&state.quiz[index];
  if(!item||state.sorted.has(index)){
   if(state.sorted.size!==state.quiz.length){state.note='さきに シールを えらぼう';renderQuiz();}
   return;
  }
  if(item.category!==category){
   clearQuizCelebration();
   state.quizChoice=index;
   state.note='おしい！ もう ひとつの ほうも みてみよう';state.wrong=category;
  }else{
   const layer=target.querySelector('.sorted').getBoundingClientRect();
   const dimensions=size||artSize(sourceSlot(index));
   if(!layer.width||!layer.height||!dimensions.width||!dimensions.height)return;
   // Keep exact drop center relative to the target, with no clamp, snap or relayout.
   state.sorted.set(index,{category,x:(x-layer.left)/layer.width*100,y:(y-layer.top)/layer.height*100,...dimensions});
   state.quizChoice=null;state.wrong=null;
   if(tutorial?.kind==='quiz')tutorial.step=1;
   const grand=state.sorted.size===state.quiz.length&&!tutorial;
   state.note=grand?'すごい！ ぜんぶ できたね！':tutorial?.kind==='quiz'?'ぜんぶ はれたね！':'せいかい！ つぎの シールを えらぼう';
   renderQuiz();
   celebrateQuiz(grand,x,y);
   return;
  }
  renderQuiz();
 }
 function restartQuiz(){
  resetPointer();clearQuizCelebration();
  Object.assign(state,newQuizRound(tutorial?.kind==='quiz'),{sorted:new Map(),quizChoice:null,note:quizHint,wrong:null});
  if(tutorial?.kind==='quiz')tutorial.step=0;
  renderQuiz();
 }
 bind($('album'),(e,keyboard)=>{
  const r=artBoard().getBoundingClientRect();
  const area=garden.has(state.scene)&&panorama.matches?gardenAreas[state.scene]:fullGarden;
  const x=keyboard?r.left+r.width*(area.x+area.w/2)/fullGarden.w:e.clientX;
  const y=keyboard?r.top+r.height*(area.y+area.h/2)/fullGarden.h:e.clientY;
  const n=getChoice();
  if(n===null){
   const point=albumPoint(x,y);
   if(point&&point.scene!==state.scene)changeScene(point.scene);
   return;
  }
  place(n,x,y);
 });
 bind($('undo'),()=>{
  const scene=state.scene;
  if(placements().length){
   const previous=moveOrigins.get(placements().at(-1));
   if(previous&&previous.scene!==scene&&state.albums[previous.scene].length>=150){
    setFreeStatus('もとの ばしょが いっぱい！');return;
   }
   placements().pop();
   if(previous){
    state.albums[previous.scene].splice(previous.index,0,previous.record);
    if(previous.scene!==scene){changeScene(previous.scene);return;}
   }
  }else if(state.lastCleared[scene]){
   state.albums[scene]=state.lastCleared[scene];state.lastCleared[scene]=null;
  }
  refreshFree();
 });
 bind($('clearScene'),()=>{
  if(!placements().length)return;
  // Keep one clear checkpoint per album; temporary practice has its own state.
  state.lastCleared[state.scene]=placements();
  state.albums[state.scene]=[];refreshFree();
 });
 bind($('customToggle'),toggleCustom);
 bind($('flipSticker'),()=>{resetPointer();state.flipped=!state.flipped;refreshFree();});
 const pageShelf=offset=>state.custom.active?changeCustomPage(offset):turnStockPage(offset);
 bind($('shelfPrev'),()=>pageShelf(-1));
 bind($('shelfNext'),()=>pageShelf(1));
 for(const group of lineNames){
  const b=document.createElement('button');b.type='button';b.textContent=group;
  b.dataset.customGroup=group;b.disabled=true;
  b.setAttribute('aria-label',group==='ABC'?group:group+'ぎょう');
  b.setAttribute('aria-pressed','false');
  bind(b,()=>{
   const custom=state.custom;
   if(!custom.active||group===custom.group||!custom.index?.get(group)?.length)return;
   resetPointer();stopStickerName();custom.group=group;custom.page=0;loadCustomPage(state);
  });
  $('customPages').append(b);
 }
 for(const [id,scene,picture] of sceneTabs){
  const tab=$(id);
  tab.prepend(pictureCard(picture));
  bind(tab,()=>changeScene(scene==='garden'?state.gardenLast:scene));
 }
 for(const b of $('townNav').children)bind(b,()=>{
  if(!Object.hasOwn(townCrops,b.dataset.townPart)||state.scene!=='town'||panorama.matches)return;
  resetPointer();state.townPart=b.dataset.townPart;refreshFree();
 });
 for(const scene of Object.keys(pictureCrops))for(const b of $(scene+'Nav').children)bind(b,()=>{
  if(state.scene!==scene||wideMap.matches||!Object.hasOwn(pictureCrops[scene],b.dataset.mapPart))return;
  resetPointer();state.picturePart[scene]=b.dataset.mapPart;refreshFree();
 });
 for(const b of $('gardenNav').children)bind(b,()=>changeScene(b.dataset.garden));
 for(const b of $('gardenShelf').children)bind(b,()=>{
  if(b.hasAttribute('data-wide-all')){showAllStock();return;}
  state.stock.filter.garden=true;changeScene(b.dataset.gardenShelf);
 });
 $('freeMode').querySelector('.plaza-art').append(pictureCard('りんご',true),pictureCard('おにぎり'),pictureCard('くるま'));
 $('dressMode').querySelector('.plaza-art').append(...['ずぼん','ぼうし','くつ'].map(name=>pictureCard(name)));
 $('dressMode').addEventListener('click',()=>show('dress'));
 bind($('freeMode'),enterPlaza);
 const quizzes=StickerQuizzes({root:$('qNew'),library,art,shuffle:shuffled,speak:speakStickerName,
  stop:stopStickerName,celebrate:celebrateQuiz,clearEffects:clearQuizCelebration,classic:()=>show('quiz'),cars:openCars,practiceExit:()=>endPractice()});
 function openCars(){
  quizzes.stopAll();
  state.scene='town';state.townPart='work';state.custom.active=false;
  state.pages.town=0;state.chosen.town=null;state.stock.filter.town=true;
  show('free');
 }
 $('quizMode').addEventListener('click',()=>{show('new');quizzes.home(true);});
 $('hideMode').addEventListener('click',()=>{location.href='./hide-find.html?test=hide-v383';});
 bind($('restart'),restartQuiz);
 for(const b of targets)bind(b,(e,keyboard)=>{
  const r=b.getBoundingClientRect();
  answer(b,state.quizChoice,keyboard?r.left+r.width/2:e.clientX,keyboard?r.top+r.height/2:e.clientY);
 });
 function backToMenu(){
  if(tutorial)endPractice();
  else if(mode!=='new'||!quizzes.back()){quizzes.stopAll();show('menu');}
 }
 // Hide this header button only on click, so touch cannot retarget the click to Home.
 $('freeModeBack').addEventListener('click',backToMenu);
 bind($('stickerHelp'),()=>help.showModal());
 bind($('closeHelp'),()=>help.close());
 function endPractice(which=tutorial?.origin||'menu'){
  if(!tutorial)return;
  if(tutorial.kind==='new')quizzes.practiceEnd();
  tutorial=null;state=live;show(which);
  $('stickerHelp').focus({preventScroll:true});
 }
 for(const b of document.querySelectorAll('[data-practice]'))b.addEventListener('click',()=>{
  const kind=b.dataset.practice,origin=tutorial?.origin||mode;
  if(origin==='new')quizzes.stopAll();
  help.close();tutorial={kind,origin,step:0};state=initial();
  if(kind==='quiz')restartQuiz();
  show(kind);if(kind==='new')quizzes.practiceStart();
 });
 $('practiceExit').addEventListener('click',()=>endPractice());
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
