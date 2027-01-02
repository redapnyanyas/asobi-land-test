'use strict';
// Defer the next utterance briefly after cancel to avoid an iOS speech race.
const AsobiVoice=(()=>{
 let pending;
 function stop(){
  clearTimeout(pending);
  try{window.speechSynthesis?.cancel()}catch{}
 }
 function say(text,valid=()=>true){
  stop();
  try{
   if(!text||!window.speechSynthesis)return;
   const u=new SpeechSynthesisUtterance(text);
   u.lang='ja-JP';u.rate=.92;
   const voices=speechSynthesis.getVoices();
   const jp=voices.find(v=>v.lang==='ja-JP'&&v.localService)||voices.find(v=>v.lang.startsWith('ja'));
   if(jp)u.voice=jp;
   pending=setTimeout(()=>{
    if(!document.hidden&&valid())try{speechSynthesis.speak(u)}catch{}
   },75);
  }catch{}
 }
 return {say,stop};
})();
