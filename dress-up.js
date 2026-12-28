'use strict';
// Each column is a complete outfit. All layers share the original 1024×1536
// registration, so the chooser and the stage use the exact same artwork.
function setupDressUp($){
 const slots=[
  {key:'set',title:'セット',names:['いちご','おでかけ','おひめさま','たんけん','しょうぼうし','けいさつかん','おいしゃさん']},
  {key:'hat',title:'ぼうし',boxes:['255 -84 480 290','60 -130 900 480','208 -165 590 310','145 -90 716 420','90 -120 830 450','85 -120 840 435','140 -130 725 420'],names:['りぼん','むぎわらぼうし','おうかん','きゃっぷ','へるめっと','せいぼう','がくたいきょう']},
  {key:'top',title:'うえ',box:'184 550 642 370',names:['いちごの しゃつ','せーらーふく','どれすの うえ','ほしの しゃつ','ぼうかふく','せいふく','はくい']},
  {key:'bottom',title:'した',box:'190 830 626 414',names:['みずたま','あおい ずぼん','どれすの した','みどりの ずぼん','ぼうかずぼん','こんいろの ずぼん','はくいの すそ']},
  {key:'shoe',title:'くつ',box:'252 1315 502 246',names:['あかい くつ','あおい くつ','りぼんの くつ','すにーかー','ながぐつ','くろい くつ','しろい くつ']},
  {key:'extra',title:'かざり',names:['はなの ぴん','めがね','ねっくれす','かばん','しょうかき','むせんき','ちょうしんき'],
   boxes:['148 180 185 185','224 270 560 240','350 550 305 218','608 950 351 300','638 915 286 362','695 864 200 365','330 556 365 350']}
 ];
 const tabs=$('dressTabs'),choices=$('dressChoices'),stage=$('dressStage');
 const undo=$('dressUndo'),reset=$('dressReset'),history=[];
 const parts=slots.slice(1);
 const outfit=index=>parts.map(()=>index);
 const pageSize=4,pages=slots.map(()=>0);
 const base={id:0,name:'おんなのこ１',data:'sticker-art/dress-base.webp'};
 const presets=[base,...['おとこのこ１','おんなのこ２','おとこのこ２'].map((name,i)=>({
  ...base,id:-1-i,name,face:[372,1086,1814][i]
 }))];
 let wearing=outfit(null),category=0,person=base;
 // Registration anchors in the original drawing. Face and hair accessories
 // follow the head, a bag follows the hand and a necklace follows the shirt.
 const anchors={body:[503,768],hat:[503,90],face:[503,393],top:[503,708],bottom:[503,856],shoe:[503,1440],hand:[807,984]};
 const accessory=['hat','face','top','hand','hand','hand','top'];
 function transform(node,who,key){
  if(!who.fit)return node;
  const [x,y]=anchors[key],[dx,dy,w,h]=who.fit[key];
  node.setAttribute('transform','translate('+(x+dx)+' '+(y+dy)+') scale('+w/100+' '+h/100+') translate('+-x+' '+-y+')');
  return node;
 }
 function svg(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  return node;
 }
 function layer(slot,index){
  return svg('use',{stroke:'#59321d','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round',href:'sticker-art/outfits.svg?v=340#'+slot.key+index});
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
   const slot=parts[i],key=slot.key==='extra'?accessory[v]:slot.key;
   figure.append(transform(layer(slot,v),who,key));
  });
  return figure;
 }
 function preview(slot,index){
  if(slot.key==='set')return doll(outfit(index));
  const long=index>=4&&{top:'140 554 726 420',bottom:'267 795 470 645',shoe:'244 1200 520 360'}[slot.key];
  const image=svg('svg',{viewBox:long||slot.box||slot.boxes[index],'aria-hidden':'true'});
  image.append(layer(slot,index));
  return image;
 }
 function button(name,icon,action){
  const b=document.createElement('button');
  b.type='button';b.append(icon,document.createTextNode(name));
  b.addEventListener('click',action);return b;
 }
 function refresh(){
  const labels=wearing.flatMap((v,i)=>v===null?[]:[parts[i].names[v]]);
  stage.replaceChildren(doll(wearing));
  stage.setAttribute('aria-label',person.name+'、'+(labels.join('、')||'さいしょの ふく'));
  [...choices.children].forEach((b,n)=>{
   const i=n+pages[category]*pageSize;
   const selected=category?wearing[category-1]===i:wearing.every(v=>v===i);
   b.setAttribute('aria-pressed',String(selected));
  });
  undo.disabled=!history.length;reset.disabled=!labels.length;
 }
 function change(next){
  if(wearing.every((v,i)=>v===next[i]))return;
  history.push(wearing);if(history.length>40)history.shift();
  wearing=next;refresh();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   stage.firstElementChild.animate?.([{transform:'translateY(0)'},{transform:'translateY(-1%)'},{transform:'translateY(0)'}],{duration:230});
  }
 }
 function select(index){
  category=index;
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  const slot=slots[index];
  choices.setAttribute('aria-label',slot.title);
  const start=pages[index]*pageSize,total=Math.ceil(slot.names.length/pageSize);
  $('dressPage').textContent=(pages[index]+1)+' / '+total;
  $('dressPrev').disabled=!start;$('dressNext').disabled=pages[index]+1===total;
  choices.replaceChildren(...slot.names.slice(start,start+pageSize).map((name,n)=>{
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
 undo.addEventListener('click',()=>{if(history.length){wearing=history.pop();refresh();}});
 reset.addEventListener('click',()=>change(outfit(null)));
 function characterIcon(){
  const icon=doll(outfit(null));icon.setAttribute('viewBox','110 -15 785 636');
  $('dressCharacter').replaceChildren(icon,document.createTextNode('キャラ'));
 }
 characterIcon();
 setupDressCharacters($,{base,presets,anchors,sets:slots[0].names,
  draw:(who,index,guide)=>doll(outfit(index),who,guide),
  current:()=>person,
  choose:who=>{person=who;characterIcon();select(category);}
 });
 select(0);
}
