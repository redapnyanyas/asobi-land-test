'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const beat=vm.runInNewContext(fs.readFileSync(require.resolve('../taiko/beat.js'),'utf8')+';TaikoBeat');
const song=beat.songs[0];
for(let level=0;level<4;level++){
 const game=()=>beat.round(song,level);
 const exact=game(),empty=game(),spam=game(),edge=game(),miss=game();
 assert.equal(exact.notes.length,[16,28,36,49][level]);
 assert.equal(exact.tap(-1,false),undefined);
 for(const n of exact.notes){
  assert.ok(exact.tap(n.at,n.rim));
  assert.equal(exact.tap(n.at+.01,n.rim),undefined);
  if(n.duration){
   for(let i=1;i<=4;i++)assert.equal(exact.tap(n.at+i*.2,false).count,i+1);
   assert.equal(exact.tap(n.at+1,false),undefined);
  }
 }
 assert.equal(exact.stats().score,10000);
 assert.equal(exact.stats().max,exact.notes.length);
 assert.equal(exact.stats().full,true);
 empty.advance(35);assert.equal(empty.stats().score,0);
 assert.equal(edge.tap(0,true)?.rank,level<2?0:undefined);
 assert.equal(miss.tap(miss.wide*.9,false).rank,2);
 miss.advance(35);assert.equal(miss.stats().combo,0);
 for(let i=0;i<290;i++)spam.tap(i*.1,false);
 assert.ok(spam.stats().score<3500);
 console.log('level',level,'notes',exact.notes.length,'10 taps/sec',spam.stats().score);
}
