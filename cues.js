// Local clips only. A new round must invalidate even pending decodes.
const GameCues=(()=>{
 const files={clear:'clear',hint:'Anime_Motion23-1',miss:'Anime_Motion28-2',found:'Anime_Motion29-1'};
 const cache=new Map(),active=new Map();
 let ctx,epoch=0;
 function unlock(){
  if(document.hidden)return;
  try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)();
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }catch{}
 }
 for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,unlock,true);
 function stop(){
  epoch++;
  for(const source of active.values())try{source.stop()}catch{}
  active.clear();
 }
 async function play(key){
  if(document.hidden)return;
  unlock();
  if(!ctx)return;
  const token=epoch,channel=key==='clear'?'win':'search';
  try{active.get(channel)?.stop()}catch{}
  const node=ctx.createBufferSource();
  active.set(channel,node);
  try{
   if(!cache.has(key))cache.set(key,fetch('./cues/'+files[key]+'.mp3').then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes)));
   node.buffer=await cache.get(key);
   if(epoch!==token||active.get(channel)!==node||document.hidden)return;
   node.connect(ctx.destination);
   node.onended=()=>{node.disconnect();if(active.get(channel)===node)active.delete(channel)};
   node.start(ctx.currentTime+(key==='clear'?.14:0));
  }catch{cache.delete(key);if(active.get(channel)===node)active.delete(channel)}
 }
 document.addEventListener('asobi-leave',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 window.addEventListener('pagehide',stop);
 return {play,stop,clear:()=>play('clear')};
})();
