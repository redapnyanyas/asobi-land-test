'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=['custom-songs','beat'].map(name=>fs.readFileSync(__dirname+'/../taiko/'+name+'.js','utf8')).join('\n');
const {TaikoCustom:C,TaikoBeat:B}=vm.compileFunction(src+'\nreturn {TaikoCustom,TaikoBeat}')();
const simple=[[0,1,0],[36,1,0],[72,1,0]];
const roll=[[0,1,0],[36,3,24],[72,2,0]];
const input={format:'asobi-taiko-v2',name:'タイミング確認',tempo:120,bars:3,
 tempoChanges:[[48,60],[96,150]],tracks:[[[0,6,60],[36,24,60],[72,6,60]]],charts:[simple,simple,roll,roll]};
const [song]=C.parseSongs(JSON.stringify([C.validate(input)]));
const clock=C.timeline(song);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
near(clock.seconds(144),7.6);
near(clock.duration(36,24),1.5);
for(let tick=-48;tick<=144;tick++)near(clock.phase(clock.seconds(tick)),tick/12);
for(let i=0;i<4;i++){
 const round=B.round(song,i);
 near(round.notes[2].at,4);
 if(i>=2)near(round.notes[1].duration,1.5);
 for(const hit of B.example(round))round.tap(hit.at,hit.rim);
 round.advance(9);
 assert.equal(round.stats().full,true);
}
const fixed=C.validate({...input,format:'asobi-taiko-v1',tempoChanges:undefined});
assert.ok(!('tempoChanges' in fixed));
near(B.round(fixed,2).notes[1].duration,1);
for(const tempoChanges of [[],null,[[0,100]],[[144,100]],[[1,49]],[[1,201]],[[2,70],[2,80]],[[60,90],[12,120]],[[12.5,90]],['bad']]){
 assert.throws(()=>C.validate({...input,tempoChanges}));
}
assert.throws(()=>C.validate({...input,bars:100,tempoChanges:[[48,50]]}));
assert.throws(()=>C.validate({...input,tempoChanges:[[6,200]],charts:[[[12,1,0],[36,1,0]],simple,roll,roll]}));
assert.throws(()=>C.validate({...input,tempoChanges:[[42,200]],charts:[simple,simple,[[36,3,12]],roll]}));
console.log('PASS tempo changes, timing boundaries, rolls, full combos and fixed tempo');
