(()=>{
'use strict';
const {W,H,palette,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,SALT,BRINE,COTTON,SNOW}=SandWorld;
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const wide=matchMedia('(min-width:700px) and (min-height:650px)');
const sound=BlockSound,controls=new Map(),images={},touches=new Map();
let current=0,world,pen=24,color=0,material=SAND,dir=0,paused=false,voice=true,effects=true;
let frame=0,previous=0,elapsed=0,dirty=true,page=0,tipTimer,initial=true;
const materials=[
 [SAND,'すな','sand'],[SOIL,'つち','soil'],[SEED,'たね','seed'],[WOOD,'き','wood'],[ROCK,'いし','rock'],[ICE,'こおり',[13,9]],
 [WATER,'みず',[5,14]],[RAIN,'あまぐも','rain'],[STORM,'かみなりぐも','storm'],[FIRE,'ひ','fire'],[LAVA,'ようがん','lava'],
 [ROCKET,'はなび','rocket'],[CORN,'ポップコーン',[23,8]],[COPY,'コピーき','copy'],
 [SALT,'しお','salt'],[COTTON,'わた','cotton'],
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
 else if(key==='bolt')sound.burst(true);
 else if(key==='fireworks')sound.effect('cannon',.55);
 else if(key==='pop')sound.pop();
 else if(key==='bloom')sound.bloom();
 else sound.drop();
}
function button(root,label,action){
 const b=document.createElement('button');
 b.type='button';b.setAttribute('aria-label',label);b.onclick=action;root.append(b);return b;
}
function layout(){
 const paging=!wide.matches;
 $('page').hidden=!paging;
 $('page').textContent=(page+1)+'/2 ▶';
 for(const [i,b] of Array.from(controls.values()).entries())b.hidden=paging&&Math.floor(i/10)!==page;
}
function tip(text){
 clearTimeout(tipTimer);$('tip').textContent=text;$('tip').style.opacity=1;
 tipTimer=setTimeout(()=>$('tip').style.opacity=0,4200);
}
function select(t,say=true){
 material=t;
 for(const [key,b] of controls)b.setAttribute('aria-pressed',key===t);
 $('direction').hidden=t!=='fan';
 $('colors').classList.toggle('inactive',t!==SAND);
 for(const b of $('colors').children)b.disabled=t!==SAND;
 page=Math.floor(materials.findIndex(m=>m[0]===t)/10);layout();
 if(say&&t==='fan')tip('かぜの やじるしで むきを かえよう');
 if(say&&t===STORM)tip('くもで とまるよ　いなずまで かみなり');
 if(say&&t==='bomb')tip('おさえていると そのばで ドカン');
 if(say){sound.speak(controls.get(t).getAttribute('aria-label'));cue('choose')}
}
for(const [key,label,art] of materials){
 const b=button($('materials'),label,()=>select(key));
 controls.set(key,b);
 if(typeof key==='string')b.className='tool';
 if(label.length>=6)b.classList.add('long');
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
wide.addEventListener('change',layout);
$('page').onclick=()=>{page=1-page;layout()};
setupBrush($('sizes'),size=>{pen=size});
$('direction').onclick=()=>{dir=(dir+1)%4;$('direction').textContent='かぜ '+['→','↓','←','↑'][dir];sound.speak(['みぎ','した','ひだり','うえ'][dir])};
const colors=['すな','あか','オレンジ','きいろ','きみどり','みどり','みずいろ','あお','むらさき','ピンク','しろ','くろ','にじいろ'];
colors.forEach((name,i)=>{
 const fill=palette[i]||'linear-gradient(125deg,#ff6489,#ffdc31,#69d782,#3eafff,#be71e7)';
 const b=button($('colors'),name,()=>{
  color=i===palette.length?-1:i;
  for(const c of $('colors').children){c.setAttribute('aria-pressed',c===b);c.textContent=c===b?'✓':''}

  sound.speak(name);
 });
 b.style.background=fill;
 if(!i){b.setAttribute('aria-pressed',true);b.textContent='✓'}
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
const texture=Uint8Array.from({length:W*H},(_,i)=>((i*2654435761)>>>24)%19);
function render(c,w,id){
 const {grid:g,attr:v,time}=w;
 for(let i=0;i<g.length;i++){
  const t=g[i],grain=texture[i],top=!g[i-W];
  let col=shades[t];
  switch(t){
   case 0:col=id===6?0xff52282b:sky[Math.floor(i/W)];break;
   case SAND:col=tones[v[i]]-0x010101*grain;break;
   case SALT:col=0xffffffff;break;
   case BRINE:col=top?0xffecd643:0xffd6bd12;break;
   case COTTON:col=v[i]?0xffeacba4:0xfff3fdff;break;
   case SNOW:col=0xfffffcf7;break;
   case WATER:col=top?(g[i+W]===WATER?0xfffffadc:0xffed7514):(i+Math.floor(time/3))%31<2?0xb5fab645:0xcaf69016;break;
   case ICE:col=top||((i%W+Math.floor(i/W))%17<2)?0xfffffdf4:0xffffe4a8;break;
   case ROCK:col=top?0xffc8c8c6:col-grain*0x10101;break;
   case SOIL:col-=grain*0x010101;break;
   case WOOD:col-=((i%W)%7===0?30:grain)*0x010101;break;
   case FIRE:col=v[i]>45?0xff2348fe:(i+time)%6<3?0xff29dfff:0xff1b85ff;break;
   case LAVA:col=top?0xff29c8ff:(grain+Math.floor(time/6))%9<3?0xff1771ff:0xff2027de;break;
   case STEM:if(v[i])col=0xff39bd72;break;
   case PETAL:col=tones[v[i]];break;
   case ROCKET:if(Math.floor(i/W)%5===0)col=0xffbeffff;break;
   case CORN:if(top)col=0xff74e5ff;break;
   case POP:if(v[i]%4===1)col=0xfffeffff;break;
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
 if(w===world){
  if(id===5&&!w.started){
   c.strokeStyle='#fff';c.lineWidth=1.2;c.beginPath();c.arc(90,72,5+Math.sin(time*.14),0,Math.PI*2);c.stroke();
  }
  if(id===8){
   c.font='bold 5.2px sans-serif';c.textAlign='center';c.fillStyle='#513321';
   c.fillText('きのおうち',45,55);c.fillText('いしのおうち',135,55);
  }
  if(!w.started||w.hintUntil>performance.now()){
   c.save();
   c.globalAlpha=(w.started?Math.min(1,(w.hintUntil-performance.now())/350):1)*(.87+.12*Math.sin(time*.14));
   function badge(t,x,y,r=6){
    const cy=y-r-4+Math.sin(time*.14);
    c.fillStyle='white';c.beginPath();c.arc(x,cy,r,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(x-2,cy+r-1);c.lineTo(x,cy+r+3);c.lineTo(x+2,cy+r-1);c.fill();
    if(t===WATER){c.fillStyle='#268deb';c.beginPath();c.moveTo(x,cy-5);c.bezierCurveTo(x-9,cy+7,x+9,cy+7,x,cy-5);c.fill()}
    else sprite(t,x,cy,r*1.55);
   }
   if(id===4){badge(WATER,54,29,8);for(const x of [116,129,142])badge(SEED,x,140,5)}
   if(id===6||id===7)badge(FIRE,id===7?90:26,id===7?121:120);
   c.restore();
  }
 }
 for(const o of w.clouds){
  sprite(o.t,o.x,o.y,23);
  if(o.fixed){c.fillStyle='#574e6c';for(const k of [-2,1])c.fillRect(o.x+k,o.y-2,1.3,4)}
  if(o.t===STORM){
   c.fillStyle='#fff5b7';c.beginPath();c.arc(o.x,o.y+10,5,0,2*Math.PI);c.fill();
   c.fillStyle='#b96407';c.font='bold 8px sans-serif';c.textAlign='center';c.fillText('ϟ',o.x,o.y+12.8);
  }
 }
 for(const {x,y,t,life,on,dir} of w.tools){
  c.save();c.translate(x,y);
  if(!on)c.globalAlpha=.55;
  if(t==='bomb'){
   c.scale(.25,.25);drawBomb(c,images.bomb,0,0,53,Math.ceil(life/30));
  }else if(t==='hole'){
   if(on)c.rotate(time*.11);
   c.fillStyle='#26193e';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();
   for(let k=0;k<2;k++){
    c.rotate(Math.PI);c.lineCap='round';
    for(let r=0;r<3;r++){
     c.strokeStyle=['#63289b','#9e54e5','#dcafff'][r];c.lineWidth=1.7-r*.28;
     c.beginPath();c.moveTo(-4,-2-r);c.bezierCurveTo(3,-12-r,12,-4,10,3+r);c.stroke();
    }
   }
  }else{
   sprite(t,0,0,19);
   c.rotate(dir*Math.PI/2);
   if(on){
    c.fillStyle='#ffffff';
    for(let k=-1;k<=1;k++)c.fillRect(14+(time*2+k*4+26)%23,k*4,5,.8);
   }
   c.fillStyle='#096477';c.beginPath();c.moveTo(8,-3.5);c.lineTo(14,0);c.lineTo(8,3.5);c.fill();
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
  if(type==='shell'){
   const u=1-life/total;
   for(let ring=0;ring<3;ring++){
    const v=Math.max(0,(u-ring*.045)/(1-ring*.045)),n=[46,28,14][ring];
    if(!v)continue;
    const radius=(e.kind===2?[24,13,7]:e.kind===1?[22,17,9]:[23,15,6])[ring]*(1-(1-v)**3);
    for(let k=0;k<n;k++){
     const a=(k+ring*.41)*Math.PI*2/n,fall=(e.kind===3?22:7)*v*v;
     const r=radius*(1+(e.kind===1?.23:e.kind===2?.015:.065)*Math.sin(k*93)),dx=Math.cos(a)*r,dy=Math.sin(a)*r;
     c.fillStyle=ring===2?'#fffad2':ring===1||v>.72?e.inner:color;
     for(let j=e.kind===1?0:e.kind===3?6:3;j>=0;j--){
      const q=1-j*(e.kind===0?.11:.045)*(1-v);
      c.globalAlpha=Math.min(1,(1-v)*2.1)*(1-j*.13)*(.92+.08*Math.sin(time*.35+k));
      c.fillRect(Math.round(x+dx*q),Math.round(y+dy*q+fall*(1-j*.11)),j?1:1.65,j?1:1.65);
     }
    }
   }
   c.globalAlpha=1;continue;
  }
  if(type==='launch'){if(e.delay)continue;c.fillStyle='#fff5aa';c.fillRect(x,y,1,6);continue}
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
 if(paused){clearTouches();sound.stop()}
 previous=elapsed=0;
}
function reset(id){
 sound.stop();clearTouches();cooldown.clear();pause(false);
 initial=false;tip(SandScenes.tips[id]);current=id;world=SandScenes.load(id,cue);dirty=true;
 $('scenes').querySelector('img').src=id===4?can.src:'word-art/sandbox.webp';
 $('scenes').querySelector('span').textContent=SandScenes.names[id];
 select(SandScenes.choices[id],false);
 for(const [k,b] of Array.from($('choices').children).entries())b.setAttribute('aria-current',k===id);
}
const previews=[];
SandScenes.names.forEach((name,id)=>{
 const b=button($('choices'),name,()=>{$('picker').close();reset(id)});
 const preview=document.createElement('canvas');
 preview.width=W*2;preview.height=H*2;b.append(preview,name);
 previews.push(()=>render(preview.getContext('2d'),SandScenes.load(id),id));
});
// Draw once from isolated starting worlds after decoding, never from live gameplay.
function picker(){
 sound.stop();clearTouches();$('picker').classList.toggle('initial',initial);
 $('closePicker').hidden=initial;
 if(!$('picker').open)$('picker').showModal();
}
$('picker').oncancel=e=>{if(initial){e.preventDefault();location.assign('./')}};
$('scenes').onclick=picker;
$('settings').onclick=()=>{clearTouches();sound.stop();$('audio').showModal()};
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
 }else if(p.t===RAIN||p.t===STORM){
  const n=world.clouds.length;world.cloud(x,y,p.t);
  if(world.clouds.length>n)sound.effect(p.t===RAIN?'rain':'storm',.48);
 }
 else world.paint(x,y,p.r,p.t,p.color);
 dirty=true;
}
field.onpointerdown=e=>{
 if(e.button!==0||touches.size>=10)return;
 field.setPointerCapture(e.pointerId);
 if(!world.started){world.started=true;world.hintUntil=performance.now()+350}
 if($('tip').textContent===SandScenes.tips[current])$('tip').style.opacity=0;

 const {x,y}=point(e),t=material;
 const obj=world.near(world.tools,x,y),cloud=world.near(world.clouds,x,y);
 dirty=true;
 if(t!=='erase'){
  const storm=world.clouds.find(c=>c.t===STORM&&Math.hypot(x-c.x,y-c.y-10)<6);
  if(storm){world.strike(storm);return}
  if(obj){if(obj.t==='bomb')obj.held=true;touches.set(e.pointerId,{obj,x,y});return}
  if(cloud){cloud.fixed=!cloud.fixed;return}
  if(typeof t==='string'){
   if(world.tools.length>=24)return;
   const tool={x,y,t,dir,on:true,life:90,held:t==='bomb'};world.tools.push(tool);
   if(t==='bomb'){touches.set(e.pointerId,{obj:tool,x,y});sound.effect('place');cue(3)}
   if(t==='fan'){sound.effect('wind',.5);tip('おすたびに かぜの むきが かわるよ')}
   return;
  }
 }
 const p={x,y,t,r:({10:1,16:2,24:4,36:7})[pen],color};
 touches.set(e.pointerId,p);mark(p,x,y);if(t===COPY)sound.effect('place');syncSounds();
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
function release(id){
 const stroke=touches.get(id);
 if(current===5&&stroke?.t==='erase'&&!world.opened&&!world.grid[72*W+90]){
  world.opened=true;select('fan',false);tip('せんぷうきを おして かぜを おくろう');
 }
 const obj=touches.get(id)?.obj;if(obj)obj.held=false;
 touches.delete(id);syncSounds();
}
function clearTouches(){for(const p of touches.values())if(p.obj)p.obj.held=false;touches.clear();sound.effect('grain',0,false)}
function syncSounds(){
 const active=effects&&!paused&&!document.hidden&&!$('picker').open&&!$('audio').open;
 sound.effect('grain',.36,active&&Array.from(touches.values()).some(p=>typeof p.t==='number'&&![RAIN,STORM,COPY].includes(p.t)));
 sound.effect('rumble',.43,active&&world.tools.some(o=>o.t==='hole'&&o.on),.72);
 sound.effect('crackle',.37,active&&world.grid.includes(FIRE));
}
field.onpointerup=e=>{
 const p=touches.get(e.pointerId);
 if(p?.obj&&!p.drag&&p.obj.t!=='bomb'){
  const o=p.obj;
  if(o.t==='fan'&&o.on&&o.dir<3)o.dir++;
  else{if(o.t==='fan'&&!o.on&&o.cycled)o.dir=0;o.on=!o.on;o.cycled=true}
  dirty=true;
 }
 release(e.pointerId);
};
field.onlostpointercapture=field.onpointercancel=e=>release(e.pointerId);
function loop(now){
 if(!paused&&!$('picker').open&&!$('audio').open){
  elapsed+=previous?Math.min(100,now-previous):0;
  while(elapsed>=1000/30){
   elapsed-=1000/30;
   for(const p of touches.values())if(!p.obj&&p.t!==RAIN&&p.t!==STORM)mark(p,p.x,p.y);
   world.tick();if(world.time%4===0)syncSounds();dirty=true;
  }
 }
 previous=now;
 if(world.hintUntil){dirty=true;if(world.hintUntil<=now)world.hintUntil=0}
 if(dirty){render(ctx,world,current);dirty=false}
 frame=requestAnimationFrame(loop);
}
function suspend(){
 cancelAnimationFrame(frame);frame=previous=elapsed=0;clearTouches();sound.pause();
}
function resume(){if(!document.hidden&&!frame)frame=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('pagehide',suspend);
window.addEventListener('pageshow',e=>{if(e.persisted){initial=true;picker()}resume()});
window.addEventListener('resize',()=>clearTouches());
for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,sound.unlock,true);
function resize(){
 const r=field.getBoundingClientRect(),scale=Math.max(1,Math.min(12,Math.ceil(r.width*devicePixelRatio/W)));
 field.width=W*scale;field.height=H*scale;dirty=true;
}
new ResizeObserver(resize).observe(field);
world=SandScenes.load(0,cue);select(SAND,false);resize();
picker();resume();
Promise.all(Object.values(images).map(img=>img.decode().catch(()=>{}))).then(()=>{for(const draw of previews)draw();dirty=true});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
