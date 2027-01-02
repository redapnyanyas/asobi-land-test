'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['world','scenes'].map(n=>fs.readFileSync(__dirname+'/../sand/'+n+'.js','utf8')).join('\n');
let seed=12345;
const math=Object.create(Math);
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const {SandWorld:S,SandScenes:P}=vm.compileFunction(src+'\nreturn {SandWorld,SandScenes}', ['Math'])(math);
const {W,H,SAND,WATER,FIRE,LAVA,ROCK,GRAVEL,ICE,WOOD,SEED,PETAL,CORN,POP,COPY}=S;
let w,events;
const count=t=>w.grid.reduce((n,v)=>n+(v===t),0);
function load(id){events={};w=P.load(id,key=>events[key]=(events[key]||0)+1)}
function run(n){for(let i=0;i<n;i++)w.tick()}
load(0);w.paint(72,24,6,SAND,-1);
const grains=count(SAND);
assert.equal(new Set(w.attr).size,10);
run(140);assert.equal(count(SAND),grains);
assert.ok(w.grid.slice(-W).includes(SAND));
w.paint(30,30,3,ROCK);w.paint(30,30,1,WATER);assert.equal(count(WATER),0);
w.tools.push({x:30,y:30,t:'hole',on:true});run(8);assert.equal(count(ROCK),0);
w.tools.length=0;w.put(2,140,COPY);w.put(2,141,SAND,8);run(60);
assert.ok(w.attr[140*W+2]===SAND+256*8);
w.paint(2,140,1,0);assert.equal(count(COPY),0);
load(0);w.put(65,149,ICE);w.put(66,149,WATER);w.put(67,149,ROCK);run(210);assert.equal(count(ICE),2);
w.paint(65,146,3,FIRE);run(2);assert.ok(count(ICE)<2);
load(1);let old=count(WOOD);run(55);assert.ok(count(WOOD)<old);
// The pond alone cannot protect the house. Cool the moving lava on the slope.
for(const tool of [null,S.BLIZZARD,WATER]){
 load(2);const wood=count(WOOD),lava=count(LAVA),rocks=count(ROCK);
 assert.ok(wood && w.grid[119*W+112]===WATER);
 w.paint(43,70,2,LAVA);assert.equal(count(LAVA),lava);
 run(90);assert.equal(count(WOOD),wood);
 for(let i=90;i<420;i++){
  const sweep=Math.sin(i*.1);
  if(tool)w.paint(88+Math.round(13*sweep),88+Math.round(17*sweep),2,tool);
  w.tick();
 }
 run(330);assert.equal(count(ROCK),rocks);
 assert.ok(tool?count(WOOD)===wood:count(WOOD)<wood);
}
load(3);old=count(ICE);run(60);assert.ok(count(ICE)>old);
load(4);run(30);assert.equal(count(WATER),0);assert.equal(count(SEED),3);
for(let i=0;i<40;i++){w.paint(55,24,4,WATER);run(1)}
run(300);assert.equal(events.bloom,3);assert.ok(count(PETAL)>0);
load(5);old=count(SAND);run(90);assert.equal(count(SAND),old);
w.tools.push({x:45,y:104,t:'bomb',life:90,on:true});let bottle=count(ROCK);run(89);assert.equal(count(ROCK),bottle);run(1);assert.ok(count(ROCK)<bottle);assert.equal(events.boom,1);
load(6);w.paint(26,120,4,FIRE);run(100);assert.ok(events.fireworks);
// Isolate random popping delays from the previous presets.
seed=12345;load(7);run(30);assert.equal(count(POP),0);w.paint(90,121,4,FIRE);run(250);
assert.equal(count(CORN),0);assert.ok(count(POP)>100);
load(8);old=count(WOOD);const house=count(ROCK);w.strike(w.clouds[0]);run(210);
assert.ok(events.bolt>1&&count(WOOD)<old);assert.equal(count(ROCK),house);
console.log('PASS nine scenes, material interactions, copying, absorption and timed blast');
// Regression cases for v328.
load(0);w.put(25,149,S.SALT);w.put(26,149,WATER);
for(const x of [24,27])w.put(x,149,ROCK);
run(2);assert.equal(count(S.BRINE),1);assert.equal(count(S.SALT),0);
load(0);w.put(25,149,SEED);w.put(26,149,S.BRINE);w.put(27,149,ROCK);run(100);assert.equal(count(SEED),1);
load(0);w.put(25,149,S.COTTON);w.put(26,149,WATER);w.put(27,149,ROCK);run(2);assert.equal(w.attr[149*W+25],1);
load(0);w.put(80,15,CORN);w.put(94,15,S.ROCKET);run(145);
assert.equal(w.grid[149*W+80],CORN);assert.equal(w.grid[149*W+94],S.ROCKET);
load(0);w.cloud(64,36,S.STORM);w.cloud(94,36,S.RAIN);w.clouds.forEach(c=>c.fixed=true);run(25);
assert.equal(w.clouds[0].x,64);assert.ok(count(WATER));w.tools.push({x:80,y:36,t:'hole',on:true});run(15);assert.equal(w.clouds.length,0);
load(0);w.paint(81,48,4,ROCK);w.paint(99,48,4,ICE);
w.tools.push({x:90,y:48,t:'bomb',life:2,on:true,held:true});run(2);
assert.ok(count(SAND)>30&&count(S.SNOW)>30);assert.equal(count(ICE)+count(ROCK),0);
load(0);w.tools.push({x:90,y:48,t:'bomb',life:90,on:true});run(20);assert.ok(w.tools[0].y>48);
load(1);run(75);for(let i=0;i<60;i++){w.paint(95,35,5,WATER);run(1)}
run(100);assert.equal(count(FIRE),0);assert.ok(count(WOOD)>2600);
load(3);old=count(ICE);for(let i=0;i<45;i++){w.paint(90,10,4,LAVA);run(1)}
run(200);assert.ok(count(ICE)<old);
load(5);run(40);assert.ok(!w.grid.slice(100*W).includes(SAND));w.paint(90,72,4,0);run(125);assert.ok(w.grid.slice(100*W).includes(SAND));
load(6);run(90);for(let x=26;x<170;x+=32)w.paint(x,118,4,FIRE);
run(60);const shells=w.effects.filter(e=>e.type==='shell');
assert.ok(shells.length>=4&&new Set(shells.map(e=>e.y)).size>=3);
load(7);w.paint(90,121,4,FIRE);run(45);assert.equal(count(POP),0);run(85);
assert.ok(count(POP)&&count(CORN));run(250);assert.equal(count(CORN),0);
console.log('PASS salt, cotton, cloud capture, gravity, snow, extinguishing, melting, hourglass, fireworks and staggered popping');
// v329: test the fan in the real hourglass and the distance curve in free play.
load(5);w.paint(90,72,4,0);run(230);
const airborne=()=>w.grid.reduce((n,t,i)=>n+(t===SAND&&i%W>104&&i>=W*85&&i<W*116),0);
const before=airborne(),total=count(SAND);
w.tools[0].on=true;run(35);assert.ok(airborne()>before+50);assert.equal(count(SAND),total);
load(0);w.tools.push({x:20,y:70,t:'fan',dir:0,on:true});
for(const x of [25,61,95])w.put(x,70,SAND);
run(1);
const offsets=Array.from(w.grid.keys()).filter(i=>w.grid[i]===SAND).map(i=>i%W).sort((a,b)=>a-b).map((x,i)=>x-[25,61,95][i]);
assert.ok(offsets[0]>offsets[1]&&offsets[1]>offsets[2]);
load(0);w.paint(90,100,17,WATER);const water=count(WATER);
w.tools.push({x:90,y:94,t:'bomb',held:true,on:true,life:1});run(1);
assert.ok(count(S.STEAM)>0&&count(WATER)>.6*water);
assert.equal(count(WATER)+count(S.STEAM),water);
assert.ok(w.grid.slice(0,80*W).includes(WATER));
for(const dissolved of [false,true]){
 load(0);for(let x=40;x<=140;x++)w.put(x,149,ICE);
 if(dissolved){w.put(90,148,WATER);w.put(90,147,S.SALT);w.put(89,148,ROCK);w.put(91,148,ROCK)}
 else w.put(90,148,S.SALT);
 run(450);assert.ok(count(S.BRINE)>0);assert.ok(count(ICE)>=100);
}
load(6);w.paint(26,120,4,FIRE);run(65);
assert.ok(w.effects.some(e=>e.type==='shell'&&e.total>=78));
console.log('PASS fan lift and falloff, steam and spray, bounded salt melting and long fireworks');
// v330: two materials in contact must react in pairs.
load(0);w.paint(90,100,9,ICE);const ice=count(ICE);w.put(90,90,LAVA);run(1);
assert.equal(count(ICE),ice-1);assert.equal(count(ROCK),0);assert.equal(count(GRAVEL),1);assert.equal(count(LAVA),0);assert.equal(count(WATER),1);
for(const fluid of [WATER,S.BRINE]){
 load(0);w.put(80,149,fluid);w.put(79,149,ROCK);w.put(81,149,ROCK);w.put(80,148,LAVA);
 run(1);assert.equal(count(ROCK),2);assert.equal(count(GRAVEL),1);assert.equal(count(S.STEAM),1);assert.equal(count(fluid)+count(LAVA),0);
}
function column(){
 load(0);
 for(let y=118;y<H;y++)for(const x of [79,81])w.put(x,y,ROCK);
}
column();for(let y=130;y<H;y++)w.put(80,y,WATER);
w.put(80,129,S.SALT);run(30);assert.equal(w.grid[149*W+80],S.BRINE);
column();for(let y=135;y<H;y++)w.put(80,y,S.COTTON);
for(let y=125;y<135;y++)w.put(80,y,WATER);
run(55);assert.equal(count(WATER),0);assert.equal(w.attr[149*W+80],1);
assert.equal(w.attr.reduce((a,b)=>a+b,0),10);
load(0);w.put(80,149,S.COTTON,1);w.put(80,148,SEED);run(160);assert.equal(events.bloom,1);
load(0);w.paint(80,95,10,FIRE);run(100);assert.equal(count(S.ASH),0);
load(0);w.paint(80,95,10,S.ASH);const ashes=count(S.ASH);
w.tools.push({x:80,y:95,t:'bomb',life:1,held:true,on:true});run(1);assert.ok(count(S.ASH)>0&&count(S.ASH)<ashes*.7);
load(0);w.put(60,80,ICE);w.put(61,80,ROCK);w.put(62,80,SAND,7);
const hand=w.grab(61,80,3);assert.equal(hand.length,3);run(10);assert.equal(count(SAND),0);
w.drop(hand,120,60);assert.equal(count(S.SNOW),1);assert.equal(count(SAND),2);assert.equal(w.attr[60*W+121],7);
console.log('PASS quenching, brine, wicking, cotton germination, ash and grabbing');
// Check that a copier learns and emits each sand colour in free play.
load(0);
for(const color of [1,2,3]){
 const x=40*color;
 w.put(x,13,COPY);w.paint(x,13,0,SAND,color);
 assert.equal(w.attr[13*W+x],SAND+256*color);
}
run(60);
for(const color of [1,2,3]){
 assert.ok(w.grid.some((t,i)=>t===SAND&&w.attr[i]===color&&Math.abs(i%W-40*color)<10));
}
load(0);w.tools.push({x:90,y:80,t:'hole',on:true});
for(const x of [96,110,130])w.put(x,80,SAND);
run(1);
const pulled=Array.from(w.grid.keys()).filter(i=>w.grid[i]===SAND).map(i=>i%W).sort((a,b)=>a-b).map((x,i)=>[96,110,130][i]-x);
assert.ok(pulled[0]>pulled[1]&&pulled[1]>pulled[2]);
console.log('PASS coloured copiers and black hole falloff');
// v331: a narrow brine plume disperses underwater, then levels at the bottom.
for(const floor of [149,143]){
 load(0);
 for(let y=115;y<=floor;y++)for(let x=0;x<W;x++)w.put(x,y,WATER);
 if(floor<149)for(let x=0;x<W;x++)w.put(x,floor+1,ROCK);
 for(let y=115;y<125;y++)for(let x=88;x<92;x++)w.put(x,y,S.BRINE,1);
 const brine=()=>Array.from(w.grid.keys()).filter(i=>w.grid[i]===S.BRINE);
 const spread=()=>{const xs=brine().map(i=>i%W);return Math.max(...xs)-Math.min(...xs)};
 const fresh=count(WATER);
 run(12);assert.ok(spread()>4&&brine().every(i=>i>=127*W));
 run(90);assert.ok(spread()>=40&&brine().every(i=>Math.floor(i/W)===floor));
 assert.equal(count(WATER),fresh);assert.equal(count(S.BRINE),40);
 assert.ok(brine().every(i=>w.attr[i]===1));
}
load(0);for(let y=125;y<H;y++)for(let x=0;x<W;x++)w.put(x,y,WATER);
w.put(90,140,ICE);run(120);assert.ok(count(ICE)>1&&count(ICE)<50);
load(0);w.put(90,149,ICE);w.put(90,147,FIRE,180);run(90);assert.equal(count(ICE),0);
console.log('PASS brine dispersion, density, volume, freezing in a pool and nearby fire');
// v332: identical grains in separate blasts, measured before gravity resumes.
function displacement(d){
 load(0);w.put(90+d,70,SAND);
 w.tools.push({t:'bomb',x:90,y:70,life:1,held:true,on:true});run(1);
 assert.equal(count(SAND),1);
 return w.grid.indexOf(SAND)%W-90-d;
}
for(let k=0;k<12;k++){
 const [near,mid,far,edge]=[3,11,19,22].map(displacement);
 assert.ok(near>mid&&mid>far&&far>=0&&edge===0);
}
console.log('PASS diminishing blast displacement and zero force at edge');
// v333: the stone floor must not ignite the whole display.
load(6);old=count(WOOD);w.put(10,139,FIRE,70);run(100);
assert.equal(count(WOOD),old);assert.ok(!events.fireworks);
load(0);for(let x=40;x<60;x++){w.put(x,90,WOOD);w.put(x,91,ROCK);w.put(x,92,FIRE,200)}
run(30);assert.equal(count(WOOD),20);run(100);assert.ok(count(WOOD)<20);
for(const material of [SAND,S.SALT,S.SOIL]){
 load(0);
 for(let x=50;x<=130;x++)for(let y=130;y<H;y++)w.put(x,y,material);
 w.tools.push({t:'bomb',x:90,y:123,on:true,life:1,held:true});
 run(10);assert.equal(count(material),1620);
 assert.ok(w.grid.slice(0,W*118).filter(t=>t===material).length>=10);
}
// The start fan drives two independent routes. Waiting must not start either.
for(const delay of [1,90,600]){
 load(9);run(delay);
 assert.equal(w.grid[17*W+46],SEED);
 assert.ok(!events.bloom&&!events.fireworks);
 const walls=count(ROCK);
 w.tools.find(t=>t.t==='fan'&&!t.on).on=true;
 let right=false,left=false,splash=0,bloom=0,burst=0;
 for(let n=1;n<=510;n++){
  run(1);
  const grain=w.grid.indexOf(SEED);
  if(grain%W>136&&grain<35*W)right=true;
  if(right&&grain>=35*W&&grain%W<106)left=true;
  if(!splash&&w.effects.some(e=>e.type==='splash'&&e.x>114&&e.y>130))splash=n;
  if(!bloom&&events.bloom)bloom=n;
  if(!burst&&events.fireworks)burst=n;
 }
 assert.ok(right&&left&&splash>0&&splash<bloom&&bloom<burst);
 assert.ok(count(PETAL)>0&&events.fireworks>=3);
 assert.equal(count(ROCK),walls);
}
// Blocking the lava with ordinary rock stops the fireworks alone.
load(9);
for(let x=54;x<67;x++)w.put(x,70,ROCK);
w.tools.find(t=>!t.on).on=true;run(510);
assert.equal(events.bloom,1);assert.ok(!events.fireworks&&count(S.ROCKET)>0);
console.log('PASS stone heat delay, powder lift, wind maze journey and independent fireworks');
// v334: fresh and salty paths use the same growth rules as free play.
load(0);w.put(90,149,S.COTTON);w.put(90,148,S.BRINE,1);run(2);
assert.equal(w.attr[149*W+90],2);w.put(90,148,SEED);run(140);assert.equal(count(SEED),1);
for(const salt of [false,true]){
 load(10);run(90);
 assert.equal(count(S.BRINE),0);
 assert.equal(w.grid[17*W+157],S.SALT);
 function open(x,y){
  const floor=y*W+x;
  assert.equal(w.grid[floor],ROCK);
  w.paint(x,y,2,0);
  assert.equal(w.grid[floor],S.AIR);
 }
 open(113,26);run(50);
 assert.equal(count(S.BRINE),0);
 assert.equal(w.grid[26*W+157],ROCK);
 if(salt)open(157,26);
 run(200);
 assert.equal(w.grid[64*W+124],salt?S.BRINE:WATER);
 assert.equal(w.grid[65*W+124],ROCK);
 assert.equal(events.bloom,4);assert.equal(count(SEED),4);
 assert.ok(w.grid.every((t,i)=>i<67*W||i%W<94||![WATER,S.SALT,S.BRINE].includes(t)));
 open(124,65);
 const remaining=count(ROCK);
 let wet=false;
 for(let step=0;step<45;step++){
  run(10);
  assert.equal(count(ROCK),remaining);
  assert.notEqual(w.grid[65*W+124],ROCK);
  assert.notEqual(w.grid[26*W+113],ROCK);
  assert.equal(w.grid[26*W+157]===ROCK,!salt);
  assert.ok(!w.grid.includes(S.SALT,93*W));
  if(w.grid.some((t,i)=>i>93*W&&i%W>=96&&t===(salt?S.BRINE:WATER)))wet=true;
 }
 assert.ok(wet);assert.equal(events.bloom,salt?4:8);assert.equal(count(SEED),salt?4:0);
 assert.ok(w.grid.some((t,i)=>t===PETAL&&i%W<90));
 assert.equal(w.grid.some((t,i)=>t===PETAL&&i%W>90),!salt);
 assert.equal(w.grid.some((t,i)=>t===S.COTTON&&w.attr[i]===2&&i%W>90),salt);
}
for(const t of [WATER,S.BRINE]){
 load(0);w.put(50,149,t);w.put(51,149,LAVA);run(1);
 assert.equal(count(GRAVEL),1);assert.equal(count(S.STEAM),1);assert.equal(events.hiss,1);
}
load(11);old=count(ROCK);run(400);assert.ok(events.hiss&&count(ROCK)===old&&count(GRAVEL)>0);
console.log('PASS fresh vs salty cotton beds, quenching and stone factory');
// v335: the product of quenching sinks, even in a full column. Its
// displacement must leave the volume and salinity of the column intact.
for(const fluid of [WATER,S.BRINE]){
 column();
 for(let y=125;y<H;y++)w.put(80,y,fluid,fluid===S.BRINE?1:0);
 w.put(80,124,LAVA);
 const walls=count(ROCK);
 run(1);assert.equal(count(GRAVEL),1);assert.equal(count(fluid),24);
 run(45);
 assert.equal(w.grid[149*W+80],GRAVEL);assert.equal(w.attr[149*W+80],0);
 assert.equal(count(ROCK),walls);assert.equal(count(fluid),24);
 if(fluid===S.BRINE)assert.ok(w.grid.every((t,i)=>t!==fluid||w.attr[i]===1));
}
column();w.put(80,149,SAND,7);w.put(80,148,GRAVEL);run(5);
assert.equal(w.grid[149*W+80],GRAVEL);assert.equal(w.grid[148*W+80],SAND);
assert.equal(w.attr[148*W+80],7);
load(0);w.put(40,70,ROCK);
for(let y=130;y<H;y++)for(let x=65;x<=115;x++)w.put(x,y,GRAVEL);
w.tools.push({t:'bomb',x:90,y:123,on:true,life:1,held:true});
run(10);
assert.ok(w.grid.slice(0,W*120).includes(GRAVEL));assert.equal(count(GRAVEL),1020);
run(160);assert.equal(w.grid[70*W+40],ROCK);assert.equal(count(GRAVEL),1020);
assert.ok(!w.grid.slice(0,W*120).includes(GRAVEL));
load(11);const base=count(ROCK);run(660);
assert.equal(count(ROCK),base);
assert.ok(w.grid.slice(139*W+42,139*W+139).filter(t=>t===GRAVEL).length>10);
console.log('PASS gravel density, conservation, blast, settling and fixed walls');

// Replay each layout in a blank world with the same random sequence.
// This also checks that palette materials alone reproduce the preset.
for(const {id} of P.maps){
 load(id);
 const free=S.create();
 for(let i=0;i<w.grid.length;i++){
  const t=w.grid[i];if(!t)continue;
  assert.ok(t<=COPY||t===S.SALT||t===S.COTTON);
  if(t===ROCK)assert.equal(w.attr[i],0);
  free.put(i%W,Math.floor(i/W),t,w.attr[i]);
 }
 for(const {x,y,t,dir,on} of w.tools)free.tools.push({x,y,t,dir,on});
 for(const cloud of w.clouds)free.clouds.push({...cloud});
 const start=seed;
 run(60);seed=start;
 for(let i=0;i<60;i++)free.tick();
 assert.deepEqual(w.grid,free.grid,'preset '+id);
 assert.deepEqual(w.attr,free.attr,'preset attributes '+id);
}
console.log('PASS shared simulation and ordinary materials on all maps');

// Gravity is an input to the shared world. No wrapping at the short edges,
// even when the scan is horizontal. Steam travels in the opposite direction.
for(const [dx,dy] of S.directions){
 const stride=dx+dy*W,mid=75*W+90;
 for(const type of [SAND,WATER,S.BRINE,GRAVEL,S.STEAM]){
  load(0);w.gravity(dx,dy);w.put(90,75,type,type===S.STEAM?40:0);
  run(8);
  const i=w.grid.indexOf(type);
  assert.equal((i%W-90)*dx+(Math.floor(i/W)-75)*dy,type===S.STEAM?-8:8);
  assert.equal(count(type),1);
 }
 load(0);w.gravity(dx,dy);
 const x=90+(dx>0?89:dx<0?-90:0),y=75+(dy>0?74:dy<0?-75:0);
 w.put(x,y,SAND,3);run(6);assert.equal(w.grid[y*W+x],SAND);
 w.put(90,75,SAND,2);run(1);assert.equal(w.grid[mid+stride],SAND);
 w.settle();run(1);assert.equal(w.grid[mid+stride+W],SAND);
}
load(0);w.put(60,50,SAND);w.gravity(1,3);run(40);
assert.equal(w.grid[80*W+70],SAND);
w.gravity(NaN,Infinity);run(2);assert.equal(w.grid[82*W+70],SAND);
console.log('PASS gravity, buoyancy, borders, shallow tilt and return to normal');

load(12);
const bottleWalls=w.grid.slice(),inventory=()=>{
 const totals=[count(WATER)];
 w.grid.forEach((t,i)=>{if(t===SAND)totals[w.attr[i]]=(totals[w.attr[i]]||0)+1});
 return totals;
};
const full=inventory(),colorsBefore=w.attr.slice();
assert.ok(full[0]>0&&full.slice(1).filter(Boolean).length===8);
const centerX=()=>w.grid.reduce((sum,t,i)=>sum+(t===SAND?i%W:0),0)/count(SAND);
const startX=centerX();
w.gravity(.28,1);run(80);assert.ok(centerX()>startX+3);
w.gravity(-1,0);run(130);assert.ok(centerX()<startX-10);
for(const [x,y] of [[0,-1],[1,-1],[1,0],[-1,1],[0,1]]){
 w.gravity(x,y);w.mix();run(12);assert.ok(w.mixing);run(86);assert.ok(!w.mixing);
 assert.deepEqual(inventory(),full);
 assert.ok(w.grid.every((t,i)=>{
  if(t===ROCK||t===WOOD||bottleWalls[i]===ROCK||bottleWalls[i]===WOOD)return t===bottleWalls[i];
  return !t||i%W>=32&&i%W<=148&&i>=25*W&&i<139*W;
 }));
}
load(12);w.mix();run(36);assert.deepEqual(inventory(),full);
assert.ok(w.attr.reduce((sum,v,i)=>sum+(w.grid[i]===SAND&&colorsBefore[i]!==v),0)>500);
w.mix();w.settle();assert.ok(!w.mixing);
w.paint(90,141,5,0);run(24);assert.ok(w.grid.slice(-W).includes(SAND));
console.log('PASS tilt bottle, colour and water conservation, stirring and erasing');

// Wind turns counterclockwise. Its reach extends past the hole's 42 cells,
// but it cannot remove grains or carry them across the edge of the field.
load(0);
const cyclone={t:'typhoon',x:35,y:75,on:true};
w.tools.push(cyclone);
for(const d of [12,45,78,104])w.put(35+d,75,SAND);
w.put(23,75,WATER);w.put(35,63,SAND);w.put(35,87,SAND);
run(1);
const has=(x,y,r,t)=>w.grid.some((v,i)=>v===t&&Math.abs(i%W-x)<=r&&Math.abs(Math.floor(i/W)-y)<=r);
assert.ok(has(49,70,1,SAND)&&has(79,72,1,SAND)&&has(112,74,1,SAND));
assert.equal(w.grid[76*W+139],SAND);
assert.ok(has(21,80,1,WATER)&&has(30,61,1,SAND)&&has(40,89,1,SAND));
cyclone.on=false;w.put(47,75,SAND);run(1);
assert.equal(w.grid[76*W+47],SAND);
load(0);w.tools.push({t:'typhoon',x:90,y:75,on:true});
for(let x=5;x<W-5;x++)for(let y=H-10;y<H;y++)w.put(x,y,SAND,1+x%9);
const baseSand=inventory();run(90);
assert.ok(w.grid.subarray(0,75*W).filter(t=>t===SAND).length>200);
assert.deepEqual(inventory(),baseSand);
load(12);w.tools.push({t:'typhoon',x:38,y:98,on:true},{t:'typhoon',x:145,y:65,on:true});
run(160);assert.deepEqual(inventory(),full);
assert.ok(w.grid.every((t,i)=>t===ROCK||t===WOOD?t===bottleWalls[i]:!t||i%W>=32&&i%W<=148&&i>=25*W&&i<139*W));
console.log('PASS typhoon direction, falloff, stop, lift, conservation and bottle walls');

// Blizzard bursts are transient. Snow only falls from transformed rain clouds.
load(0);
for(const [x,t,after] of [[20,FIRE,0],[40,WATER,ICE],[60,LAVA,GRAVEL],[80,CORN,CORN],[100,POP,POP]]){
 w.put(x,40,t);const j=40*W+x;w.heat[j]=45;
 w.paint(x,40,2,S.BLIZZARD);assert.equal(w.grid[j],after);
 if(t===CORN)assert.equal(w.heat[j],0);
}
assert.ok(w.flakes.length);run(60);assert.equal(w.flakes.length,0);
load(0);w.cloud(40,25,S.RAIN);w.cloud(90,25,S.STORM);
for(const x of [40,90])w.paint(x,25,2,S.BLIZZARD);
assert.deepEqual(w.clouds.map(c=>c.t),[S.SNOW,S.STORM]);
run(6);assert.ok(count(S.SNOW)>0);
function crossedWind(reverse){
 seed=729;load(0);
 const pair=[{t:'typhoon',x:90,y:70,on:true},{t:'fan',dir:0,x:48,y:111,on:true}];
 w.tools.push(...(reverse?pair.reverse():pair));
 for(let x=52;x<81;x++)for(let y=102;y<118;y++)w.put(x,y,SAND);
 run(48);
 assert.equal(count(SAND),29*16);
 assert.ok(w.grid.slice(0,85*W).includes(SAND));
 return w.grid.slice();
}
assert.deepEqual(crossedWind(true),crossedWind(false));
console.log('PASS cold gusts, snow clouds and overlapping winds in both placement orders');

// Wind must move flakes, without carrying the cold through a solid wall.
for(const t of ['fan','typhoon']){
 load(0);w.tools.push({x:70,y:80,t,on:true,dir:0});
 w.paint(95,80,3,S.BLIZZARD);run(4);
 assert.ok(w.flakes.every(f=>t==='fan'?f.x>101:f.y<71));
}
load(0);w.tools.push({x:65,y:80,t:'fan',on:true,dir:0});
for(let y=40;y<100;y++)w.put(90,y,ROCK);
w.paint(78,80,2,S.BLIZZARD);run(8);assert.equal(w.flakes.length,0);
for(const t of [FIRE,LAVA]){
 load(0);w.put(80,149,S.BRINE,1);w.put(80,148,t);run(1);
 assert.equal(count(S.SALT),1);assert.equal(count(S.BRINE),0);assert.equal(count(S.STEAM),1);
}
load(0);w.tools.push({x:90,y:75,t:'typhoon',on:true});
w.put(115,75,CORN);w.paint(115,75,1,FIRE);
w.put(65,75,S.ROCKET);w.put(66,75,FIRE);run(230);
assert.ok(events.pop&&events.fireworks);
assert.equal(count(FIRE)+count(CORN)+count(S.ROCKET),0);
load(0);w.tools.push({x:90,y:75,t:'typhoon',on:true});
for(let x=55;x<125;x++)for(let y=40;y<110;y++)w.put(x,y,SAND,x+y*W);
run(100);let changing=0;
for(let n=0;n<20;n++){
 const previous=w.attr.slice();run(1);
 for(let i=0;i<previous.length;i++)if(w.grid[i]&&previous[i]!==w.attr[i])changing++;
}
assert.equal(count(SAND),4900);assert.ok(changing/20>3000);
console.log('PASS wind-driven snow, evaporation, airborne heat and dense swirl');

// Sand directly in front of a right-facing fan must not be sucked back
// towards it as it crosses the upper left quadrant of a close vortex.
for(const x of [45,55,65,70]){
 load(0);
 w.tools.push({t:'typhoon',x:90,y:75,on:true},{t:'fan',dir:0,x,y:75,on:true});
 for(let a=x+6;a<=x+36;a+=3)for(let b=65;b<=85;b+=4){
  w.put(a,b,SAND);run(1);
  const j=w.grid.indexOf(SAND);
  assert.ok(j%W>=a,'backflow at '+[x,a,b]);
  w.put(j%W,Math.floor(j/W),S.AIR);
 }
}
console.log('PASS fan jet against the swirl');

// To the right of the eye, the vortex lifts the grain while the hole
// pulls it sideways. Neither tool should get the first move.
for(const material of [SAND,WATER]){
 for(const reverse of [false,true]){
  load(0);
  const pair=[{t:'typhoon',x:60,y:75,on:true},{t:'hole',x:108,y:75,on:true}];
  w.tools.push(...(reverse?pair.reverse():pair));
  w.put(90,75,material);
  run(1);
  const i=w.grid.indexOf(material);
  assert.ok(i%W>90&&Math.floor(i/W)<75,'both forces should bend the path');
  run(15);
  assert.equal(count(material),0,'spiralling grains should enter the hole');
 }
}
console.log('PASS overlapping black hole and vortex in both placement orders');
