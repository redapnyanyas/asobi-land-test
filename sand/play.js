(()=>{
'use strict';
const {W,H,palette,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,SALT,BRINE,COTTON,SNOW,GRAVEL}=SandWorld;
const $=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d');
const wide=matchMedia('(min-width:700px) and (min-height:650px)');
const sound=BlockSound,controls=new Map(),images={},touches=new Map();
let english=false;
const tr=(ja,en)=>english?en:ja;
let current=0,world,pen=16,color=0,material=SAND,dir=0,paused=false,voice=true,effects=true;
let frame=0,previous=0,elapsed=0,dirty=true,page=0,tipTimer,initial=true;
const materials=[
 [SAND,'すな','sand'],[SOIL,'つち','soil'],[SEED,'たね','seed'],[WOOD,'き','wood'],[ROCK,'いし','rock'],[ICE,'こおり',[13,9]],
 [WATER,'みず',[5,14]],[RAIN,'あまぐも','rain'],[STORM,'かみなりぐも','storm'],[FIRE,'ひ','fire'],[LAVA,'ようがん','lava'],
 [ROCKET,'はなび','rocket'],[CORN,'ポップコーン',[23,8]],[COPY,'コピーき','copy'],
 [SALT,'しお','salt'],[COTTON,'わた','cotton'],
 ['bomb','ばくだん','bomb'],['fan','せんぷうき','fan'],['hole','ブラックホール','hole'],['erase','けしごむ','erase']
];

const englishTools=['Sand','Soil','Seed','Wood','Rock','Ice','Water','Rain cloud','Storm cloud','Fire','Lava','Fireworks','Popcorn','Copier','Salt','Cotton','Bomb','Fan','Black hole','Eraser'];
const englishColors=['Sand','Red','Orange','Yellow','Lime','Green','Sky blue','Blue','Purple','Pink','White','Black','Rainbow'];
const scenesEN={
 free:['Free play','Pick a tool and draw!'],house:['House fire','Pour water on the roof.'],
 volcano:['Volcano','Tap the magma chamber.'],ice:['Iceberg','Put lava on the ice.'],
 flowers:['Grow flowers','Pour water into the watering can.'],rainbow:['Rainbow sand','Erase the rock in the middle.'],
 fireworks:['Fireworks','Light the fireworks.'],popcorn:['Popcorn','Light the pink copier.'],
 factory:['Flower factory','Erase the salt gate or tap the water.'],
 stone:['Make rocks','Blast the pile of gravel!'],
 maze:['Wind maze','Tap the top right fan!'],
 thunder:['Thunder','Hold a cloud for lightning.']
};
const sceneName=map=>tr(map.name,scenesEN[map.key][0]);
const sceneTip=map=>tr(map.tip,scenesEN[map.key][1]);
const cooldown=new Map();
function cue(key){
 if(typeof key==='number'){sound.say([key]);return}
 const now=performance.now();
 if(!effects||now<(cooldown.get(key)||0))return;
 cooldown.set(key,now+(key==='pop'?110:key==='bloom'?600:320));
 if(key==='boom')sound.boom();
 else if(key==='hiss')sound.hiss();
 else if(key==='bolt')sound.burst(true);
 else if(key==='storm')sound.effect('storm',.4);
 else if(key==='fireworks')sound.effect('cannon',.55);
 else if(key==='pop')sound.effect('popcorn',.6);
 else if(key==='bloom')sound.bloom();
 else sound.drop();
}
function button(root,label,action){
 const b=document.createElement('button');
 b.type='button';b.setAttribute('aria-label',label);b.onclick=action;root.append(b);return b;
}
const roomy=matchMedia('(orientation:portrait) and (min-height:735px) and (max-width:699px)');
let phoneRows=2;
const capacity=()=>wide.matches?20:phoneRows*5;
function fitPalette(){
 const main=document.querySelector('main'),css=getComputedStyle(main);
 const space=main.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom)
  -$('tray').clientWidth*5/6-$('controls').offsetHeight-$('colors').offsetHeight-21;
 phoneRows=roomy.matches?(space>=260?4:3):2;
 $('materials').style.setProperty('--rows',phoneRows);
 $('materials').style.setProperty('--palette-height',Math.max(168,Math.min(phoneRows*86,Math.floor(space)))+'px');
 page=Math.floor(Math.max(0,materials.findIndex(m=>m[0]===material))/capacity());layout();
}
function layout(){
 const paging=capacity()<20;
 $('page').hidden=!paging;
 $('page').textContent=(page+1)+'/2 ▶';
 for(const [i,b] of Array.from(controls.values()).entries())b.hidden=paging&&Math.floor(i/capacity())!==page;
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
 if(t!==null)page=Math.floor(materials.findIndex(m=>m[0]===t)/capacity());
 layout();field.classList.toggle('grabbing',t===null);
 if(t===null){tip(tr('つかんで うごかそう','Grab and move!'));sound.speak(tr('つかむ','Grab'));return}
 if(say&&t==='fan')tip(tr('かぜの やじるしで むきを かえよう','Tap the arrow to turn the fan.'));
 if(say&&t===STORM)tip(tr('くもを おすと とまるよ　ながおしで かみなり','Tap to stop. Hold for lightning.'));
 if(say&&t==='bomb')tip(tr('おさえていると そのばで ドカン','Hold to blow it up here!'));
 if(say){sound.speak(controls.get(t).getAttribute('aria-label'));cue('choose')}
}
for(const [key,label,art] of materials){
 const b=button($('materials'),label,()=>select(material===key?null:key));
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
for(const query of [wide,roomy])query.addEventListener('change',fitPalette);
new ResizeObserver(fitPalette).observe(document.querySelector('main'));
fitPalette();
$('page').onclick=()=>{page=1-page;layout()};
setupBrush($('sizes'),size=>{pen=size});
$('sizes').querySelector('[data-brush="16"]').click();
$('direction').onclick=()=>{dir=(dir+1)%4;$('direction').textContent=tr('かぜ ','Wind ')+['→','↓','←','↑'][dir];sound.speak(tr(['みぎ','した','ひだり','うえ'],['Right','Down','Left','Up'])[dir])};
const colors=['すな','あか','オレンジ','きいろ','きみどり','みどり','みずいろ','あお','むらさき','ピンク','しろ','くろ','にじいろ'];
colors.forEach((name,i)=>{
 const fill=palette[i]||'linear-gradient(125deg,#ff6489,#ffdc31,#69d782,#3eafff,#be71e7)';
 const b=button($('colors'),name,()=>{
  color=i===palette.length?-1:i;
  for(const c of $('colors').children){c.setAttribute('aria-pressed',c===b);c.textContent=c===b?'✓':''}

  sound.speak(tr(name,englishColors[i]));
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
const strata=['#8d8fa0','#86635c','#ad7860','#705962','#514657'].map(pack);
const texture=Uint8Array.from({length:W*H},(_,i)=>((i*2654435761)>>>24)%19);
function render(c,w,id){
 const {grid:g,attr:v,time}=w;
 for(let i=0;i<g.length;i++){
  const t=g[i],grain=texture[i],top=!g[i-W];
  let col=shades[t];
  switch(t){
   case 0:
    if(id===2&&i%W>=87&&i%W<=93&&i>=48*W&&i<109*W&&g[i-i%W+86]===ROCK&&g[i-i%W+94]===ROCK){col=0xff433344;break}
    col=id===6?0xff52282b:sky[Math.floor(i/W)];break;
   case SAND:col=tones[v[i]]-0x010101*grain;break;
   case SALT:col=0xffffffff;break;
   case BRINE:col=top?0xffecd643:0xffd6bd12;break;
   case COTTON:col=v[i]===2?0xffdac859:v[i]?0xffeacba4:0xfff3fdff;break;
   case SNOW:col=0xfffffcf7;break;
   case WATER:col=top?(g[i+W]===WATER?0xfffffadc:0xffed7514):(i+Math.floor(time/3))%31<2?0xb5fab645:0xcaf69016;break;
   case ICE:col=top||((i%W+Math.floor(i/W))%17<2)?0xfffffdf4:0xffffe4a8;break;
   case GRAVEL:col=v[i]?(v[i]>7?0xff319aff:0xff596cc4):0xff898580-grain*0x020202;break;
   case ROCK:
    if(id===2&&strata[v[i]])col=strata[v[i]]+(top?0x26201c:0)-grain*0x010101;
    else col=top?0xffc8c8c6:col-grain*0x10101;
    break;
   case SOIL:col-=grain*0x010101;break;
   case WOOD:col-=((i%W)%7===0?30:grain)*0x010101;break;
   case FIRE:col=v[i]>45?0xff2348fe:(i+time)%6<3?0xff29dfff:0xff1b85ff;break;
   case LAVA:col=top?0xff29c8ff:(grain+Math.floor(time/6))%9<3?0xff1771ff:0xff2027de;break;
   case STEM:if(v[i])col=0xff39bd72;break;
   case PETAL:col=tones[v[i]];break;
   case ROCKET:{
    const dx=(i%W)%7-3,dy=Math.floor(i/W)%7-3;
    const star=dy===-2&&dx===0||dy===-1&&Math.abs(dx)<=2||dy===0&&Math.abs(dx)<=1||dy===1&&Math.abs(dx)===1;
    col=star||v[i]&&time%6<3?0xff58eaff:0xff2926df;break;
   }
   case CORN:if(top)col=0xff74e5ff;break;
   case POP:
    col=top||g[i+1]!==POP||g[i-1]!==POP||g[i+W]!==POP?0xff2176c6:
     v[i]%4===1?0xffb4faff:0xff56d6ff;
    break;
   case COPY:
    if((v[i]&255)===SAND&&v[i]>>8&&g[i-W]===COPY&&g[i+W]===COPY&&g[i-1]===COPY&&g[i+1]===COPY)
     col=tones[v[i]>>8];
    else if(v[i]&&grain%3===0)col=0xfffcafff;
    break;
  }
  rgba[i]=col;
 }
 // Flickering flame tips are visual only. They do not ignite distant cells.
 if(g.includes(FIRE))for(let i=W;i<g.length;i++){
  if(g[i]!==FIRE||g[i-W])continue;
  const h=3+(texture[i]+(time>>1))%8,x=i%W;
  for(let k=1;k<=h;k++){
   const a=x+Math.round(Math.sin((time+k)*.36+x)*k*.17),j=i-k*W+a-x;
   if(j<0||a<0||a>=W||g[j])break;
   rgba[j]=k<h*.36?0xff83faff:k<h*.7?0xff16baff:0xff254fff;
  }
 }
 if(w===world)for(const p of touches.values())if(p.grains){
  for(const grain of p.grains){
   const x=p.x+grain.dx,y=p.y+grain.dy;
   if(x>=0&&x<W&&y>=0&&y<H)rgba[x+y*W]=grain.color;
  }
 }
 pixels.putImageData(data,0,0);
 c.save();c.scale(c.canvas.width/W,c.canvas.height/H);c.imageSmoothingEnabled=false;
 c.fillStyle=id===6?'#2b2852':'#cfeeff';c.fillRect(0,0,W,H);c.drawImage(raster,0,0);
 c.imageSmoothingEnabled=true;
 function sprite(t,x,y,size){
  const img=images[t];
  if(img.naturalWidth)c.drawImage(img,x-size/2,y-size/2,size,size);
 }
 function label(text,x,y,fill='#fff'){
  c.save();c.font='bold 5.8px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.lineJoin='round';c.strokeStyle='#412e32';c.lineWidth=1.65;
  c.strokeText(text,x,y);c.fillStyle=fill;c.fillText(text,x,y);c.restore();
 }
 if(id===2&&g[124*W+90]===LAVA){
  // Bright bubbles travel inside the column, never in front of a blockage.
  c.save();c.fillStyle='#ffdd59';
  for(let j=0;j<18;j++){
   const y=134-(time*(w.pressure?1:.28)+j*11)%94;
   const x=90+(y>110?Math.sin(j*2)*19:Math.sin(j+y*.2)*1.8);
   if(g[Math.floor(y)*W+Math.floor(x)]===LAVA){
    c.beginPath();c.arc(x,y,y>110?1.55:1,0,2*Math.PI);c.fill();
   }
  }
  if(!w.pressure){
   c.strokeStyle='#fff5c4';c.lineWidth=1.1;
   c.beginPath();c.ellipse(90,124,31,12+Math.sin(time*.13),0,0,Math.PI*2);c.stroke();
  }
  c.restore();
  if(!w.started||w.pressure||!w.surfaced){
   if(g[80*W+86]===ROCK){
    c.strokeStyle='#fff6d9';c.lineWidth=.8;c.beginPath();c.moveTo(77,78);c.lineTo(87,78);c.stroke();
    label(tr('マグマの みち','Conduit'),57,78);
   }
   if(!w.surfaced)label(tr('かこう','Crater'),90,32);
   else label(tr('ようがん','Lava'),140,35,'#ffef8a');
  }
  label(tr('マグマだまり','Magma chamber'),90,124);
 }
 if(id===10){
  for(const x of w.beds){
   if(g[135*W+x]===SEED)sprite(SEED,x+.5,132,9);
   if(g[77*W+x]===ROCK){
    c.fillStyle='#595d74';c.fillRect(x-3,73,7,6);
    c.fillStyle='#dae1ef';c.fillRect(x-2,74,5,2);
    c.fillStyle='#384659';c.fillRect(x-1,77,3,2);
   }
  }
  if(!w.flowing){
   c.beginPath();c.arc(90,14,10+.65*Math.sin(time*.16),0,Math.PI*2);
   c.fillStyle='#fff';c.fill();c.lineWidth=1.5;c.strokeStyle='#1389d4';c.stroke();
   c.fillStyle='#128ce9';c.beginPath();c.moveTo(90,6);c.bezierCurveTo(75,25,105,25,90,6);c.fill();
   c.fillStyle='white';c.beginPath();c.moveTo(88,12);c.lineTo(93,15);c.lineTo(88,18);c.fill();
   sprite(SALT,153,15,15);label(tr('しお','Salt'),153,25);
   c.strokeStyle='#ff8d13';c.lineWidth=2;c.strokeRect(137,30,32,4);
   sprite('erase',153,38+Math.sin(time*.16)*2,12);
  }else if(time-w.fillAt>65){
   label(tr('みず','Water'),45,59);
   label(w.saltOpen?tr('しおみず','Salt water'):tr('みず','Water'),135,59);
  }
 }
 if(id===9){
  // Enlarge the travelling seed so it remains visible on small screens.
  let shown=0;
  for(let i=g.indexOf(SEED);i>=0&&shown<16;i=g.indexOf(SEED,i+1)){
   const x=i%W,y=Math.floor(i/W);
   if(x<103||y>73)continue;
   shown++;sprite(SEED,x+.5,y-2,7);
  }
 }
 if(w===world){
  if(id===5&&!w.started){
   c.strokeStyle='#fff';c.lineWidth=1.2;c.beginPath();c.arc(90,72,5+Math.sin(time*.14),0,Math.PI*2);c.stroke();
  }
  if(id===8){
   c.font='bold 5.2px sans-serif';c.textAlign='center';c.fillStyle='#513321';
   c.fillText(tr('きのおうち','Wood'),45,55);c.fillText(tr('いしのおうち','Stone'),135,55);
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

 }
 for(const {x,y,t,life,on,dir,starter} of w.tools){
  c.save();c.translate(x,y);
  if(starter&&!on){
   c.beginPath();c.arc(0,0,10+Math.sin(time*.16),0,2*Math.PI);
   c.fillStyle='#fff7b9';c.fill();c.strokeStyle='#ff9725';c.lineWidth=1.3;c.stroke();
  }else if(!on)c.globalAlpha=.55;
  if(t==='bomb'){
   c.scale(.25,.25);drawBomb(c,images.bomb,0,0,53,Math.ceil(life/30));
  }else if(t==='hole'){
   if(on)c.rotate(time*.11);
   c.fillStyle='#8545c7';c.beginPath();c.arc(0,0,7.7,0,Math.PI*2);c.fill();
   // Opposing blades share the same curved silhouette and pivot.
   for(let k=0;k<8;k++){
    c.rotate(Math.PI/4);
    c.fillStyle=k%2?'#7d42bd':'#9654d5';
    c.beginPath();c.moveTo(0,-4);
    c.bezierCurveTo(3,-10,10,-9,11,-2);
    c.bezierCurveTo(7,-7,4,-4,3,1);c.lineTo(0,0);c.fill();
    c.fillStyle='#d2a3ff';c.beginPath();c.moveTo(0,-4);
    c.quadraticCurveTo(4,-10,9,-5);c.quadraticCurveTo(4,-7,2,-1);c.fill();
   }
   c.fillStyle='#140d23';c.beginPath();c.arc(0,0,4.6,0,Math.PI*2);c.fill();
  }else{
   sprite(t,0,0,19);
   c.rotate(dir*Math.PI/2);
   if(on){
    c.fillStyle='#ffffff';
    for(let k=-1;k<=1;k++)for(let j=0;j<3;j++){
     const d=14+(time*2+k*4+26)%23+j*23;
     if(starter&&d>44)continue;
     c.globalAlpha=1-d/87;c.fillRect(d,k*(3+d*.1),6,.85);
    }
    c.globalAlpha=1;
   }
   c.fillStyle='#096477';c.beginPath();c.moveTo(8,-3.5);c.lineTo(14,0);c.lineTo(8,3.5);c.fill();
  }
  c.restore();
 }
 for(const e of w.effects){
  const {x,y,type,life,total,color}=e;
  if(type==='hiss'){
   const age=1-life/total;
   c.save();c.globalAlpha=.9*(1-age);c.fillStyle='#fff';
   for(let k=-2;k<=2;k++){
    c.beginPath();c.arc(x+k*(1+age*4),y-age*(23-4*Math.abs(k)),1+age*4,0,Math.PI*2);c.fill();
   }
   c.restore();continue;
  }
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
      c.globalAlpha=(1-v*v)*(1-v**4)*(1-j*.13)*(.92+.08*Math.sin(time*.35+k));
      c.fillRect(Math.round(x+dx*q),Math.round(y+dy*q+fall*(1-j*.11)),j?1:1.65,j?1:1.65);
     }
    }
   }
   c.globalAlpha=1;continue;
  }
  if(type==='launch'){if(e.delay)continue;c.fillStyle='#fff5aa';c.fillRect(x,y,1,6);continue}
  const u=1-life/total,r=(type==='bloom'?10:25)*Math.sqrt(u);
  if(type==='splash'){
   c.globalAlpha=1-u*u;
   c.beginPath();c.ellipse(x,y+1,1+10*u,.7+2*u,0,0,2*Math.PI);
   c.strokeStyle='#eefcff';c.lineWidth=.9;c.stroke();
   for(let j=-3;j<=3;j++){
    c.fillStyle=j%2?color:'#70ceff';
    c.beginPath();c.arc(x+j*4*u,y-(13-Math.abs(j)*2)*4*u*(1-u),1.15,0,2*Math.PI);c.fill();
   }
   c.globalAlpha=1;continue;
  }
  if(type==='blast'){
   c.strokeStyle='#fff9cf';c.lineWidth=2.4-2*u;c.globalAlpha=1-u;
   c.beginPath();c.arc(x,y,1+r*1.4,0,Math.PI*2);c.stroke();
  }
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
 $('pause').textContent=paused?tr('▶ うごかす','▶ Play'):tr('Ⅱ とめる','Ⅱ Pause');
 if(paused){clearTouches();sound.stop()}
 previous=elapsed=0;
}
const previewPath=map=>'sand/map-'+map.key+'.webp';
function reset(id){
 const map=SandScenes.maps.find(m=>m.id===id);
 sound.stop();clearTouches();cooldown.clear();pause(false);
 $('tip').classList.toggle('works',id===10);
 initial=false;$('tip').classList.toggle('maze',map.key==='maze');tip(sceneTip(map));current=id;world=SandScenes.load(id,cue);
 $('scenes').querySelector('img').src=previewPath(map);
 $('scenes').querySelector('span').textContent=sceneName(map);
 select(map.tool,false);
 for(const b of $('choices').children)b.setAttribute('aria-current',b.dataset.map===map.key);
 render(ctx,world,id);dirty=false;
}
for(const map of SandScenes.maps){
 const b=button($('choices'),map.name,()=>{reset(map.id);$('picker').close()});
 b.dataset.map=map.key;
 const preview=new Image(360,300);preview.alt='';preview.src=previewPath(map);
 const label=document.createElement('span');
 if(map.key==='flowers')label.append(map.name.slice(0,4),document.createElement('wbr'),map.name.slice(4));
 else label.textContent=map.name;
 b.append(preview,label);
}
function picker(){
 sound.stop();clearTouches();$('picker').classList.toggle('initial',initial);
 $('closePicker').hidden=initial;
 if(!$('picker').open)$('picker').showModal();
}
$('picker').oncancel=e=>{if(initial){e.preventDefault();location.assign('./')}};
$('back').onclick=$('scenes').onclick=picker;
$('settings').onclick=()=>{clearTouches();sound.stop();$('audio').showModal()};
function audioLabels(){
 $('voice').textContent=tr('よみあげ　','Voice ')+(voice?tr('あり','on'):tr('なし','off'));
 $('effects').textContent=tr('こうかおん　','Sounds ')+(effects?tr('あり','on'):tr('なし','off'));
 $('voice').setAttribute('aria-pressed',voice);$('effects').setAttribute('aria-pressed',effects);
 sound.setVoice(voice?tr('ja','en'):'off');
}
$('voice').onclick=()=>{voice=!voice;audioLabels();if(voice)sound.speak(tr('よみあげ','Voice on'))};
$('effects').onclick=()=>{effects=!effects;sound.effects(effects);audioLabels();if(effects)sound.drop()};
$('language').onclick=()=>{
 english=!english;document.documentElement.lang=tr('ja','en');
 $('language').lang=tr('en','ja');$('language').textContent=tr('English','にほんご');
 $('language').setAttribute('aria-pressed',english);audioLabels();
 for(const [id,ja,en] of [['back','← もどる','← Back'],['reset','さいしょから','Reset'],['empty','ぜんぶけす','Clear'],['settings','おと','Sound'],['closePicker','× とじる','× Close']])$(id).textContent=tr(ja,en);
 $('direction').textContent=tr('かぜ ','Wind ')+['→','↓','←','↑'][dir];
 for(const [id,ja,en] of [['field','ゆびで かいて あそぼう','Draw with your finger'],['tray','すなば','Sandbox'],['settings','おとのせってい','Sound settings'],['colors','すなのいろ','Sand colors'],['materials','そざいと どうぐ','Tools'],['sizes','ふとさ','Brush size'],['page','どうぐの ページ','Next tools'],['direction','かぜの むき','Wind direction']])$(id).setAttribute('aria-label',tr(ja,en));
 $('audio').querySelector('h2').textContent=tr('おとの せってい','Sound');
 $('audio').querySelector('form button').textContent=tr('× とじる','× Close');
 $('picker').querySelector('h2').textContent=tr('どれで あそぶ？','Pick a map');
 $('picker').querySelector('a').textContent=tr('← トップ','← Home');
 for(const [i,[id,ja]] of materials.entries()){
  const b=controls.get(id),label=tr(ja,englishTools[i]);
  b.lastElementChild.textContent=label;b.setAttribute('aria-label',label);b.classList.toggle('long',label.length>=6);
 }
 Array.from($('sizes').children).forEach((b,i)=>b.setAttribute('aria-label',tr(['とてもほそい','ほそい','ふつう','ふとい'],['Tiny','Small','Medium','Large'])[i]));
 Array.from($('colors').children).forEach((b,i)=>b.setAttribute('aria-label',tr(colors[i],englishColors[i])));
 for(const map of SandScenes.maps){
  const b=$('choices').querySelector('[data-map="'+map.key+'"]');
  b.setAttribute('aria-label',sceneName(map));b.lastElementChild.textContent=sceneName(map);
  if(!english&&map.key==='flowers')b.lastElementChild.replaceChildren(map.name.slice(0,4),document.createElement('wbr'),map.name.slice(4));
  if(map.id===current){$('scenes').querySelector('span').textContent=sceneName(map);tip(sceneTip(map))}
 }
 pause(paused);dirty=true;sound.speak(tr('にほんご','English'));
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
  if(p.t===STORM&&world.clouds.length>n)cue('storm');
 }
 else world.paint(x,y,p.r,p.t,p.color);
 dirty=true;
}
field.onpointerdown=e=>{
 if(e.button!==0||touches.size>=10)return;
 field.setPointerCapture(e.pointerId);
 if(!world.started){world.started=true;world.hintUntil=performance.now()+350}
 $('tip').style.opacity=0;

 const {x,y}=point(e),t=material;
 if(current===2&&t===LAVA&&((x-90)/34)**2+((y-124)/17)**2<=1&&world.grid[124*W+90]===LAVA){
  if(world.erupt()){dirty=true;cue('choose');tip(tr('マグマが あがっていくよ','Magma rises.'))}
  return;
 }
 if(current===10&&!world.flowing){
  if(x>=132&&x<=174&&y>=6&&y<=46&&t==='erase'){
   world.openSalt();dirty=true;cue('choose');
   tip(tr('みぎは しおと みずが まざるよ','Salt mixes with water on the right.'));
   return;
  }
  if(x>=64&&x<=116&&y<=26){
   world.startWater();dirty=true;cue('choose');return;
  }
 }
 const obj=world.near(world.tools,x,y),cloud=world.near(world.clouds,x,y);
 dirty=true;
 if(t!=='erase'){
  if(obj){if(obj.t==='bomb')obj.held=true;touches.set(e.pointerId,{obj,x,y});return}
  if(cloud){touches.set(e.pointerId,{cloud,start:performance.now()});return}
  if(t===null){
   const grains=world.grab(x,y,({10:3,16:5,24:8,36:12})[pen]);
   for(const g of grains)g.color=g.t===SNOW?0xfffffcf7:g.t===SAND?tones[g.v]:rgba[g.i];
   touches.set(e.pointerId,{x,y,grains});return;
  }
  if(typeof t==='string'){
   if(world.tools.length>=24)return;
   const tool={x,y,t,dir,on:true,life:90,held:t==='bomb'};world.tools.push(tool);
   if(t==='bomb'){touches.set(e.pointerId,{obj:tool,x,y});sound.effect('place');cue(3)}
   if(t==='fan'){sound.effect('wind',.5);tip(tr('おすたびに かぜの むきが かわるよ','Tap the fan to turn it.'))}
   return;
  }
 }
 const p={x,y,t,r:({10:1,16:2,24:4,36:7})[pen],color};
 touches.set(e.pointerId,p);mark(p,x,y);if(t===COPY)sound.effect('place');syncSounds();
};
field.onpointermove=e=>{
 const p=touches.get(e.pointerId);
 if(!p||p.cloud)return;
 const {x,y}=point(e);
 if(p.grains){p.x=x;p.y=y;dirty=true;return}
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
 if(stroke?.grains){world.drop(stroke.grains,stroke.x,stroke.y);dirty=true}
 if(current===5&&stroke?.t==='erase'&&!world.opened&&!world.grid[72*W+90]){
  world.opened=true;select('fan',false);tip(tr('せんぷうきを おして かぜを おくろう','Tap a fan to blow the sand.'));
 }
 const obj=touches.get(id)?.obj;if(obj)obj.held=false;
 touches.delete(id);syncSounds();
}
function clearTouches(){for(const p of touches.values()){
 if(p.obj)p.obj.held=false;
 if(p.grains){world.drop(p.grains,p.x,p.y);dirty=true}
 }touches.clear();sound.effect('grain',0,false)}
function syncSounds(){
 const active=effects&&!paused&&!document.hidden&&!$('picker').open&&!$('audio').open;
 sound.effect('grain',.36,active&&Array.from(touches.values()).some(p=>typeof p.t==='number'&&![RAIN,STORM,COPY].includes(p.t)));
 sound.effect('rain',.23,active&&world.clouds.length>0);
 sound.effect('rumble',.43,active&&world.tools.some(o=>o.t==='hole'&&o.on),.72);
 sound.effect('crackle',.37,active&&world.grid.includes(FIRE));
}
field.onpointerup=e=>{
 const p=touches.get(e.pointerId);
 if(p?.cloud&&!p.struck&&world.clouds.includes(p.cloud)){
  if(p.cloud.t===STORM&&performance.now()-p.start>=450)world.strike(p.cloud);
  else p.cloud.fixed=!p.cloud.fixed;
  dirty=true;
 }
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
   for(const p of touches.values()){
    if(p.cloud){
     if(!p.struck&&p.cloud.t===STORM&&now-p.start>=450&&world.clouds.includes(p.cloud)){
      world.strike(p.cloud);p.struck=true;
     }
    }else if(!p.grains&&!p.obj&&p.t!==RAIN&&p.t!==STORM)mark(p,p.x,p.y);
   }
   const surfaced=world.surfaced;
   world.tick();
   if(current===2&&!surfaced&&world.surfaced)tip(tr('そとに でた マグマは ようがんだよ','Magma at the surface is lava.'));
   if(world.time%4===0)syncSounds();dirty=true;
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
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
