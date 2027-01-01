(()=>{
'use strict';
const {Engine,Composite,Bodies,Body,Events,Sleeping,Query}=Matter;
const {maxCount,colors,paint,order,turn,shift,box,rectangles,cut,dock}=BlockShapes;
const sound=BlockSound;
const $=id=>document.getElementById(id);
const field=$('field'),ctx=field.getContext('2d'),bin=$('bin'),formula=$('formula');
const engine=Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});
const world=engine.world,unit=44,quarter=Math.PI/2,holdMs=380;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let width,height,scale,dpr,selected=1,pieces=[],walls=[],floor,gesture,lastTap,frame,lastTime;
const discovered=new Set(),kicks=new Map();
let space=false,bounce=false,clock=0,previous=0,dents=[],lesson;
let showTotal=true,voice='ja',effects=true,expires=0,particles=[],history=[],dirty=true;
const tablet=matchMedia('(min-width:700px) and (min-height:560px)');
const wideKey='asobi-block-wide:'+location.pathname;
let wide=false,narrate=true;
try{
  const saved=localStorage.getItem(wideKey);
  if(saved==='0'||saved==='1')wide=saved==='1';
}catch{}
const sum=()=>pieces.reduce((n,p)=>n+(p.bomb?0:p.cells.length),0);
function update(){
  $('count').textContent=sum();
  $('undo').disabled=!history.length;
  $('reset').disabled=!(lesson?.active || pieces.length || space || bounce || selected!==1);
  dirty=true;
}
function message(text,duration=1150){
  formula.textContent=text;
  formula.classList.toggle('show',!!text);
  expires=text?performance.now()+duration:0;
}
function flash(pos,n){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const count=!n || (n>=7 && !discovered.has(n))?18:9;
  if(n)discovered.add(n);
  const now=performance.now();
  for(let i=0;i<count;i++) particles.push({pos,angle:i/count*2*Math.PI,start:now,color:paint(7,i%7)[0]});
}
function choose(n){
  selected=n;update();
  $('magnet').setAttribute('aria-pressed',n===-1);
  $('bomb').setAttribute('aria-pressed',n===0);
  for(const b of $('numbers').querySelectorAll('button:not(.toy)')) b.setAttribute('aria-pressed',Number(b.textContent)===n);
}
for(let n=1;n<=6;n++){
  const b=document.createElement('button');
  b.textContent=n;
  b.style.setProperty('--color',paint(n,0)[0]);
  b.onclick=()=>{choose(n);sound.say([n])};
  $('numbers').insertBefore(b,$('magnet'));
}
choose(1);
BlockSkin.init(()=>{dirty=true});
function settings(){
  $('fieldSize').hidden=false;
  $('wide').setAttribute('aria-pressed',wide);
  $('wide').textContent=wide?'ひろびろ':'ふつう';
  $('voice').textContent=voice==='ja'?'あ':'A';
  $('voice').setAttribute('aria-label',voice==='ja'?'にほんご。おすと えいご':'えいご。おすと にほんご');
  $('voice').classList.toggle('muted',!narrate);
  $('narration').setAttribute('aria-pressed',narrate);
  $('narration').textContent=narrate?'あり':'なし';
  $('preview').disabled=!effects;
  for(const [id,on] of [['effects',effects],['total',showTotal],['sum',showTotal]]) {
    $(id).setAttribute('aria-pressed',on);
    if(id!=='sum') $(id).textContent=on?'あり':'なし';
  }
}
$('wide').onclick=()=>{
  wide=!wide;
  try{localStorage.setItem(wideKey,wide?'1':'0')}catch{}
  settings();resize();
};
if(tablet.addEventListener)tablet.addEventListener('change',settings);
else tablet.addListener(settings);
$('options').onclick=()=>{cancel();sound.stop();$('settings').showModal()};
function setLanguage(){
  sound.setVoice(narrate?voice:'off');settings();
  if(narrate&&selected)sound.say([Math.abs(selected)]);
}
$('voice').onclick=()=>{voice=voice==='ja'?'en':'ja';setLanguage()};
$('narration').onclick=()=>{narrate=!narrate;setLanguage()};
$('effects').onclick=()=>{effects=!effects;sound.effects(effects);settings();sound.drop()};
$('sum').onclick=$('total').onclick=()=>{showTotal=!showTotal;settings()};
settings();
$('preview').onclick=sound.preview;
for(const type of ['pointerdown','pointerup','touchend','click']){
  document.addEventListener(type,sound.unlock,{passive:true,capture:true});
}
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});

// A piece has integer cells relative to its first cell and one free rigid body.
// Matter rotates around the centre of mass, which need not lie in a cell.
function point(p,c){
  const v=turn({x:c.x-p.cx,y:c.y-p.cy},p.body.angle);
  return {x:p.body.position.x+v.x*unit,y:p.body.position.y+v.y*unit};
}
function local(p,pos){
  const v=turn({x:pos.x-p.body.position.x,y:pos.y-p.body.position.y},-p.body.angle);
  return {x:p.cx+v.x/unit,y:p.cy+v.y/unit};
}
function make(cells,origin,angle=0){
  const first=cells[0],ordered=shift(cells,-first.x,-first.y).sort(order);
  const cx=ordered.reduce((v,c)=>v+c.x,0)/ordered.length;
  const cy=ordered.reduce((v,c)=>v+c.y,0)/ordered.length;
  const opt={friction:.62,frictionStatic:1.5,restitution:.15,frictionAir:space ? .0004 : .009,slop:.025,sleepThreshold:42};
  const parts=rectangles(ordered).map(r=>Bodies.rectangle(r.x*unit,r.y*unit,r.w*unit,r.h*unit,opt));
  const body=parts.length===1?parts[0]:Body.create({...opt,parts});
  const offset=turn({x:cx,y:cy},angle);
  Body.setAngle(body,angle);
  Body.setPosition(body,{x:origin.x+offset.x*unit,y:origin.y+offset.y*unit});
  return {body,cells:ordered,cx,cy};
}
function add(p){pieces.push(p);Composite.add(world,p.body)}
function remove(p){
  pieces.splice(pieces.indexOf(p),1);
  Composite.remove(world,p.body);
  for(const other of pieces) Sleeping.set(other.body,false);
}
// A checkpoint includes motion and switches so undo can put a tower back
// exactly where it was before the explosion, even while floating.
function snapshot(){
  return {space,bounce,selected,width,height,items:pieces.map(p=>({
    fuse:p.bomb?p.end-clock:null,cells:p.cells,origin:point(p,p.cells[0]),angle:p.body.angle,
    velocity:Body.getVelocity(p.body),spin:Body.getAngularVelocity(p.body)
  }))};
}
function remember(before=snapshot()){
  history.push(before);
  if(history.length>32) history.shift();
  update();
}
function empty(){
  Composite.remove(world,pieces.map(p=>p.body));
  pieces=[];particles=[];dents=[];kicks.clear();message('');lastTap=null;
}
function restore(state){
  empty();
  setModes(!!state?.space,!!state?.bounce);
  choose(state?.selected??1);
  for(const item of state?.items||[]){
    const p=item.fuse!=null?makeBomb(item.origin,item.fuse):make(item.cells,item.origin,item.angle);
    if(state.width!==width || state.height!==height){
      const {x,y}=p.body.position;
      Body.setPosition(p.body,{x:x*width/state.width,y:y*height/state.height});
      limit(p);vacancy(p);
    }
    Body.setVelocity(p.body,item.velocity);
    Body.setAngularVelocity(p.body,item.spin);
    add(p);
  }
  update();
}
function setModes(float,spring,kick=false){
  space=float;bounce=spring;
  field.parentElement.classList.toggle('space',space);
  $('space').setAttribute('aria-pressed',space);
  $('bounce').setAttribute('aria-pressed',bounce);
  engine.gravity.y=space?0:1;
  engine.enableSleeping=!space && !bounce;
  dents=[];kicks.clear();
  for(const wall of walls)wall.restitution=bounce ? .94 : space ? .89 : .14;
  for(const {body} of pieces){
    Sleeping.set(body,false);
    body.frictionAir=space ? .0004 : .009;
    if(kick){
      const vx=(Math.random()-.5)*(bounce?9:4);
      const vy=body.position.y<height/3?1:-1;
      Body.setVelocity(body,{x:vx,y:vy*(bounce?10:2.7)});
    }
  }
  update();
}
for(const id of ['space','bounce'])$(id).onclick=()=>{
  cancel();remember();
  const float=id==='space'?!space:space,spring=id==='bounce'?!bounce:bounce;
  setModes(float,spring,id==='space'?float:spring);
  if(id==='space')sound.space(float);
  else if(spring)sound.spring();
  if($(id).getAttribute('aria-pressed')==='true')lesson.success(id);
};
const magnetImage=$('magnet').querySelector('img');
magnetImage.addEventListener('load',()=>{dirty=true});
$('magnet').onclick=()=>{
  cancel();choose(selected===-1?1:-1);sound.say([1]);
};
const bombImage=$('bomb').querySelector('img');
bombImage.addEventListener('load',()=>{dirty=true});
$('bomb').onclick=()=>{
  cancel();choose(selected===0?1:0);sound.drop();
  lesson.arm(selected===0);
};
function makeBomb(pos,remaining){
  const body=Bodies.circle(pos.x,pos.y,unit*.61,{restitution:.38,frictionAir:space ? .0004 : .009});
  return {body,cells:[{x:0,y:0}],cx:0,cy:0,bomb:true,end:clock+remaining,n:Math.ceil(remaining/1000)};
}
function placeBomb(pos){
  if(pieces.filter(p=>p.bomb).length>=6){message('ばくだんは ６こまで');return}
  const p=makeBomb(pos,3000);
  limit(p);
  if(!vacancy(p)){message('いっぱい！');return}
  if(space)Body.setVelocity(p.body,{x:(Math.random()-.5)*3,y:2});
  remember();add(p);update();sound.effect('appear',.84);sound.say([3]);lesson.placed();
}
function tickBombs(){
  const held=gesture?.moved && !gesture.done && gesture.p;
  let expired=false,spoken=0;
  function check(p){
    if(!p.bomb)return;
    const n=Math.ceil((p.end-clock)/1000);
    if(n<=0)expired=true;
    else if(n!==p.n){dirty=true;spoken=p.n=n}
  }
  for(const p of pieces)check(p);
  if(held)check(held);
  if(!expired){
    if(spoken && !pieces.some(p=>p.bomb && p.n<spoken))sound.say([spoken]);
    return;
  }
  // Release a dragged object at the finger, including a bomb whose timer expired.
  solidMagnet(gesture,false);
  if(held)add(held);
  sound.magnet(false);gesture=null;bin.classList.remove('hot');
  const blasts=pieces.filter(p=>p.bomb && p.end<=clock).map(p=>p.body.position);
  for(const p of pieces.filter(p=>p.bomb && p.end<=clock))remove(p);
  remember();
  // Keep other timers and existing single cubes. Only composites need new bodies.
  for(const p of pieces.slice()){
    if(p.bomb || p.cells.length===1)continue;
    const angle=p.body.angle;
    Composite.remove(world,p.body);pieces.splice(pieces.indexOf(p),1);
    for(const c of p.cells)add(make([c],point(p,c),angle));
  }
  for(const {body} of pieces){
    const pos=body.position,distance=q=>Math.hypot(pos.x-q.x,pos.y-q.y);
    const center=blasts.reduce((a,b)=>distance(a)<distance(b)?a:b);
    const a=Math.atan2(pos.y-center.y,pos.x-center.x)+(Math.random()-.5)*.9;
    const speed=8+Math.random()*6;
    Sleeping.set(body,false);
    Body.setVelocity(body,{x:Math.cos(a)*speed,y:space?Math.sin(a)*speed:Math.min(-5,Math.sin(a)*speed-6)});
    Body.setAngularVelocity(body,(Math.random()-.5)*.32);
  }
  sound.boom();
  for(const center of blasts)flash(center);
  message('どかーん！',700);update();lesson.success('bomb');
}
$('undo').onclick=()=>{
  cancel();sound.stop();
  if(history.length){
    const state=history.pop();
    if(!pieces.length)resize(state.items);
    restore(state);lesson.success('undo');
  }
};
$('reset').onclick=()=>{
  cancel();sound.stop();
  if(lesson.active){lesson.retry();return}
  remember();restore();resize();sound.clear();
};

// Queue a normal impulse for after Matter resolves each collision. Corners
// can affect both axes, but multiple contacts on one edge count only once.
function wallHit(a,b,speed){
  const wall=a.isStatic?a:b,body=wall===a?b:a;
  const side=walls.indexOf(wall);
  if(side<0 || body.isStatic || speed<.45)return;
  const axis=side<2?'y':'x', sign=[-1,1,1,-1][side];
  const kick=kicks.get(body)||{};
  const strength=bounce?Math.max(space?9:7.5,speed*1.04):Math.max(1.8,speed*.98);
  kick[axis]=sign*strength;
  kicks.set(body,kick);
  if(bounce && dents.length<18 && speed>1.5){
    dents.push({side,along:side<2?body.position.x:body.position.y,time:performance.now()});
  }
}
function advance(){
  Engine.update(engine,step);
  for(const p of pieces){
    const b=p.body;
    if(b.isSleeping)continue;
    const k=kicks.get(b);
    if(k)Body.setVelocity(b,{...Body.getVelocity(b),...k});
    if(b.speed>16)Body.setSpeed(b,16);
    if(Math.abs(b.angularVelocity)>.21)Body.setAngularVelocity(b,Math.sign(b.angularVelocity)*.21);
    limit(p);
  }
  kicks.clear();
}
function drawRails(now){
  dents=dents.filter(d=>now-d.time<245);
  for(let side=0;side<4;side++){
    ctx.save();
    const length=side<2?width:height;
    if(side===0){ctx.translate(0,height);ctx.scale(1,-1)}
    if(side===2)ctx.transform(0,1,1,0,0,0);
    if(side===3)ctx.transform(0,1,-1,0,width,0);
    ctx.beginPath();
    const hits=dents.filter(d=>d.side===side);
    for(let x=0;x<=length+5;x+=5){
      let depth=0;
      for(const d of hits)depth+=Math.max(0,Math.cos(Math.min(Math.PI/2,Math.abs(x-d.along)/38)))*Math.sin((now-d.time)*Math.PI/245);
      ctx.lineTo(x,4-7*Math.min(1,depth));
    }
    ctx.strokeStyle='#195392';ctx.lineWidth=10;ctx.stroke();
    ctx.strokeStyle='#42dfff';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#d4faff';ctx.setLineDash([9,19]);ctx.lineWidth=3;ctx.stroke();
    ctx.restore();
  }
}
function limit(p){
  // Bounds include a velocity margin in Matter. Use actual vertices instead.
  let b=box(p.body.vertices);
  // A long tower may fit only in its original orientation. Prevent the
  // collision solver from twisting it through both opposite walls.
  if(b.right-b.left>width+.1 || b.bottom-b.top>height+.1){
    const angle=Math.round(p.body.angle/quarter)*quarter;
    Body.setAngle(p.body,angle);
    b=box(p.body.vertices);
    if(b.right-b.left>width+.1 || b.bottom-b.top>height+.1){
      Body.setAngle(p.body,angle+quarter);
      b=box(p.body.vertices);
    }
    Body.setAngularVelocity(p.body,0);
  }
  const dx=Math.max(-b.left,Math.min(0,width-b.right));
  const dy=Math.max(-b.top,Math.min(0,height-b.bottom));
  if(Math.abs(dx)>.02 || Math.abs(dy)>.02) Body.translate(p.body,{x:dx,y:dy});
}
function resize(contents=pieces){
  const rect=field.getBoundingClientRect();
  if(!rect.width || !rect.height)return;
  cancel();
  const oldW=width,oldH=height;
  dpr=Math.min(devicePixelRatio||1,2.5);
  field.width=Math.round(rect.width*dpr);field.height=Math.round(rect.height*dpr);
  let size=Math.min(rect.width/8.4,rect.height/8.2,68);
  // Leave room for ten columns, gaps and the number above the tallest tower.
  if(wide){
    const min=tablet.matches?44:Math.min(29,size*.86);
    size=Math.min(size,Math.max(min,Math.min(rect.width/15,rect.height/12,56)));
  }
  for(const p of contents){
    const b=box(p.cells);
    const span=Math.hypot(b.right-b.left+1,b.bottom-b.top+1);
    size=Math.min(size,Math.min(rect.width,rect.height)/span);
  }
  scale=size/unit;
  width=rect.width/scale;height=rect.height/scale;
  for(const w of walls) Composite.remove(world,w);
  const wall=(x,y,w,h)=>Bodies.rectangle(x,y,w,h,{isStatic:true,friction:.7,restitution:.14});
  floor=wall(width/2,height+80,width+320,160);
  walls=[floor,wall(width/2,-80,width+320,160),wall(-80,height/2,160,height),wall(width+80,height/2,160,height)];
  Composite.add(world,walls);
  setModes(space,bounce);
  if(oldW && (oldW!==width || oldH!==height)){
    particles=[];lastTap=null;
    const previous=pieces;
    pieces=[];
    for(const p of previous.sort((a,b)=>b.body.position.y-a.body.position.y)){
      const {x,y}=p.body.position;
      Sleeping.set(p.body,false);
      Body.setPosition(p.body,{x:x*width/oldW,y:y*height/oldH});
      if(!space && !bounce)Body.setVelocity(p.body,{x:0,y:0});
      limit(p);vacancy(p);pieces.push(p);
    }
  }
  update();
}
// Seek an empty spot for a drop, quick release or rotation. Never add a body
// inside another one, even when a finger covers the intended landing place.
function vacancy(p,ignore=null){
  const start={...p.body.position},others=pieces.filter(q=>q!==ignore && q!==p).map(q=>q.body);
  const open=()=>!Query.collides(p.body,others).some(c=>c.depth>.32);
  if(open()) return true;
  for(let r=1;r<=Math.ceil(Math.max(width,height)/unit);r++){
    for(let i=0;i<8*r;i++){
      const a=Math.PI*2*i/(8*r);
      Body.setPosition(p.body,{x:start.x+Math.round(Math.sin(a)*r)*unit,y:start.y-Math.round(Math.cos(a)*r)*unit});
      limit(p);
      if(open()) return true;
    }
  }
  Body.setPosition(p.body,start);
  return false;
}
function spawn(pos){
  if(!selected)return placeBomb(pos);
  const value=Math.abs(selected);
  if(sum()+value>Math.min(160,Math.floor(width*height*.68/unit**2))){message('いっぱい！');return}
  const cells=Array.from({length:value},(_,y)=>({x:0,y,magnet:selected===-1}));
  const p=make(cells,{x:pos.x,y:pos.y-(value-1)*unit/2});
  limit(p);
  if(!vacancy(p)){message('いっぱい！');return}
  if(space)Body.setVelocity(p.body,{x:(Math.random()-.5)*3,y:2});
  remember();add(p);update();sound.effect('appear',.84);sound.say([value]);lesson.success('drop');
}
function rotate(p){
  const before=snapshot(),angle=p.body.angle,pos={...p.body.position};
  Body.setAngle(p.body,(Math.round(angle/quarter)+1)*quarter);
  const b=box(p.body.vertices);
  limit(p);
  if(b.right-b.left>width || b.bottom-b.top>height || !vacancy(p)){
    Body.setAngle(p.body,angle);Body.setPosition(p.body,pos);return;
  }
  remember(before);for(const q of pieces) Sleeping.set(q.body,false);
  Body.setAngularVelocity(p.body,0);sound.drop();lesson.success('rotate');
}
Events.on(engine,'collisionStart',({pairs})=>{
  let strongest=0,ground=false;
  for(const {collision:c} of pairs){
    const a=c.parentA,b=c.parentB;
    const speed=Math.abs((a.velocity.x-b.velocity.x)*c.normal.x+(a.velocity.y-b.velocity.y)*c.normal.y);
    if((space||bounce) && (a.isStatic||b.isStatic))wallHit(a,b,speed);
    if(speed>strongest){strongest=speed;ground=a.isStatic || b.isStatic}
  }
  sound.impact(ground,strongest,bounce);
});

function findCut(start,end){
  let best;
  for(const p of pieces){
    if(p.cells.length<2) continue;
    const result=cut(p.cells,local(p,start),local(p,end));
    if(result && (!best || result.t<best.t)) best={p,...result};
  }
  return best;
}
function split({p,groups,v,edges}){
  remember();remove(p);
  const values=groups.map(group=>group.length);
  for(const group of groups){
    const q=make(group,point(p,group[0]),p.body.angle);
    const sign=group[0][v]<=edges[0][v] ? -1 : 1;
    const dir=turn({x:v==='x'?sign:0,y:v==='y'?sign:0},p.body.angle);
    Body.setVelocity(q.body,{x:dir.x*2.55+(v==='y'?sign*1.1:0),y:dir.y*2.55-2.4});
    add(q);
  }
  message(p.cells.length+' ＝ '+values.join(' ＋ '));
  sound.split();sound.say(values,p.cells.length,true);update();lesson.success('split');
}
function candidate(moving,bases=pieces){
  if(moving.bomb)return null;
  let best;
  for(const p of bases){
    if(p.bomb)continue;
    const off=local(p,point(moving,{x:0,y:0}));
    const option=dock(p.cells,moving.cells,moving.body.angle-p.body.angle,off,cells=>{
      const extra=cells.slice(p.cells.length);
      const extent=(Math.abs(Math.cos(p.body.angle))+Math.abs(Math.sin(p.body.angle)))*unit/2-.8;
      return extra.every(c=>{
        const w=point(p,c);
        if(w.x<extent || w.x>width-extent || w.y<extent || w.y>height-extent)return false;
        return pieces.every(q=>{
          if(p===q || moving===q)return true;
          if(q.bomb)return Math.hypot(q.body.position.x-w.x,q.body.position.y-w.y)>unit*1.15;
          const a=local(q,w);
          return q.cells.every(b=>Math.abs(b.x-a.x)>.96 || Math.abs(b.y-a.y)>.96);
        });
      });
    });
    if(option && (!best || option.distance<best.distance)) best={...option,p};
  }
  return best;
}
// Change the grid's coordinate frame only at fusion. Keep the actual world
// positions and any small physical tilt, regardless of the previous faces.
function fused(p,joined){
  const rotation=Math.round(p.body.angle/quarter)*quarter;
  const cells=joined.map(c=>{
    const v=turn(c,rotation);
    return {...c,x:Math.round(v.x),y:Math.round(v.y)};
  });
  return make(cells,point(p,joined[0]),p.body.angle-rotation);
}
function join(g,match){
  const {p,joined}=match;
  const merged=fused(p,joined);
  remove(p);add(merged);remember(g.before);
  const values=[p.cells.length,g.p.cells.length].sort((a,b)=>a-b);
  message(values.join(' ＋ ')+' ＝ '+joined.length);
  sound.join();sound.say(values,joined.length);
  flash(merged.body.position,joined.length);
  g.done=true;g.match=null;update();lesson.success('join');
}
// A held magnet stays solid even though it is outside the free pieces list.
function solidMagnet(g,on){
  if(!g?.magnetic)return;
  const body=g.p.body;
  if(on){
    const occupied=new Set(g.p.cells.map(c=>c.x+','+c.y));
    g.edges=[];
    for(const c of g.p.cells)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=c.x+dx,y=c.y+dy,key=x+','+y;
      if(!occupied.has(key)){occupied.add(key);g.edges.push({x,y})}
    }
    Body.setStatic(body,true);
    Composite.add(world,body);
  }else{
    Composite.remove(world,body);
    Body.setStatic(body,false);
  }
}
function capture(g,q,best){
  const p=g.p,grab=point(p,g.grab);
  solidMagnet(g,false);
  g.snapAt=performance.now();
  g.p=fused(p,best.joined);
  solidMagnet(g,true);
  g.grab=local(g.p,grab);
  remove(q);g.collected=true;
  const n=g.p.cells.length;
  message(p.cells.length+' ＋ '+q.cells.length+' ＝ '+n,680);
  flash(point(q,q.cells[0]),n);
  if(!g.lastChime || clock-g.lastChime>480 || n===maxCount){sound.join();g.lastChime=clock}
}
function attract(g,now){
  if(g.trash || g.p.cells.length>=maxCount || now<g.nextPull)return;
  g.nextPull=now+30;
  const power=clamp((now-g.pullStart)/300,0,1);
  const p=g.p;
  let nearest,match;
  for(const q of pieces){
    if(q.bomb || q.cells.length+p.cells.length>maxCount)continue;
    // Aim at the nearest exposed face, not the magnet buried inside.
    let w,focus,d=4.5;
    for(const c of q.cells){
      const pos=point(q,c),a=local(p,pos);
      for(const edge of g.edges){
        const r=Math.hypot(edge.x-a.x,edge.y-a.y);
        if(r<d){d=r;w=pos;focus=point(p,edge)}
      }
    }
    if(!w)continue;
    Sleeping.set(q.body,false);
    // Ease in, then accelerate over the last few squares without overshooting.
    const speed=power*(4+8*(1-d/5.5));
    const gain=Math.min(.22,speed/Math.max(1,d*unit));
    Body.setVelocity(q.body,{x:(focus.x-w.x)*gain,y:(focus.y-w.y)*gain-(space?0:.55)*power});
    Body.setAngularVelocity(q.body,q.body.angularVelocity*.55);
    if(d<.7 && now>=g.nextJoin){
      const option=candidate(q,[p]);
      if(option && option.distance<.7 && (!match || option.distance<match.distance)){
        nearest=q;match=option;
      }
    }
  }
  if(match){
    capture(g,nearest,match);g.nextJoin=now+450;
  }
}
function checkHold(g,now){
  if(g.magnetic)return attract(g,now);
  const next=g.trash?null:candidate(g.p);
  if(!next || next.p!==g.match?.p || next.moved[0].x!==g.match.moved[0].x || next.moved[0].y!==g.match.moved[0].y) g.since=now;
  g.match=next;
  if(next && now-g.since>=holdMs) join(g,next);
}

function position(e){
  const r=field.getBoundingClientRect();
  return {x:(e.clientX-r.left)/scale,y:(e.clientY-r.top)/scale};
}
function down(e){
  if(gesture || e.button!==0 || !e.isPrimary) return;
  e.preventDefault();field.setPointerCapture(e.pointerId);
  const pos=position(e);
  const p=pieces.find(p=>{
    if(p.bomb)return Math.hypot(pos.x-p.body.position.x,pos.y-p.body.position.y)<unit*.78;
    const a=local(p,pos);
    return p.cells.some(b=>Math.abs(b.x-a.x)<=.51 && Math.abs(b.y-a.y)<=.51);
  });
  gesture={id:e.pointerId,start:pos,end:pos,at:performance.now(),p,grab:p?local(p,pos):null};
  const g=gesture;
  if(p && !p.bomb && p.cells.some(c=>c.magnet && Math.abs(c.x-g.grab.x)<=.51 && Math.abs(c.y-g.grab.y)<=.51)){
    g.magnetic=true;g.pullStart=g.at;g.nextJoin=g.at+300;g.nextPull=0;
    move(e);solidMagnet(g,true);sound.magnet(true);
  }
}
function move(e){
  const g=gesture;
  if(!g || e.pointerId!==g.id || g.done) return;
  const current=position(e),now=performance.now();
  if(!g.magnetic && !g.moved && Math.hypot(current.x-g.start.x,current.y-g.start.y)*scale<7)return;
  if(!g.moved){
    g.moved=true;lastTap=null;
    if(g.p){
      g.before=snapshot();
      remove(g.p);
      Body.setAngle(g.p.body,Math.round(g.p.body.angle/quarter)*quarter);
      Body.setAngularVelocity(g.p.body,0);
      Body.setVelocity(g.p.body,{x:0,y:0});
    }
  }
  if(g.p){
    const p=g.p;
    const grab=point(p,g.grab);
    Body.translate(p.body,{x:current.x-grab.x,y:current.y-grab.y});
    limit(p);
    const r=bin.getBoundingClientRect();
    g.trash=e.clientX>=r.left-10 && e.clientX<=r.right+10 && e.clientY>=r.top-8 && e.clientY<=r.bottom+20;
    bin.classList.toggle('hot',g.trash);
    const dt=Math.max(12,now-g.at);
    const speed=d=>clamp(d*14/dt,-15,15);
    if(current.x!==g.end.x || current.y!==g.end.y){
      g.throw={x:speed(current.x-g.end.x),y:speed(current.y-g.end.y)};
      g.at=now;
    }
  }else g.cut=findCut(g.start,current);
  g.end=current;dirty=true;
}
function up(e){
  const g=gesture;
  if(!g || g.id!==e.pointerId) return;
  move(e);solidMagnet(g,false);sound.magnet(false);gesture=null;dirty=true;bin.classList.remove('hot');
  if(g.done)return;
  if(g.moved){
    if(!g.p){if(g.cut)split(g.cut);return}
    if(g.trash){remember(g.before);sound.clear();lesson.success('trash');return}
    g.match=g.magnetic?null:candidate(g.p);
    if(g.match){
      const {p,moved}=g.match;
      // Releasing early at the glowing seam makes a stack, without fusing.
      const delta=Math.round((g.p.body.angle-p.body.angle)/quarter)*quarter;
      Body.setAngle(g.p.body,p.body.angle+delta);
      const at=point(p,moved[0]),from=point(g.p,g.p.cells[0]);
      Body.translate(g.p.body,{x:at.x-from.x,y:at.y-from.y});
      limit(g.p);
    }
    if(!vacancy(g.p)){restore(g.before);return}
    if(g.throw && performance.now()-g.at<85 && !g.match) {
      Body.setVelocity(g.p.body,g.throw);
      Body.setAngularVelocity(g.p.body,g.throw.x*.004);
    }
    Sleeping.set(g.p.body,false);
    add(g.p);remember(g.before);
    if(g.magnetic)sound.say([g.p.cells.length]);
    lesson.success(g.collected?'collect':'move');
  }else if(!g.p){lastTap=null;spawn(g.start)}
  else {
    const now=performance.now();
    if(g.p.bomb){sound.say([g.p.n]);return}
    if(lastTap?.p===g.p && now-lastTap.at<360){rotate(g.p);lastTap=null}
    else{lastTap={p:g.p,at:now};sound.say([g.p.cells.length])}
  }
}
function cancel(e){
  if(!gesture || (e?.pointerId!=null && gesture.id!==e.pointerId))return;
  solidMagnet(gesture,false);
  if(gesture.before && !gesture.done)restore(gesture.before);
  sound.magnet(false);gesture=null;bin.classList.remove('hot');dirty=true;
}
field.addEventListener('pointerdown',down);
field.addEventListener('pointermove',move);
field.addEventListener('pointerup',up);
field.addEventListener('pointercancel',cancel);
field.addEventListener('lostpointercapture',cancel);
field.addEventListener('contextmenu',e=>e.preventDefault());

function square(x,y,size,r){
  ctx.beginPath();ctx.roundRect(x,y,size,size,r);
}
// Keep badges upright and move them beside a stack when its top is covered.
const badges=[],occupied=[];
function drawBadges(){
  ctx.save();
  ctx.textAlign='center';ctx.textBaseline='middle';
  const drawn=[];
  for(const {top,rise,n} of badges){
    const r=13;
    let best,score=Infinity;
    for(const [dx,dy] of [[0,-1],[-1,-1],[1,-1],[-1,0],[1,0],[0,1]]){
      const x=clamp(top.x+dx*(rise+r),r,width-r);
      const y=clamp(top.y+dy*(rise+r),r,height-r);
      let cost=0;
      for(const a of occupied)cost+=Math.max(0,unit/2+r-Math.hypot(a.x-x,a.y-y));
      for(const a of drawn)cost+=2*Math.max(0,2*r-Math.hypot(a.x-x,a.y-y));
      if(cost<score){score=cost;best={x,y}}
      if(!cost)break;
    }
    drawn.push(best);
    const {x,y}=best;
    ctx.beginPath();ctx.arc(x,y,r-1,0,Math.PI*2);
    ctx.fillStyle='#fff';ctx.fill();
    ctx.strokeStyle='#66443355';ctx.lineWidth=1.4;ctx.stroke();
    ctx.font='900 '+(n>=10?16:20)+'px ui-rounded, sans-serif';
    ctx.fillStyle='#382521';ctx.fillText(n,x,y+1);
  }
  ctx.restore();
}
// Score only the skin's painted pixels, ignoring the opaque block behind it.
// The badge stays inside its own magnetic cell, even on a two-column face.
const badgePositions=new WeakMap();
function badgePosition(skin,c){
  let positions=badgePositions.get(skin);
  if(!positions){positions=new Map();badgePositions.set(skin,positions)}
  if(positions.has(c))return positions.get(c);
  const tile=document.createElement('canvas');
  tile.width=tile.height=unit;
  const g=tile.getContext('2d');
  g.translate((.5-c.x)*unit,(.5-c.y)*unit);
  BlockSkin.draw(g,skin,unit);
  const pixels=g.getImageData(0,0,unit,unit).data;
  let best,minimum=Infinity;
  for(const [x,y] of [[14,14],[-14,14],[14,-14],[-14,-14],[0,14],[0,-14],[14,0],[-14,0]]){
    let cost=0;
    for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
      if(i*i+j*j>49)continue;
      const index=(unit/2+y+j)*unit+unit/2+x+i;
      cost+=pixels[index*4+3];
    }
    if(cost<minimum){minimum=cost;best={x,y}}
    if(!cost)break;
  }
  positions.set(c,best);
  return best;
}
function magnetBadge(){
  ctx.beginPath();ctx.arc(0,0,6.4,0,Math.PI*2);
  ctx.fillStyle='#fff';ctx.fill();
  ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(-3,1);
  ctx.arc(0,1,3,Math.PI,0,true);ctx.lineTo(3,-2);
  ctx.lineWidth=2.7;ctx.strokeStyle='#d81729';ctx.stroke();
  ctx.fillStyle='#1253af';ctx.fillRect(-4.35,-4,2.7,2.5);ctx.fillRect(1.65,-4,2.7,2.5);
}
function drawPiece(p,held=false){
  if(p.bomb){
    const {x,y}=p.body.position;
    drawBomb(ctx,bombImage,x,y,unit,p.n);return;
  }
  const n=p.cells.length;
  ctx.save();
  ctx.translate(p.body.position.x,p.body.position.y);ctx.rotate(p.body.angle);
  ctx.translate(-unit*p.cx,-unit*p.cy);
  const skin=BlockSkin.layout(p.cells),fills=colors(p.cells);
  const edge=unit/2;
  for(const c of p.cells){
    const x=c.x*unit-edge,y=c.y*unit-edge;
    square(x+1,y+2,unit-1,6);
    ctx.fillStyle=held?'#54332242':'#54332222';ctx.fill();
  }
  for(const [i,c] of p.cells.entries()){
    const x=c.x*unit-edge,y=c.y*unit-edge;
    const [fill,border]=fills?fills[i]:paint(n,i);
    square(x+.8,y+.8,unit-1.6,5);
    ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+6,y+4);ctx.lineTo(x+unit-6,y+4);
    ctx.strokeStyle='#ffffff62';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+5,y+unit-4);ctx.lineTo(x+unit-5,y+unit-4);
    ctx.strokeStyle='#5929071f';ctx.lineWidth=4;ctx.stroke();
  }
  if(skin)BlockSkin.draw(ctx,skin,unit);
  ctx.restore();
  const active=held && gesture?.magnetic && !gesture.trash;
  const pulse=active && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const time=performance.now();
  for(const c of p.cells){
    if(!c.magnet)continue;
    const a=point(p,c);
    ctx.save();ctx.translate(a.x,a.y);
    if(active){
      ctx.strokeStyle='#0486b5';ctx.lineWidth=2.5;
      for(let i=0;i<2;i++){
        const r=27+((pulse?time/25:0)+i*12)%24;
        ctx.beginPath();ctx.arc(0,0,r,-.66,.66);ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,r,Math.PI-.66,Math.PI+.66);ctx.stroke();
      }
    }
    if(pulse)ctx.translate(1.5*Math.sin(time*.061),Math.cos(time*.079));
    if(skin){
      const pos=badgePosition(skin,c);
      ctx.rotate(p.body.angle);ctx.translate(pos.x,pos.y);
      magnetBadge();ctx.restore();continue;
    }
    ctx.fillStyle='#fff9ec';ctx.beginPath();ctx.arc(-3,-2,18,0,Math.PI*2);ctx.fill();
    if(magnetImage.naturalWidth)ctx.drawImage(magnetImage,-22,-21,38,38);
    ctx.restore();
  }
  if(BlockSkin.enabled()){
    let top;
    for(const c of p.cells){
      const a=point(p,c);
      occupied.push(a);
      if(!top || a.y<top.y-1 || (Math.abs(a.y-top.y)<=1 && a.x<top.x))top=a;
    }
    if(skin){
      const angle=p.body.angle;
      badges.push({top,n,rise:edge*(Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle)))});
      return;
    }
  }
  // Put the value inside the uppermost square so it stays readable in a stack.
  const plain=p.cells.filter(c=>!c.magnet);
  let top=point(p,plain[0]||p.cells[0]);
  for(const c of plain){
    const a=point(p,c);
    if(a.y<top.y-1 || (Math.abs(a.y-top.y)<1 && a.x<top.x)) top=a;
  }
  if(!plain.length){top.x+=n>=10?6:11;top.y+=10}
  ctx.font='1000 '+(!plain.length?(n>=10?16:22):n>=10?24:29)+'px ui-rounded, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.lineWidth=5;ctx.strokeStyle='#fff';ctx.fillStyle='#45291e';
  ctx.strokeText(n,top.x,top.y+1);ctx.fillText(n,top.x,top.y+1);
}
function seam(p,a,b,fraction=1){
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const dx=(a.y-b.y)*.48,dy=(a.x-b.x)*.48;
  const from=point(p,{x:x-dx,y:y-dy}),to=point(p,{x:x+dx,y:y+dy});
  ctx.save();ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);
  ctx.shadowColor='#ffbd17';ctx.shadowBlur=10;
  ctx.strokeStyle='#ffb619';ctx.lineWidth=8;ctx.stroke();
  ctx.beginPath();ctx.moveTo(from.x,from.y);
  ctx.lineTo(from.x+(to.x-from.x)*fraction,from.y+(to.y-from.y)*fraction);
  ctx.strokeStyle='white';ctx.lineWidth=5;ctx.stroke();ctx.restore();
}
function draw(now){
  ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);
  ctx.clearRect(0,0,width+1,height+1);
  if(bounce)drawRails(now);
  badges.length=occupied.length=0;
  for(const p of pieces)drawPiece(p);
  const g=gesture;
  if(g?.moved && !g.done){
    if(g.p){
      const m=g.match;
      ctx.globalAlpha=g.trash?.38:.88;
      if(m && BlockSkin.enabled()){
        // Keep the moving face in its own frame until the seam actually joins.
        const at=point(m.p,m.moved[0]),from=point(g.p,g.p.cells[0]);
        const delta=Math.round((g.p.body.angle-m.p.body.angle)/quarter)*quarter;
        const angle=m.p.body.angle+delta;
        const offset=turn({x:g.p.body.position.x-from.x,y:g.p.body.position.y-from.y},angle-g.p.body.angle);
        drawPiece({...g.p,body:{angle,position:{x:at.x+offset.x,y:at.y+offset.y}}},true);
      }else if(m)drawPiece({...m.p,cells:m.moved},true);
      else {
        ctx.save();
        const t=(now-g.snapAt)/180;
        if(t>0 && t<1 && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          ctx.translate(0,-.1*unit*Math.sin(Math.PI*t));
        drawPiece(g.p,true);
        ctx.restore();
      }
      ctx.globalAlpha=1;
      if(m)for(const {a,b} of m.links) seam(m.p,a,b,(now-g.since)/holdMs);
    }else{
      ctx.beginPath();ctx.moveTo(g.start.x,g.start.y);ctx.lineTo(g.end.x,g.end.y);
      ctx.strokeStyle='#2987b3aa';ctx.lineWidth=3;ctx.setLineDash([5,6]);ctx.stroke();ctx.setLineDash([]);
      if(g.cut){
        const {p,edges,v}=g.cut;
        for(const a of edges) seam(p,a,{...a,[v]:a[v]+1});
      }
    }
  }
  if(badges.length)drawBadges();
  particles=particles.filter(({pos,start,angle,color})=>{
    const t=(now-start)/440;
    if(t>=1)return false;
    ctx.save();
    const d=22+72*t;
    ctx.translate(pos.x+Math.sin(angle)*d,pos.y+Math.cos(angle)*d-20*t);
    ctx.scale(1-t,1-t);ctx.beginPath();
    for(let i=0;i<8;i++){
      const r=i%2?3:11;
      ctx.lineTo(Math.cos(i*Math.PI/4)*r,Math.sin(i*Math.PI/4)*r);
    }
    ctx.closePath();ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
    return true;
  });
}
const step=1000/90;
function tick(now){
  frame=requestAnimationFrame(tick);
  if(previous && !$('settings').open && !$('guide').open)clock+=now-previous;
  previous=now;
  tickBombs();
  lesson.tick(now);
  const g=gesture;
  if(!lastTime || now-lastTime>60)lastTime=now-16;
  // Keep the glowing seam still long enough to hold or cut a moving block.
  const aligning=(space || bounce) && (g?.match || g?.cut);
  const moving=!aligning && pieces.some(p=>!p.body.isSleeping);
  if(moving){
    while(lastTime+step<=now){
      advance();
      lastTime+=step;
    }
  }else lastTime=now;
  if(g?.moved && !g.done){
    if(g.p) checkHold(g,now);
    else if(moving)g.cut=findCut(g.start,g.end);
  }
  if(expires && now>=expires) message('');
  if(dirty || moving || g?.moved || particles.length || dents.length){draw(now);dirty=false}
}
function pause(){
  cancel();update();cancelAnimationFrame(frame);frame=0;previous=0;lastTime=0;sound.pause();
}
function resume(){
  if(!document.hidden && !frame){dirty=true;frame=requestAnimationFrame(tick)}
}
window.addEventListener('blur',()=>cancel());
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',e=>{
  if(e.persisted){lesson.exit();history=[];discovered.clear();restore();for(const dialog of document.querySelectorAll('dialog'))dialog.close()}
  resume();
});
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
lesson=BlockLesson({
  save(){
    cancel();sound.stop();
    const state={board:snapshot(),history,showTotal,voice,narrate,effects,found:[...discovered]};
    history=[];
    return state;
  },
  load(state){
    cancel();sound.stop();
    history=state.history;showTotal=state.showTotal;voice=state.voice;narrate=state.narrate;effects=state.effects;
    discovered.clear();for(const n of state.found)discovered.add(n);
    sound.setVoice(narrate?voice:'off');sound.effects(effects);settings();restore(state.board);
  },
  scene(action){
    cancel();sound.stop();history=[];restore();
    const column=(n,x)=>{
      const cells=Array.from({length:n},(_,y)=>({x:0,y}));
      add(make(cells,{x,y:height-(n-.5)*unit}));
    };
    if(action==='collect'){
      add(make([{x:0,y:0,magnet:true}],{x:width/2,y:height-unit/2}));
      column(1,width/2-2.5*unit);column(1,width/2+2.5*unit);
    }else if(action==='join'){column(2,width*.28);column(3,width*.72)}
    else if(action!=='drop')column(action==='split'?4:3,width*.5);
    update();
  },
  get busy(){return gesture && !gesture.done || $('settings').open},
  speak(ja,en){sound.speak(voice==='en'?en:ja)},
  get unit(){return scale*unit}
});
new ResizeObserver(()=>{resize();lesson.position()}).observe(field);
resize();resume();
})();
