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
 // Public-domain melodies only. Each bar has four beats, subdivided
 // into halves (triplets for Humpty). 0 and 9 are the lower sol and la.
 // Two bass roots per bar. Share one clock between audio and charts.
 function rhyme(id,name,art,tempo,tonic,score,roots,repeat=1,division=2){
  const bars=score.split(' '),chords=roots.split(' ');
  if(bars.length!==chords.length||bars.some((b,i)=>b.length!==division*4||chords[i].length!==2))
   throw Error(id);
  return {id,name,art,tempo,tonic,division,line:bars.join('').repeat(repeat),chords:chords.join('').repeat(repeat)};
 }
 const nursery=[
  // Cecil Sharp, Stow-on-the-Wold, 1909, Roud 589 (glostrad.com/bingo/).
  // Pick-up after three accompaniment beats. Accent the handclap section.
  rhyme('bingo','ビンゴ','dog',128,67,
   '------0- 1-1-0-0- 9-9-0-0- 1-1-2-2- 3---1--- 4---4--- 3-3-3--- 2---2--- 1-1-1--- 1---1--- 2-2-2-1- 9-0-9-2- 1---1---',
   '15 11 45 15 11 44 11 55 11 11 55 45 11'),
  // Mozart, K.265, theme, Breitkopf & Härtel, 1878, plate W.A.M. 265.
  rhyme('star','きらきらぼし','star',110,60,
   '1-1-5-5- 6-6-5--- 4-4-3-3- 2-2-1--- 5-5-4-4- 3-3-2--- 5-5-4-4- 3-3-2--- 1-1-5-5- 6-6-5--- 4-4-3-3- 2-2-1---',
   '11 41 41 51 15 15 15 15 11 41 41 51'),
  // F. T. Nettleingham, Tommy’s Tunes (1917), no. 89, Ohio, p. 84.
  rhyme('farm','ゆかいなまきば','cow',120,65,
   '1-1-1-0- 9-9-0--- 3-3-2-2- 1-----0- 1-1-1-0- 9-9-0--- 3-3-2-2- 1----00- 1-1-1-00 1-1-1--- 111-111- 1-1-1-1- 1-1-1-0- 9-9-0--- 3-3-2-2- 1-------',
   '11 41 15 15 11 41 15 15 11 11 11 15 11 41 15 11'),
  // Rosewig, Illustrated National Nursery Songs and Games (1879).
  rhyme('bridge','ロンドンばし','bus',116,62,
   '5--65-4- 3-4-5--- 2-3-4--- 3-4-5--- 5--65-4- 3-4-5--- 2---5--- 3-1-----',
   '15 11 55 11 15 11 55 11',2),
  // Waite, Carmina Collegensia (1876), p. 28, Good Night, refrain.
  rhyme('mary','メリーさんのひつじ','sheep',112,65,
   '3-2-1-2- 3-3-3--- 2-2-2--- 3-5-5--- 3-2-1-2- 3-3-3-3- 2-2-3-2- 1-------',
   '11 11 55 11 11 11 55 11',2),
  // Weckerlin, Chansons et rondes enfantines (1885), p. 85, Frère Jacques.
  rhyme('jacques','グーチョキパー','rabbit',120,62,
   '1-2-3-1- 1-2-3-1- 3-4-5--- 3-4-5--- 56543-1- 56543-1- 1-0-1--- 1-0-1---',
   '11 11 15 15 51 51 11 11',2),
  // Moffat, Our Old Nursery Rhymes (Augener, 1911), p. 31, Humpty Dumpty.
  // Two bars of 6/8 per group. Keep the lilting short notes in the audio.
  rhyme('humpty','ハンプティダンプティ','egg',102,60,
   '3-54-65677-- 3-54-65311-- 335446457677 8766667653--',
   '15 11 15 51',4,3)
 ];
 // M. J. Hill, Good Morning to All, Song Stories for the Kindergarten
 // (1893), IMSLP #61229. Pickup, then 3/4. Two verses, 12 ticks/beat.
 function birthday(){
  const tune=[],piano=[],charts=[[],[],[],[]];
  const pitches=[67,67,69,67,72,71,67,67,69,67,74,72,67,67,79,76,72,71,69,77,77,76,72,74,72];
  const lengths=[6,6,12,12,12,24,6,6,12,12,12,24,6,6,12,12,12,12,12,6,6,12,12,12,24];
  const chords=[[48,55,64],[43,59,65],[43,59,65],[48,55,64],
                [48,55,64],[41,57,60],[48,55,64],[48,55,64]];
  for(const offset of [0,288]){
   let t=offset;
   pitches.forEach((pitch,i)=>{
    tune.push([t,lengths[i]-1,pitch]);
    const beat=(t-offset)/12;
    if([1,4,7,10,13,16,19,22].includes(beat))charts[0].push([t,1,0]);
    if(Number.isInteger(beat)){
     if(![3,9,15,21].includes(beat))charts[1].push([t,1,0]);
     charts[2].push([t,[3,9,15,21].includes(beat)?2:1,0]);
    }
    const roll=beat===4||beat===10;
    charts[3].push([t,roll?3:beat%1||[3,9,15,17,21].includes(beat)?2:1,roll?17:0]);
    t+=lengths[i];
   });
   chords.forEach(([root,a,b],i)=>{
    const start=offset+12+i*36;
    piano.push([start,15,root]);
    for(const dt of [12,24]){
     if(i===7&&dt===24)continue;
     const pair=i===6&&dt===24?[59,65]:[a,b];
     for(const pitch of pair)piano.push([start+dt,8,pitch]);
    }
   });
  }
  return {id:'birthday',name:'ハッピーバースデー',art:'partyCake',tempo:100,bars:12,tracks:[tune,piano],charts};
 }
 const songs=[{id:'free',name:'じゆうに たたく',art:'drum',free:true},
  {id:'bells',name:'ジングルベル',art:'bell',tempo:136,
  line:'333-333-35123---4444433332325---333-333-35123---44444333355421--',chords:'1111415511114151'},
  birthday(),
  {id:'mountain',name:'やまのまおう',art:'ghost',tempo:120,melody:mountain},...nursery];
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
 const clapBeat=(song,b)=>song.id==='bingo'&&b>=20&&b<44;
 function rhymeChart(song,level){
  const {line,division:d}=song,unit=60/song.tempo/d,notes=[];
  const last=line.replace(/-+$/,'').length-1;
  for(let i=0;i<=last;i++){
   const beat=i/d,attack=line[i]!=='-',end=i===last;
   // Beginners follow the bass even when the melody holds a note.
   if(level<2){
    if(beat%(level?2:4))continue;
   }else if(!attack||(!end&&level===2&&i%d))continue;
   // Leave a clear gap before the next cue. Very fast triplets stay
   // in the accompaniment so neighbouring judgement windows don't overlap.
   if(level===3&&d===3&&!end){
    // In the call bars pick up the short note before beat two.
    if(i%(4*d)===d&&Math.floor(beat/4)%2===0)continue;
    if(i%d&&!(i%(4*d)===d-1&&Math.floor(beat/4)%2===0))continue;
   }
   const clap=clapBeat(song,beat);
   const roll=level===3&&!end&&!clap&&line.slice(i+1,i+2*d)==='-'.repeat(2*d-1);
   const rim=level>=2&&!end&&!roll&&(clap?beat%8<4:beat%4===3||i%d!==0);
   notes.push({at:i*unit,rim,duration:roll?unit*d*1.5:0,count:0});
  }
  return notes;
 }
 function chart(song,level){
  if(song.tracks){
   const clock=TaikoCustom.timeline(song);
   return song.charts[level].map(([tick,type,len])=>({at:clock.seconds(tick),rim:type===2,duration:clock.duration(tick,len),count:0}));
  }
  if(song.division)return rhymeChart(song,level);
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
  if(song.free){
   let hits=0;
   return {notes:[],travel:2,spacing:Infinity,advance(){},
    tap(){hits++;return {rank:0,count:1}},
    stats:()=>({hits,combo:hits})};
  }
  const notes=chart(song,level),wide=windows[level],rollGoal=5;
  let bonus=0;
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
   // Only advance() closes a roll. Extra strokes never add combos.
   const points=n.duration&&n.count>rollGoal?10:0;
   if(points)bonus+=points;
   else if(n.duration)total+=1/rollGoal;
   else{n.done=true;total+=[1,.75,.4][rank]}
   return {rank,roll:n.duration>0,count:n.count,bonus:points};
  }
  function stats(){
   const penalty=Math.max(0,extra-Math.ceil(notes.length*.12));
   const score=Math.round(10000*total/(notes.length+penalty*1.7))+bonus;
   return {score,hits,combo,max,full:hits===notes.length&&notes.every(n=>!n.duration||n.count>=rollGoal)&&!penalty};
  }
  let spacing=Infinity;
  if(song.tracks)for(let i=1;i<notes.length;i++){
   spacing=Math.min(spacing,notes[i].at-notes[i-1].at-notes[i-1].duration);
  }
  return {notes,rollGoal,advance,tap,stats,travel:travel[level],wide,spacing};
 }
 function render(ac,song,clock){
  const beat=60/song.tempo,rate=24000;
  const beats=song.tracks?0:song.melody?song.melody.length/2:song.line.length/(song.division||1);
  const length=song.tracks?clock.seconds(song.bars*48):beats*beat;
  const buf=ac.createBuffer(1,Math.ceil((length+1)*rate),rate),out=buf.getChannelData(0);
  const hz=d=>392*2**([0,2,4,5,7,9,11][d-1]/12);
  function tone(at,f,gain,len){
   const offset=Math.round(at*rate),w=2*Math.PI*f/rate;
   for(let j=0;j<len*rate&&offset+j<out.length;j++){
    const t=j/rate;
    out[offset+j]+=gain*Math.min(1,t*160)*Math.exp(-4*t/len)*(1-t/len)*
     (Math.sin(w*j)+.32*Math.sin(2*w*j)+.16*Math.sin(3.01*w*j)*Math.exp(-9*t));
   }
  }
  if(song.tracks){
   // Cache one plucked-piano sample per pitch for this render only.
   const release=Math.round(rate*.09),bank=new Map();
   for(const part of song.tracks)for(const [at,len,n] of part){
    const size=Math.round(clock.duration(at,len)*rate)+release;
    if((bank.get(n)?.length||0)<size)bank.set(n,{length:size});
   }
   for(const [n,{length}] of bank){
    const v=new Float32Array(length),w=2*Math.PI*440*2**((n-69)/12)/rate;
    for(let i=0;i<length;i++){
     const t=i/rate,x=i*w;
     v[i]=Math.min(1,t*240)*Math.exp(-1.9*t)*(Math.sin(x)+.36*Math.sin(2.002*x)*Math.exp(-2*t)
       +.19*Math.sin(3.005*x)*Math.exp(-5*t)+.09*Math.sin(4.01*x)*Math.exp(-12*t));
    }
    bank.set(n,v);
   }
   song.tracks.forEach((part,index)=>{
    for(const [at,len,n] of part){
     const v=bank.get(n),start=Math.round(clock.seconds(at)*rate),size=Math.round(clock.duration(at,len)*rate)+release;
     const gain=(index?.18:.31)*(at%12?.88:1);
     for(let i=0;i<size;i++)out[start+i]+=gain*v[i]*Math.min(1,(size-i)/release);
    }
   });
   let peak=1;
   for(let i=0;i<out.length;i++)peak=Math.max(peak,Math.abs(out[i]));
   if(peak>1)for(let i=0;i<out.length;i++)out[i]*=.95/peak;
   return buf;
  }
  if(song.division){
   const {line,division:d,tonic}=song,unit=beat/d;
   const pitch=n=>440*2**((tonic+[-5,0,2,4,5,7,9,11,12,-3][n]-69)/12);
   for(let i=0;i<line.length;i++){
    const at=i*unit;
    if(line[i]!=='-'){
     let next=i+1;
     while(line[next]==='-')next++;
     const f=pitch(line[i]),len=Math.min(1.8,(next-i)*unit*1.65);
     tone(at,f,.29,len);
     tone(at,f*2,song.id==='star'?.105:.052,len*.78);
     if(i>=line.length/2)tone(at,f/2,.078,len*.9);
    }
    if(i%d)continue;
    const b=i/d,root=pitch(song.chords[Math.floor(b/2)])/4;
    if(b%2===0){
     tone(at,root,.18,beat*1.6);
     tone(at,root*2,.07,beat*.83);
    }else{
     tone(at,root*2.5,.074,beat*1.25);
     tone(at,root*3,.068,beat*1.25);
    }
    if(clapBeat(song,b)&&line[i]!=='-'){
     tone(at,860,.085,.085);
     tone(at,1210,.07,.07);
    }
   }
   return buf;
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
  // Keep the menu silent, including the first gesture. Share one
  // audio context for drums and the end cue.
  const clearClip=gameClip('cues/clear.mp3');
  let epoch=0,silent=false;
  async function clear(){
   const id=epoch;
   try{
    const clip=await clearClip(ac);
    if(clip&&id===epoch&&!document.hidden)play(clip,ac.destination,ac.currentTime+.14);
   }catch{}
  }
  function session(on,mix=false){
   try{
    const s=navigator.audioSession;if(!s)return;
    if(on){previous??=s.type;s.type=mix?'ambient':'playback'}
    else if(previous!==undefined){if(s.type==='playback'||s.type==='ambient')s.type=previous;previous=undefined}
   }catch{}
  }
  async function unlock(mix=false,mute=false){
   silent=mute;
   if(silent)return;
   session(true,mix);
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
   if(song.free)return {at:now(),beat:.5,end:Infinity};
   const clock=song.tracks?TaikoCustom.timeline(song):null;
   if(songKey!==song){buf=render(ac,song,clock);songKey=song}
   const beat=60/song.tempo,at=ac.currentTime+.09+beat*4;
   for(let i=4;i>0;i--)play(clips[2],music,at-i*beat);
   play(buf,music,at);
   return {at,beat,end:buf.duration,clock:song.tempoChanges?clock:null};
  }
  // Align input event timestamps and animation to the same audible timeline.
  function now(ms=performance.now()){
   if(silent)return ms/1000;
   const stamp=ac.getOutputTimestamp?.();
   if(stamp?.contextTime>0&&Math.abs(performance.now()-stamp.performanceTime)<200)
    return stamp.contextTime+(ms-stamp.performanceTime)/1000;
   return ac.currentTime+(ms-performance.now())/1000;
  }
  function stop(){
   for(const s of active)s.stop();
   active.clear();epoch++;session(false);
  }
  const api={unlock,start,now,stop,session,clear,hit:(rim,when)=>!silent&&play(clips[+rim],fx,when??ac.currentTime),
   volume(a,b){if(music){music.gain.value=a/100;fx.gain.value=b/100}},
   pause(){if(!silent)ac.suspend().catch(()=>{});session(false)}};
  return api;
 }
 function example({notes,rollGoal}){
  const hits=[];
  for(const n of notes){
   const count=n.duration?Math.max(rollGoal,Math.ceil(n.duration/.16)):1;
   for(let i=0;i<count;i++)hits.push({at:n.at+i*n.duration/count,rim:!!n.rim});
  }
  return hits;
 }
 return {songs,round,audio,example};
})();

