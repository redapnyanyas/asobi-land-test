'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const mock={Uint8ClampedArray,document:{getElementById:()=>({})},MutationObserver:class{observe(){}},window:{addEventListener(){}}};
const file=require('node:path').join(__dirname,'..','sauce-resample.js');
const resample=vm.runInNewContext(fs.readFileSync(file,'utf8')+'\nSauceResample.average',mock);
function sample(w,h,p,w2,h2){
 const out=new Uint8ClampedArray(w2*h2*4);
 resample({width:w,height:h,data:new Uint8ClampedArray(p)},w2,h2,out);
 return Array.from(out);
}
// A fully transparent blue texel cannot make the new chocolate edge blue.
assert.deepEqual(sample(2,1,[90,40,20,255,0,0,240,0],1,1),[90,40,20,128]);
// The reduced area covers 1.5 source pixels; preserve the thin partial edge.
assert.deepEqual(sample(3,1,[90,40,20,255,90,40,20,255,0,0,0,0],2,1),[90,40,20,255,90,40,20,85]);
// Fully opaque source details keep their contrast with no extra blur.
const row=[62,35,15,255,180,120,97,255];assert.deepEqual(sample(2,1,row,2,1),row);
console.log('PASS exact coverage, premultiplied alpha, and opaque detail');
