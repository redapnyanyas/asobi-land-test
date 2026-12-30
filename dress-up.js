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
   hatBox:'208 -155 590 320',extraBox:'350 550 305 218',anchor:'top'},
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
 }
 const tabs=$('dressTabs'),choices=$('dressChoices'),stage=$('dressStage');
 const undo=$('dressUndo'),reset=$('dressReset'),history=[];
 const parts=slots.slice(1);
 const outfit=index=>parts.map(()=>index);
 const tablet=matchMedia('(min-width:600px) and (min-height:600px)');
 const pages=slots.map(()=>0);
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
 function layer(slot,index){
  return svg('use',{stroke:'#59321d','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round',href:'sticker-art/outfits.svg?v=347#'+slot.items[index].id});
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
   const slot=parts[i],item=slot.items[v],key=slot.key==='extra'?item.anchor:slot.key;
   figure.append(transform(layer(slot,v),who,key,item.id));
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
 function selectedIndex(index){
  if(index)return wearing[index-1];
  const first=wearing[0];
  return first!==null&&first<outfits.length&&wearing.every(v=>v===first)?first:null;
 }
 function refresh(){
  const labels=wearing.flatMap((v,i)=>v===null?[]:[parts[i].items[v].name]);
  stage.replaceChildren(doll(wearing));
  stage.setAttribute('aria-label',person.name+'、'+(labels.join('、')||'さいしょの ふく'));
  const selected=selectedIndex(category);
  [...choices.children].forEach((b,n)=>{
   const i=n+pages[category]*pageSize;
   b.setAttribute('aria-pressed',String(selected===i));
  });
  undo.disabled=!history.length;reset.disabled=!labels.length;
 }
 // Keep ordinary browsing on its current page. A shuffle reveals the new pieces.
 function syncPages(previousSize=pageSize){
  pages.forEach((page,i)=>{
   pages[i]=Math.floor((selectedIndex(i)??page*previousSize)/pageSize);
  });
 }
 function showOutfit(next,follow){
  wearing=next;
  const previous=pages[category];
  if(follow)syncPages();
  if(pages[category]!==previous)select(category);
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
 function select(index){
  category=index;
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  const slot=slots[index];
  choices.setAttribute('aria-label',slot.title);
  const start=pages[index]*pageSize,total=Math.ceil(slot.items.length/pageSize);
  $('dressPage').hidden=$('dressPrev').hidden=$('dressNext').hidden=total===1;
  $('dressPage').textContent=(pages[index]+1)+' / '+total;
  $('dressPrev').disabled=!start;$('dressNext').disabled=pages[index]+1===total;
  choices.replaceChildren(...slot.items.slice(start,start+pageSize).map(({name},n)=>{
   const i=start+n;
   return button(name,preview(slot,i),()=>{
    if(!index)return change(outfit(i));
    const next=wearing.slice();
    next[index-1]=next[index-1]===i?null:i;
    change(next);
   });
  }));
  refresh();
 }
 $('dressPrev').onclick=()=>{pages[category]--;select(category);};
 $('dressNext').onclick=()=>{pages[category]++;select(category);};
 stage.setAttribute('role','img');
 slots.forEach((slot,i)=>tabs.append(button(slot.title,preview(slot,[2,1,0,0,1,1][i]),()=>select(i))));
 $('dressRandom').addEventListener('click',()=>{
  const next=parts.map(slot=>Math.floor(Math.random()*slot.items.length));
  if(next.every((v,i)=>v===wearing[i]))next[0]=(next[0]+1)%parts[0].items.length;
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
