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
  [['M425 214 C425 51 171 51 171 214 C171 378 425 378 425 214','L425 508']]
 ];
 const shapes=[
   ['まっすぐ','M95 300 L505 300'],
   ['たて','M300 90 L300 510'],
   ['ジグザグ','M90 150 L210 430','L330 150','L450 430'],
   ['なみ','M70 320 Q160 110 250 320','T430 320','T530 320'],
   ['カーブ','M110 480 Q50 90 490 125'],
   ['ぐるぐる','M300 300 C120 110 80 460 300 470','C540 480 550 140 310 125'],
   ['まる','M300 110 A190 190 0 0 1 300 490','A190 190 0 0 1 300 110'],
   ['さんかく','M300 100 L510 470','L90 470','L300 100'],
   ['しかく','M125 125 L475 125','L475 475','L125 475','L125 125'],
   ['ほし','M300 90 L360 250 L530 250','L390 355 L450 525','L300 420 L150 525','L210 355 L70 250','L240 250 L300 90'],
   ['ハート','M300 480 C130 330 60 240 155 150 C220 90 280 140 300 190','C340 90 440 100 480 180 C540 290 400 410 300 480']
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
 function sample(strokes){
  const dots=[],path=document.createElementNS('http://www.w3.org/2000/svg','path');
  for(const stroke of strokes){
   let route='',from=0;
   for(const segment of stroke){
    route+=segment;path.setAttribute('d',route);
    const end=path.getTotalLength(),n=Math.round((end-from)/32);
    for(let k=from?1:0;k<=n;k++){
     const {x,y}=path.getPointAtLength(from+(end-from)*k/n);
     dots.push({x,y,start:k===0,star:k===n});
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
 // Follow the same colour choices as かずつみき. Zero has no block.
 function tint(label,t){
  const n=Number(label);
  const base=Number.isNaN(n)?'#168cc4':n===0?'#354d70':
   BlockShapes.paint(n,n===7?Math.round(t*6):n===9?Math.round((1-t)*8):0)[0];
  const rgb=parseInt(base.slice(1),16);
  const shade=n===7?0:.42-.67*t;
  return 'rgb('+[16,8,0].map(shift=>Math.round(((rgb>>shift)&255)*(1-Math.abs(shade))+255*Math.max(0,shade))).join(',')+')';
 }
 function game(c,{strokes,label,car},ink,message,finish){
  ink.clearRect(0,0,600,600);ink.strokeStyle='#f55546';ink.lineWidth=14;
  ink.lineCap=ink.lineJoin='round';
  const guides=strokes.map(row=>new Path2D(row.join('')));
  const route=sample(strokes),last=route.length-1;
  const colors=route.map((_,i)=>tint(label,i/last));
  const closed=car&&distance(route[0],route[last])<1;
  let dots=route,choosing=car,anchor=-1,origin=null,keyBuffer=null;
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
    const dir=distance(p,at(1))<distance(p,at(-1))?1:-1;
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
  const start=performance.now(),step=Math.min(85,1280/dots.length),flies=[],sounds=new Set();
  function unlock(){
   try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state!=='running')audio.resume().catch(()=>{});
   }catch{}
  }
  let soundEpoch=0;
  function track(node,gain){
   node.connect(gain).connect(audio.destination);sounds.add(node);
   node.onended=()=>{sounds.delete(node);node.disconnect();gain.disconnect()};
  }
  async function sparkle(){
   const epoch=soundEpoch;
   const buffer=await loadClip(clips[sparkleIndex++%2]);
   if(!buffer||stopped||epoch!==soundEpoch||document.hidden)return;
   const src=audio.createBufferSource(),gain=audio.createGain();
   src.buffer=buffer;gain.gain.value=.68;track(src,gain);src.start();
  }
  // A short mallet strike excites several modes of a wooden bar. Higher
  // modes decay first, leaving a softly ringing fundamental.
  function pop(star){
   if(!audio||document.hidden)return;
   if(star)sparkle().catch(()=>{});
   const t=audio.currentTime;
   if(t-lastPop<.065)return;
   lastPop=t;
   if(keyBuffer){
    const src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=keyBuffer;src.playbackRate.value=.56*2**(1.35*(next-1)/last);
    gain.gain.value=.52;track(src,gain);src.start(t);return;
   }
   const hz=350*2**(1.5*next/dots.length);
   for(const [ratio,volume,decay] of [[1,.096,.38],[3.01,.04,.116],[6.23,.021,.052],[9.8,.012,.021]]){
    const o=audio.createOscillator(),g=audio.createGain();
    o.frequency.value=hz*ratio;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.002);
    g.gain.exponentialRampToValueAtTime(.0001,t+decay);
    track(o,g);o.start(t);o.stop(t+decay+.01);
   }
  }
  function circle(x,y,r,color){
   c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function star(x,y,r,won){
   c.beginPath();
   for(let i=0;i<10;i++){
    const a=(i-2.5)*Math.PI/5,s=r*(i%2?.5:1);
    c.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s);
   }
   c.closePath();c.fillStyle=won?'#ffda29':'#fff5ce';c.fill();
   c.lineJoin='round';c.lineWidth=4;c.strokeStyle=won?'#e77a10':'#eda52e';c.stroke();
  }
  const slot=i=>300+(i-(total-1)/2)*58;
  function schedule(){
   if(!stopped&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function draw(now){
   frame=0;
   const elapsed=now-start,quiet=reduced.matches,preview=!quiet&&elapsed<dots.length*step+230;
   c.fillStyle='white';c.fillRect(0,0,600,600);
   c.lineCap=c.lineJoin='round';c.lineWidth=39;c.strokeStyle='#eef6fe';
   for(const path of guides)c.stroke(path);
   c.drawImage(ink.canvas,0,0);
   for(let i=next;i<dots.length;i++){
    const d=dots[i],age=quiet||next?240:elapsed-i*step;
    if(age<0)break;
    const scale=age<140?1.3*age/140:1+.3*Math.max(0,1-(age-140)/90);
    if(d.star)star(d.x,d.y,23*scale,true);
    else circle(d.x,d.y,10*scale,colors[i]);
   }
   if(choosing&&!closed){
    for(const d of [route[0],route[last]])circle(d.x,d.y,16,'#008d8c');
   }
   const target=choosing?null:dots[next];
   if(target){
    const r=quiet?25:25+4*Math.sin(elapsed*.009);
    circle(target.x,target.y,r+5,'#06ada834');
    if(target.star)star(target.x,target.y,25,true);
    else{
     circle(target.x,target.y,19,'#008d8c');
     const d=dots[next+1];
     c.save();c.translate(target.x,target.y);c.rotate(Math.atan2(d.y-target.y,d.x-target.x));
     c.strokeStyle='white';c.lineWidth=5;c.beginPath();c.moveTo(-4,-8);c.lineTo(5,0);c.lineTo(-4,8);c.stroke();c.restore();
    }
   }
   for(let i=0;i<total;i++)star(slot(i),34,21,i<earned);
   for(let i=flies.length-1;i>=0;i--){
    const f=flies[i],t=Math.min(1,Math.max(0,(now-f.at)/440));
    if(t===1||quiet){flies.splice(i,1);continue}
    star(f.x+(slot(f.index)-f.x)*t,f.y+(34-f.y)*t,24+11*Math.sin(t*Math.PI),true);
   }
   if(preview||flies.length||(!quiet&&target&&elapsed<4000))schedule();
  }
  function move(p){
   if(stopped||next===dots.length&&!previous)return;
   const from=previous||p;previous=p;
   // The visible trail follows the finger, independently of the generous
   // hit radius. Never connect separate touches, even between strokes.
   if(!car)ink.strokeStyle=colors[Math.min(next,last)];
   ink.beginPath();ink.moveTo(from.x,from.y);ink.lineTo(p.x,p.y);ink.stroke();
   schedule();
   if(next===dots.length)return;
   if(choosing&&!choose(p))return;
   const steps=Math.max(1,Math.ceil(distance(from,p)/9));
   for(let i=1;i<=steps;i++){
    const q={x:from.x+(p.x-from.x)*i/steps,y:from.y+(p.y-from.y)*i/steps};
    const d=dots[next];
    // Only the next dot is reachable. No jump across the loop of 8 or 9.
    if(distance(q,d)>(d.start?60:49))continue;
    next++;pop(d.star);schedule();
    if(d.star)flies.push({...d,at:performance.now(),index:earned++});
    if(next===dots.length){
     message('できたね！　★ '+earned+' / '+total);finish();return;
    }
    if(dots[next].start){message('つぎの みどりから！');return}
    message('★ '+earned+' / '+total+'　てんを つなごう');
   }
  }
  function stopSounds(){soundEpoch++;for(const o of sounds)try{o.stop()}catch{}}
  function visibility(){
   if(document.hidden){stopSounds();cancelAnimationFrame(frame);frame=0;previous=null}
   else schedule();
  }
  unlock();
  if(audio){
   clips.forEach(loadClip);
   loadClip(key).then(buffer=>{keyBuffer=buffer});
  }
  schedule();message(car?(closed?'すきな ところから なぞってね':'どちらの はしからでも いいよ'):'みどりから なぞってね');
  document.addEventListener('visibilitychange',visibility);
  return {
   begin(p){unlock();previous=null;if(choosing)anchor=-1;move(p)},move,
   stop(){stopped=true;cancelAnimationFrame(frame);stopSounds();document.removeEventListener('visibilitychange',visibility)}
  };
 }
 return {game,options,preview};
})();
