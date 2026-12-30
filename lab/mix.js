import {prism,jewel} from './prism.js?v=1';

const lightColors=['#1c2044','#ff2844','#0aef71','#ffec29','#246bff','#fa40ed','#27e9ff','#ffffff'];
const paintColors=['#222641','#e8444c','#f9d735','#ff8830','#317bd7','#974bbb','#359b60'];
const names=['','あか','きいろ','オレンジ','あお','むらさき','みどり'];
const lightNames=['','あか','みどり','きいろ','あお','マゼンタ','シアン'];
const inks=[1,2,4],slot=i=>70+i*130;
const forms=Array.from({length:6},(_,i)=>prism(i));

function backdrop(c){
 for(let i=1;i<90;i++){
  const x=i*137%399,y=i*i*31%510;
  c.fillStyle=i%6?'#adcaff46':'#e3ffff9a';
  c.fillRect(x,y,1.4,1.4);
  if(!(i%6)){c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5)}
 }
 const g=c.createLinearGradient(14,0,386,0);
 g.addColorStop(0,'#919ffe00');g.addColorStop(.5,'#919ffe88');g.addColorStop(1,'#919ffe00');
 c.fillStyle=g;c.fillRect(14,352,372,1);
}
function label(c,x,y,text){
 c.fillStyle='white';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText(text,x,y);
}
function frame(c,form,x,y,scale,color){
 c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-form.x,-form.y);
 c.lineJoin='round';c.strokeStyle=color;c.lineWidth=4;
 c.shadowColor=color;c.shadowBlur=24;c.stroke(form.path);
 c.restore();
}

// A partly overlapping shape shows exactly where the two colours mix.
function overlap(c,form,x,y,scale,color,mixed,light){
 jewel(c,form,x,y,scale,color,light);
 c.save();
 c.translate(x-scale*form.x,y-scale*form.y);c.scale(scale,scale);c.clip(form.path);
 c.scale(1/scale,1/scale);c.translate(scale*form.x-x,scale*form.y-y);
 jewel(c,form,200,232,1,mixed,false);c.restore();
}
export function mix(api){
 const {c,ring,win,say}=api,puzzle=shapes(api);
 let light=false,current,target,base,value,held,point,form,flight;
 const palette=()=>light?lightColors:paintColors;
 const nameOf=m=>(light?lightNames:names)[m];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function start(n){
  current=n;held=point=flight=null;
  if(n>=6)return puzzle.start(n-6);
  form=forms[n];target=[6,3,5][n%3];
  base=n<3?[2,1,4][n]:0;
  value=base;
  say('おてほんは '+nameOf(target));
  return n<3?'あと １いろ！ いろを おしてね':'２つの いろで おてほんを つくろう';
 }
 function down(x,y){
  if(current>=6)return puzzle.down(x,y);
  const i=inks.findIndex((_,i)=>Math.hypot(x-slot(i),y-417)<62);
  if(i>=0){held=inks[i];point=[x,y];flight=null;ring(330,.15)}
 }
 function move(x,y){
  if(current>=6)return puzzle.move(x,y);
  if(held)point=[x,y];
 }
 function cancel(){
  if(current>=6)return puzzle.cancel();
  held=point=null;
 }
 function layer(){return base||((value&target)===value?value:0)}
 function up(x,y){
  if(current>=6)return puzzle.up(x,y);
  if(!held)return;
  const ink=held;cancel();
  const from=slot(inks.indexOf(ink)),tap=Math.hypot(x-from,y-417)<=65;
  if(!tap&&Math.hypot(x-200,y-232)>126)return;
  const before=layer();
  value=before|ink;
  if(!reduced.matches)flight={ink,before,x:tap?from:x,y:tap?417:y,time:0,duration:tap ? .32 : .16};
  if(value===target)return win();
  ring(390+ink*55);
  say(nameOf(value)+((value&target)===value?'　あと １いろ':'　ほかの いろも ためそう'));
 }
 function draw(dt,t,done){
  if(current>=6)return puzzle.draw(dt,t,done);
  if(flight&&(flight.time+=dt)>=flight.duration)flight=null;
  const pal=palette(),drag=point&&point[1]<365;
  backdrop(c);
  label(c,200,27,'おてほん');
  jewel(c,form,200,76,.39,pal[target],light);
  frame(c,form,200,232,1.09,pal[target]);
  const shown=flight?flight.before:drag?layer():value;
  jewel(c,form,200,232,1,pal[shown],light&&!!shown);
  if(!shown&&!drag&&!flight)label(c,200,239,'？');
  inks.forEach((m,i)=>{
   c.save();if((drag&&held===m)||flight?.ink===m)c.globalAlpha=.32;
   jewel(c,form,slot(i),416,.46,pal[m],light);
   c.restore();label(c,slot(i),491,nameOf(m));
  });
  if(drag)overlap(c,form,...point,.85,pal[held],pal[shown|held],light);
  if(flight){
   const f=flight;
   const u=1-Math.pow(1-Math.min(1,f.time/f.duration),3);
   overlap(c,form,f.x+(200-f.x)*u,f.y+(232-f.y)*u,.46+.54*u,pal[f.ink],pal[value],light);
  }
 }
 return {name:'ひかりあわせ',height:510,get count(){return light?6+forms.length:6},
  label:i=>i<=3?'かんたん '+i:i<=6?'ふつう '+(i-3):'パズル '+(i-6),
  animating:()=>!!flight,mode:id=>{light=id==='light'},start,draw,down,move,up,cancel};
}

// A layer wraps once around the outline. Each extra index adds a cut.
// The layers always cover the entire figure once in each RGB channel.
const puzzles=[
 [3,[ [1,0],[2,0],[4,0] ]],
 [1,[ [1,0,6],[6,3,9] ]],
 [0,[ [3,0,4],[4,1,5,8] ]],
 [2,[ [1,0,8],[2,4,12],[4,2,9] ]],
 [4,[ [5,2,10,18],[2,0,6,16] ]],
 [5,[ [1,0,5],[2,3,7],[4,1,8] ]]
];
function shapes({c,win,say,ring}){
 let pieces,form,drag,focus,ox,oy,rotate;
 function start(n){
  const [id,layers]=puzzles[n];
  rotate=n>=2;pieces=[];form=forms[id];drag=focus=null;
  ox=200-form.x;oy=142-form.y;
  for(const [color,...cuts] of layers){
   cuts.forEach((a,i)=>{
    const b=cuts[i+1]??cuts[0]+form.size;
    const shape=cuts.length===1?form:prism(id,a,b);
    const turn=n<2?0:(pieces.length+n)%3===0?3:0;
    pieces.push({color,shape,turn,at:false,tx:ox+shape.x,ty:oy+shape.y});
   });
  }
  pieces.forEach((p,i)=>{
   const cols=Math.min(3,pieces.length-i+i%3);
   p.x=200+126*(i%3-(cols-1)/2);p.y=pieces.length>3?331+113*Math.floor(i/3):380;
  });
  update();
  return n<2?'わくに かさねて しろにしよう':'タップで まわす ・ かさねて しろにしよう';
 }
 function update(){
  const count=pieces.filter(p=>p.at).length;
  say('ピース　'+count+' / '+pieces.length);
  if(count===pieces.length)win();
 }
 function down(x,y){
  let p=pieces.find(p=>Math.abs(x-p.x)<61&&Math.abs(y-p.y)<55);
  const tray=!!p;
  if(!p){
   c.save();c.resetTransform();
   p=[...pieces].reverse().find(q=>q.at&&c.isPointInPath(q.shape.path,x-ox,y-oy));
   c.restore();
  }
  if(!p)return;
  drag={p,x,y,dx:tray?0:p.tx-x,dy:tray?0:p.ty-y,old:p.at,moved:false};
  focus=p;p.at=false;update();ring(330+p.color*25,.16);
 }
 function move(x,y){
  if(!drag)return;
  const d=drag,p=d.p;
  if(!d.moved&&Math.hypot(x-d.x,y-d.y)<7)return;
  d.moved=true;d.cx=x+d.dx;d.cy=y+d.dy;
  d.near=Math.hypot(d.cx-p.tx,d.cy-p.ty)<60;
  d.snap=d.near&&p.turn===0;
  if(d.near&&p.turn)say('タップで まわしてね');
  else update();
 }
 function up(x,y){
  if(!drag)return;
  move(x,y);
  const {p,moved,snap,near}=drag;
  if(!moved){if(rotate)p.turn=(p.turn+1)%4}
  else if(snap){p.at=true;ring(524+p.color*45,.64)}
  else ring(220,.23);
  drag=null;update();
  if(near&&p.turn)say('タップで まわしてね');
 }
 function cancel(){if(drag)drag.p.at=drag.old;drag=null;update()}
 function draw(dt,t,done){
  c.save();c.translate(0,-83);backdrop(c);c.restore();
  frame(c,form,200,142,1.025,done?'#ffffff':'#b9dfff');
  const masks=new Array(form.size).fill(0);
  for(const p of pieces){
   if(p.at||(drag?.snap&&drag.p===p)){
    for(let i=p.shape.first;i<p.shape.end;i++)masks[i%form.size]|=p.color;
   }
  }
  c.save();c.translate(ox,oy);c.lineJoin='round';
  c.fillStyle='#1b2146';c.fill(form.path);
  form.facets.forEach((f,i)=>{
   c.fillStyle=c.strokeStyle=lightColors[masks[i]];c.lineWidth=.85;c.fill(f);c.stroke(f);
   c.fillStyle=['#ffffff24','#ffffff0a','#12174410'][i%3];c.fill(f);
  });
  c.strokeStyle='#ffffff5a';c.lineWidth=1.15;
  for(const p of pieces)c.stroke(p.shape.path);
  if(drag?.moved){
   c.strokeStyle='white';c.lineWidth=2.4;c.setLineDash([5,4]);c.stroke(drag.p.shape.path);
  }
  c.restore();
  for(const p of pieces){
   const color=lightColors[p.color];
   c.save();
   if(p.at||(drag?.p===p&&drag.moved))c.globalAlpha=.24;
   jewel(c,p.shape,p.x,p.y,88/p.shape.span,color,true,p.turn);
   c.restore();
   if(p.at)label(c,p.x+41,p.y-29,'✓');
   else if(rotate&&(p===focus||p.turn))label(c,p.x+43,p.y-29,'↻');
  }
  if(drag?.moved&&!drag.snap){
   const {p,cx,cy}=drag;
   c.globalAlpha=.82;c.globalCompositeOperation='lighter';
   jewel(c,p.shape,cx,cy,1,lightColors[p.color],true,p.turn);
  }
 }
 return {start,draw,down,move,up,cancel};
}
