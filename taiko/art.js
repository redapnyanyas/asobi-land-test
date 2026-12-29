'use strict';
const TaikoArt=(()=>{
 const cards={dog:[0,4],rabbit:[0,6],fox:[1,3],bear:[1,6],cat:[4,5],chick:[4,15],panda:[10,9],penguin:[10,15],
  car:[1,5],fire:[17,10],police:[23,4],bus:[10,0],ambulance:[11,5],
  candy:[11,3],cake:[1,8],pudding:[10,12],cookie:[10,2],choco:[11,12],
  ruby:[7,9],star:[5,7],bell:['s',6],deer:['s',4]};
 const defaults=['rabbit','bear','penguin','fox','panda','dog','cat','chick'];
 const themes=[['car','police','fire','ambulance','bus'],['candy','cake','pudding','cookie','choco'],['ruby','star','blue','pink','green']];
 const pics=new Map(),sheets=new Map(),ink='#633b25',tau=2*Math.PI;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function surface(el){
  const w=el.clientWidth,h=el.clientHeight,r=Math.min(2,devicePixelRatio),c=el.getContext('2d');
  if(el.width!==Math.round(w*r)||el.height!==Math.round(h*r)){el.width=Math.round(w*r);el.height=Math.round(h*r)}
  c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h);c.lineCap=c.lineJoin='round';return [c,w,h];
 }
 function load(src){
  if(!sheets.has(src)){
   const img=new Image();img.src=src;
   sheets.set(src,img.decode().then(()=>img));
  }
  return sheets.get(src);
 }
 function tile(img,k){
  const el=document.createElement('canvas');el.width=el.height=232;
  const c=el.getContext('2d'),w=img.width/(k==null?1:4),h=img.height/(k==null?1:4);
  const f=232/Math.max(w,h);k??=0;
  c.drawImage(img,k%4*w,Math.floor(k/4)*h,w,h,(232-w*f)/2,(232-h*f)/2,w*f,h*f);
  return el;
 }
 async function init(){
  await Promise.all(Object.entries(cards).map(async ([key,[sheet,k]])=>{
   const src=sheet==='s'?'sticker-art-01.webp':'word-art/words-'+String(sheet).padStart(2,'0')+'.webp?v=2';
   pics.set(key,tile(await load(src),k));
  }));
  for(const [name,color] of [['blue','#148df2'],['green','#00ac85'],['pink','#cc4cdd']]){
   const el=tile(pics.get('ruby')),c=el.getContext('2d');
   c.globalCompositeOperation='color';c.fillStyle=color;c.fillRect(0,0,232,232);
   c.globalCompositeOperation='destination-in';c.drawImage(pics.get('ruby'),0,0);pics.set(name,el);
  }
  sheets.clear();
 }
 async function custom(value){
  const im=new Image();im.src=await AsobiWordCardArt.transparentBackground(value);await im.decode();
  if(!im.width||!im.height||im.width*im.height>4194304)throw Error('size');
  return tile(im);
 }
 function draw(c,key,x,y,s,a=0){
  const img=typeof key==='string'?pics.get(key):key;if(!img)return;
  c.save();c.translate(x,y);c.rotate(a);c.drawImage(img,-s/2,-s/2,s,s);c.restore();
 }
 function shape(c,fill,stroke,line){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
 }
 function oval(c,x,y,w,h,...paint){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);shape(c,...paint);
 }
 function box(c,x,y,w,h,r,...paint){
  c.beginPath();c.roundRect(x,y,w,h,r);shape(c,...paint);
 }
 function star(c,x,y,r,color,n=4){
  c.beginPath();
  for(let i=0;i<n*2;i++){
   const a=Math.PI*i/n-Math.PI/2,f=i%2?r*(n===5?.5:.32):r;
   c.lineTo(x+f*Math.cos(a),y+f*Math.sin(a));
  }
  c.closePath();shape(c,color);
 }
 function label(c,txt,x,y,s,color='#fff9db',line=ink){
  c.font='900 '+s+'px "Hiragino Maru Gothic ProN","Noto Sans CJK JP",sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  if(line){c.strokeStyle=line;c.lineWidth=s*.19;c.strokeText(txt,x,y)}
  c.fillText(txt,x,y);
 }
 function gradient(c,y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
 }
 function icon(el,key){
  const [c,w,h]=surface(el),s=Math.min(w,h);
  draw(c,key,w/2,h/2,s);
  if(key==='ruby'){star(c,w/2+s*.42,h*.18,s*.14,'#ffbc14');star(c,w/2-s*.48,h*.67,s*.1,'#ffbc14')}
 }
 function snow(el){
  const [c,w,h]=surface(el),s=Math.min(w,h);
  c.fillStyle=gradient(c,0,h*.77,'#175c80','#339aab','#9ddeda','#ffefc9');c.fillRect(0,0,w,h);
  for(let i=0;i<125;i++){
   const x=w*(i*.618%1),y=h*(i*i*.414%1)*.82;
   if(i%7)oval(c,x,y,1+i%3,1+i%3,'#ffffff96');
   else star(c,x,y,s*(.009+i%4*.003),'#fff7b5');
  }
  for(let j=0;j<2;j++){
   const y=h*(.63+j*.13);
   oval(c,w*(.25+j*.55),y+h*.26,w*.88,h*.27,j?'#fafffb':'#d4f3f3');
   for(let i=0;i<15;i++){
    const x=w*((i*.153+.021+j*.07)%1),b=y+Math.pow(x/w-.25-j*.55,2)*h*.2,size=s*(.09+(i*7%13)*.011);
    c.save();c.translate(x,b);c.scale(size,size);
    for(let k=0;k<3;k++){
     const top=-.6-k*.23,d=.36-k*.066;
     for(let f=0;f<2;f++){
      const bottom=top+.62-f*.14;
      c.beginPath();c.moveTo(0,top);c.lineTo(d*(1-f*.2),bottom);c.quadraticCurveTo(0,bottom+.11,-d*(1-f*.2),bottom);c.closePath();
      shape(c,f?'#ecfffa':j?'#327f72':'#68afa4');
     }
    }
    c.restore();
   }
  }
  oval(c,w*.46,h*1.06,w,h*.26,'#e5f7f7');
  for(let i=0;i<45;i++)oval(c,w*(i*.619%1),h*(.83+.17*(i*.34%1)),s*.009,s*.004,'#bedee7');
  const step=s*.085;
  c.beginPath();
  for(let x=0;x<=w;x+=2)c.lineTo(x,s*(.009+.045*Math.sin(x/w*Math.PI*3)**2));
  shape(c,null,'#264c52',s*.006);
  for(let x=step*.34,i=0;x<w;x+=step,i++){
   const y=s*(.009+.045*Math.sin(x/w*Math.PI*3)**2);
   box(c,x-s*.008,y,s*.016,s*.021,2,'#345457');
   oval(c,x,y+s*.03,s*.014,s*.019,['#ffdc62','#ff9572','#91efbf','#fff5be'][i%4],'#fff5ba',1.5);
  }
 }
 function drum(c,x,y,w,h,dual,pulse=0,rim=false,poster=false){
  c.save();c.translate(x,y);c.scale(w/400,h/220);
  oval(c,0,90,185,19,'#32628530');
  box(c,-191,-25,382,116,55,gradient(c,15,77,'#902f29','#e45132','#ac3427'),ink,5);
  oval(c,0,39,190,62,'#a23c29',ink,4);
  oval(c,0,30,190,62,'#ef643d','#873521',3);
  for(let i=-4;i<=4;i++){
   const u=i*40,dy=24*Math.sqrt(1-(u/185)**2);
   star(c,u,60+dy,7,'#ffe1a3');
  }
  c.save();c.translate(0,pulse*4);
  oval(c,0,-19,194,86,'#bc6538',ink,5);
  oval(c,0,-24,194,82,dual?(rim&&pulse?'#a9f8ff':'#5ec6da'):'#ffc662',ink,5);
  for(let i=0;i<32;i++){
   const a=tau*i/32;
   if(dual&&Math.abs(Math.sin(a))<.27)continue;
   oval(c,181*Math.cos(a),-24+75*Math.sin(a),4,3.2,'#8a4f2e');
  }
  oval(c,0,-24,dual?134:164,dual?56:66,gradient(c,-85,129,'#f9b08c','#ffe9c1','#fff5d3'),ink,4);
  oval(c,0,-23,dual?126:155,dual?50:60,null,'#ea8164',2);
  if(pulse&&!rim)oval(c,0,-24,dual?132:162,dual?54:64,'rgba(255,255,241,'+pulse*.88+')');
  if(poster){
   star(c,0,-25,42,'#ee5c3d',5);
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(132,-65);c.rotate(.81);
    box(c,-11,-97,22,143,11,'#ffcd7c',ink,4);box(c,-11,-96,22,45,9,'#f06038',ink,4);c.restore();
   }
  }else{
   label(c,'どん',0,-28,40,'#b83322',null);
   if(dual)for(const side of [-1,1])label(c,'かっ',side*164,-27,22,'#124b63',null);
  }
  c.restore();c.restore();
 }
 function poster(el,cast){
  const [c,w,h]=surface(el),s=Math.min(w/3.24,h*.9);
  for(const side of [-1,1]){
   const x=w/2+side*s*1.05;
   oval(c,x,h*.88,s*.36,s*.056,'#22455625');
   draw(c,cast[side===-1?0:1]||'deer',x,h*.88-s*.47,s,-side*.13);
   label(c,'♪',x+side*s*.38,h*.22,s*.24,'#ffce52');
  }
  drum(c,w/2,h*.88-s*.35,s*1.32,s*.74,false,0,false,true);
 }
 function note(c,x,y,r,rim){
  const dark=rim?'#195478':'#86291d',color=rim?'#4acce9':'#ff583e';
  oval(c,x,y,r,r,color,dark,r*.105);
  oval(c,x,y,r*.84,r*.84,null,'#fff2cb',r*.07);
  if(rim)oval(c,x,y,r*.46,r*.46,'#fff8e3',dark,r*.085);
  else oval(c,x-r*.28,y-r*.33,r*.23,r*.15,'#ffb59a');
 }
 function capacity(cast){
  return Math.min(cast.length,Math.min(innerWidth,innerHeight)>=600?8:5);
 }
 function dancers(cast,round){
  const limit=capacity(cast);
  return Math.min(limit,1+Math.floor(round.stats().hits/round.notes.length*limit));
 }
 const clamp=x=>Math.min(1,Math.max(0,x));
 // Reserve space for the final cast and the road from the first beat.
 // The current score never participates in sizing the pictures.
 function layout(cast,w,base){
  const limit=capacity(cast),two=base>w*.46&&limit>3;
  const cols=two?Math.ceil(limit/2):limit;
  const side=!two&&base*cols<.84*w;
  const size=Math.min(w/(cols*1.1+.28),base*(two?.292:side?.62:.5),w*.3);
  const textY=side?base*.39:base*(two?.09:.134);
  const textSize=Math.min(base*(side?.29:.195),w*.052);
  return {cols,size,textY,textSize};
 }
 // Alternate steps, mirrored hops and a travelling wave every four beats.
 function dance(c,key,i,x,floor,s,phase,combo,cheer,entry){
  const move=!reduced.matches,dir=i%2?-1:1;
  const bar=Math.floor(phase/4)%3;
  const p=phase-(bar===2?i*.17:0);
  const sway=Math.sin(p*Math.PI),lift=(1-Math.cos(tau*p))/2;
  const hop=bar===0?.105:bar===1?.21:.16;
  const bounce=move?Math.min(.31,lift*(hop+(combo>=5?.035:0))+cheer*.12+entry*.18):0;
  const dx=move?(bar===1?.036*dir:.076)*sway:0;
  const tilt=move?(bar===1?dir*(lift-.35)*.42:sway*(bar===2?.31:.2))+entry*.32*dir:0;
  const cx=x+s*dx,cy=floor-s*(.51+bounce);
  oval(c,cx,floor-s*.04,s*(.32-bounce*.3),s*.052,'#17405740');
  draw(c,key,cx,cy,s,tilt);
  if(!move)return;
  if(cheer>.15||entry>.1){
   const f=Math.max(cheer,entry);
   star(c,cx-dir*s*.4,cy-s*.32,s*.115*f,'#fff28d');
   star(c,cx+dir*s*.43,cy-s*.08,s*.075*f,'#fffce4');
  }
  if((i+Math.floor(phase/2))%3===0){
   const a=phase/2-Math.floor(phase/2);
   c.save();c.globalAlpha=Math.sin(a*Math.PI);
   label(c,i%2?'♫':'♪',cx+dir*s*.39,cy-s*(.17+.32*a),s*.25,i%2?'#ffcae0':'#ffe078');
   c.restore();
  }
 }
 function concert(c,w,base,g,t,phase,layout){
  const {items,gift,cast,round}=g,{size,cols}=layout;
  const count=dancers(cast,round),{combo}=round.stats(),motion=!reduced.matches;
  const road=gift===0,ground=base-size*.285;
  const last=items[items.length-1],age=last?t-last.t:10;
  const cheer=last?.rank===0?Math.sin(Math.PI*clamp(age/.36)):0;
  // Keep rewards below the dancers' feet. New items never resize the older ones.
  if(road){
   box(c,0,ground,w,base-ground,0,'#527586');
   for(let i=0;i<w;i+=34)box(c,i,ground+size*.14,18,2,1,'#ffecc5');
   const n=Math.min(items.length,12,Math.floor(w/(size*.46)));
   for(let i=0;i<n;i++){
    const x=(w+size*.4)*(1-((motion?(t+4)*.135:0)+i/n)%1)-size*.2;
    draw(c,items[items.length-1-i].key,x,ground+size*.1,size*.39);
   }
  }else{
   const d=Math.min(size*.31,w/15);
   for(let i=0;i<Math.min(14,items.length);i++){
    const item=items[items.length-1-i],x=w/2+(i%2?-1:1)*(.5+Math.floor(i/2))*d;
    draw(c,item.key,x,base-d*.51,d,(i%3-1)*.14);
   }
   for(let i=items.length-1;i>=0;i--){
    const it=items[i],a=clamp((t-it.t)/1.24);
    if(a>=1)break;
    if(!motion)continue;
    const x=w*(.08+.84*((i+1)*.618%1))+Math.sin(tau*a)*size*.12;
    const y=ground*a*a;
    c.save();c.globalAlpha=Math.min(1,(1-a)*6,a*7);
    draw(c,it.key,x,y,size*.46,a*3);
    if(gift===2)star(c,x+size*.19,y-size*.1,size*.1,'#fff9a6');
    c.restore();
   }
  }
  for(let i=count-1;i>=0;i--){
   const row=Math.floor(i/cols),col=i%cols,len=Math.min(cols,count-row*cols);
   const join=g.joined[i]??-10;
   const entry=motion?1-clamp((t-join)/.39):0;
   // Slide the row sideways to welcome each newcomer.
   const latest=g.joined[row*cols+len-1]??-10;
   const slide=motion&&len>1?1-clamp((t-latest)/.35):0;
   const x=w/2+(col-(len-1)/2+(col<len-1?.5:0)*slide**2)*size*1.065;
   c.save();c.globalAlpha=1-entry**3;
   dance(c,cast[i],i,x,ground-row*size*1.21,size,phase,combo,cheer,entry);
   c.restore();
  }
  if(!motion)return;
  const f=clamp((t-g.partyAt)/1.12);
  if(f<1){
   c.save();c.globalAlpha=1-f*f;
   for(let i=0;i<32;i++){
    const side=i%2?1:-1,travel=w*(.04+.45*f*(.5+i%7/8));
    const y=ground*(1-(3.7+i%5*.19)*f*(1-f))+(i%3)*size*.08;
    c.save();c.translate(side===1?travel:w-travel,y);c.rotate(i+f*9);
    box(c,-size*.022,-size*.06,size*.044,size*.12,1,['#ffb242','#fff8aa','#ff8598','#9affdd'][i%4]);
    c.restore();
   }
   c.restore();
  }
 }
 // Draw below the upcoming notes: even a fast next beat stays readable.
 function hitArt(c,x,y,r,g,t){
  const age=t-g.judgeAt;
  if(age<0||age>.48)return;
  const best=g.rank===0,good=g.rank===1;
  const color=best?'#ffcb31':good?'#65efff':'#ffcdab';
  const f=reduced.matches?.24:clamp(age/.48),e=1-(1-f)**3;
  c.save();c.translate(x,y);c.globalAlpha=1-f*f;
  if(best){
   const rays=16;
   c.beginPath();
   for(let i=0;i<rays*2;i++){
    const a=tau*i/(rays*2)+e*.16,d=r*(i%2?.89:1.3+.55*e);
    c.lineTo(d*Math.cos(a),d*Math.sin(a));
   }
   c.closePath();shape(c,'#ffab26','#fff083',r*.063);
   oval(c,0,0,r*.94,r*.94,'#fff6ae','#fff',r*.09);
   star(c,0,0,r*.78,'#ff8c19',5);star(c,0,0,r*.5,'#fffad8',5);
   for(let i=0;i<9;i++){
    const a=tau*i/9,d=r*(1.1+e*(1+i%3*.32));
    star(c,Math.cos(a)*d,Math.sin(a)*d,r*(.31-f*.19),i%2?'#fffce3':'#ffcf3c',i%2?4:5);
   }
  }else if(good){
   oval(c,0,0,r*.95,r*.95,'#057fa6','#b9faff',r*.11);
   oval(c,0,0,r*(1.05+e*.68),r*(1.05+e*.68),null,color,r*.09);
   label(c,'♪',0,-r*.08,r*1.28,'white',null);
   for(let i=0;i<6;i++){
    const a=tau*i/6,d=r*(1.22+e*.84);
    oval(c,Math.cos(a)*d,Math.sin(a)*d,r*.13,r*.13,'#98faff','#fff',r*.045);
   }
  }else oval(c,0,0,r*(.75+.48*e),r*(.75+.48*e),null,color,r*.12);
  c.restore();
 }
 function stage(el,pad,g,t){
  const [c,w,h]=surface(el),{round,beat,level,cast,items,gift}=g;
  const {combo}=round.stats(),motion=!reduced.matches;
  const laneH=Math.min(h*.37,w*.23),base=h-laneH,mid=base+laneH*.5;
  const goal=Math.max(laneH*.65,w*.17),speed=(w-goal)/round.travel;
  const r=Math.min(laneH*.36,beat*speed*(level<2?.78:.43)),phase=t/beat;
  const plan=layout(cast,w,base),{textY,textSize}=plan;
  concert(c,w,base,g,t,phase,plan);
  box(c,2,base+2,w-4,laneH-4,laneH*.28,'#413045','#723d23',4);
  box(c,5,base+5,w-10,laneH-10,laneH*.24,null,'#ffcd73',2);
  for(let i=goal+speed*beat*(Math.ceil(phase)-phase);i<w-10;i+=speed*beat)
   oval(c,i,mid,2,2,'#ffffff70');
  const until=round.notes.find(n=>!n.done)?.at-t,soon=until<.24&&until>-.14;
  oval(c,goal,mid,r*1.18,r*1.18,soon?'#ffe07a':'#776368','#ffec97',3);
  oval(c,goal,mid,r*.84,r*.84,null,'#ffe98a',2);
  hitArt(c,goal,mid,r,g,t);
  c.save();c.beginPath();c.rect(7,base+4,w-14,laneH-8);c.clip();
  for(const n of round.notes){
   if(n.done)continue;
   const x=goal+(n.at-t)*speed;if(x>w+r)break;
   if(n.duration){
    const left=Math.max(goal,x),right=x+n.duration*speed;
    box(c,left-r,mid-r,right-left+2*r,2*r,r,'#ffbc24','#ffed9c',3);
    label(c,String(5-n.count),left,mid,r*1.12,'#703309',null);
   }else note(c,x,mid,r,n.rim);
  }
  c.restore();
  if(t<-.17&&g.judgeAt< -1)label(c,String(Math.min(4,Math.ceil(-phase))),goal,textY,Math.min(w*.12,textSize*1.35),'#fff7c8');
  else if(t-g.judgeAt<.48){
   const pop=motion?Math.sin(Math.PI*clamp((t-g.judgeAt)/.32)):0;
   const color=['#ffeb60','#abfaff','#ffdfbd'][g.rank];
   label(c,g.judge,Math.max(goal,w*.17),textY,textSize*(g.rank===0?1.03+.13*pop:.91+.07*pop),color,g.rank===1?'#145472':'#753611');
  }
  if(combo>=2)label(c,combo+' コンボ',w*.845,textY,Math.min(w*.046,textSize*.92),'#fff9e9');
  const [d,pw,ph]=surface(pad);
  const pulse=clamp(1-(t-g.tapAt)/.15);
  drum(d,pw/2,ph/2,pw,ph,level>=2,pulse,g.rim);
  if(soon&&level<2)oval(d,pw*.5,ph*.39,pw*.39,ph*.27,null,'#fff993',Math.min(ph*.035,10));
  if(t-g.tapAt<.24&&motion){
   const f=clamp((t-g.tapAt)/.24);
   oval(d,g.x*pw,g.y*ph,8+ph*.28*f,8+ph*.2*f,null,'rgba(255,255,245,'+(1-f)+')',5);
  }
 }
 function result(el,g,seconds){
  const [c,w,h]=surface(el),{gift,items,cast,round}=g,n=items.length;
  const t=reduced.matches?6:seconds;
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*w/h))),rows=Math.ceil(n/cols);
  const s=Math.min(h*.61/Math.max(1,rows),w*.91/cols,w*.25,h*.35);
  const floor=h*.94,base=floor-s*rows;
  const cnt=dancers(cast,round);
  const animal=Math.min(h*.235,w/(capacity(cast)*1.09+.3));
  for(let i=0;i<cnt;i++)dance(c,cast[i],i,w/2+(i-(cnt-1)/2)*animal*1.08,base*.52+animal*.55,animal,t/g.beat,round.stats().max,0,0);
  if(gift===0){
   box(c,w*.025,base,w*.95,rows*s+4,10,'#607880');
   for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++)
    box(c,w/2+(i-cols*.5)*s-1,base+j*s+s*.11,2,s*.78,1,'#fff2d6');
  }else if(gift===1){
   oval(c,w/2,floor,w*.48,h*.054,'#b1dbe1',ink,2);
   oval(c,w/2,floor-h*.03,w*.48,h*.05,'#fff','#478a9e',2);
  }else{
   box(c,w*.03,floor-h*.13,w*.94,h*.17,9,'#bd4b2d',ink,3);
   box(c,w*.02,floor-h*.16,w*.96,h*.06,4,'#ffbf39',ink,2);
  }
  for(let i=0;i<n;i++){
   const age=t-i*1.65/n;if(age<0)break;
   const row=Math.floor(i/cols),len=Math.min(cols,n-row*cols);
   const off=gift?(cols-len)/2:Math.floor((cols-len)/2);
   const x=w/2+(i%cols+off-(cols-1)*.5)*s,y=floor-s*(row+.53);
   const f=Math.min(1,age/.53);
   if(!gift)draw(c,items[i].key,x+(w+s-x)*(1-f)**2,y,s*.93);
   else{
    const bounce=Math.min(1,Math.max(0,(age-.53)/.25));
    draw(c,items[i].key,x,(y+s)*f*f-s-s*.28*Math.sin(Math.PI*bounce),s*1.03,(i%5-2)*.14+3*(1-f));
   }
  }
  if(gift===2){box(c,w*.46,h*.83,w*.08,h*.14,5,'#ffcd42',ink,2);oval(c,w*.5,h*.89,4,5,ink)}
  if(round.stats().full)for(let i=0;i<32;i++)star(c,w*(i*.618%1),h*((i*.371+t*.4)%1),Math.min(w,h)*.036,['#ffbb27','#f87047','#42bcac'][i%3],5);
 }
 return {dancers,init,custom,icon,snow,poster,stage,result,defaults,themes};
})();
