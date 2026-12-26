(()=>{
'use strict';
const {W,H,palette,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP}=SandWorld;
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const wide=matchMedia('(min-width:700px) and (min-height:650px)');
const sound=BlockSound,controls=new Map(),images={},touches=new Map();
let current=0,world,pen=24,color=0,material=SAND,dir=0,paused=false,voice=true,effects=true;
let frame=0,previous=0,elapsed=0,dirty=true,open=wide.matches;
const materials=[
 [SAND,'すな','sand'],[SOIL,'つち','soil'],[SEED,'たね','seed'],[WOOD,'き','wood'],[ROCK,'いし','rock'],[ICE,'こおり',[13,9]],
 [WATER,'みず',[5,14]],[RAIN,'あまぐも','rain'],[STORM,'かみなりぐも','storm'],[FIRE,'ひ','fire'],[LAVA,'ようがん','lava'],
 [ROCKET,'はなび','rocket'],[CORN,'ポップコーン',[23,8]],[COPY,'コピーき','copy'],
 ['bomb','ばくだん','bomb'],['fan','せんぷうき','fan'],['hole','ブラックホール','hole'],['erase','けしごむ','erase']
];
const can=new Image();can.src='sand/can.webp';
const cooldown=new Map();
function cue(key){
 if(typeof key==='number'){sound.say([key]);return}
 const now=performance.now();
 if(!effects||now<(cooldown.get(key)||0))return;
 cooldown.set(key,now+(key==='pop'?110:key==='bloom'?600:320));
 if(key==='boom')sound.boom();
 else if(key==='bolt'||key==='fireworks')sound.burst(key==='bolt');
 else if(key==='pop')sound.pop();
 else if(key==='bloom')sound.bloom();
 else sound.drop();
}
function button(root,label,action){
 const b=document.createElement('button');
 b.type='button';b.setAttribute('aria-label',label);b.onclick=action;root.append(b);return b;
}
function setPalette(on){
 open=on;
 $('colors').hidden=material!==SAND||!open;
 $('palette').setAttribute('aria-expanded',!$('colors').hidden);
}
function select(t,say=true){
 material=t;
 for(const [key,b] of controls)b.setAttribute('aria-pressed',key===t);
 $('direction').hidden=t!=='fan';$('palette').hidden=t==='fan';
 setPalette(t===SAND&&wide.matches);
 if(say){sound.speak(controls.get(t).getAttribute('aria-label'));cue('choose')}
}
for(const [key,label,art] of materials){
 const b=button($('materials'),label,()=>select(key));
 controls.set(key,b);
 if(typeof key==='string')b.className='tool';
 const img=document.createElement(typeof art==='string'?'img':'span');
 img.className='art';
 if(typeof art==='string'){
  img.alt='';img.src=art==='bomb'?'word-art/bomb.webp':'sand/'+art+'.webp';images[key]=img;
  img.onload=()=>{dirty=true};
 }else{
  const [page,cell]=art;
  img.style.backgroundImage='url(word-art/words-'+String(page).padStart(2,'0')+'.webp?v=2)';
  img.style.backgroundPosition=(cell%4*100/3)+'% '+(Math.floor(cell/4)*100/3)+'%';
 }
 const name=document.createElement('span');name.textContent=label;b.append(img,name);
}
function layout(){
 if(wide.matches)$('controls').after($('colors'));else $('tray').append($('colors'));
 setPalette(wide.matches);
}
wide.addEventListener('change',layout);layout();
setupBrush($('sizes'),size=>{pen=size});
$('direction').onclick=()=>{dir=(dir+1)%4;$('direction').textContent=['→','↓','←','↑'][dir];sound.speak(['みぎ','した','ひだり','うえ'][dir])};
$('palette').onclick=()=>{
 const show=material!==SAND||!open;
 if(material!==SAND)select(SAND);
 setPalette(show);
};
const colors=['すな','あか','オレンジ','きいろ','きみどり','みどり','みずいろ','あお','むらさき','ピンク','しろ','くろ','にじいろ'];
colors.forEach((name,i)=>{
 const fill=palette[i]||'linear-gradient(125deg,#ff6489,#ffdc31,#69d782,#3eafff,#be71e7)';
 const b=button($('colors'),name,()=>{
  color=i===palette.length?-1:i;
  for(const c of $('colors').children){c.setAttribute('aria-pressed',c===b);c.textContent=c===b?'✓':''}
  $('palette').firstChild.style.background=fill;
  sound.speak(name);if(!wide.matches)setPalette(false);
 });
 b.style.background=fill;
 if(!i){b.setAttribute('aria-pressed',true);b.textContent='✓';$('palette').firstChild.style.background=fill}
});

// Rasterize the particles once at grid resolution, then overlay moving tools.
const raster=document.createElement('canvas');
raster.width=W;raster.height=H;
const pixels=raster.getContext('2d'),data=pixels.createImageData(W,H),rgba=new Uint32Array(data.data.buffer);
function pack(hex){
 const x=parseInt(hex.slice(1),16);
 return (255<<24)|((x&255)<<16)|(x&65280)|(x>>16);
}
const tones=palette.map(pack),sky=Array.from({length:H},(_,y)=>pack('#b7e6ff')+Math.floor(y*.32)+256*Math.floor(y*.14));
const shades=['#000000','#ebc285','#4dabfa','#ff9324','#93daf9','#8d8fa0','#9b6237','#bd7243','#6d3926','#ff4821','#ecf9ff','#66687b','#ff3c57','#ffbf18','#ff51bb','#418435','#ff6790','#fff5c2','#f7ffff','#7b777f'].map(pack);
const texture=Uint8Array.from({length:W*H},()=>Math.floor(Math.random()*19));
function render(c,w,id){
 const {grid:g,attr:v,heat,time}=w;
 for(let i=0;i<g.length;i++){
  const t=g[i],grain=texture[i],top=!g[i-W];
  let col=shades[t];
  switch(t){
   case 0:col=id===6?0xff52282b:sky[Math.floor(i/W)];break;
   case SAND:col=tones[v[i]]-0x010101*grain;break;
   case WATER:col=top?0xfffffadc:(i+Math.floor(time/3))%31<2?0xb5fab645:0xcaf69016;break;
   case ICE:col=top||((i%W+Math.floor(i/W))%17<2)?0xfffffdf4:0xffffe4a8;break;
   case ROCK:col=heat[i]>35?0xff5672cb:top?0xffc8c8c6:col-grain*0x10101;break;
   case SOIL:col-=grain*0x010101;break;
   case WOOD:col-=((i%W)%7===0?30:grain)*0x010101;break;
   case FIRE:col=v[i]>45?0xff2348fe:(i+time)%6<3?0xff29dfff:0xff1b85ff;break;
   case LAVA:col=top?0xff29c8ff:(grain+Math.floor(time/6))%9<3?0xff1771ff:0xff2027de;break;
   case STEM:if(v[i])col=0xff39bd72;break;
   case PETAL:col=tones[v[i]];break;
   case ROCKET:if(Math.floor(i/W)%5===0)col=0xffbeffff;break;
   case CORN:if(top)col=0xff74e5ff;break;
   case POP:if(v[i]===1)col=0xfffeffff;break;
   case COPY:if(v[i]&&grain%3===0)col=0xfffcafff;break;
  }
  rgba[i]=col;
 }
 pixels.putImageData(data,0,0);
 c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.imageSmoothingEnabled=false;
 c.fillStyle=id===6?'#2b2852':'#cfeeff';c.fillRect(0,0,W,H);c.drawImage(raster,0,0);
 c.imageSmoothingEnabled=true;
 function sprite(t,x,y,size){
  const img=images[t];
  if(img.naturalWidth)c.drawImage(img,x-size/2,y-size/2,size,size);
 }
 // Keep single seeds legible on the small phone canvas.
 if(id===4)for(const x of [116,129,142])if(g[140*W+x]===SEED)sprite(SEED,x,138,8);
 if(w===world&&!w.started){
  if(id===4){
   // A blue droplet marks the open mouth, not a source of simulated water.
   c.fillStyle='#268deb';c.beginPath();c.moveTo(54,15);c.bezierCurveTo(40,33,68,33,54,15);c.fill();
   c.lineWidth=1;c.strokeStyle='white';c.stroke();
  }else if(id===7||id===6)sprite(FIRE,id===7?90:26,id===7?115:106,13);
 }
 for(const o of w.clouds)sprite(o.t,o.x,o.y,23);
 for(const {x,y,t,life,on,dir} of w.tools){
  c.save();c.translate(x,y);
  if(!on)c.globalAlpha=.55;
  if(t==='bomb'){
   c.scale(.25,.25);drawBomb(c,images.bomb,0,0,53,Math.ceil(life/30));
  }else if(t==='hole'){
   if(on)c.rotate(time*.12);
   sprite(t,0,0,21);
  }else{
   c.rotate(dir*Math.PI/2);
   if(on){
    c.fillStyle='#ffffff';
    for(let k=-1;k<=1;k++)c.fillRect(10+(time*2+k*4+26)%26,k*4,7,1);
   }
   c.fillStyle='#137581';c.beginPath();c.moveTo(9,-3);c.lineTo(13,0);c.lineTo(9,3);c.fill();
   if(on)c.rotate(time*.32);
   sprite(t,0,0,19);
  }
  c.restore();
 }
 for(const e of w.effects){
  const {x,y,type,life,total,color}=e;
  if(type==='bolt'){
   c.strokeStyle='#ffd329';c.lineWidth=2;c.beginPath();c.moveTo(x,y);
   for(let b=y+6;b<color;b+=6)c.lineTo(x+Math.sin(b*7)*4,b);
   c.lineTo(x,color);c.stroke();continue;
  }
  if(type==='launch'){c.fillStyle='#fff5aa';c.fillRect(x,y,1,6);continue}
  const u=1-life/total,r=(type==='bloom'?10:25)*Math.sqrt(u);
  c.fillStyle=color;c.globalAlpha=1-u*u;
  for(let k=0;k<19;k++){
   const a=k*Math.PI*2/19;
   c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r+8*u*u),1.7,1.7);
  }
  c.globalAlpha=1;
 }
 c.restore();
}
function pause(value){
 paused=value;$('pause').setAttribute('aria-pressed',paused);
 $('pause').textContent=paused?'▶ うごかす':'Ⅱ とめる';
 if(paused)sound.stop();
 previous=elapsed=0;
}
function reset(id){
 sound.stop();touches.clear();cooldown.clear();pause(false);
 current=id;world=SandScenes.load(id,cue);dirty=true;
 $('scenes').querySelector('img').src=id===4?can.src:'word-art/sandbox.webp';
 $('scenes').querySelector('span').textContent=SandScenes.names[id];
 select(SandScenes.choices[id],false);
 for(const [k,b] of Array.from($('choices').children).entries())b.setAttribute('aria-current',k===id);
}
SandScenes.names.forEach((name,id)=>{
 const b=button($('choices'),name,()=>{$('picker').close();reset(id)});
 const preview=document.createElement('canvas');
 preview.width=W;preview.height=H;b.append(preview,name);
});
$('scenes').onclick=()=>{
 sound.stop();touches.clear();
 for(const [id,b] of Array.from($('choices').children).entries())render(b.firstChild.getContext('2d'),SandScenes.load(id),id);
 $('picker').showModal();
};
$('settings').onclick=()=>{touches.clear();sound.stop();$('audio').showModal()};
$('voice').onclick=()=>{
 voice=!voice;sound.setVoice(voice?'ja':'off');
 $('voice').textContent='よみあげ　'+(voice?'あり':'なし');$('voice').setAttribute('aria-pressed',voice);
 if(voice)sound.speak('よみあげ');
};
$('effects').onclick=()=>{
 effects=!effects;sound.effects(effects);
 $('effects').textContent='こうかおん　'+(effects?'あり':'なし');$('effects').setAttribute('aria-pressed',effects);
 if(effects)sound.drop();
};
$('reset').onclick=()=>reset(current);
$('empty').onclick=()=>reset(0);
$('pause').onclick=()=>pause(!paused);
function point(e){
 const r=field.getBoundingClientRect();
 return {x:Math.max(0,Math.min(W-1,Math.floor((e.clientX-r.left)*W/r.width))),
  y:Math.max(0,Math.min(H-1,Math.floor((e.clientY-r.top)*H/r.height)))};
}
function mark(p,x,y){
 if(p.t==='erase'){
  for(const list of [world.tools,world.clouds]){
   const o=world.near(list,x,y);
   if(o)list.splice(list.indexOf(o),1);
  }
  world.paint(x,y,p.r,0);
 }else if(p.t===RAIN||p.t===STORM)world.cloud(x,y,p.t);
 else world.paint(x,y,p.r,p.t,p.color);
 dirty=true;
}
field.onpointerdown=e=>{
 if(e.button!==0||touches.size>=10)return;
 field.setPointerCapture(e.pointerId);world.started=true;
 if(!wide.matches)setPalette(false);
 const {x,y}=point(e),t=material;
 const obj=world.near(world.tools,x,y),cloud=world.near(world.clouds,x,y);
 dirty=true;
 if(t!=='erase'){
  if(obj){touches.set(e.pointerId,{obj,x,y});return}
  if(cloud?.t===STORM){world.strike(cloud);return}
  if(typeof t==='string'){
   if(world.tools.length>=24)return;
   world.tools.push({x,y,t,dir,on:true,life:90});cue(t==='bomb'?3:'choose');return;
  }
 }
 const p={x,y,t,r:({10:1,16:2,24:4,36:7})[pen],color};
 touches.set(e.pointerId,p);mark(p,x,y);
};
field.onpointermove=e=>{
 const p=touches.get(e.pointerId);
 if(!p)return;
 const {x,y}=point(e);
 if(p.obj){
  if(p.drag||Math.hypot(x-p.x,y-p.y)>2){p.drag=true;Object.assign(p.obj,{x,y});dirty=true}
  return;
 }
 const n=Math.max(Math.abs(x-p.x),Math.abs(y-p.y));
 for(let k=1;k<=n;k++)mark(p,Math.round(p.x+(x-p.x)*k/n),Math.round(p.y+(y-p.y)*k/n));
 p.x=x;p.y=y;
};
field.onpointerup=e=>{
 const p=touches.get(e.pointerId);
 if(p?.obj&&!p.drag&&p.obj.t!=='bomb'){p.obj.on=!p.obj.on;dirty=true}
 touches.delete(e.pointerId);
};
field.onlostpointercapture=field.onpointercancel=e=>touches.delete(e.pointerId);
function loop(now){
 if(!paused&&!$('picker').open&&!$('audio').open){
  elapsed+=previous?Math.min(100,now-previous):0;
  while(elapsed>=1000/30){
   elapsed-=1000/30;
   for(const p of touches.values())if(!p.obj&&p.t!==RAIN&&p.t!==STORM)mark(p,p.x,p.y);
   world.tick();dirty=true;
  }
 }
 previous=now;
 if(dirty){render(ctx,world,current);dirty=false}
 frame=requestAnimationFrame(loop);
}
function suspend(){
 cancelAnimationFrame(frame);frame=previous=elapsed=0;touches.clear();sound.pause();
}
function resume(){if(!document.hidden&&!frame)frame=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',e=>{if(e.persisted)reset(0);resume()});
window.addEventListener('resize',()=>touches.clear());
for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,sound.unlock,true);
reset(0);resume();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
