'use strict';
// One row per outfit, in the same order as the numbered layers in outfits.svg.
// The stage, picker and custom fitting share the same 1024×1536 drawing.
function setupDressUp($){
 const outfits=[
  {set:'いちご',hat:'りぼん',top:'いちごの しゃつ',bottom:'みずたま',shoe:'あかい くつ',extra:'はなの ぴん',
   hatBox:'255 -61 496 288',extraBox:'166 167 184 184',anchor:'hat'},
  {set:'おでかけ',hat:'むぎわらぼうし',top:'せーらーふく',bottom:'あおい ずぼん',shoe:'あおい くつ',extra:'めがね',
   hatBox:'60 -130 900 480',extraBox:'224 270 560 240',anchor:'face'},
  {set:'おひめさま',hat:'おうかん',top:'どれすの うえ',bottom:'どれすの した',shoe:'りぼんの くつ',extra:'ねっくれす',
   hatBox:'208 -155 590 320',extraBox:'397 562 212 155',anchor:'top'},
  {set:'たんけん',hat:'きゃっぷ',top:'ほしの しゃつ',bottom:'みどりの ずぼん',shoe:'すにーかー',extra:'かばん',
   hatBox:'145 -105 716 430',extraBox:'608 950 351 300',anchor:'hand'},
  {set:'しょうぼうし',hat:'へるめっと',top:'ぼうかふく',bottom:'ぼうかずぼん',shoe:'ながぐつ',extra:'しょうかき',
   hatBox:'90 -120 830 450',extraBox:'638 915 286 362',anchor:'hand',long:['top','bottom','shoe']},
  {set:'けいさつかん',hat:'せいぼう',top:'せいふく',bottom:'こんいろの ずぼん',shoe:'くろい くつ',extra:'むせんき',
   hatBox:'85 -135 840 435',extraBox:'695 864 200 365',anchor:'hand',long:['top','bottom','shoe']},
  {set:'おいしゃさん',hat:'がくたいきょう',top:'はくい',bottom:'はくいの すそ',shoe:'しろい くつ',extra:'ちょうしんき',
   hatBox:'140 -130 725 420',extraBox:'330 556 365 350',anchor:'top',long:['top','bottom']},
  {set:'にんじゃ',hat:'ずきん',top:'にんじゃふく',bottom:'あかい おび',shoe:'たび',extra:'まきもの',
   hatBox:'110 -110 888 670',extraBox:'638 835 310 374',anchor:'hand',long:['top','bottom','shoe']},
  {set:'くるま',hat:'きいろい ぼうし',top:'くるまの しゃつ',bottom:'じーんず',shoe:'あかい くつひも',extra:'はた',
   hatBox:'100 -105 804 435',extraBox:'708 624 316 486',anchor:'hand'},
  {set:'さっかー',hat:'はちまき',top:'ゆにふぉーむ',bottom:'しろい ずぼん',shoe:'すぱいく',extra:'ぼーる',
   hatBox:'118 95 780 218',extraBox:'632 894 344 344',anchor:'hand',long:['shoe']},
  {set:'きょうりゅう',hat:'きょうりゅう',top:'ぱーかー',bottom:'みずたまずぼん',shoe:'つめの くつ',extra:'たまご',
   hatBox:'112 -155 782 564',extraBox:'633 869 348 391',anchor:'hand',long:['top']},
  {set:'でんしゃ',hat:'みどりの ぼうし',top:'しましま',bottom:'つりずぼん',shoe:'みどりの くつ',extra:'でんしゃかばん',
   hatBox:'110 -127 786 436',bottomBox:'264 557 478 880',extraBox:'622 925 374 336',anchor:'hand',long:['bottom']}
 ];
 // Separate IDs keep single pieces independent of the numbered sets.
 const separates={
  hat:[
   {id:'beret',name:'べれーぼう',box:'105 -170 800 475'},
   {id:'cat',name:'ねこみみ',box:'125 -135 756 445'},
   {id:'knit',name:'にっとぼう',box:'125 -155 756 440'},
   {id:'garland',name:'はなかんむり',box:'100 -39 806 365'}
  ],
  top:[
   {id:'cardigan',name:'かーでぃがん',long:true},
   {id:'rainbow',name:'にじの ふく'},
   {id:'bear',name:'くまの ふく',long:true},
   {id:'blouse',name:'ぶらうす'}
  ],
  bottom:[
   {id:'pleats',name:'ひだすかーと'},
   {id:'cargo',name:'ぽけっとずぼん'},
   {id:'frills',name:'ふりるすかーと',box:'163 806 680 470'},
   {id:'lilac',name:'むらさきずぼん',long:true}
  ],
  shoe:[
   {id:'rainboots',name:'きいろい ぶーつ',long:true},
   {id:'hearts',name:'はーとの くつ'},
   {id:'trainers',name:'ひもぐつ'},
   {id:'daisies',name:'はなの くつ'}
  ],
  extra:[
   {id:'bowtie',name:'ちょうねくたい',box:'355 550 296 196',anchor:'top'},
   {id:'wand',name:'ほしの つえ',box:'710 580 335 530',anchor:'hand'},
   {id:'shades',name:'さんぐらす',box:'211 265 584 256',anchor:'face'},
   {id:'teddy',name:'ぬいぐるみ',box:'618 883 370 437',anchor:'hand'}
  ]
 };
 const slots=[
  {key:'set',title:'セット'},
  {key:'hat',title:'ぼうし'},
  {key:'top',title:'うえ',box:'184 550 642 370',longBox:'140 554 726 420'},
  {key:'bottom',title:'した',box:'190 830 626 414',longBox:'267 795 470 645'},
  {key:'shoe',title:'くつ',box:'252 1315 502 246',longBox:'244 1200 520 376'},
  {key:'extra',title:'かざり'}
 ];
 for(const slot of slots){
  const {key}=slot;
  slot.items=outfits.map((o,i)=>({
   id:key+i,name:o[key],box:o[key+'Box'],long:o.long?.includes(key),anchor:o.anchor
  })).concat(separates[key]||[]);
  slot.items.forEach((item,index)=>{item.index=index;});
 }
 const tabs=$('dressTabs'),choices=$('dressChoices'),stage=$('dressStage');
 const undo=$('dressUndo'),reset=$('dressReset'),history=[];
 // Keep the original item IDs for outfit previews and registered characters.
 // The small-screen groups share the same list and use separate wearing positions.
 const clothes=slots.slice(1,-1),extras=slots.at(-1),extraTab=slots.length-1;
 const groups=[
  {title:'あたま',anchors:['hat','face']},
  {title:'くび',anchors:['top']},
  {title:'て',anchors:['hand']}
 ];
 extras.items.forEach(item=>{
  item.group=groups.findIndex(g=>g.anchors.includes(item.anchor));
 });
 for(const [i,g] of groups.entries())g.items=extras.items.filter(item=>item.group===i);
 const groupTabs=$('dressExtraTabs');
 let group=0;
 const outfit=index=>[
  ...clothes.map(()=>index),
  ...groups.map((_,g)=>extras.items[index]?.group===g?index:null)
 ];
 const tablet=matchMedia('(min-width:600px) and (min-height:600px)');
 const pages=slots.concat(groups).map(()=>0);
 const split=()=>category===extraTab&&!tablet.matches;
 const shelf=()=>split()?groups[group]:slots[category];
 const pageKey=()=>split()?slots.length+group:category;
 const neckPosition=clothes.length+groups.findIndex(g=>g.anchors.includes('top'));
 const decoratedTops=new Set(['top1','top2','top5','blouse']);
 let pageSize=4;
 const base={id:0,name:'おんなのこ１',data:'sticker-art/dress-base.webp?v=346'};
 const presets=[base,...['おとこのこ１','おんなのこ２','おとこのこ２'].map((name,i)=>({
  ...base,id:-1-i,name,face:[372,1086,1814][i]
 }))];
 // Hairline adjustments per preset and SVG ID: [width percent, vertical offset].
 const hairFits=[
  {},
  {hat9:[103,0],cat:[103,0]},
  {hat0:[100,27],hat2:[100,26],hat6:[98,12],hat9:[98,0],cat:[97,17],garland:[97,15],beret:[97,14],knit:[97,12]},
  {hat3:[107,0],hat5:[105,0],hat6:[108,0],hat7:[105,0],hat8:[104,0],hat9:[112,0],hat10:[105,0],hat11:[107,0],beret:[105,0],cat:[108,0],knit:[108,0]}
 ];
 let wearing=outfit(null),category=0,person=base;
 // Registration anchors in the original drawing. Face and hair accessories
 // follow the head, a bag follows the hand and a necklace follows the shirt.
 const anchors={body:[503,768],hat:[503,90],face:[503,393],top:[503,708],bottom:[503,856],shoe:[503,1440],hand:[807,984]};
 function transform(node,who,key,id){
  const hair=key==='hat'&&hairFits[presets.indexOf(who)]?.[id];
  const fit=who.fit?.[key]||(hair&&[0,hair[1],hair[0],100]);
  if(!fit)return node;
  const [x,y]=anchors[key],[dx,dy,w,h]=fit;
  node.setAttribute('transform','translate('+(x+dx)+' '+(y+dy)+') scale('+w/100+' '+h/100+') translate('+-x+' '+-y+')');
  return node;
 }
 function svg(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  return node;
 }
 function layer(slot,index,plain=false){
  const id=slot.items[index].id;
  return svg('use',{stroke:'#59321d','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round',href:'sticker-art/outfits.svg?v=349#'+id+(plain?'-plain':'')});
 }
 function doll(items,who=person,guide=false){
  const figure=svg('svg',{viewBox:'0 -155 1024 1725','aria-hidden':'true'});
  const picture=href=>svg('image',{href,width:1024,height:1536});
  if(presets.includes(who)&&who.face){
   // Clip at the neck. Each fixed face is centered on the bridge of the nose.
   const body=svg('svg',{y:573,width:1024,height:963,viewBox:'0 573 1024 963',overflow:'hidden'});
   body.append(picture(base.data));
   const head=svg('svg',{x:141,y:0,width:724,height:636,viewBox:(who.face-362)+' 0 724 724',preserveAspectRatio:'none',overflow:'hidden'});
   head.append(svg('image',{href:'sticker-art/dress-faces.webp',width:2172,height:724}));
   figure.append(body,head);
  }else figure.append(transform(picture(who.data),who,'body'));
  if(guide){
   const ghost=picture(base.data);ghost.setAttribute('opacity','.4');figure.append(ghost);
  }
  items.forEach((v,i)=>{
   if(v===null)return;
   const slot=clothes[i]||extras,item=slot.items[v],key=slot===extras?item.anchor:slot.key;
   // Let the chosen neck accessory take the place of the sewn-on bow or tie.
   const plain=slot.key==='top'&&items[neckPosition]!==null&&decoratedTops.has(item.id);
   figure.append(transform(layer(slot,v,plain),who,key,item.id));
  });
  return figure;
 }
 function preview(slot,index){
  if(slot.key==='set')return doll(outfit(index));
  const item=slot.items[index];
  const viewBox=item.box||(item.long?slot.longBox:slot.box);
  const image=svg('svg',{viewBox,'aria-hidden':'true'});
  image.append(layer(slot,index));
  return image;
 }
 function button(name,icon,action){
  const b=document.createElement('button');
  b.type='button';b.append(icon,document.createTextNode(name));
  b.addEventListener('click',action);return b;
 }
 function selectedSet(){
  const first=wearing[0];
  return first!==null&&first<outfits.length&&outfit(first).every((v,i)=>wearing[i]===v)?first:null;
 }
 function selected(index){
  if(!category)return selectedSet()===index;
  if(category!==extraTab)return wearing[category-1]===index;
  return wearing[clothes.length+extras.items[index].group]===index;
 }
 function refresh(){
  const labels=wearing.flatMap((v,i)=>v===null?[]:[(clothes[i]||extras).items[v].name]);
  stage.replaceChildren(doll(wearing));
  stage.setAttribute('aria-label',person.name+'、'+(labels.join('、')||'さいしょの ふく'));
  const start=pages[pageKey()]*pageSize;
  [...choices.children].forEach((b,n)=>{
   const i=start+n;
   b.setAttribute('aria-pressed',String(selected(shelf().items[i].index)));
  });
  undo.disabled=!history.length;reset.disabled=!labels.length;
 }
 function syncPages(previousSize=pageSize){
  const worn=wearing.slice(clothes.length);
  const positions=[selectedSet(),...wearing.slice(0,clothes.length),worn.find(v=>v!==null),
   ...groups.map((g,i)=>worn[i]===null?null:g.items.indexOf(extras.items[worn[i]]))];
  pages.forEach((page,i)=>{
   pages[i]=Math.floor((positions[i]??page*previousSize)/pageSize);
  });
 }
 function showOutfit(next,follow){
  wearing=next;
  const previous=pages[pageKey()];
  if(follow)syncPages();
  if(pages[pageKey()]!==previous)select(category);
  else refresh();
 }
 function change(next,follow=false){
  if(wearing.every((v,i)=>v===next[i]))return;
  history.push({wearing,follow});if(history.length>40)history.shift();
  showOutfit(next,follow);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   stage.firstElementChild.animate?.([{transform:'translateY(0)'},{transform:'translateY(-1%)'},{transform:'translateY(0)'}],{duration:230});
  }
 }
 function pick(index){
  if(!category)return change(outfit(index),true);
  const next=wearing.slice();
  let position=category-1;
  if(category===extraTab){
   position=clothes.length+extras.items[index].group;
   // The tablet retains its single accessory picker.
   if(!split()&&wearing[position]!==index)next.fill(null,clothes.length);
  }
  next[position]=wearing[position]===index?null:index;
  change(next);
 }
 function select(index){
  if(index===extraTab&&category!==extraTab){
   const worn=wearing.slice(clothes.length).filter(v=>v!==null);
   if(worn.length===1)group=extras.items[worn[0]].group;
  }
  category=index;
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  groupTabs.hidden=!split();
  [...groupTabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
  const list=shelf(),page=pages[pageKey()];
  choices.setAttribute('aria-label',list.title);
  const start=page*pageSize,total=Math.ceil(list.items.length/pageSize);
  $('dressPage').hidden=$('dressPrev').hidden=$('dressNext').hidden=total===1;
  $('dressPage').textContent=(page+1)+' / '+total;
  $('dressPrev').disabled=!start;$('dressNext').disabled=page+1===total;
  choices.replaceChildren(...list.items.slice(start,start+pageSize).map(item=>{
   return button(item.name,preview(slots[index],item.index),()=>pick(item.index));
  }));
  refresh();
 }
 $('dressPrev').onclick=()=>{pages[pageKey()]--;select(category);};
 $('dressNext').onclick=()=>{pages[pageKey()]++;select(category);};
 groups.forEach((g,i)=>groupTabs.append(button(g.title,preview(extras,g.items[0].index),()=>{
  group=i;select(extraTab);
 })));
 stage.setAttribute('role','img');
 slots.forEach((slot,i)=>tabs.append(button(slot.title,preview(slot,[2,1,0,0,1,1][i]),()=>select(i))));
 $('dressRandom').addEventListener('click',()=>{
  const roll=list=>Math.floor(Math.random()*list.items.length);
  const next=clothes.map(roll);
  if(tablet.matches){
   const item=extras.items[roll(extras)];
   next.push(...groups.map((_,i)=>i===item.group?item.index:null));
  }else next.push(...groups.map(g=>g.items[roll(g)].index));
  if(next.every((v,i)=>v===wearing[i]))next[0]=(next[0]+1)%clothes[0].items.length;
  change(next,true);
 });
 undo.addEventListener('click',()=>{
  const prior=history.pop();
  if(prior)showOutfit(prior.wearing,prior.follow);
 });
 reset.addEventListener('click',()=>change(outfit(null)));
 function characterIcon(){
  const icon=doll(outfit(null));icon.setAttribute('viewBox','110 -15 785 636');
  $('dressCharacter').replaceChildren(icon,document.createTextNode('キャラ'));
 }
 characterIcon();
 setupDressCharacters($,{base,presets,anchors,sets:outfits.map(o=>o.set),
  draw:(who,index,guide)=>doll(outfit(index),who,guide),
  current:()=>person,
  choose:who=>{person=who;characterIcon();select(category);}
 });
 function layout(){
  $('dressPlay').classList.toggle('dress-tablet',tablet.matches);
  const previousSize=pageSize;
  pageSize=tablet.matches?16:4;
  syncPages(previousSize);
  select(category);
 }
 tablet.addEventListener('change',layout);
 layout();
}
