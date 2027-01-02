'use strict';
// One array per stroke. Each segment ends at a star, including the goal.
// A new stroke always has its own starting point, even where lines cross.
const GuidedTrace=(()=>{
 const paths=[
  [['M300 92 C122 92 122 508 300 508','C478 508 478 92 300 92']],
  [['M300 92 L300 508']],
  [['M174 187 C205 48 424 60 424 194 C424 282 283 389 165 498','L443 498']],
  [['M175 150 C250 49 427 84 410 201 C403 257 343 285 266 286','C490 262 462 515 294 509 C222 507 183 480 157 441']],
  [['M309 93 L143 373','L459 373'],['M382 172 L382 507']],
  [['M205 101 L184 284','C286 217 430 247 430 375 C430 518 247 551 163 457'],['M205 101 L416 101']],
  [['M383 90 Q205 217 179 354','C143 545 422 562 426 386 C430 237 237 232 179 354']],
  [['M165 104 L165 206'],['M165 104 L436 104','Q319 281 265 506']],
  [['M300 90 C170 90 149 222 300 288','C491 371 432 510 300 510 C168 510 109 371 300 288 C451 222 430 90 300 90']],
  [['M425 214 C425 51 171 51 171 214 C171 378 425 378 425 214','L369 508']]
 ];
 // Split at full cycles so checkpoints are evenly spaced in phase.
 function cycles(count,point){
  return Array.from({length:count},(_,turn)=>{
   let path='';
   for(let i=turn?1:0;i<=80;i++){
    const t=turn+i/80,[x,y]=point(t,2*Math.PI*t);
    path+=(turn||i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
   }
   return path;
  });
 }
 const shapes=[
   ['まっすぐ','M95 300 L505 300'],
   ['たて','M300 90 L300 510'],
   ['くるま','M290 185 H350 Q385 185 447 300 L495 312 Q530 320 530 355 V400 H470',
    'A55 55 0 0 1 360 400 H240','A55 55 0 0 1 130 400 H75 V335 Q75 305 139 300',
    'L196 209 Q210 185 238 185 H290'],
   ['ジグザグ','M90 150 L210 430','L330 150','L450 430'],
   ['なみ',...cycles(3,(t,a)=>[65+470*t/3,300-103*Math.sin(a)])],
   ['カーブ','M110 480 Q50 90 490 125'],
   ['ぐるぐる',...cycles(2,(t,a)=>[300+(18+99*t)*Math.cos(a),300-(18+99*t)*Math.sin(a)])],
   ['まる','M300 110 A190 190 0 0 1 300 490','A190 190 0 0 1 300 110'],
   ['さんかく','M300 100 L510 470','L90 470','L300 100'],
   ['しかく','M125 125 L475 125','L475 475','L125 475','L125 125'],
   ['ほし','M300 90 L360 250 L530 250','L390 355 L450 525','L300 420 L150 525','L210 355 L70 250','L240 250 L300 90'],
   ['ハート','M300 190 C340 90 440 100 480 180 C540 290 400 410 300 480','C130 330 60 240 155 150 C220 90 280 140 300 190']
 ];
 function options(level){
  return level===6?paths.map((strokes,i)=>({label:String(i),strokes})):
   shapes.map(([label,...segments])=>({label,strokes:[segments],car:true}));
 }
 function preview(tile,option){
  if(!option.car){tile.textContent=option.label;return}
  const icon=document.createElement('canvas');icon.width=icon.height=240;
  icon.setAttribute('aria-hidden','true');
  const ctx=icon.getContext('2d');ctx.scale(.4,.4);
  ctx.lineWidth=35;ctx.strokeStyle='#146984';ctx.lineCap=ctx.lineJoin='round';
  ctx.stroke(new Path2D(option.strokes[0].join('')));
  tile.append(icon,option.label);
 }
 function sample(strokes,drawing){
  const dots=[],path=document.createElementNS('http://www.w3.org/2000/svg','path');
  for(const [strokeIndex,stroke] of strokes.entries()){
   let route='',from=0;
   for(const segment of stroke){
    route+=segment;path.setAttribute('d',route);
    const end=path.getTotalLength(),n=Math.max(1,Math.round((end-from)/32));
    for(let k=from?1:0;k<=n;k++){
     const {x,y}=path.getPointAtLength(from+(end-from)*k/n);
     // Extra visual dots follow the curve without doubling hit tests or sounds.
     const mid=drawing&&k?path.getPointAtLength(from+(end-from)*(k-.5)/n):null;
     dots.push({x,y,mid,strokeIndex,start:k===0,star:k===n});
    }
    from=end;
   }
  }
  return dots;
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // One alternation across retries and different routes, including one-star paths.
 const clips=['./cues/sparkle10.mp3','./cues/bloom.mp3'];
 const key='./cues/trace-key.mp3';
 const buffers=new Map();
 let sparkleIndex=0;
 function loadClip(url){
  if(!buffers.has(url))buffers.set(url,fetch(url).then(r=>{
   if(!r.ok)throw Error('clip');
   return r.arrayBuffer();
  }).then(bytes=>audio.decodeAudioData(bytes)).catch(()=>{buffers.delete(url);return null}));
  return buffers.get(url);
 }
 // Pick once per new board. Retries within the same drawing keep its colours.
 const rainbow=[0xf52145,0xff7300,0xfaca00,0x00b957,0x00bcf5,0x3042ec,0xa51de3];
 const palettes=[
  // WebGradients (itmeo, MIT; notice in index.html)
  [0x209cff,0x68e0cf], // Seashore
  [0x2af598,0x009efd], // Itmeo Branding
  [0xfcc5e4,0xfda34b,0xff7882,0xc8699e,0x7046aa,0x0c1db8,0x020f75], // Wide Matrix
  [0xff0844,0xffb199], // Love Kiss
  [0x0fd850,0xf9f047], // Hidden Jaguar
  [0x6a11cb,0x2575fc], // Deep Blue
  [0x0250c5,0xd43f8d], // Night Party
  [0xf83600,0xf9d423], // Phoenix Start
  [0xb721ff,0x21d4fd], // October Silence
  [0xcc208e,0x6713d2], // Plum Bath
  [0x00dbde,0xfc00ff], // North Miracle
  [0x007adf,0x00ecbc], // Aqua Guidance
  [0xff1265,0xff5224,0xffb200],
  [0x00bf8a,0x008cff,0x7421ee,0xfa1681]
 ];
 let lastPalette;
 function shapePalette(){
  const choices=palettes.filter(p=>p!==lastPalette);
  lastPalette=lastPalette!==rainbow&&Math.random()<.25?rainbow:choices[Math.floor(Math.random()*choices.length)];
  return lastPalette;
 }
 function blend(palette,t){
  const x=t*(palette.length-1),i=Math.floor(x),f=x-i,a=palette[i],b=palette[i+1]??a;
  return 'rgb('+[16,8,0].map(k=>Math.round(((a>>k)&255)*(1-f)+((b>>k)&255)*f)).join(',')+')';
 }
 // Numbers follow かずつみき. Zero has no block.
 function tint(label,t,theme){
  if(Array.isArray(theme))return blend(theme,t);
  const n=Number(label);
  const base=theme||(Number.isNaN(n)?'#168cc4':n===0?'#354d70':
   BlockShapes.paint(n,n===7?Math.round(t*6):n===9?Math.round((1-t)*8):0)[0]);
  const rgb=parseInt(base.slice(1),16);
  if(theme){
   const channels=[16,8,0].map(k=>(rgb>>k)&255),low=Math.min(...channels);
   const range=Math.max(1,Math.max(...channels)-low);
   const floor=105-97*t,ceiling=255-38*t;
   return 'rgb('+channels.map(v=>Math.round(floor+(ceiling-floor)*(v-low)/range)).join(',')+')';
  }
  const shade=n===7?0:.42-.67*t;
  return 'rgb('+[16,8,0].map(shift=>Math.round(((rgb>>shift)&255)*(1-Math.abs(shade))+255*Math.max(0,shade))).join(',')+')';
 }
 // Colour only the yellow paint of the existing ほし card. The eyes,
 // cheeks, linework, transparent edges and original atlas stay intact.
 let card;
 function starSheet(){
  if(!card){
   const [,cell]=wordAtlas['ほし'];
   const image=new Image();
   image.src=sheetURL('ほし',wordAtlas['ほし']);
   card=image.decode().then(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d'),w=image.naturalWidth/4,h=image.naturalHeight/4;
    ctx.drawImage(image,(cell%4)*w,Math.floor(cell/4)*h,w,h,0,0,128,128);
    return ctx.getImageData(0,0,128,128);
   }).catch(()=>{card=null;return null});
  }
  return card;
 }
 function starCard(source,label,theme){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(128,128);
  const gradient=label==='7'||Array.isArray(theme);
  const shades=Array.from({length:128},(_,y)=>tint(label,gradient?y/127:.32,theme).match(/\d+/g).map(Number));
  pixels.data.set(source.data);
  const a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   if(a[i]<165||a[i+1]<a[i]*.71||a[i+2]>120)continue;
   const paint=shades[Math.floor(i/512)],light=a[i]/255;
   for(let j=0;j<3;j++)a[i+j]=paint[j]*light;
  }
  ctx.putImageData(pixels,0,0);return canvas;
 }
 function game(c,{strokes,label,car,theme,letter,drawing},ink,message,finish,short=false,placeCar=null){
  ink.clearRect(0,0,600,600);ink.lineWidth=drawing?10:28;
  ink.lineCap=ink.lineJoin='round';
  const guides=strokes.map(row=>new Path2D(row.join('')));
  let route=sample(strokes,drawing);
  const last=route.length-1;
  if(car)theme=shapePalette();
  const colors=route.map((_,i)=>tint(label,i/last,theme));
  const closed=car&&distance(route[0],route[last])<1;
  // Closed paths were drawn clockwise. Preview counterclockwise, while
  // continuing to accept either direction from the child's chosen point.
  if(closed)route=route.reverse().map((d,i)=>({...d,start:i===0,star:i===last||(i>0&&d.star)}));
  let sprite=null,note=-1,waitForLift=false;
  let dots=route,choosing=car,anchor=-1,origin=null;
  const total=route.filter(d=>d.star).length;
  // Lines accept either endpoint. On loops the first short drag selects
  // both the start and the direction, independently of handedness.
  function choose(p){
   if(anchor<0){
    let best=60;
    for(let i=0;i<route.length;i+=closed?1:last){
     const gap=distance(p,route[i]);
     if(gap<best){best=gap;anchor=i}
    }
    if(anchor<0)return false;
    if(closed&&anchor===last)anchor=0;
    origin=p;
   }
   if(closed){
    if(distance(origin,p)<15)return false;
    const at=k=>route[(anchor+k+last)%last];
    // A touch can start halfway between two dots. Use its displacement
    // along the local tangent so a short drag selects the intended direction.
    const a=at(-1),b=at(1);
    const dir=(p.x-origin.x)*(b.x-a.x)+(p.y-origin.y)*(b.y-a.y)>=0?1:-1;
    // Move the nearest checkpoint to the finish so the reward count stays fixed.
    let nearest=0;
    for(let i=1;i<last;i++)if(route[i].star&&distance(route[i],route[anchor])<distance(route[nearest],route[anchor]))nearest=i;
    dots=route.map((_,i)=>{
     const d=at(dir*i);
     return {...d,start:i===0,star:i===last||(d!==route[nearest]&&(d.star||d===route[0]))};
    });
   }else if(anchor===last){
    dots=route.slice().reverse().map((d,i)=>({...d,start:i===0,star:i===last||(i>0&&d.star)}));
   }
   choosing=false;
   return true;
  }
  let next=0,earned=0,previous=null,frame=0,stopped=false,lastPop=-1;
  // A pen lift commits partial progress too. Never reset the chosen direction
  // of a shape while restoring a checkpoint on that route.
  const saved=document.createElement('canvas');
  saved.width=saved.height=ink.canvas.width;
  const checkpoint=saved.getContext('2d');
  let restart=0,banked=0,finale=null,dirty=false;
  let savedTip=null,retryTip=null,returnTrip=null,lastDrawingHit=null;
  // Some strokes can share a tip, or retrace a stem without lifting the pen.
  // After an oval or bowl the pen can also continue down the right edge.
  const joins=new Map();
  for(let i=1;i<route.length;i++){
   if(!route[i].start)continue;
   const tip=route[i-1],start=route[i];
   if(drawing)continue;
   if(distance(tip,start)<38)joins.set(i,{tip,start});
   else if(/^[adgqu]$/.test(label)){
    let mid=i;
    while(mid<last&&distance(route[mid+1],tip)<distance(route[mid],tip))mid++;
    joins.set(i,{tip,start,down:label==='d'?null:mid});
   }else if(/^[bhmnpr]$/.test(label))joins.set(i,{tip,start});
  }
  function nearJoin(p,{tip,start}){
   const x=start.x-tip.x,y=start.y-tip.y;
   const u=Math.max(0,Math.min(1,((p.x-tip.x)*x+(p.y-tip.y)*y)/(x*x+y*y||1)));
   return distance(p,{x:tip.x+x*u,y:tip.y+y*u})<=54;
  }
  const flight=short?250:470,gap=(short?115:240)/(drawing?4:1),burst=short?230:480;
  const start=performance.now(),step=Math.min(85,1280/dots.length),flies=[],sounds=new Set();
  let idleSince=start+dots.length*step+230;
  const swell=ms=>1+.19*Math.max(0,Math.sin(ms*.007))**2;
  function unlock(){
   try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state!=='running')audio.resume().catch(()=>{});
   }catch{}
  }
  let soundEpoch=0,keyReady;
  function track(node,gain,filter=null){
   const output=filter?node.connect(filter):node;
   output.connect(gain).connect(audio.destination);sounds.add(node);
   node.onended=()=>{sounds.delete(node);node.disconnect();filter?.disconnect();gain.disconnect()};
  }
  // A short sweep of filtered air. Share the game audio context and cleanup.
  function whoosh(duration){
   if(!audio||document.hidden)return;
   const at=audio.currentTime,len=duration/1000;
   const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
   src.buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate);
   const wave=src.buffer.getChannelData(0);
   for(let i=0;i<wave.length;i++)wave[i]=2*Math.random()-1;
   filter.type='bandpass';filter.Q.value=1.6;
   filter.frequency.setValueAtTime(3000,at);
   filter.frequency.exponentialRampToValueAtTime(420,at+len);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.33,at+len*.22);
   gain.gain.exponentialRampToValueAtTime(.001,at+len);
   track(src,gain,filter);src.start(at);
  }
  async function sparkle(accent=false){
   const epoch=soundEpoch;
   const buffer=await loadClip(clips[sparkleIndex++%2]);
   if(!buffer||stopped||epoch!==soundEpoch||document.hidden)return;
   const src=audio.createBufferSource(),gain=audio.createGain();
   const at=audio.currentTime,duration=accent?(short ? .24:.43):.92;
   src.buffer=buffer;
   gain.gain.setValueAtTime(accent ? .35:.54,at);
   gain.gain.linearRampToValueAtTime(0,at+duration);
   track(src,gain);src.start();src.stop(at+duration);
  }
  // Use the last audible note, not the number of skipped dots. Limit each
  // step to one neighbouring key, even when a move crosses half the board.
  const scale=[0,2,4,5,7,9,11,12];
  async function pop(star){
   if(!audio||document.hidden)return;
   if(star)sparkle().catch(()=>{});
   const t=audio.currentTime;
   if(t-lastPop<.085)return;
   const targetNote=Math.round((next-1)/last*(scale.length-1));
   lastPop=t;
   // If the first strike is still loading, never switch instruments halfway
   // through or play an old queued note on top of a newer one.
   const epoch=soundEpoch,keyBuffer=await (keyReady??=loadClip(key));
   if(stopped||epoch!==soundEpoch||lastPop!==t||document.hidden)return;
   note=Math.min(note+1,targetNote);
   const hz=523.25*2**(scale[note]/12);
   if(keyBuffer){
    const src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=keyBuffer;src.playbackRate.value=hz/1111;
    gain.gain.value=.48;track(src,gain);src.start(0,.019);return;
   }
   const at=audio.currentTime;
   for(const [ratio,volume,decay] of [[1,.096,.38],[3.01,.04,.116],[6.23,.021,.052],[9.8,.012,.021]]){
    const o=audio.createOscillator(),g=audio.createGain();
    o.frequency.value=hz*ratio;
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.002);
    g.gain.exponentialRampToValueAtTime(.0001,at+decay);
    track(o,g);o.start(at);o.stop(at+decay+.01);
   }
  }
  function circle(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function star(x,y,r,won,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);
   if(!won)c.globalAlpha=.22;
   if(sprite)c.drawImage(sprite,-r,-r,r*2,r*2);
   else{
    c.fillStyle=colors[Math.floor(last/2)];c.font='bold '+r*2+'px sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText('★',0,0);
   }
   c.restore();
  }
  const slot=i=>300+(i-(total-1)/2)*Math.min(58,530/Math.max(1,total-1));
  function schedule(){
   if(!stopped&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function complete(skip){
   if(!finale||finale.done)return false;
   finale.done=true;
   if(skip)stopSounds();
   finish(skip);return true;
  }
  function draw(now){
   frame=0;
   const elapsed=now-start,quiet=reduced.matches,preview=!quiet&&elapsed<dots.length*step+230;
   c.fillStyle='white';c.fillRect(0,0,600,600);
   c.lineCap=c.lineJoin='round';c.lineWidth=drawing?16:39;c.strokeStyle='#eef6fe';
   const current=dots[next]?.strokeIndex;
   for(let i=current??guides.length;i<guides.length;i++)c.stroke(guides[i]);
   c.drawImage(ink.canvas,0,0,600,600);
   const pulse=quiet?1:swell(elapsed);
   // Sweep the remaining dots in the chosen direction, leaving a pause between passes.
   const left=dots.length-next,delay=Math.min(90,2200/Math.max(1,left));
   const idle=now-idleSince-850;
   const phase=quiet||preview||previous||returnTrip||finale||idle<0?-1:idle%(left*delay+1750);
   function hint(i){
    const age=phase-(i-next)*delay;
    return age>0&&age<Math.PI/.007?swell(age):1;
   }
   let visibleStars=earned;
   for(let i=next;i<dots.length;i++){
    const d=dots[i],age=quiet||next?240:elapsed-i*step;
    if(d.strokeIndex!==current)break;
    if(d.star)visibleStars++;
    if(age<0)continue;
    const scale=age<140?1.3*age/140:1+.3*Math.max(0,1-(age-140)/90);
    if(d.mid&&i>next)circle(d.mid.x,d.mid.y,4.5*scale*hint(i-.5),colors[i]);
    if(d.star){
     if(i!==next||choosing||retryTip)star(d.x,d.y,(drawing?19:27)*scale*(age<230?1:pulse),true);
    }
    else circle(d.x,d.y,(drawing?4.5:10)*scale*hint(i),colors[i]);
   }
   if(choosing&&!closed){
    for(const d of [route[0],route[last]])circle(d.x,d.y,16*(d===route[0]?hint(0):1),'#008d8c');
   }
   if(returnTrip){
    const {from,to,aim,at,duration}=returnTrip;
    const t=quiet?1:Math.min(1,Math.max(0,(now-at)/duration));
    const u=t*t*(3-2*t);
    if(t===1){placeCar(to,true,aim);returnTrip=null}
    else placeCar({x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u});
   }
   const target=choosing?null:retryTip||dots[next];
   if(target){
    const r=quiet?25:25+4*Math.sin(elapsed*.009);
    const arrowScale=drawing?.55:1;
    circle(target.x,target.y,(r+5)*(target.star?1:arrowScale),'#06ada834');
    if(target.star)star(target.x,target.y,28*pulse,true);
    else{
     circle(target.x,target.y,19*arrowScale*hint(next),'#008d8c');
     const d=retryTip?dots[next]:dots[next+1];
     c.save();c.translate(target.x,target.y);c.scale(arrowScale,arrowScale);c.rotate(Math.atan2(d.y-target.y,d.x-target.x));
     c.strokeStyle='white';c.lineWidth=5;c.beginPath();c.moveTo(-4,-8);c.lineTo(5,0);c.lineTo(-4,8);c.stroke();c.restore();
    }
   }

   for(let i=flies.length-1;i>=0;i--){
    const f=flies[i],t=Math.min(1,Math.max(0,(now-f.at)/flight));
    if(t===1||quiet){flies.splice(i,1);continue}

    const u=t*t*(3-2*t);
    star(f.x+(slot(f.index)-f.x)*u,f.y+(43-f.y)*u,26+12*Math.sin(t*Math.PI),true,u*2*Math.PI);
   }
   const dt=finale&&!finale.done?now-finale.at:-1;
   const hop=u=>quiet||u<=0||u>=1?0:Math.sin(u*Math.PI);
   if(dt>=0){
    const beat=Math.min(total,Math.floor(dt/gap));
    if(beat>finale.beat){
     finale.beat=beat;
     if(audio)sparkle(true).catch(()=>{});
    }
   }
   for(let i=0;i<visibleStars;i++){
    if(flies.some(f=>f.index===i))continue;
    const jump=hop(dt/gap-i)+hop((dt-total*gap)/burst);
    const size=i>=earned?1:dt<0?pulse:1+.62*jump;
    star(slot(i),43,(total>9?21:26)*size,i<earned);
   }
   if(dt>=total*gap+burst)complete(false);
   if(returnTrip||preview||flies.length||!quiet||finale&&!finale.done)schedule();
  }
  function saveProgress(tip=previous){
   if(!dirty||!next||finale)return;
   checkpoint.clearRect(0,0,saved.width,saved.height);checkpoint.drawImage(ink.canvas,0,0);
   restart=next;banked=earned;dirty=false;
   savedTip=dots[next].start?null:tip;
  }
  function reject(p){
   ink.clearRect(0,0,600,600);ink.drawImage(saved,0,0,600,600);
   idleSince=performance.now();
   next=restart;earned=banked;previous=null;waitForLift=true;dirty=false;
   for(let i=flies.length-1;i>=0;i--)if(flies[i].index>=banked)flies.splice(i,1);
   retryTip=savedTip;lastDrawingHit=null;
   stopSounds();
   if(placeCar){
    const to=retryTip||dots[next],duration=Math.min(340,170+distance(p,to)*.44);
    returnTrip={from:p,to,aim:retryTip?dots[next]:dots[next+1],at:performance.now(),duration};
    try{whoosh(duration)}catch{}
   }
   if(car&&!restart){choosing=true;anchor=-1;dots=route}
   if(!restart)note=-1;
   schedule();
   message(restart?'みどりの つづきから！':car?'もういちど なぞってね':'みどりから もういちど！');
  }
  function end(){
   if(previous){saveProgress();idleSince=performance.now()}
   previous=null;
  }
  // The hit tolerance accepts dots ahead of the finger. Project onto nearby
  // segments so the ink follows the displayed colours, even on a short line.
  function shapeColor(p){
   let best=Infinity,position=Math.min(next,last);
   for(let i=Math.max(1,next-6);i<=Math.min(next,last);i++){
    const a=dots[i-1],b=dots[i],dx=b.x-a.x,dy=b.y-a.y;
    const x=p.x-a.x,y=p.y-a.y;
    const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(dx*dx+dy*dy||1)));
    const gap=(x-t*dx)**2+(y-t*dy)**2;
    if(gap<best){best=gap;position=i-1+t}
   }
   return blend(theme,position/last);
  }
  function line(from,p){
   if(car&&theme.length>1){
    const length=distance(from,p);
    if(!length)ink.strokeStyle=shapeColor(p);
    else{
     // Include the round caps so consecutive short strokes overlap smoothly.
     const r=ink.lineWidth/(2*length),dx=(p.x-from.x)*r,dy=(p.y-from.y)*r;
     const a={x:from.x-dx,y:from.y-dy},b={x:p.x+dx,y:p.y+dy};
     const gradient=ink.createLinearGradient(a.x,a.y,b.x,b.y);
     gradient.addColorStop(0,shapeColor(a));
     gradient.addColorStop(1,shapeColor(b));
     ink.strokeStyle=gradient;
    }
   }else ink.strokeStyle=colors[Math.min(next,last)];
   ink.beginPath();ink.moveTo(from.x,from.y);ink.lineTo(p.x,p.y);ink.stroke();
   dirty=true;schedule();
  }
  // At a tight turn (え, ろ, ん) dots on the return side can be hit
  // before the finger reaches the tip. Allow finishing that corner.
  function nearTurn(p){
   for(let i=next-1;i>=Math.max(0,next-5);i--){
    if(distance(p,dots[i])<=50)return true;
    if(dots[i].start)break;
   }
   return false;
  }
  function move(p){
   if(stopped||finale?.done||returnTrip||waitForLift&&!previous)return;
   if(retryTip&&distance(p,retryTip)>60&&distance(p,dots[next])>55)return;
   if(car&&placeCar)placeCar(p);
   let from=previous||retryTip||p;
   retryTip=null;
   if(waitForLift||finale){
    if(!previous||distance(p,dots[next-1])>50){end();return}
    line(from,p);previous=p;return;
   }
   if(choosing&&!choose(p)){
    if(anchor>=0)previous=origin;
    return;
   }
   if(!previous&&dots[next].start&&distance(p,dots[next])>60){
    const join=joins.get(next);
    if(!join||!nearJoin(p,join))return;
   }
   if(placeCar&&!car)placeCar(p);
   const originPoint=from,steps=Math.max(1,Math.ceil(distance(from,p)/9));
   for(let i=1;i<=steps;i++){
    const q={x:originPoint.x+(p.x-originPoint.x)*i/steps,y:originPoint.y+(p.y-originPoint.y)*i/steps};
    const join=joins.get(next);
    if(join&&distance(q,join.start)>60){
     if(join.down!=null&&p.y>originPoint.y&&q.y>join.tip.y+10&&Math.abs(q.x-join.tip.x)<54){
      next=join.down;
     }else if(nearJoin(q,join))continue;
     else{reject(p);return}
    }
    const d=dots[next],offset=distance(q,d);
    if(offset>108&&!nearTurn(q)){reject(p);return}
    // A face can contain loops narrower than the normal 49 px tolerance.
    const tolerance=drawing?(d.star?19:25):letter&&d.star?31:49;
    if(offset>(d.start?60:tolerance))continue;
    if(d.star&&letter&&dots[next-1].start&&distance(d,dots[next-1])<24&&offset>23)continue;
    // Repeated events at the centre of a small circle cannot finish it.
    if(drawing){
     if(!d.start&&lastDrawingHit&&distance(q,lastDrawingHit)<9)continue;
     lastDrawingHit=q;
    }
    next++;pop(d.star).catch(()=>{});schedule();
    if(d.star)flies.push({...d,at:performance.now(),index:earned++});
    if(next===dots.length||dots[next].start){
     // Split a fast pointer move at the boundary before saving the stroke.
     const through=joins.has(next);
     const tail=!through&&distance(p,d)<=50?p:q;
     line(from,tail);previous=tail;
     if(next===dots.length){
      message('できたね！　★ '+earned+' / '+total);
      finale={at:performance.now()+(reduced.matches?0:flight),beat:-1,done:false};
      return;
     }
     saveProgress();
     if(!through){
      if(placeCar&&!car)placeCar(null);
      waitForLift=true;message('つぎの みどりから！');return}
     from=q;
    }else if(d.star||next-restart>=3){
     // Save only the validated prefix, even if this event ends off the path.
     line(from,q);saveProgress(q);from=q;
    }
    message('★ '+earned+' / '+total+'　てんを つなごう');
   }
   line(from,p);previous=p;
  }
  function stopSounds(){soundEpoch++;for(const o of sounds)try{o.stop()}catch{}}
  function visibility(){
   if(document.hidden){stopSounds();cancelAnimationFrame(frame);frame=0;end()}
   else schedule();
  }
  unlock();
  starSheet().then(source=>{
   if(!stopped&&source){sprite=starCard(source,label,theme);schedule()}
  });
  if(audio){
   clips.forEach(loadClip);
   keyReady=loadClip(key);
  }
  schedule();message(car?(closed?'すきな ところから なぞってね':'どちらの はしからでも いいよ'):'みどりから なぞってね');
  document.addEventListener('visibilitychange',visibility);
  return {
   begin(p){
    if(finale)return;
    if(returnTrip){placeCar(returnTrip.to,true,returnTrip.aim);returnTrip=null;stopSounds()}
    unlock();end();waitForLift=false;if(choosing)anchor=-1;move(p);
   },move,end,skip:()=>complete(true),
   get guidePoint(){return finale?null:retryTip||dots[next]},
   stop(){stopped=true;cancelAnimationFrame(frame);stopSounds();document.removeEventListener('visibilitychange',visibility)}
  };
 }
 return {game,options,preview};
})();
