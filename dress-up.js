'use strict';
// Each column is a complete outfit. All layers share the original 1024×1536
// registration, so the chooser and the stage use the exact same artwork.
function setupDressUp($){
 const slots=[
  {key:'set',title:'セット',names:['いちご','おでかけ','おひめさま','たんけん']},
  {key:'hat',title:'ぼうし',boxes:['255 -84 480 290','60 -130 900 480','208 -165 590 310','145 -90 716 420'],names:['りぼん','むぎわらぼうし','おうかん','きゃっぷ']},
  {key:'top',title:'うえ',box:'184 550 642 370',names:['いちごの しゃつ','せーらーふく','どれすの うえ','ほしの しゃつ']},
  {key:'bottom',title:'した',box:'190 830 626 414',names:['みずたま','あおい ずぼん','どれすの した','みどりの ずぼん']},
  {key:'shoe',title:'くつ',box:'252 1315 502 246',names:['あかい くつ','あおい くつ','りぼんの くつ','すにーかー']},
  {key:'extra',title:'かざり',names:['はなの ぴん','めがね','ねっくれす','かばん'],
   boxes:['148 180 185 185','224 270 560 240','350 550 305 218','608 950 351 300']}
 ];
 const tabs=$('dressTabs'),choices=$('dressChoices'),stage=$('dressStage');
 const undo=$('dressUndo'),reset=$('dressReset'),history=[];
 const parts=slots.slice(1);
 const outfit=index=>parts.map(()=>index);
 let wearing=outfit(null),category=0;
 function svg(tag,attrs){
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
  return node;
 }
 function layer(slot,index){
  return svg('use',{stroke:'#59321d','stroke-width':11,'stroke-linejoin':'round','stroke-linecap':'round',href:'sticker-art/outfits.svg#'+slot.key+index});
 }
 function doll(items){
  const figure=svg('svg',{viewBox:'0 -155 1024 1725','aria-hidden':'true'});
  figure.append(svg('image',{href:'sticker-art/dress-base.webp',width:1024,height:1536}));
  items.forEach((v,i)=>{if(v!==null)figure.append(layer(parts[i],v));});
  return figure;
 }
 function preview(slot,index){
  if(slot.key==='set')return doll(outfit(index));
  const image=svg('svg',{viewBox:slot.box||slot.boxes[index],'aria-hidden':'true'});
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
  stage.setAttribute('aria-label',labels.join('、')||'さいしょの ふく');
  [...choices.children].forEach((b,i)=>{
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
  choices.replaceChildren(...slot.names.map((name,i)=>button(name,preview(slot,i),()=>{
   if(!index)return change(outfit(i));
   const next=wearing.slice();
   next[index-1]=next[index-1]===i?null:i;
   change(next);
  })));
  refresh();
 }
 stage.setAttribute('role','img');
 slots.forEach((slot,i)=>tabs.append(button(slot.title,preview(slot,[2,1,0,0,1,1][i]),()=>select(i))));
 undo.addEventListener('click',()=>{if(history.length){wearing=history.pop();refresh();}});
 reset.addEventListener('click',()=>change(outfit(null)));
 select(0);
}
