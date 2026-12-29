'use strict';
// Row 0 is the entrance. An on-beat shot and its target meet at the
// centre of the frame after the shot has crossed the five lower lamps.
const LightLane=(()=>{
 const goal=10,launcher=15,clearFrom=goal-5,flight=.15;
 const speed=(launcher-goal)/flight;
 function create(chart,travel){
  const step=travel/goal;
  const shots=[],effects=[];
  let first=0;
  const position=(note,t)=>goal+(t-note.t-flight)/step;
  // Half-cell transitions must round identically across simultaneous lights.
  const row=(note,t)=>Math.round(position(note,t)+1e-9);
  const shotRow=(s,t)=>Math.round(launcher-(t-s.t)*speed);
  const arrival=note=>note.t+flight+(launcher-goal-.5)*step;
  function advance(now){
   const results=[];
   // Both streams stay in order. Resolve crossings at their true time
   // even when a slow frame skips a lamp or two.
   while(first<chart.length){
    const note=chart[first],s=shots[0];
    const crash=arrival(note);
    const meet=s ? s.t+(launcher-position(note,s.t))/(speed+1/step) : Infinity;
    if(s&&meet>s.t+launcher/speed){
     if(now<s.t+launcher/speed)break;
     shots.shift();continue;
    }
    if(Math.min(meet,crash)>now)break;
    if(crash<=meet){
     // Clear the visible rows, not a fixed number of notes. Never move
     // the remaining notes or change their timestamps.
     while(first<chart.length&&row(chart[first],crash)>=clearFrom){
      const n=chart[first++];
      effects.push({at:crash,y:row(n,crash),k:n.k,kind:'fade'});
     }
     results.push({at:crash,points:0});
    }else{
     shots.shift();
     if(s.k!==note.k)continue;
     first++;
     const y=row(note,meet),perfect=y===goal;
     effects.push({at:meet,y,k:s.k,kind:perfect?'perfect':'hit'});
     results.push({at:meet,k:s.k,points:perfect?300:100});
    }
   }
   while(shots.length&&shotRow(shots[0],now)<0)shots.shift();
   while(effects.length&&now-effects[0].at>.5)effects.shift();
   return results;
  }
  function fire(k,t){shots.push({k,t})}
  function visible(t){
   const lights=[];
   for(let i=first;i<chart.length;i++){
    const n=chart[i],y=row(n,t);
    if(y<0)break;
    lights.push({y,k:n.k});
   }
   return lights;
  }
  return {advance,fire,visible,shots,shotRow,effects,end:arrival(chart[chart.length-1])};
 }
 return {create,goal,launcher,clearFrom};
})();
