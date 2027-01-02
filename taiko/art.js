'use strict';
const TaikoArt=(()=>{
 const cards={cow:[0,7],egg:[2,14],sheep:[null],dog:[0,4],rabbit:[0,6],fox:[1,3],bear:[1,6],cat:[4,5],chick:[4,15],panda:[10,9],penguin:[10,15],
  car:[1,5],fire:[17,10],police:[23,4],bus:[10,0],ambulance:[11,5],
  candy:[11,3],cake:[1,8],pudding:[10,12],cookie:[10,2],choco:[11,12],
  ruby:[7,9],star:[5,7],ghost:['s',0],bat:['s',1],witchCat:['s',3],partyCake:['s',12],bell:['s',6],deer:['s',4]};
 const defaults=['rabbit','bear','penguin','fox','panda','dog','cat','chick','cow','sheep'];
 const themes=[['car','police','fire','ambulance','bus'],['candy','cake','pudding','cookie','choco'],['ruby','star','blue','pink','green']];
 const bundles=[['sports-car','monster-truck','gold-dump'],['partyCake','chocolate-cake','deluxe-parfait'],['rainbow-diamond','rainbow-heart','brooch']];
 const bonus=['shinkansen','wedding-cake','brilliant'];
 const tiers=[
  {value:10,keys:bundles,scale:1.5},
  ...[50,100].map(value=>({value,keys:bonus.map(k=>[k]),scale:1.95}))
 ];
 const scales=new Map();
 for(const {keys,value,scale} of tiers)for(const k of keys.flat())scales.set(k+value,scale);
 const prizeScale=key=>scales.get(key)||1;
 function largest(items){
  let scale=1;
  for(const it of items)scale=Math.max(scale,prizeScale(it.key));
  return scale;
 }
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
   const src=sheet===null?'word-art/sheep.webp':sheet==='s'?'sticker-art-01.webp':'word-art/words-'+String(sheet).padStart(2,'0')+'.webp?v=2';
   pics.set(key,tile(await load(src),k));
  }));
  for(const [name,color] of [['blue','#148df2'],['green','#00ac85'],['pink','#cc4cdd']]){
   const el=tile(pics.get('ruby')),c=el.getContext('2d');
   c.globalCompositeOperation='color';c.fillStyle=color;c.fillRect(0,0,232,232);
   c.globalCompositeOperation='destination-in';c.drawImage(pics.get('ruby'),0,0);pics.set(name,el);
  }
  // Reuse the candy wrapper and Halloween stickers in the reward tray.
  for(const [name,tint] of [['ghost','#9858e1'],['witchCat','#ffae34'],['bat','#ff914b']]){
   const el=tile(pics.get('candy')),c=el.getContext('2d');
   c.globalCompositeOperation='source-atop';
   oval(c,116,116,49,50,tint,ink,6);
   draw(c,name,116,116,88,-.25);
   pics.set(name+'Candy',el);
  }
  await Promise.all(bundles.flat().filter(k=>!pics.has(k)).map(async k=>{
   pics.set(k,tile(await load('word-art/'+k+'.webp')));
  }));
  await Promise.all(bonus.map(async k=>{
   pics.set(k,tile(await load('taiko/'+k+'.webp')));
  }));
  // Bake the decorations once. Each bundle costs one image draw during play.
  for(const {value,keys} of tiers){
   for(const key of keys.flat()){
    const el=document.createElement('canvas');el.width=el.height=232;
    const c=el.getContext('2d');
    draw(c,key,116,114,228);
    star(c,33,54,26,'#ffb000');star(c,190,38,32,'#ffb000');
    if(value===100)star(c,116,42,36,'#ffda29',5);
    box(c,87,158,141,66,25,ink);
    label(c,'×'+value,157,192,48,'#fff3a0',null);
    pics.set(key+value,el);
   }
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
 function icon(el,key){
  const [c,w,h]=surface(el),s=Math.min(w,h);
  if(key==='drum')return drum(c,w/2,h/2,Math.min(w,h*1.55),Math.min(h,w/1.55),true,0,false,true);
  draw(c,key,w/2,h/2,s);
  if(key==='ruby'){star(c,w/2+s*.42,h*.18,s*.14,'#ffbc14');star(c,w/2-s*.48,h*.67,s*.1,'#ffbc14')}
 }
 // Match the touch region, drum labels and ripples to the painted drumhead.
 const head={x:.5,y:.393,rx:.334,ry:.245};
 // Fit a single view of the drum inside the full, forgiving touch area.
 const aspect=1.9;
 function drumFit(w,h){
  const width=Math.min(w,h*aspect),height=width/aspect;
  return {width,height,left:(w-width)/2,top:(h-height)/2};
 }
 function rimHit(x,y,w,h){
  const {width,height,left,top}=drumFit(w,h);
  const u=(x*w-left)/width,v=(y*h-top)/height;
  return Math.hypot((u-head.x)/head.rx,(v-head.y)/head.ry)>1;
 }
 // Project every circular edge using the same axes as the playable drumhead.
 // Keep the shell in a separate canvas so only taps and labels change per frame.
 const shell=document.createElement('canvas');
 shell.width=shell.height=0;
 function drumShell(w,h){
  const scale=Math.min(2,devicePixelRatio),width=Math.round(w*scale),height=Math.round(h*scale);
  if(shell.width===width&&shell.height===height)return shell;
  shell.width=width;shell.height=height;
  const c=shell.getContext('2d');
  c.setTransform(scale,0,0,scale,w*head.x*scale,h*head.y*scale);
  c.lineJoin='round';
  const rx=w*head.rx*1.44,ry=h*head.ry*1.44,depth=h*.21,line=h*.014;
  // The lower hoop and the red shell follow the same front arc as the rim.
  function band(y,color){
   c.beginPath();
   c.ellipse(0,y,rx,ry,0,0,Math.PI);
   c.lineTo(-rx,0);c.lineTo(rx,0);c.closePath();
   shape(c,color,ink,line);
  }
  band(depth,'#ffbf36');
  band(depth*.78,'#ed4033');
  for(let i=-3;i<=3;i++){
   const a=i*.316;
   c.save();
   c.translate(rx*Math.sin(a),ry*Math.cos(a)+depth*.39);
   c.transform(Math.cos(a),-ry/rx*Math.sin(a),0,1,0,0);
   if(i%2){
    star(c,0,0,h*.069,'#ffda40',5);
    c.lineWidth=line*.65;c.strokeStyle=ink;c.stroke();
   }else oval(c,0,0,h*.024,h*.024,'#fff7df');
   c.restore();
  }
  oval(c,0,0,rx,ry,'#23b6c6',ink,line);
  oval(c,0,0,rx*.847,ry*.847,'#fff5df','#eb4433',line);
  for(let i=0;i<12;i++){
   const a=i*tau/12,x=rx*.922*Math.cos(a),y=ry*.922*Math.sin(a),r=h*.021;
   oval(c,x,y,r,r,'#ffc22e',ink,line*.56);
   oval(c,x-r*.26,y-r*.28,r*.28,r*.28,'#fffae0');
  }
  return shell;
 }
 function drum(c,x,y,w,h,dual,pulse=0,rim=false,poster=false){
  c.save();c.translate(x,y);
  const top=-h*.5,cy=top+head.y*h;
  oval(c,0,h*.4,w*.406,h*.095,'#315f782c');
  c.translate(0,h*pulse*.018);
  c.drawImage(drumShell(w,h),-w*.5,top,w,h);
  if(poster){
   star(c,0,cy,h*.192,'#f34f3c',5);
   for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(w*.28,-h*.345);c.rotate(.81);
    box(c,-h*.047,-h*.32,h*.094,h*.6,h*.047,'#ffd689',ink,h*.024);
    box(c,-h*.047,-h*.32,h*.094,h*.19,h*.047,'#ee6941',ink,h*.024);c.restore();
   }
  }else{
   if(dual){
    oval(c,0,cy,w*head.rx,h*head.ry,'#fff2d1','#ed7956',h*.014);
    for(const side of [-1,1]){
     const sx=side*w*.402;
     oval(c,sx,cy,w*.065,h*.119,pulse&&rim?'#a4ecff':'#42c8d7',ink,h*.012);
     label(c,'かっ',sx,cy,Math.min(w*.053,h*.115),'#123e52',null);
    }
   }
   if(pulse&&!rim)oval(c,0,cy,w*.326,h*.234,'rgba(255,255,245,'+pulse*.8+')');

  }
  c.restore();
 }
 function poster(el,cast){
  const [c,w,h]=surface(el),s=Math.min(w/3.24,h*.9);
  for(const side of [-1,1]){
   const x=w/2+side*s*1.05;
   oval(c,x,h*.88,s*.36,s*.056,'#22455625');
   draw(c,cast[side===-1?0:1]||'deer',x,h*.88-s*.47,s,-side*.13);
   label(c,'♪',x+side*s*.38,h*.22,s*.24,'#ffce52');
  }
  drum(c,w/2,h*.88-s*.35,s*1.32,s*1.32/aspect,false,0,false,true);
 }
 function note(c,x,y,r,rim){
  const dark=rim?'#195478':'#86291d',color=rim?'#4acce9':'#ff583e';
  oval(c,x,y,r,r,color,dark,r*.105);
  oval(c,x,y,r*.84,r*.84,null,'#fff2cb',r*.07);
  if(rim)oval(c,x,y,r*.46,r*.46,'#fff8e3',dark,r*.085);
  else oval(c,x-r*.28,y-r*.33,r*.23,r*.15,'#ffb59a');
 }
 const clamp=x=>Math.min(1,Math.max(0,x));
 // Reserve space for the final cast and the road from the first beat.
 // The current score never participates in sizing the pictures.
 function layout(cast,w,base){
  const limit=cast.length,two=base>w*.46&&limit>3;
  const cols=two?Math.ceil(limit/2):limit;
  const side=!two&&base*cols<.84*w;
  const size=Math.min(w/(cols*1.1+.28),base*(two?.292:side?.62:.5),w*.3);
  const textY=side?base*.39:base*(two?.09:.134);
  const textSize=Math.min(base*(side?.29:.195),w*.052);
  return {cols,size,textY,textSize};
 }
 // All the performers share the music clock. A step rocks about the feet,
 // followed by a short lift and landing, with no change of card size.
 const danceAmount=.6; // Scale the dance only. Keep entrances and the music clock unchanged.
 function groove(phase,i,car=false){
  const dir=i%2?-1:1,slow=reduced.matches;
  const p=phase-(car?.12*i:0);
  const sway=danceAmount*Math.sin(Math.PI*p),lift=danceAmount*Math.max(0,Math.sin(Math.PI*(p-Math.floor(p))))**2;
  if(slow)return {turn:.06*Math.sin(phase*Math.PI*.5),lift:0,step:0};
  return {turn:dir*sway*(car?.31:.44),lift,step:sway*(car?.05:.14)};
 }
 // Four beats together, four alternating jumps, then a wave along the row.
 function dance(c,key,i,x,floor,s,phase,combo,cheer,entry,compact=false,notes=true){
  const dir=i%2?-1:1;
  const bar=(phase%12+12)%12;
  const wave=clamp(Math.min(bar-8,12-bar));
  const pairs=clamp(Math.min(bar-4,8-bar));
  const p=phase-wave*i*.135;
  const {turn,lift,step}=groove(p,i);
  const accent=(1+dir*Math.sin(Math.PI*p))*.5;
  const hop=lift*(.25+pairs*(accent*.32-.15)+wave*.1+(combo>=5?.05:0));
  const bounce=reduced.matches?0:hop+cheer*.18*danceAmount;
  let rise=bounce,tilt=turn*(1+.22*pairs),travel=step;
  if(compact){rise*=.68;tilt*=.66;travel*=.55}
  if(entry>0){
   // Start completely behind the floor. Rise, land, rebound, then join the beat.
   const t=1-entry,up=clamp(t/.36),down=clamp((t-.36)/.32);
   const rebound=clamp((t-.68)/.32);
   rise=1.74*up*(2-up)-1.22-.52*down*down+.15*Math.sin(rebound*Math.PI)+bounce*rebound;
   tilt=dir*(.36*Math.sin(t*tau)-.12)*(1-rebound)+tilt*rebound;
   travel*=rebound;
   c.save();c.beginPath();c.rect(x-s,0,s*2,floor);c.clip();
  }
  const cx=x+s*travel,cy=Math.max(s*.57,floor-s*(.52+rise));
  const shadow=clamp((floor-cy)/s-.52);
  oval(c,cx,floor-s*.035,s*(.33-shadow*.32),s*.05,'#17405740');
  draw(c,key,cx,cy,s,tilt);
  const f=Math.max(cheer,Math.sin(entry*Math.PI));
  if(!reduced.matches&&f>0){
   star(c,cx-dir*s*(.32+.15*f),cy-s*.32,s*.115*f,'#fff28d');
   star(c,cx+dir*s*(.4+.12*f),cy-s*.08,s*.075*f,'#fffce4');
  }
  if(entry>0)c.restore();
  if(!notes||reduced.matches||entry>.72)return;
  const a=(phase*.5+i*.45)%1;
  if(a>0){
   c.save();c.globalAlpha*=Math.sin(a*Math.PI)**2;
   label(c,i%2?'♫':'♪',cx+dir*s*(.33+.13*a),cy-s*(.12+.34*a),s*.25,i%2?'#ffcae0':'#ffe078');
   c.restore();
  }
 }
 const big=key=>scales.has(key);
 function prize(c,key,i,x,y,s,phase,car,age=1){
  if(big(key)){
   const f=reduced.matches?1:clamp(age/.58);
   s*=prizeScale(key);
   if(f<1){
    const pulse=Math.sin(f*Math.PI);
    s*=1+.16*pulse;
    c.save();c.globalAlpha*=pulse;
    oval(c,x,y,s*.53,s*.53,'#fff29599','#fffce4',s*.04);
    for(let j=0;j<6;j++){
     const a=j*tau/6+f*.4,r=s*(.42+.31*f);
     star(c,x+Math.cos(a)*r,y+Math.sin(a)*r,s*.14,j%2?'#fff':'#ffbd00');
    }
    c.restore();
   }
  }
  if(phase===null){draw(c,key,x,y,s);return}
  const {turn,lift,step}=groove(phase,i,car);
  draw(c,key,x+step*s*.55,y-lift*s*(car?.21:.12),s,turn*(car?1:.72));
 }
 function parade(c,w,base,g,t,phase,size){
  const {prizes:items,beat}=g;
  const ground=base-size*.285,step=Math.min(size*.47,w*.131);
  box(c,0,ground,w,base-ground,0,'#527586');
  for(let i=0;i<w;i+=34)box(c,i,ground+size*.14,18,2,1,'#ffecc5');
  let bundled=0;
  while(bundled<items.length&&big(items[bundled].key))bundled++;
  const large=bundled>0,scale=largest(items);
  const limit=Math.min(12,Math.max(1,Math.floor(w/(step*(large?scale+.05:1.16)))));
  const span=w+step*scale;
  // Keep the latest bundle visible when there are more cars than slots.
  const first=Math.max(0,bundled-limit);
  // Place each new arrival halfway between two older cars. Existing cars
  // keep their own positions and speed, even while the parade fills up.
  for(let i=0;i<Math.min(items.length,limit);i++){
   const it=items[first+i],a=clamp((t-it.t)/.35);
   const power=2**Math.floor(Math.log2(Math.max(1,i)));
   const slot=large?i/limit:i?((i-power)*2+1)/(2*power):0;
   const u=reduced.matches?(i+.5)/limit:((phase-(g.clock?g.clock.phase(g.firstPrize):g.firstPrize/beat))/12+slot+.05)%1;
   const x=reduced.matches?w*(1-u):span*(1-u)-step*scale/2;
   c.save();c.globalAlpha=1-(1-a)**3;
   prize(c,it.key,i,x,base-size*.134+step*((1-a)**2-(prizeScale(it.key)-1)*.48),step,phase,true,t-it.t);
   c.restore();
  }
 }
 function concert(c,w,base,g,t,phase,layout){
  const {items,prizes,gift,cast,round}=g,{size,cols}=layout;
  const count=g.joined.length,{combo}=round.stats(),motion=!reduced.matches;
  const road=gift===0,ground=base-size*.285;
  const last=items[items.length-1],age=last?t-last.t:10;
  const cheer=last?.rank===0?Math.sin(Math.PI*clamp(age/.36)):0;
  if(g.halloween&&base>w*.46){
   const sway=motion?Math.sin(phase*Math.PI):0,s=Math.min(size*.49,w*.104);
   draw(c,'bat',w*.35,base*.23+s*.14*sway,s,sway*.14);
   draw(c,'witchCat',w*.65,base*.23-s*.14*sway,s,-sway*.15);
  }
  // Keep rewards below the dancers' feet. New items never resize the older ones.
  if(road)parade(c,w,base,g,t,phase,size);
  else{
   const d=Math.min(size*.31,w/15);
   const scale=largest(prizes),pitch=scale>1?d*(scale+.02):d;
   for(let i=0;i<Math.min(14,prizes.length,2*Math.floor(w/(2*pitch)));i++){
    const item=prizes[i],x=w/2+(i%2?-1:1)*(.5+Math.floor(i/2))*pitch;
    prize(c,item.key,i,x,base-d*prizeScale(item.key)/2,d,phase,false,t-item.t);
   }
   for(let i=items.length-1;i>=0;i--){
    const it=items[i],a=clamp((t-it.t)/1.24);
    if(a>=1)break;
    if(!motion)continue;
    const x=w*(.08+.84*((i+1)*.618%1))+Math.sin(tau*a)*size*.12;
    const y=ground*a*a;
    c.save();c.globalAlpha=Math.min(1,(1-a)*6,a*7);
    draw(c,it.key,x,y,size*.46*prizeScale(it.key),a*3);
    if(gift===2)star(c,x+size*.19,y-size*.1,size*.1,'#fff9a6');
    c.restore();
   }
  }
  for(let i=count-1;i>=0;i--){
   const row=Math.floor(i/cols),col=i%cols,len=Math.min(cols,count-row*cols);
   const join=g.joined[i];
   const entry=motion?1-clamp((t-join-.065)/.585):0;
   // Slide the row sideways to welcome each newcomer.
   const latest=g.joined[row*cols+len-1]??-10;
   const slide=motion&&len>1?1-clamp((t-latest)/.26):0;
   const offset=col<len-1?.5*slide**3:0;
   const x=w/2+(col-(len-1)/2+offset)*size*1.065;
   if(entry===1)continue;
   dance(c,cast[i],i,x,ground-row*size*1.21,size,phase,combo,cheer,entry,cast.length>5);
  }
  if(!motion)return;
  const f=clamp((t-g.partyAt)/1.12);
  if(f<1){
   c.save();c.globalAlpha=1-f*f;
   for(let i=0;i<32;i++){
    const side=i%2?1:-1,travel=w*(1-(1-f)**2)*(.12+.37*((i*7)%17)/16);
    const y=ground*(.57-(1.55+i%5*.21)*f*(1-f)+f*f*.67);
    c.save();c.translate(w/2+side*travel,y);c.rotate(i+f*9);
    c.globalAlpha*=clamp(f*10);
    box(c,-size*.022,-size*.06,size*.044,size*.12,1,['#ffb242','#fff8aa','#ff8598','#9affdd'][i%4]);
    c.restore();
   }
   c.restore();
  }
 }
 // Two fronts grow from a point. Each hit keeps its own lifetime, including
 // during rolls, so another tap doesn't abruptly turn the old animation off.
 function wave(c,x,y,rx,ry,f,rank,small=false){
  if(f<0||f>=1)return;
  const best=rank===0,good=rank===1;
  const color=best?'#ffbc22':good?'#34e2ff':'#ffb084';
  const light=best?'#fff9b1':good?'#d4ffff':'#fff3db';
  const ease=1-(1-f)**2,fade=(1-f*f)*clamp(f*18);
  c.save();c.translate(x,y);c.scale(rx,ry);
  const radius=.012+ease*(reduced.matches?.65:1);
  c.globalAlpha=fade*(small?.38:.72);
  const glow=c.createRadialGradient(0,0,0,0,0,radius);
  glow.addColorStop(0,light+'b0');glow.addColorStop(.62,color+'40');glow.addColorStop(1,color+'00');
  oval(c,0,0,radius,radius,glow);
  for(let j=0;j<2;j++){
   const age=clamp((f-j*.115)/(1-j*.115)),d=(1-(1-age)**2)*(j?.73:1)*.95;
   if(age<=0)continue;
   const dist=d*(reduced.matches?.65:1);
   c.globalAlpha=fade*clamp(age*12)*(small?.74:1);
   oval(c,0,0,dist,dist,null,j?light:color,(1-age)*.062+.008);
  }
  if(!reduced.matches){
   const count=best?13:good?8:5;
   for(let i=0;i<count;i++){
    const a=tau*i/count+f*(i%2?.32:-.18),p=clamp((f-.025*(i%4))/.91);
    const dist=(1-(1-p)**2)*(.83+(i%3)*.12),v=.11*Math.sin(Math.PI*p)**.7;
    const dx=Math.cos(a),dy=Math.sin(a);
    c.globalAlpha=fade;
    if(best){
     c.beginPath();c.moveTo(dx*dist*.65,dy*dist*.65);c.lineTo(dx*dist,dy*dist);
     shape(c,null,i%2?'#fff9cd':'#ffb33d',v*.3+.001);
     star(c,dx*dist,dy*dist,v,i%2?'#fffdea':'#ffcf3e',i%2?4:5);
    }else if(good)oval(c,dx*dist,dy*dist,v*.68,v*.68,'#7debff','#ecffff',v*.19+.001);
   }
  }
  c.restore();
 }
 function hitArt(c,x,y,r,items,t){
  for(let i=items.length-1;i>=0;i--){
   const hit=items[i],f=clamp((t-hit.t)/.61);
   if(f>=1)break;
   const extent=r*[2.48,2.08,1.54][hit.rank];
   wave(c,x,y,extent,extent,f,hit.rank);
   const k=clamp(f/.25),s=r*(1-(1-k)**3)*(1-.5*clamp((f-.4)/.6));
   c.save();c.globalAlpha=clamp(f*12)*clamp((.92-f)*2.3);
   if(hit.rank===0){
    star(c,x,y,s,'#fff6cc',5);star(c,x,y,s*.83,'#ed8814',5);star(c,x,y,s*.56,'#ffe044',5);
   }else if(hit.rank===1&&s>0)label(c,'♪',x,y-s*.07,s*1.43,'#ceffff','#047495');
   c.restore();
  }
 }
 function stage(el,pad,g,t){
  const [c,w,h]=surface(el),{round,beat,level,cast,items,gift}=g;
  const {combo}=round.stats(),motion=!reduced.matches;
  const laneH=Math.min(h*.37,w*.23),base=h-laneH,mid=base+laneH*.5;
  const goal=Math.max(laneH*.65,w*.17),speed=(w-goal)/round.travel;
  const r=Math.min(laneH*.36,round.spacing*speed*.44,beat*speed*(g.halloween&&level===3?.215:level<2?.78:.43)),phase=g.clock?g.clock.phase(t):t/beat;
  const plan=layout(cast,w,base),{textY,textSize}=plan;
  concert(c,w,base,g,t,phase,plan);
  box(c,2,base+2,w-4,laneH-4,laneH*.28,'#343757','#673824',4);
  box(c,5,base+5,w-10,laneH-10,laneH*.24,null,'#ffcd73',2);
  const until=round.notes.find(n=>!n.done)?.at-t;
  if(g.free){
   // Show the child's own strokes, with no target or metronome.
   const radius=Math.min(laneH*.34,w*.052);
   if(!items.length)label(c,'すきに たたこう！',w/2,mid,radius,'#fff4ba');
   items.slice(-9).reverse().forEach((it,i)=>{
    const x=w/2+(i-(Math.min(9,items.length)-1)/2)*radius*2.06;
    note(c,x,mid,radius*(motion?1-.2*clamp((t-it.t)/.18):.8),it.rim);
   });
  }else{
   for(let k=Math.ceil(phase);k<=phase+round.travel*200/60+1;k++){
    const when=g.clock?g.clock.seconds(k*12):k*beat;
    const x=goal+speed*(when-t);
    if(x>=w-10)break;
    oval(c,x,mid,2,2,'#ffffff70');
   }
   const soon=until<.24&&until>-.14;
   oval(c,goal,mid,r*1.18,r*1.18,soon?'#ffe07a':'#776368','#ffec97',3);
   oval(c,goal,mid,r*.84,r*.84,null,'#ffe98a',2);
   hitArt(c,goal,mid,r,items,t);
   c.save();c.beginPath();c.rect(7,base+4,w-14,laneH-8);c.clip();
   for(const n of round.notes){
    if(n.done)continue;
    const x=goal+(n.at-t)*speed;if(x>w+r)break;
    if(n.duration){
     const left=Math.max(goal,x),right=x+n.duration*speed;
     box(c,left-r,mid-r,right-left+2*r,2*r,r,'#ffbc24','#ffed9c',3);
     label(c,n.count>=round.rollGoal?'★':String(round.rollGoal-n.count),left,mid,r*1.12,'#703309',null);
    }else{
     note(c,x,mid,r,n.rim);
     label(c,n.rim?'かっ':'どん',x,mid,r*.78,'#fff',n.rim?'#10476c':'#982612');
    }
   }
   c.restore();
  }
  if(t<-.17&&g.judgeAt< -1)label(c,String(Math.min(4,Math.ceil(-phase))),goal,textY,Math.min(w*.12,textSize*1.35),'#fff7c8');
  else if(t-g.judgeAt<.55){
   const age=clamp((t-g.judgeAt)/.55);
   c.save();c.globalAlpha=clamp(age*12)*clamp((1-age)*3);
   const pop=motion?Math.sin(Math.PI*clamp((t-g.judgeAt)/.32)):0;
   const color=['#ffeb60','#abfaff','#ffdfbd'][g.rank];
   label(c,g.judge,Math.max(goal,w*.17),textY,textSize*(g.rank===0?1.03+.13*pop:.91+.07*pop),color,g.rank===1?'#145472':'#753611');
   c.restore();
  }
  if(!g.free&&combo>=2)label(c,combo+' コンボ',w*.845,textY,Math.min(w*.046,textSize*.92),'#fff9e9');
  const [d,areaW,areaH]=surface(pad);
  const {width:pw,height:ph,left,top}=drumFit(areaW,areaH);
  d.save();d.translate(left,top);
  const pulse=clamp(1-(t-g.tapAt)/.15);
  drum(d,pw/2,ph/2,pw,ph,level>=2,pulse,g.rim);
  if(level<2&&Math.abs(until)<.28){
   const glow=1-Math.abs(until)/.28;
   d.save();d.globalAlpha=glow;
   oval(d,pw*head.x,ph*head.y,pw*(.32+.05*glow),ph*(.22+.05*glow),null,'#fff698',Math.min(ph*.035,10));
   d.restore();
  }
  for(let i=items.length-1;i>=0;i--){
   const it=items[i],f=(t-it.t)/.48;
   if(f>=1)break;
   wave(d,pw*head.x,ph*head.y,pw*.46,ph*.36,f,it.rank,true);
  }
  label(d,'どん',pw*head.x,ph*(head.y+pulse*.018),Math.min(pw*.153,ph*.244),'#d83b2c',null);
  d.restore();
  if(t-g.tapAt<.24&&motion){
   const f=clamp((t-g.tapAt)/.24);
   oval(d,g.x*areaW,g.y*areaH,8+ph*.28*f,8+ph*.2*f,null,'rgba(255,255,245,'+(1-f)+')',5);
  }
 }
 function result(el,g,seconds){
  const [c,w,h]=surface(el),{gift,prizes:items,cast,round}=g,n=items.length;
  const t=reduced.matches?6:seconds;
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*w/h))),rows=Math.ceil(n/cols);
  const scale=largest(items),zoom=Math.max(1,scale/1.5);
  const s=Math.min(h*.61/Math.max(1,rows),w*.91/cols,w*.25*zoom,h*.35*zoom);
  const unit=s/scale;
  const floor=h*.94,base=floor-s*rows;
  const cnt=cast.length;
  const animal=Math.min(h*.235,w/(cast.length*1.09+.3));
  for(let i=0;i<cnt;i++)dance(c,cast[i],i,w/2+(i-(cnt-1)/2)*animal*1.08,base*.52+animal*.55,animal,t/g.beat,round.stats().max,0,0,cnt>5,false);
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
  if(gift===2){box(c,w*.46,h*.83,w*.08,h*.14,5,'#ffcd42',ink,2);oval(c,w*.5,h*.89,4,5,ink)}
  for(let i=0;i<n;i++){
   const age=t-i*1.65/n;if(age<0)break;
   const row=Math.floor(i/cols),len=Math.min(cols,n-row*cols);
   const off=gift?(cols-len)/2:Math.floor((cols-len)/2);
   const x=w/2+(i%cols+off-(cols-1)*.5)*s,y=floor-s*(row+.53);
   const f=Math.min(1,age/.53);
   if(!gift)prize(c,items[i].key,i,x+(w+s-x)*(1-f)**2,y+s*.045,unit*.91,null,true,age-.39);
   else{
    const bounce=Math.min(1,Math.max(0,(age-.53)/.25));
    prize(c,items[i].key,i,x,(y+s)*f*f-s-s*.28*Math.sin(Math.PI*bounce),unit,null,false,age-.39);
   }
  }
  if(round.stats().full)for(let i=0;i<32;i++)star(c,w*(i*.618%1),h*((i*.371+t*.4)%1),Math.min(w,h)*.036,['#ffbb27','#f87047','#42bcac'][i%3],5);
 }
 return {rimHit,init,custom,icon,poster,stage,result,defaults,themes,tiers};
})();

