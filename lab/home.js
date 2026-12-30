import {prism,jewel} from './prism.js?v=1';
'use strict';
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
(()=>{
 const btn=document.getElementById('appUpdate'),status=document.getElementById('updateStatus');
 function activated(worker){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(false),30000);
   function finish(ok){
    clearTimeout(timer);
    worker.removeEventListener('statechange',check);
    ok?resolve():reject(Error('update incomplete'));
   }
   function check(){
    if(worker.state==='activated')finish(true);
    else if(worker.state==='redundant')finish(false);
    else if(worker.state==='installed')worker.postMessage({type:'SKIP_WAITING'});
   }
   worker.addEventListener('statechange',check);check();
  });
 }
 btn.addEventListener('click',async()=>{
  if(btn.disabled)return;
  btn.disabled=true;status.textContent='こうしんを かくにんちゅう…';
  try{
   if(!navigator.onLine)throw Error('offline');
   if('serviceWorker' in navigator){
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
    if(!reg.installing&&!reg.waiting)await reg.update();
    const worker=reg.installing||reg.waiting||(reg.active?.state==='activating'?reg.active:null);
    if(worker){status.textContent='あたらしい あそびを よみこみちゅう…';await activated(worker)}
   }
   status.textContent='よみこみなおします';
   const u=new URL(location.href);u.searchParams.delete('refresh');
   if(u.href===location.href)location.reload();else location.replace(u.href);
  }catch{status.textContent='こうしんできなかったよ。あとで ためしてね';btn.disabled=false;}
 });
})();


document.querySelectorAll('nav canvas').forEach((el,k)=>{
 const c=el.getContext('2d'),tau=Math.PI*2;
 c.scale(2,2);
 function dot(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 function line(points,color,w){
  c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.beginPath();
  points.forEach(([x,y])=>c.lineTo(x,y));c.stroke();
 }
 const base=['#473774','#14486b','#723244','#3f227a'][k];
 const g=c.createRadialGradient(165,98,0,165,98,185);
 g.addColorStop(0,base);g.addColorStop(1,'#0d0f2c');c.fillStyle=g;c.fillRect(0,0,330,190);
 for(let i=1;i<88;i++)dot((i*73)%331,(i*i*31)%191,i%7?.65:1.25,'#ffffff65');
 c.globalCompositeOperation='lighter';
 if(k===0){
  const gem=prism(0);
  ['#ef001a','#00db15','#0021ed'].forEach((color,i)=>{
   jewel(c,gem,[165,129,201][i],i?115:74,.62,color,true);
  });
 }
 if(k===1){
  ['#3cfafe','#e875ff','#ffd27a'].forEach((color,i)=>{
   const wave=x=>94+Math.sin(x/59+i*2)*43;
   c.shadowBlur=16;c.shadowColor=color;
   line(Array.from({length:330},(_,x)=>[x,wave(x)]),color,1.7);
   for(let j=0;j<320;j++){const x=j*97%330;dot(x,wave(x)+Math.sin(j*87)*Math.cos(j*3)*15,j%3*.53,color+'bb')}
   const x=90+i*76,y=wave(x);dot(x,y,8,'white');c.strokeStyle=color;c.lineWidth=2;c.beginPath();c.arc(x,y,17,0,tau);c.stroke();
  });
 }
 if(k===2){
  c.globalCompositeOperation='source-over';
  c.translate(165,111);c.rotate(-.18);
  for(let y=28;y>=0;y--){
   c.fillStyle=y>23?'#7f243b':y>8?'#ec4542':'#ff9960';c.beginPath();c.ellipse(0,y,75,42,0,0,tau);c.fill();
  }
  for(let i=-3;i<=3;i++)dot(Math.sin(i*.39)*72,Math.cos(i*.39)*42+14,3.8,'#ffdb83');
  c.fillStyle='#fff1c7';c.beginPath();c.ellipse(0,0,70,38,0,0,tau);c.fill();
  for(const s of [-1,1]){
   const pts=[[s*24,-13],[s*81,-82]];
   line(pts,'#993e30',16);line(pts,'#ffca73',12);line([[s*23,-15],[s*80,-84]],'#fff1bd',4);
   c.fillStyle='#ffdc7e';c.font='bold 32px sans-serif';c.fillText('♪',s*113-12,-14);
  }
 }
 if(k===3){
  const colors=['#ff2f73','#ffbe1a','#54ff66','#25baff','#ad4dff'];
  for(let i=0;i<14;i++){
   const color=colors[i%5];c.shadowColor=color;c.shadowBlur=18;
   line(Array.from({length:32},(_,j)=>{
    const a=i+.03*j,r=7+a*5.85;return [165+Math.cos(a)*r*1.35,92+Math.sin(a)*r];
   }),color,7);
  }
  dot(165,92,6,'white');
 }
});
