// Each string is a solved layer. Equal letters belong to one movable piece.
// 1 red, 2 green, 4 blue. A complete cell has all three bits.
const levels=[
 [[1,'aa/aa'],[2,'bb/bb'],[4,'cc/cc']],
 [[1,'aa/ab'],[6,'cc/dd']],
 [[3,'.a./aaa/.b.'],[4,'.c./dce/.c.']],
 [[1,'aab/abb'],[2,'ccc/ddd'],[4,'eef/eff']],
 [[5,'aa./abb/.bc'],[2,'dd./eef/.ff']],
 [[1,'.aa./aabb/.bb.'],[2,'.cd./ccdd/.cd.'],[4,'.ee./ffee/.ff.']]
];
// Normalize local coordinates after each quarter turn.
function normal(cells){
 const x=Math.min(...cells.map(p=>p[0])),y=Math.min(...cells.map(p=>p[1]));
 return cells.map(([a,b])=>[a-x,b-y]);
}
function rotate(cells){return normal(cells.map(([x,y])=>[-y,x]))}
const width=cells=>1+Math.max(...cells.map(p=>p[0]));
const height=cells=>1+Math.max(...cells.map(p=>p[1]));
const colors=['#161d3b','#ff354f','#23f585','#ffed38','#3475ff','#fc55ed','#36efff','#ffffff'];
function shapes({c,ring,win,say}){
 let pieces,board,side,left,top,drag,focus;
 const key=(x,y)=>x+10*y;
 function start(n){
  pieces=[];board=new Map();drag=focus=null;
  const layers=levels[n],rows=layers[0][1].split('/');
  side=Math.min(83,232/rows.length,310/rows[0].length);
  left=200-side*rows[0].length/2;top=144-side*rows.length/2;
  for(const [color,s] of layers){
   const parts=new Map();
   s.split('/').forEach((line,y)=>[...line].forEach((ch,x)=>{
    if(ch==='.')return;
    board.set(key(x,y),{x,y,mask:0});
    if(!parts.has(ch))parts.set(ch,[]);
    parts.get(ch).push([x,y]);
   }));
   for(const shape of parts.values()){
    let cells=normal(shape);
    if(n>0&&(pieces.length+n)%2)cells=rotate(cells);
    pieces.push({color,cells,at:null});
   }
  }
  pieces.forEach((p,i)=>{
   const cols=Math.min(3,pieces.length-i+i%3);
   p.x=200+126*(i%3-(cols-1)/2);p.y=pieces.length>3?338+109*Math.floor(i/3):377;
  });
  update();
  return n?'タップで まわす ・ わくに はこんで しろにしよう':'３つの いろを うえの わくに かさねよう';
 }
 function update(){
  for(const b of board.values())b.mask=0;
  for(const p of pieces)if(p.at)for(const [x,y] of p.cells)board.get(key(x+p.at[0],y+p.at[1])).mask|=p.color;
  const done=[...board.values()].filter(b=>b.mask===7).length;
  say('しろ　'+done+' / '+board.size);
  if(done===board.size)win();
 }
 function down(x,y){
  let p=pieces.find(p=>Math.abs(x-p.x)<59&&Math.abs(y-p.y)<51),dx=0,dy=0;
  if(!p){
   const gx=Math.floor((x-left)/side),gy=Math.floor((y-top)/side);
   p=[...pieces].reverse().find(p=>p.at&&p.cells.some(([a,b])=>a+p.at[0]===gx&&b+p.at[1]===gy));
   if(!p)return;
   dx=left+(p.at[0]+width(p.cells)/2)*side-x;dy=top+(p.at[1]+height(p.cells)/2)*side-y;
  }
  drag={p,x,y,dx,dy,old:p.at,moved:false};focus=p;p.at=null;update();ring(330+p.color*25,.16);
 }
 function move(x,y){
  if(!drag)return;
  const d=drag,p=d.p;
  if(!d.moved&&Math.hypot(x-d.x,y-d.y)<6)return;
  d.moved=true;d.cx=x+d.dx;d.cy=y+d.dy;
  const a=Math.round((d.cx-left)/side-width(p.cells)/2),b=Math.round((d.cy-top)/side-height(p.cells)/2);
  d.at=p.cells.every(([i,j])=>{
   const cell=board.get(key(i+a,j+b));
   return cell&&cell.x===i+a&&cell.y===j+b&&!(cell.mask&p.color);
  })?[a,b]:null;
 }
 function up(x,y){
  if(!drag)return;
  move(x,y);
  const {p,moved,at}=drag;
  if(!moved)p.cells=rotate(p.cells);
  else if(at){p.at=at;ring(524+p.color*45,.64)}
  else ring(220,.23);
  drag=null;update();
 }
 function cancel(){if(drag)drag.p.at=drag.old;drag=null;update()}
 function tile(x,y,s,m){
  c.beginPath();c.roundRect(x+1.5,y+1.5,s-3,s-3,Math.min(7,s*.18));
  c.fillStyle=colors[m];c.fill();c.strokeStyle=m?'#ffffff80':'#8894c9';c.lineWidth=1.4;c.stroke();
 }
 function piece(p,x,y,s){
  for(const [a,b] of p.cells)tile(x+(a-width(p.cells)/2)*s,y+(b-height(p.cells)/2)*s,s,p.color);
 }
 function draw(){
  for(const b of board.values()){
   let m=b.mask;
   if(drag?.at&&drag.p.cells.some(([x,y])=>x+drag.at[0]===b.x&&y+drag.at[1]===b.y))m|=drag.p.color;
   c.shadowBlur=m?28:0;c.shadowColor=colors[m];tile(left+b.x*side,top+b.y*side,side,m);
  }
  c.shadowBlur=0;
  for(const p of pieces){
   c.beginPath();c.roundRect(p.x-58,p.y-50,116,100,15);
   c.fillStyle='#20264a';c.fill();c.strokeStyle=p===focus?colors[p.color]:'#424973';c.stroke();
   c.globalAlpha=(p.at||(drag?.p===p&&drag.moved)) ? .33 : 1;
   piece(p,p.x,p.y,Math.min(38,94/width(p.cells),80/height(p.cells)));
   c.globalAlpha=1;
   if(p.at){c.fillStyle='white';c.font='bold 18px sans-serif';c.fillText('✓',p.x+34,p.y-24)}
  }
  if(drag?.moved&&!drag.at){c.globalAlpha=.78;piece(drag.p,drag.cx,drag.cy,side)}
 }
 return {name:'ひかりあわせ',height:510,count:levels.length,start,draw,down,move,up,cancel};
}

// The first six puzzles use single portions, combined in either order.
export function mix(api){
 const {c,circle,ring,win,say}=api,puzzle=shapes(api);
 const paint=['#222641','#e8444c','#f9d735','#ff8830','#317bd7','#974bbb','#359b60'];
 const names=['','あか','きいろ','オレンジ','あお','むらさき','みどり'];
 const lightNames=['','あか','みどり','きいろ','あお','マゼンタ','シアン'];
 let light=false,current,target,base,value,held,point;
 const inks=[1,2,4],slot=i=>70+i*130;
 const palette=()=>light?colors:paint;
 const nameOf=m=>(light?lightNames:names)[m];
 function start(n){
  current=n;
  if(n>=6)return puzzle.start(n-6);
  target=[6,3,5][n%3];
  base=n<3?[2,1,4][n]:0;
  value=base;held=point=null;
  say('おてほんは '+nameOf(target));
  return n<3?'あと １いろ！ いろを おしてね':'２つの いろで おてほんを つくろう';
 }
 function down(x,y){
  if(current>=6)return puzzle.down(x,y);
  const i=inks.findIndex((_,i)=>Math.hypot(x-slot(i),y-417)<62);
  if(i>=0){held=inks[i];point=[x,y];ring(330,.15)}
 }
 function move(x,y){
  if(current>=6)return puzzle.move(x,y);
  if(held)point=[x,y];
 }
 function cancel(){
  if(current>=6)return puzzle.cancel();
  held=point=null;
 }
 function up(x,y){
  if(current>=6)return puzzle.up(x,y);
  if(!held)return;
  const ink=held;cancel();
  if(Math.hypot(x-slot(inks.indexOf(ink)),y-417)>65&&Math.hypot(x-200,y-239)>122)return;
  if(!base&&(value&target)!==value)value=0;
  value=(base||value)|ink;
  if(value===target)return win();
  ring(390+ink*55);
  say(nameOf(value)+((value&target)===value?'　あと １いろ':'　ほかの いろも ためそう'));
 }
 function draw(...args){
  if(current>=6)return puzzle.draw(...args);
  const pal=palette();
  function label(x,y,s){
   c.fillStyle='white';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText(s,x,y);
  }
  function disk(x,y,r,m){
   c.shadowColor=pal[m];c.shadowBlur=light?54:0;
   circle(x,y,r,pal[m]);c.shadowBlur=0;circle(x,y,r,'#ffffffba',2);
  }
  label(200,28,'おてほん');disk(200,82,42,target);
  circle(200,239,99,pal[target],7);
  disk(200,239,86,value);
  if(!value)label(200,245,'？');
  inks.forEach((m,i)=>{disk(slot(i),417,46,m);label(slot(i),490,nameOf(m))});
  if(point&&point[1]<360)disk(...point,30,held);
 }
 return {name:puzzle.name,height:510,get count(){return light?6+puzzle.count:6},
  label:i=>i<=3?'かんたん '+i:i<=6?'ふつう '+(i-3):'パズル '+(i-6),
  mode:id=>{light=id==='light'},start,draw,down,move,up,cancel};
}
