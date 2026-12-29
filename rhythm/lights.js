'use strict';
// Row 0 is the entrance. An on-beat shot and its target meet at the
// centre of the frame after the shot has crossed the five lower lamps.
const LightLane=(()=>{
 const goal=10,launcher=15,clearFrom=goal-5,flight=.15;
 const speed=(launcher-goal)/flight;
 // Each pattern fills 16 or 32 lamps so both songs end on a complete run.
 const patterns=[
  [4,6,6,8,4,4],
  [3,5,4,4],
  [2,3,4,3,2,2],
  [1,2,3,2,1,3,2,2],
  [1]
 ];
 function song(length,beat,level){
  const pattern=patterns[level],order=[0,2,1,4,3,1,0,4,3,2];
  const division=level>=3?2:1,step=beat/division;
  const chart=[];
  for(let group=0;chart.length<length*division;group++){
   const k=order[group%order.length];
   for(let i=0;i<pattern[group%pattern.length];i++)chart.push({t:chart.length*step,k});
  }
  return create(chart,step,level!==4);
 }
 function create(chart,step,chain=true){
  const shots=[],effects=[];
  let first=0,autoEnd=0;
  function follow(k,fired,meet){
   // Replace taps queued against this colour with one guaranteed shot
   // per lamp, on the music clock. Stop before the next colour.
   if(!chain||chart[first]?.k!==k)return;
   shots.length=0;
   // On a late hit, don't wait another full beat if the next pulse
   // passed during the shot's flight. Release it as soon as we connect.
   const base=meet>=chart[first].t?fired:meet;
   const pulse=Math.floor(base/step+1e-9)+1;
   autoEnd=first;
   while(chart[autoEnd]?.k===k){
    shots.push({k,t:Math.max(meet,(pulse+autoEnd-first)*step),auto:true});
    autoEnd++;
   }
  }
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
     autoEnd=0;
     shots.length=0;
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
     const y=row(note,meet),perfect=!s.auto&&y===goal;
     if(!s.auto)follow(s.k,s.t,meet);
     effects.push({at:meet,y,k:s.k,kind:perfect?'perfect':'hit'});
     results.push({at:meet,k:s.k,points:perfect?300:100,auto:!!s.auto});
    }
   }
   while(shots.length&&shotRow(shots[0],now)<0)shots.shift();
   while(effects.length&&now-effects[0].at>.5)effects.shift();
   return results;
  }
  function fire(k,t){
   // Allow the next colour as soon as the final automatic shot is away.
   if(first<autoEnd&&(first+1<autoEnd||shots[0].t>t))return false;
   shots.push({k,t});return true;
  }
  function visible(t){
   const lights=[];
   for(let i=first;i<chart.length;i++){
    const n=chart[i],y=row(n,t);
    if(y<0)break;
    lights.push({y,k:n.k,auto:i<autoEnd});
   }
   return lights;
  }
  return {advance,fire,visible,shots,shotRow,effects,step,count:chart.length,end:arrival(chart[chart.length-1])};
 }
 return {create,song,goal,launcher,clearFrom};
})();
