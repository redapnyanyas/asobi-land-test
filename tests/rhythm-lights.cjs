'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const lane=vm.runInNewContext(fs.readFileSync(require.resolve('../rhythm/lights.js'),'utf8')+';LightLane');
const note=(t,k=0)=>({t,k});
assert.equal(lane.goal-lane.clearFrom,5);
for(const travel of [4,3,2.5,2,1.5]){
 // Exactly one incoming light per lamp, including one just outside the cleanup.
 const step=travel/lane.goal;
 const chart=Array.from({length:18},(_,i)=>note(i*step,i%5));
 const game=lane.create(chart,step);
 const impact=.15+4.5*step;
 assert.equal(game.advance(impact-.001).length,0);
 assert.equal(game.visible(impact-.001)[0].y,14);
 const after=impact+.001;
 assert.deepEqual(Array.from(game.advance(after),e=>e.points),[0]);
 assert.deepEqual(Array.from(game.effects,e=>e.y),[15,14,13,12,11,10,9,8,7,6,5]);
 assert.ok(game.effects.every(e=>e.kind==='fade'));
 assert.equal(game.visible(after)[0].y,4);
 assert.equal(game.visible(after)[0].k,1);
 game.advance(chart[11].t);game.fire(1,chart[11].t);
 assert.equal(game.advance(chart[11].t+.2)[0].points,300);
 for(const [when,score] of [[-travel*.8,100],[0,300],[step*3,100]]){
  const round=lane.create([note(0)],step);
  round.fire(0,when);
  assert.equal(round.advance(when)[0],undefined);
  assert.equal(round.advance(impact+.5)[0].points,score);
  assert.equal(round.advance(impact+1).length,0);
 }
 const retry=lane.create([note(0)],step);
 retry.fire(4,-.4);
 assert.equal(retry.advance(0).length,0);
 assert.equal(retry.visible(0).length,1);
 retry.fire(0,0);assert.equal(retry.advance(.16)[0].points,300);
 const empty=lane.create([note(10)],step);empty.fire(0,0);
 empty.advance(.1);assert.equal(empty.shots.length,1);
 empty.advance(.6);assert.equal(empty.shots.length,0);
}
console.log('PASS 5 speeds, exact cleanup boundary, retry, early/perfect/late and skipped frames');
for(const [tempo,length] of [[136,64],[104,48]]){
 for(let level=0;level<5;level++){
  const laneGame=lane.song(length,60/tempo,level);
  const {step,count}=laneGame;
  const bounds=[[4,8],[3,5],[2,4],[1,3],[1,1]][level];
  assert.equal(count,length*(level>=3?2:1));
  let manual=0,previous=-1;
  const colors=new Set();
  for(let i=0;i<count;){
   const t=i*step;
   assert.equal(laneGame.advance(t).length,0);
   const lamps=laneGame.visible(t),k=lamps[0].k;
   assert.notEqual(k,previous);
   for(let j=1;j<lamps.length;j++)assert.equal(lamps[j-1].y-lamps[j].y,1);
   const group=lamps.findIndex(n=>n.k!==k);
   const size=group<0?lamps.length:group;
   assert.ok(size>=bounds[0]&&size<=bounds[1]);
   manual++;colors.add(k);previous=k;
   laneGame.fire(k,t);
   assert.equal(laneGame.advance(t+.14).length,0);
   const result=laneGame.advance(t+.16);
   assert.equal(result.length,1);
   assert.equal(result[0].count,size);
   assert.equal(result[0].points,size*100+200);
   assert.equal(result[0].perfect,true);
   const sweep=laneGame.effects.filter(e=>e.at===result[0].at);
   assert.equal(sweep.length,size);
   assert.equal(sweep[0].delay,0);
   for(let j=1;j<size;j++){
    assert.equal(sweep[j].y,sweep[j-1].y-1);
    assert.ok(sweep[j].delay>sweep[j-1].delay);
   }
   assert.ok(sweep.at(-1).delay<.26);
   assert.equal(laneGame.shots.length,0);
   assert.ok(Math.abs(result[0].at-t-.15)<1e-6);
   i+=size;
  }
  assert.equal(colors.size,5);
  assert.equal(laneGame.advance(laneGame.end).length,0);
  console.log('PASS',tempo,level,manual,'taps',count,'lights');
 }
}
const run=lane.create([note(0),note(.4),note(.8),note(1.2,1),note(1.6)],.4);
run.fire(0,-.5);
const hit=run.advance(0)[0];
assert.equal(hit.count,3);assert.equal(hit.points,300);assert.equal(hit.perfect,false);
assert.equal(run.advance(1.5).length,0);
assert.deepEqual(Array.from(run.visible(1.5),n=>n.k),[1,0]);
const pro=lane.create([note(0),note(.4)],.4,false);
pro.fire(0,0);
assert.equal(pro.advance(1).length,1);
assert.equal(pro.visible(1).length,1);

// All eight lamps clear as one event even on early taps or skipped frames.
for(const step of [60/136,60/104,30/136,30/104]){
 const chart=Array.from({length:8},(_,i)=>note(i*step));
 for(let t=-4*step;t<.15+4.5*step;t+=.001){
  const game=lane.create(chart,step);
  game.fire(0,t);
  const results=game.advance(game.end);
  assert.equal(results.length,1);
  if(results[0].points)assert.equal(results[0].count,8);
 }
}
