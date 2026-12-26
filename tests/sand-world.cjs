'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['world','scenes'].map(n=>fs.readFileSync(__dirname+'/../sand/'+n+'.js','utf8')).join('\n');
let seed=12345;
const math=Object.create(Math);
math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const {SandWorld:S,SandScenes:P}=vm.compileFunction(src+'\nreturn {SandWorld,SandScenes}', ['Math'])(math);
const {W,H,SAND,WATER,FIRE,LAVA,ROCK,ICE,WOOD,SEED,PETAL,CORN,POP,COPY}=S;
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
load(2);old=count(LAVA);const rocks=count(ROCK);run(330);assert.ok(count(LAVA)<old&&count(ROCK)>rocks);
load(3);old=count(ICE);run(60);assert.ok(count(ICE)>old);
load(4);run(30);assert.equal(count(WATER),0);assert.equal(count(SEED),3);
for(let i=0;i<40;i++){w.paint(55,24,4,WATER);run(1)}
run(300);assert.equal(events.bloom,3);assert.ok(count(PETAL)>0);
load(5);old=count(SAND);run(90);assert.equal(count(SAND),old);
w.tools.push({x:45,y:104,t:'bomb',life:90,on:true});let bottle=count(ROCK);run(89);assert.equal(count(ROCK),bottle);run(1);assert.ok(count(ROCK)<bottle);assert.equal(events.boom,1);
load(6);w.paint(26,120,4,FIRE);run(100);assert.ok(events.fireworks);
load(7);run(30);assert.equal(count(POP),0);w.paint(90,121,4,FIRE);run(250);
assert.equal(count(CORN),0);assert.ok(count(POP)>100);
load(8);old=count(WOOD);const house=count(ROCK);w.strike(w.clouds[0]);run(210);
assert.ok(events.bolt>1&&count(WOOD)<old);assert.equal(count(ROCK),house);
console.log('PASS nine scenes, material interactions, copying, absorption and timed blast');
