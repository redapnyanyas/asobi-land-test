'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const lane=vm.runInNewContext(fs.readFileSync(require.resolve('../rhythm/lights.js'),'utf8')+';LightLane');
const note=(t,k=0)=>({t,k});
assert.equal(lane.goal-lane.clearFrom,5);
for(const travel of [4,3,2.5,2,1.5]){
 // Exactly one incoming light per lamp, including one just outside the cleanup.
 const step=travel/lane.goal;
 const chart=Array.from({length:18},(_,i)=>note(i*step,i%5));
 const game=lane.create(chart,travel);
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
  const round=lane.create([note(0)],travel);
  round.fire(0,when);
  assert.equal(round.advance(when)[0],undefined);
  assert.equal(round.advance(impact+.5)[0].points,score);
  assert.equal(round.advance(impact+1).length,0);
 }
 const retry=lane.create([note(0)],travel);
 retry.fire(4,-.4);
 assert.equal(retry.advance(0).length,0);
 assert.equal(retry.visible(0).length,1);
 retry.fire(0,0);assert.equal(retry.advance(.16)[0].points,300);
 const empty=lane.create([note(10)],travel);empty.fire(0,0);
 empty.advance(.1);assert.equal(empty.shots.length,1);
 empty.advance(.6);assert.equal(empty.shots.length,0);
}
console.log('PASS 5 speeds, exact cleanup boundary, retry, early/perfect/late and skipped frames');
