'use strict';
// Distance along the tube, measured in light spacings from the launcher.
const LightLane=(()=>{
 const length=43,limit=40;
 function create(level,straightEnd,onImpact=()=>{},onLaunch=()=>{}){
  // v15 distance at time t was u*(4+31*u), with u=t/2. Split the
  // clock exactly at the bend, even for frames that straddle it.
  const straightRate=1.5,curveRate=1.25,curveBoost=1.25;
  const bendTime=(Math.sqrt(4+31*straightEnd)-2)/15.5/straightRate;
  function fly(shot,step){
   shot.age+=step;
   const straight=Math.min(shot.age,bendTime);
   // Ramp up only on the spiral. Use total flight time so a sweep
   // keeps its speed across impacts and different frame rates.
   const curved=shot.age-straight;
   const u=(straight*straightRate+curved*(curveRate+curveBoost*curved))/2;
   shot.d=u*(4+31*u);
  }
  const lights=[],shots=[],effects=[],misses=[];
  let tail=level?9:1,group=0,previous=-1,left=0,elapsed=0,done=false,won=false;
  // The innermost turn spans 10.8 light spacings along the sampled path.
  const refillEnd=length-11,refillSpeed=14;
  let settling=false,fade=null,refilling=false;
  const pulseDuration=.18,pulseCount=4;
  let rescue=null;
  function launchWhite(index){
   rescue={white:true,index,age:0,d:0,hit:false};
   onLaunch(rescue);
  }
  function fill(){
   while(tail<=length){
    if(!left){
     group++;
     // A repeated colour still starts a distinct, separately hittable tube.
     if(previous<0)previous=Math.floor(Math.random()*5);
     else if(Math.random()>=.125)previous=(previous+1+Math.floor(Math.random()*4))%5;
     left=1+Math.floor(Math.random()**1.6*5);
    }
    lights.push({d:tail++,k:previous,group});
    left--;
   }
  }
  fill();
  function fire(k){
   if(done||settling||!lights.length||shots.length>=8)return null;
   const shot={k,d:0,age:0};
   shots.push(shot);onLaunch(shot);
   return shot;
  }
  function advance(dt){
   const awards=[];
   // Small steps preserve crossing order on slower devices.
   while(dt>0&&!done){
    const step=Math.min(dt,1/120,level&&!settling?limit-elapsed:Infinity);
    dt-=step;
    if(!settling)elapsed+=step;
    const speed=settling||rescue||level===0?0:level===1?Math.min(3,1+elapsed/80):Math.min(6,2.5+elapsed/45);
    // The same projectile keeps travelling through the rest of the run.
    // Its far end still approaches at the lane speed until the two meet.
    for(let i=effects.length-1;i>=0;i--){
     const e=effects[i];
     if(e.shot.d<e.end){
      fly(e.shot,step);
      e.end-=speed*step;
     }else if((e.age+=step)>=e.duration)effects.splice(i,1);
    }
    for(const miss of misses)miss.age+=step;
    while(misses[0]?.age>=.4)misses.shift();
    // Only accelerate the new train. Keep shots and the previous sweep unchanged.
    let travel=step*speed;
    if(speed>0){
     if(!lights.length)refilling=true;
     if(refilling){
      const gap=(lights[0]?.d??tail)-refillEnd;
      travel=Math.max(travel,Math.min(step*refillSpeed,gap));
      if(gap<=travel)refilling=false;
     }
    }
    for(const n of lights)n.d-=travel;
    tail-=travel;
    if(level&&!settling){
     fill();
     if(!rescue&&lights[0]?.d<=0&&elapsed<limit-1e-9){
      launchWhite(0);
      awards.push({points:-10,count:0});
     }
    }
    // Pause the incoming train during the volley. Each hit removes just
    // one light, even inside a long tube, without awarding player points.
    if(rescue){
     const r=rescue;
     r.age+=step;
     if(!r.hit){
      r.d=Math.max(0,lights[0]?.d??0)*Math.min(1,r.age/.09);
      if(r.age>=.09){
       r.hit=true;
       onImpact(r,lights.shift()?'match':null);
      }
     }
     if(r.age>=pulseDuration){
      if(r.index+1<pulseCount&&lights.length)launchWhite(r.index+1);
      else rescue=null;
     }
    }
    for(const shot of shots)fly(shot,step);
    while(shots.length&&(!lights.length||shots[0].d>=lights[0].d)){
     const shot=shots.shift(),k=shot.k;
     onImpact(shot,lights.length?lights[0].k===k?'match':'miss':null);
     if(!lights.length)continue;
     if(lights[0].k!==k){
      misses.push({k,d:lights[0].d,age:0});
      continue;
     }
     const {group,d:start}=lights[0];
     let count=1;
     while(lights[count]?.group===group)count++;
     const end=lights[count-1].d;
     lights.splice(0,count);
     effects.push({shot,start,end,group,age:0,count,duration:.94});
     awards.push({k,count,points:5*count*(count+1)});
    }
    if(level&&elapsed>=limit-1e-9){
     // Freeze the lane at zero. Shots and matching sweeps still score normally.
     settling=true;
     elapsed=limit;
     if(rescue||shots.length||effects.some(e=>e.shot.d<e.end))continue;
     if(fade===null){
      // Present the first frame even after a long animation frame.
      fade=0;
      break;
     }
     fade=Math.min(1,fade+step/.95);
     if(fade<1)continue;
     lights.length=0;
     won=true;done=true;
    }else if(!level&&!lights.length&&!effects.length){
     won=true;done=true;
    }
   }
   return awards;
  }
  return {lights,shots,effects,misses,fire,advance,get rescue(){return rescue},get fade(){return fade},get growing(){return level>0&&left>0},get done(){return done},get won(){return won},
   get remaining(){return level?(won?0:limit-elapsed):null}};
 }
 return {length,limit,create};
})();
