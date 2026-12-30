// A movable star lifts or lowers a band of the current. Its influence
// fades smoothly on both sides. Targets are sampled from solvable curves.
const stages=[
 [[[175,83]],[123,221]],
 [[[225,350]],[160,268,310]],
 [[[104,70],[285,324]],[69,164,255]],
 [[[130,357],[270,340]],[70,196,305]],
 [[[88,303],[201,57],[311,339]],[62,143,220,341]],
 [[[79,51],[195,360],[302,104]],[45,133,194,245,347]]
];
function wave(x,pins){
 let y=210;
 for(const p of pins)y+=(p.y-210)*Math.exp(-(((x-p.x)/75)**2));
 return Math.max(16,Math.min(404,y));
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const tones=[196,293.66,392,493.88,659.25];
export function flow({c,circle,ring,say,win}){
 let stars,notes,held,clock,beat,stable;
 const path=new Float32Array(401);
 function start(n){
  const [pins,xs]=stages[n];
  const answer=pins.map(([x,y])=>({x,y}));
  stars=pins.map((_,i)=>({x:(i+1)*400/(pins.length+1),y:i%2?137:278}));
  notes=xs.map(x=>({x,y:wave(x,answer),charge:0,on:false}));
  held=null;clock=beat=stable=0;
  return 'ほしを うごかして ひかりを まげよう\nすべての わに ひかりを とおしてね';
 }
 function down(x,y){
  const dist=p=>Math.hypot(p.x-x,p.y-y);
  const star=stars.reduce((a,b)=>dist(a)<dist(b)?a:b);
  if(dist(star)>37)return;
  held={star,dx:star.x-x,dy:star.y-y,x:star.x,y:star.y};
  ring(329.63,.5);
 }
 function move(x,y){
  if(!held)return;
  held.star.x=clamp(x+held.dx,27,373);held.star.y=clamp(y+held.dy,27,393);
 }
 function cancel(){
  if(held){held.star.x=held.x;held.star.y=held.y;held=null}
 }
 function up(x,y){move(x,y);held=null}
 function draw(dt,t,done){
  for(let x=0;x<=400;x++)path[x]=wave(x,stars);
  if(!done){
   notes.forEach((n,i)=>{
    const hit=Math.abs(n.y-path[n.x])<19;
    if(hit&&!n.on)ring(tones[i]*2,1.25,.13);
    n.on=hit;n.charge=clamp(n.charge+dt*(hit?1.25:-1.75),0,1);
   });
   const active=notes.filter(n=>n.on).length;
   say('ひかり　'+active+' / '+notes.length);
   stable=active===notes.length?stable+dt:0;
   if(stable>1.1&&!held)win();
  }
  clock-=dt;
  if(clock<=0){
   clock+=.29;
   notes.forEach((n,i)=>{
    if(n.charge>0&&(beat+i)%(i===0?4:3)===0)ring(tones[i]*(beat%8===3?2:1),1.65,.126*n.charge);
   });
   beat++;
  }
  for(let j=1;j<90;j++)circle(j*173%400,j*j*71%420,j%5?.65:1.2,'#c9caff66');
  c.globalCompositeOperation='lighter';
  const g=c.createLinearGradient(0,0,400,0);g.addColorStop(0,'#00aaff');g.addColorStop(.45,'#40ffdd');g.addColorStop(1,'#b961ff');
  c.strokeStyle=g;
  for(const w of [28,13,4,1.5]){
   c.beginPath();c.lineWidth=w;c.globalAlpha=1.15/w;
   for(let x=0;x<=400;x+=2)c.lineTo(x,path[x]);
   c.stroke();
  }
  c.globalAlpha=.85;
  for(let i=0;i<620;i++){
   const x=Math.floor((i*137+t*(86+i%43))%400);
   const d=Math.sin(i*777+t*2.6)*Math.cos(i*11+t*1.2)*14;
   circle(x,path[x]+d,i%9===0?1.65:.85,g);
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  for(const n of notes){
   const color=n.on?'#a4ffe8':'#ffca66';
   c.shadowColor=color;c.shadowBlur=25;
   circle(n.x,n.y,21,color+'33');circle(n.x,n.y,21,color,2);
   c.beginPath();c.arc(n.x,n.y,25,-Math.PI/2,Math.PI*(n.charge*2-.5));c.lineWidth=4;c.strokeStyle='white';c.stroke();
   c.shadowBlur=0;c.fillStyle=n.on?'white':color;c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('♪',n.x,n.y+7);
  }
  for(const p of stars){
   const a=held?.star===p;
   c.save();c.translate(p.x,p.y);
   c.rotate(t*.27);c.setLineDash([3,5]);circle(0,0,a?31:27,'#dae0ffad',1.5);c.setLineDash([]);
   c.shadowColor='#b796ff';c.shadowBlur=32;
   c.beginPath();
   for(let i=0;i<8;i++){
    const r=i%2?6:a?23:18,theta=i*Math.PI/4;
    c.lineTo(r*Math.cos(theta),r*Math.sin(theta));
   }
   c.closePath();c.fillStyle='white';c.fill();c.strokeStyle='#a290ed';c.stroke();c.restore();
  }
 }
 return {name:'おとのながれ',height:420,count:stages.length,start,draw,down,move,cancel,up};
}
