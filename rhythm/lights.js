'use strict';
// Distance along the tube, measured in light spacings from the launcher.
const LightLane=(()=>{
 const length=43;
 function create(level){
  const lights=[],shots=[],effects=[];
  let tail=level?9:1,previous=-1,left=0,elapsed=0,done=false;
  function fill(){
   while(tail<=length){
    if(!left){
     previous=previous<0?Math.floor(Math.random()*5):(previous+1+Math.floor(Math.random()*4))%5;
     left=1+Math.floor(Math.random()**1.6*5);
    }
    lights.push({d:tail++,k:previous});
    left--;
   }
  }
  fill();
  function fire(k){
   if(!done&&lights.length&&shots.length<8)shots.push({k,d:0,age:0});
  }
  function advance(dt){
   const awards=[];
   // Small steps preserve crossing order on slower devices.
   while(dt>0&&!done){
    const step=Math.min(dt,1/120);
    dt-=step;elapsed+=step;
    const speed=level===0?0:level===1?Math.min(3,1+elapsed/80):Math.min(6,2.5+elapsed/45);
    for(const e of effects)e.age+=step;
    while(effects[0]?.age>.55)effects.shift();
    for(const n of lights)n.d-=step*speed;
    tail-=step*speed;
    if(level)fill();
    // Ease out of the launcher, then gather speed on the long spiral.
    for(const s of shots){
     s.age+=step;
     s.d=s.age*(4+31*s.age);
    }
    if(lights[0]?.d<=0){done=true;break}
    while(shots.length&&(!lights.length||shots[0].d>=lights[0].d)){
     const {k}=shots.shift();
     if(lights[0]?.k!==k)continue;
     let count=0;
     while(lights[0]?.k===k){
      effects.push({...lights.shift(),age:-.055*count++});
     }
     awards.push({k,count,points:5*count*(count+1)});
    }
    if(!lights.length&&!level&&!effects.length)done=true;
   }
   return awards;
  }
  return {lights,shots,effects,fire,advance,get done(){return done}};
 }
 return {length,create};
})();
