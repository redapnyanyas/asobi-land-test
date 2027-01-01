'use strict';
// One array per stroke. Each segment ends at a star, including the goal.
// A new stroke always has its own starting point, even where lines cross.
const DigitTrace=(()=>{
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
  [['M425 214 C425 51 171 51 171 214 C171 378 425 378 425 214','C435 335 396 430 253 508']]
 ];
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
 function game(c,digit,message,finish){
  const dots=sample(paths[digit]),total=dots.filter(d=>d.star).length;
  let next=0,earned=0,previous=null,frame=0,stopped=false,lastPop=-1;
  const start=performance.now(),step=Math.min(85,1280/dots.length),flies=[],sounds=new Set();
  function unlock(){
   try{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state!=='running')audio.resume().catch(()=>{});
   }catch{}
  }
  function pop(star){
   if(!audio||document.hidden)return;
   const t=audio.currentTime;
   if(!star&&t-lastPop<.055)return;
   lastPop=t;
   const o=audio.createOscillator(),g=audio.createGain(),hz=335*2**(1.55*next/dots.length);
   o.frequency.setValueAtTime(hz*.68,t);
   o.frequency.exponentialRampToValueAtTime(hz,t+.022);
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.095,t+.009);
   g.gain.exponentialRampToValueAtTime(.0001,t+(star?.23:.105));
   o.connect(g).connect(audio.destination);
   sounds.add(o);o.onended=()=>{sounds.delete(o);o.disconnect();g.disconnect()};
   o.start(t);o.stop(t+.25);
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
   for(const stroke of paths[digit])c.stroke(new Path2D(stroke.join('')));
   c.beginPath();
   for(let i=0;i<next;i++){
    const d=dots[i];if(d.start)c.moveTo(d.x,d.y);else c.lineTo(d.x,d.y);
   }
   c.lineWidth=24;c.strokeStyle='#fb6553';c.stroke();
   for(let i=next;i<dots.length;i++){
    const d=dots[i],age=quiet?240:elapsed-i*step;
    if(age<0)break;
    const scale=age<140?1.1*age/140:1+.1*Math.max(0,1-(age-140)/90);
    if(d.star)star(d.x,d.y,23*scale,true);
    else circle(d.x,d.y,10*scale,'#5f9ed4');
   }
   if(next){
    const p=dots[next-1];circle(p.x,p.y,13,'#fb6553');
    circle(p.x,p.y,7,'#fff6cf');
   }
   const target=dots[next];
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
   if(stopped||next===dots.length)return;
   const from=previous||p;previous=p;
   const steps=Math.max(1,Math.ceil(distance(from,p)/9));
   for(let i=1;i<=steps;i++){
    const q={x:from.x+(p.x-from.x)*i/steps,y:from.y+(p.y-from.y)*i/steps};
    const d=dots[next];
    // Only the next dot is reachable. No jump across the loop of 8 or 9.
    if(distance(q,d)>(d.start?39:30))continue;
    next++;pop(d.star);schedule();
    if(d.star)flies.push({...d,at:performance.now(),index:earned++});
    if(next===dots.length){
     message('できたね！　★ '+earned+' / '+total);finish();return;
    }
    if(dots[next].start){message('つぎの みどりから！');previous=null;return}
    message('★ '+earned+' / '+total+'　てんを つなごう');
   }
  }
  function stopSounds(){for(const o of sounds)try{o.stop()}catch{}}
  function visibility(){
   if(document.hidden){stopSounds();cancelAnimationFrame(frame);frame=0;previous=null}
   else schedule();
  }
  unlock();schedule();message('みどりから なぞってね');
  document.addEventListener('visibilitychange',visibility);
  return {
   begin(p){unlock();previous=null;move(p)},move,
   stop(){stopped=true;cancelAnimationFrame(frame);stopSounds();document.removeEventListener('visibilitychange',visibility)}
  };
 }
 return {game,paths};
})();
