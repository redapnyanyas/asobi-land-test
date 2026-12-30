'use strict';
// Only fixed, local game assets. Fetch during the menu and decode after
// the first audio gesture. Trim encoder padding before a responsive hit.
function gameClip(path){
 let bytes,decoded;
 function fetchClip(){
  return fetch(path).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 }
 bytes=fetchClip();
 return async function(ctx){
  if(decoded)return decoded;
  const raw=await bytes;
  if(!raw){bytes=fetchClip();return null}
  const buffer=await ctx.decodeAudioData(raw.slice(0));
  const data=buffer.getChannelData(0);
  let i=0;
  while(i<data.length&&Math.abs(data[i])<.005)i++;
  const offset=Math.max(0,i-Math.ceil(buffer.sampleRate*.003));
  if(!offset||i===data.length)return decoded=buffer;
  const clip=ctx.createBuffer(buffer.numberOfChannels,buffer.length-offset,buffer.sampleRate);
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
   clip.copyToChannel(buffer.getChannelData(ch).subarray(offset),ch);
  }
  return decoded=clip;
 };
}
