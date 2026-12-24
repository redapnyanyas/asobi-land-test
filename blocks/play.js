(()=>{
'use strict';
const {Engine,Composite,Bodies,Body,Events,Sleeping,Query}=Matter;
const {paint,order,turn,shift,box,rectangles,cut,dock}=BlockShapes;
const sound=BlockSound;
const $=id=>document.getElementById(id);
const field=$('field'),ctx=field.getContext('2d'),bin=$('bin'),formula=$('formula');
const engine=Engine.create({enableSleeping:true,positionIterations:9,velocityIterations:7});
const world=engine.world,unit=44,quarter=Math.PI/2,holdMs=380;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let width,height,scale,dpr,selected=1,pieces=[],walls=[],floor,gesture,lastTap,frame,lastTime;
const discovered=new Set();
let showTotal=true,voice='ja',effects=true,expires=0,particles=[],history=[],dirty=true;
const sum=()=>pieces.reduce((n,p)=>n+p.cells.length,0);
function update(){
  $('count').textContent=sum();
  $('undo').disabled=!history.length;
  $('reset').disabled=!pieces.length;
  dirty=true;
}
function message(text,duration=1150){
  formula.textContent=text;
  formula.classList.toggle('show',!!text);
  expires=text?performance.now()+duration:0;
}
function flash(pos,n){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const count=n>=7 && !discovered.has(n)?18:9;
  discovered.add(n);
  const now=performance.now();
  for(let i=0;i<count;i++) particles.push({pos,angle:i/count*2*Math.PI,start:now,color:paint(7,i%7)[0]});
}
function choose(n){
  selected=n;
  for(const b of $('numbers').children) b.setAttribute('aria-pressed',Number(b.textContent)===n);
}
for(let n=1;n<=6;n++){
  const b=document.createElement('button');
  b.textContent=n;
  b.style.setProperty('--color',paint(n,0)[0]);
  b.onclick=()=>{choose(n);sound.say([n])};
  $('numbers').append(b);
}
choose(1);
function settings(){
  for(const b of document.querySelectorAll('[data-voice]')) b.setAttribute('aria-pressed',b.dataset.voice===voice);
  $('preview').disabled=!effects;
  for(const [id,on] of [['effects',effects],['total',showTotal],['sum',showTotal]]) {
    $(id).setAttribute('aria-pressed',on);
    if(id!=='sum') $(id).textContent=on?'あり':'なし';
  }
}
$('options').onclick=()=>{cancel();sound.stop();document.querySelector('dialog').showModal()};
for(const b of document.querySelectorAll('[data-voice]')) b.onclick=()=>{
  voice=b.dataset.voice;sound.setVoice(voice);settings();sound.say([selected]);
};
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
  const opt={friction:.62,frictionStatic:1.5,restitution:.15,frictionAir:.009,slop:.025,sleepThreshold:42};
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
function snapshot(){
  return pieces.map(p=>({cells:p.cells,origin:point(p,p.cells[0]),angle:p.body.angle}));
}
function remember(before=snapshot()){
  history.push(before);
  if(history.length>32) history.shift();
  update();
}
function restore(list){
  for(const p of pieces) Composite.remove(world,p.body);
  pieces=[];
  for(const item of list) add(make(item.cells,item.origin,item.angle));
  particles=[];message('');lastTap=null;
  update();
}
$('undo').onclick=()=>{cancel();sound.stop();if(history.length) restore(history.pop())};
$('reset').onclick=()=>{cancel();if(!pieces.length)return;remember();restore([]);sound.stop();sound.unlock();sound.clear()};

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
function resize(){
  const rect=field.getBoundingClientRect();
  if(!rect.width || !rect.height)return;
  cancel();
  const oldW=width,oldH=height;
  dpr=Math.min(devicePixelRatio||1,2.5);
  field.width=Math.round(rect.width*dpr);field.height=Math.round(rect.height*dpr);
  let size=Math.min(rect.width/8.4,rect.height/8.2,68);
  for(const p of pieces){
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
  if(oldW && (oldW!==width || oldH!==height)){
    history=[];particles=[];lastTap=null;
    const previous=pieces;
    pieces=[];
    for(const p of previous.sort((a,b)=>b.body.position.y-a.body.position.y)){
      const {x,y}=p.body.position;
      Sleeping.set(p.body,false);
      Body.setPosition(p.body,{x:x*width/oldW,y:y*height/oldH});
      Body.setVelocity(p.body,{x:0,y:0});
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
  if(sum()+selected>Math.min(160,Math.floor(width*height*.68/unit**2))){message('いっぱい！');return}
  const cells=Array.from({length:selected},(_,y)=>({x:0,y}));
  const p=make(cells,{x:pos.x,y:pos.y-(selected-1)*unit/2});
  limit(p);
  if(!vacancy(p)){message('いっぱい！');return}
  remember();add(p);update();sound.drop();sound.say([selected]);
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
  Body.setAngularVelocity(p.body,0);sound.drop();
}
Events.on(engine,'collisionStart',({pairs})=>{
  let strongest=0,ground=false;
  for(const {collision:c} of pairs){
    const a=c.parentA,b=c.parentB;
    const speed=Math.abs((a.velocity.x-b.velocity.x)*c.normal.x+(a.velocity.y-b.velocity.y)*c.normal.y);
    if(speed>strongest){strongest=speed;ground=a===floor || b===floor}
  }
  sound.impact(ground,strongest);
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
  sound.split();sound.say(values,p.cells.length,true);update();
}
function candidate(moving){
  let best;
  for(const p of pieces){
    const off=local(p,point(moving,{x:0,y:0}));
    const option=dock(p.cells,moving.cells,moving.body.angle-p.body.angle,off,cells=>{
      const extra=cells.slice(p.cells.length);
      const extent=(Math.abs(Math.cos(p.body.angle))+Math.abs(Math.sin(p.body.angle)))*unit/2-.8;
      return extra.every(c=>{
        const w=point(p,c);
        if(w.x<extent || w.x>width-extent || w.y<extent || w.y>height-extent)return false;
        return pieces.every(q=>{
          if(p===q)return true;
          const a=local(q,w);
          return q.cells.every(b=>Math.abs(b.x-a.x)>.96 || Math.abs(b.y-a.y)>.96);
        });
      });
    });
    if(option && (!best || option.distance<best.distance)) best={...option,p};
  }
  return best;
}
function join(g,match){
  const {p,joined}=match;
  const merged=make(joined,point(p,joined[0]),p.body.angle);
  remove(p);add(merged);remember(g.before);
  const values=[p.cells.length,g.p.cells.length].sort((a,b)=>a-b);
  message(values.join(' ＋ ')+' ＝ '+joined.length);
  sound.join(joined.length);sound.say(values,joined.length);
  flash(merged.body.position,joined.length);
  g.done=true;g.match=null;update();
}
function checkHold(g,now){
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
    const a=local(p,pos);
    return p.cells.some(b=>Math.abs(b.x-a.x)<=.51 && Math.abs(b.y-a.y)<=.51);
  });
  gesture={id:e.pointerId,start:pos,end:pos,at:performance.now(),p,grab:p?local(p,pos):null};
}
function move(e){
  const g=gesture;
  if(!g || e.pointerId!==g.id || g.done) return;
  const current=position(e),now=performance.now();
  if(!g.moved && Math.hypot(current.x-g.start.x,current.y-g.start.y)*scale<7)return;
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
  move(e);gesture=null;dirty=true;bin.classList.remove('hot');
  if(g.done)return;
  if(g.moved){
    if(!g.p){if(g.cut)split(g.cut);return}
    if(g.trash){remember(g.before);sound.clear();return}
    g.match=candidate(g.p);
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
  }else if(!g.p){lastTap=null;spawn(g.start)}
  else {
    const now=performance.now();
    if(lastTap?.p===g.p && now-lastTap.at<360){rotate(g.p);lastTap=null}
    else{lastTap={p:g.p,at:now};sound.say([g.p.cells.length])}
  }
}
function cancel(e){
  if(!gesture || (e?.pointerId!=null && gesture.id!==e.pointerId))return;
  if(gesture.before && !gesture.done)restore(gesture.before);
  gesture=null;bin.classList.remove('hot');dirty=true;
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
function drawPiece(p,held=false){
  const n=p.cells.length;
  ctx.save();
  ctx.translate(p.body.position.x,p.body.position.y);ctx.rotate(p.body.angle);
  ctx.translate(-unit*p.cx,-unit*p.cy);
  const edge=unit/2;
  for(const c of p.cells){
    const x=c.x*unit-edge,y=c.y*unit-edge;
    square(x+1,y+2,unit-1,6);
    ctx.fillStyle=held?'#54332242':'#54332222';ctx.fill();
  }
  for(const [i,c] of p.cells.entries()){
    const x=c.x*unit-edge,y=c.y*unit-edge;
    const [fill,border]=paint(n,i);
    square(x+.8,y+.8,unit-1.6,5);
    ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+6,y+4);ctx.lineTo(x+unit-6,y+4);
    ctx.strokeStyle='#ffffff62';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+5,y+unit-4);ctx.lineTo(x+unit-5,y+unit-4);
    ctx.strokeStyle='#5929071f';ctx.lineWidth=4;ctx.stroke();
  }
  ctx.restore();
  // Put the value inside the uppermost square so it stays readable in a stack.
  let top=point(p,p.cells[0]);
  for(const c of p.cells){
    const a=point(p,c);
    if(a.y<top.y-1 || (Math.abs(a.y-top.y)<1 && a.x<top.x)) top=a;
  }
  ctx.font='1000 '+(n>=10?24:29)+'px ui-rounded, sans-serif';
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
  for(const p of pieces)drawPiece(p);
  const g=gesture;
  if(g?.moved && !g.done){
    if(g.p){
      const m=g.match;
      ctx.globalAlpha=g.trash?.38:.88;
      if(m)drawPiece({...m.p,cells:m.moved},true);
      else drawPiece(g.p,true);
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
  const g=gesture;
  if(!lastTime || now-lastTime>60)lastTime=now-16;
  const moving=pieces.some(p=>!p.body.isSleeping);
  if(moving){
    while(lastTime+step<=now){
      Engine.update(engine,step);
      for(const p of pieces)if(!p.body.isSleeping)limit(p);
      lastTime+=step;
    }
  }else lastTime=now;
  if(g?.moved && !g.done){
    if(g.p) checkHold(g,now);
    else if(moving)g.cut=findCut(g.start,g.end);
  }
  if(expires && now>=expires) message('');
  if(dirty || moving || g?.moved || particles.length){draw(now);dirty=false}
}
function pause(){
  cancel();cancelAnimationFrame(frame);frame=0;lastTime=0;sound.pause();
}
function resume(){
  if(!document.hidden && !frame){dirty=true;frame=requestAnimationFrame(tick)}
}
window.addEventListener('pagehide',pause);
window.addEventListener('pageshow',e=>{
  if(e.persisted){history=[];discovered.clear();restore([]);choose(1);document.querySelector('dialog').close()}
  resume();
});
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
new ResizeObserver(resize).observe(field);
resize();resume();
})();
