'use strict';
// Refrain from Songs of Service (1918), no. 139, public domain.
// https://hymnary.org/hymn/SoS1918/139

const TaikoBeat=(()=>{
 // Grieg, Peer Gynt Suite I, Op.46 IV. Peters plate 7190 (ca.1890),
 // p.12, IMSLP #36764. Opening march, octave shifts and a short tonic ending.
 // One entry per eighth note. Zero extends the previous note.
 const march=[47,49,50,52,54,50,54,0, 53,49,53,0,52,48,52,0,
              47,49,50,52,54,50,54,59, 57,54,50,54,57,0,0,0];
 const answer=[54,56,58,59,61,58,61,0, 62,58,62,0,61,57,61,0,
               54,56,58,59,61,58,61,0, 62,58,62,0,61,0,0,0];
 const high=part=>part.map(n=>n?n+12:0);
 const mountain=[...march,...high(march),...answer,...high(answer),...high(march)];
 mountain[mountain.length-4]=71;
 const songs=[{id:'bells',name:'ジングルベル',art:'bell',tempo:136,
  line:'333-333-35123---4444433332325---333-333-35123---44444333355421--',chords:'1111415511114151'},
  {id:'mountain',name:'やまのまおう',art:'ghost',tempo:120,melody:mountain}];
 const windows=[.40,.28,.18,.13],travel=[2.7,2.25,1.9,1.55];
 function mountainChart(song,level){
  const step=30/song.tempo,notes=[];
  for(let i=0;i<song.melody.length;i++){
   if(!song.melody[i])continue;
   const p=i%8,bar=Math.floor(i/8),end=i%32===28;
   // The first two levels stay on the strong beats. Echo the marching
   // pairs on normal and save the held notes for hard-mode rolls.
   if(level===0&&p!==0&&i!==song.melody.length-4)continue;
   if(level===1&&p%4)continue;
   if(level===2&&p%2)continue;
   const roll=level===3&&end&&i<song.melody.length-4;
   const rim=level>=2&&!end&&(p===6||p===2&&bar%2===1||p===5);
   notes.push({at:i*step,rim,duration:roll?step*3:0,count:0});
  }
  return notes;
 }
 function chart(song,level){
  if(song.id==='mountain')return mountainChart(song,level);
  const beat=60/song.tempo,notes=[];
  // Keep the final attack even if normal's thinning skips that beat.
  const lastAttack=song.line.replace(/-+$/,'').length-1;
  for(let i=0;i<song.line.length;i++){
   const p=i%16;
   if(level===0 ? i%4 : song.line[i]==='-')continue;
   if(level===1&&i%2)continue;
   const closingHit=level===2&&i===lastAttack;
   if(level===2&&i%2&&p!==1&&p!==5&&!closingHit)continue;
   const roll=level===3&&(i===12||i===28||i===44);
   notes.push({at:i*beat,rim:!closingHit&&!roll&&level>=2&&[2,6,9,10,13].includes(p),duration:roll?beat*3:0,count:0});
  }
  return notes;
 }
 function round(song,level){
  const notes=chart(song,level),wide=windows[level];
  let hits=0,extra=0,combo=0,max=0,total=0,last=-Infinity;
  function advance(t){
   for(const n of notes)if(!n.done&&t>n.at+(n.duration||wide)){
    n.done=true;
    if(!n.count)combo=0;
   }
  }
  function tap(t,rim){
   if(t< -wide||t-last<.068)return;
   last=t;advance(t);
   const n=notes.find(n=>!n.done&&t>=n.at-wide);
   if(!n||(!n.duration&&level>=2&&rim!==n.rim)){extra++;return}
   const delta=Math.abs(t-n.at),first=!n.count;
   const rank=n.duration?0:delta<=wide*.38?0:delta<=wide*.74?1:2;
   if(first){hits++;max=Math.max(max,++combo)}
   n.count++;
   if(n.duration){
    total+=.2;
    if(n.count===5)n.done=true;
   }else{n.done=true;total+=[1,.75,.4][rank]}
   return {rank,roll:n.duration>0,count:n.count};
  }
  function stats(){
   const penalty=Math.max(0,extra-Math.ceil(notes.length*.12));
   const score=Math.round(10000*total/(notes.length+penalty*1.7));
   return {score,hits,combo,max,full:hits===notes.length&&notes.every(n=>!n.duration||n.count===5)&&!penalty};
  }
  return {notes,advance,tap,stats,travel:travel[level],wide};
 }
 function render(ac,song){
  const beat=60/song.tempo,rate=24000,buf=ac.createBuffer(1,Math.ceil(((song.melody?song.melody.length/2:song.line.length)*beat+1)*rate),rate),out=buf.getChannelData(0);
  const hz=d=>392*2**([0,2,4,5,7,9,11][d-1]/12);
  function tone(at,f,gain,len){
   const offset=Math.round(at*rate),w=2*Math.PI*f/rate;
   for(let j=0;j<len*rate&&offset+j<out.length;j++){
    const t=j/rate;
    out[offset+j]+=gain*Math.min(1,t*160)*Math.exp(-4*t/len)*(1-t/len)*
     (Math.sin(w*j)+.32*Math.sin(2*w*j)+.16*Math.sin(3.01*w*j)*Math.exp(-9*t));
   }
  }
  if(song.id==='mountain'){
   const hzMidi=n=>440*2**((n-69)/12);
   const bass=[35,42,35,42,35,42,35,42,35,42,35,42,38,45,38,45];
   const bridge=[38,45,38,45,35,42,38,45,38,45,38,45,35,42,38,45];
   song.melody.forEach((note,i)=>{
    const at=i*beat/2,build=i/song.melody.length,final=i===song.melody.length-4;
    if(note){
     const f=hzMidi(note),length=final?1.45:song.melody[i+1]?beat*.59:beat*.95;
     tone(at,f,.26+.08*build,length);
     tone(at,f*2,.06+.06*build,length*.78);
     if(i>=128)tone(at,f/2,.12,length);
    }
    if(!(i%2)){
     const pattern=i>=64&&i<128?bridge:bass;
     const low=hzMidi(i>=156?35:pattern[i/2%16]);
     tone(at,low,.17,beat*.83);
     tone(at,low*2,.09,beat*.55);
    }
   });
   return buf;
  }
  [...song.line].forEach((d,i)=>{
   if(d!=='-')tone(i*beat,hz(d),.32,beat*(song.line[i+1]==='-'?3.3:1.9));
   if(i%2===0){
    const root=hz(song.chords[Math.floor(i/4)])/4;
    tone(i*beat,root,.14,beat*2.5);
    tone((i+1)*beat,root*3,.077,beat*1.5);
    tone((i+1)*beat,root*2.5,.06,beat*1.5);
   }
  });
  return buf;
 }
 function drum(ac,k){
  const rate=ac.sampleRate,b=ac.createBuffer(1,Math.ceil(rate*[.54,.22,.11][k]),rate),v=b.getChannelData(0);
  for(let j=0;j<v.length;j++){
   const t=j/rate,q=t*2*Math.PI,attack=(Math.random()*2-1)*Math.exp(-t*155);
   const base=q*106+5*(1-Math.exp(-t*80));
   const wave=[(.56*Math.sin(base)+.24*Math.sin(base*1.61)*Math.exp(-t*9)+.14*Math.sin(base*2.18))*Math.exp(-9*t)+.28*attack,
    (.47*Math.sin(q*575)+.23*Math.sin(q*920)+.14*Math.sin(q*1640))*Math.exp(-25*t)+.39*attack,
    .34*Math.sin(q*1150)*Math.exp(-45*t)][k];
   v[j]=wave*Math.min(1,t*1600,(v.length-j)/100);
  }
  return b;
 }
 function audio(){
  let ac,music,fx,clips,previous,buf,songKey;
  const active=new Set();
  const drums=['taiko/taiko.mp3','taiko/taikofuti.mp3'].map(gameClip);
  function session(on){
   try{
    const s=navigator.audioSession;if(!s)return;
    if(on){previous??=s.type;s.type='playback'}
    else if(previous!==undefined){if(s.type==='playback')s.type=previous;previous=undefined}
   }catch{}
  }
  async function unlock(){
   session(true);
   if(!ac||ac.state==='closed'){
    ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
    ac.onstatechange=()=>{if(ac.state!=='running')api.interrupt?.()};
    music=ac.createGain();fx=ac.createGain();
    music.connect(ac.destination);fx.connect(ac.destination);
    clips=[0,1,2].map(k=>drum(ac,k));
    const bank=clips;
    drums.forEach((load,i)=>{
     load(ac).then(sample=>{if(sample)bank[i]=sample}).catch(()=>{});
    });
   }
   if(ac.state!=='running')await ac.resume();
   if(ac.state!=='running')throw Error('audio');
  }
  function play(buffer,node,when){
   const s=ac.createBufferSource();s.buffer=buffer;s.connect(node);
   active.add(s);s.onended=()=>{active.delete(s);s.disconnect()};s.start(when);
  }
  function start(song){
   if(songKey!==song){buf=render(ac,song);songKey=song}
   const beat=60/song.tempo,at=ac.currentTime+.09+beat*4;
   for(let i=4;i>0;i--)play(clips[2],music,at-i*beat);
   play(buf,music,at);
   return {at,beat,end:buf.duration};
  }
  // Align input event timestamps and animation to the same audible timeline.
  function now(ms=performance.now()){
   const stamp=ac.getOutputTimestamp?.();
   if(stamp?.contextTime>0&&Math.abs(performance.now()-stamp.performanceTime)<200)
    return stamp.contextTime+(ms-stamp.performanceTime)/1000;
   return ac.currentTime+(ms-performance.now())/1000;
  }
  function stop(){
   for(const s of active)s.stop();
   active.clear();GameCues.stop();session(false);
  }
  const api={unlock,start,now,stop,session,hit:rim=>play(clips[+rim],fx,ac.currentTime),
   volume(a,b){if(music){music.gain.value=a/100;fx.gain.value=b/100}},
   pause(){ac.suspend().catch(()=>{});session(false)}};
  return api;
 }
 return {songs,round,audio};
})();

