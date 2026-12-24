const BlockSound=(()=>{
  const files=['pop-medium-in','pop-large-out','impact-medium-soft','impact-light-firm',
    'click-clip-firm','shimmer-short-soft','shimmer-short-sparkle'];
  const buffers=[],active=new Set();
  let ctx,enabled=true,voice='ja',lastImpact=-Infinity;
  const samples=files.map(name=>fetch('./blocks/'+name+'.wav')
    .then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
  function unlock(){
    if(!enabled) return;
    try {
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        samples.forEach((sample,i)=>sample.then(data=>data && ctx.decodeAudioData(data))
          .then(buffer=>buffers[i]=buffer).catch(()=>{}));
      }
      if(ctx.state!=='running') ctx.resume().catch(()=>{});
    }catch{}
  }
  function play(i,volume,delay=0,speed=1) {
    if(!enabled || !buffers[i] || document.hidden || active.size>=8) return;
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffers[i];
    src.playbackRate.value=speed*(.97+Math.random()*.06);
    gain.gain.value=volume;
    src.connect(gain).connect(ctx.destination);
    active.add(src);
    src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()};
    src.start(ctx.currentTime+delay);
  }
  function impact(floor,speed){
    const now=performance.now();
    if(speed<1.7 || now-lastImpact<130) return;
    lastImpact=now;
    play(floor?2:3,Math.min(.42,speed*.045));
  }
  const ja='ぜろ いち に さん よん ご ろく なな はち きゅう じゅう じゅういち じゅうに じゅうさん じゅうよん じゅうご じゅうろく じゅうなな じゅうはち じゅうきゅう にじゅう'.split(' ');
  function silence(){try{window.speechSynthesis?.cancel()}catch{}}
  function say(parts,result,split=false){
    if(voice==='off' || document.hidden || !window.speechSynthesis) return;
    const jp=voice==='ja',word=n=>jp?ja[n]:String(n);
    const list=parts.map(word).join(split?(jp?'と':' and '):(jp?' たす ':' plus '));
    const phrase=result==null?list:split?word(result)+(jp?' は ':' is ')+list:list+(jp?' は ':' equals ')+word(result);
    try{
      silence();
      const utterance=new SpeechSynthesisUtterance(phrase);
      utterance.lang=jp?'ja-JP':'en-US';
      utterance.rate=jp?.95:.88;
      const local=speechSynthesis.getVoices().find(v=>v.localService && v.lang.startsWith(voice));
      if(local) utterance.voice=local;
      speechSynthesis.speak(utterance);
    }catch{}
  }
  function mute(){for(const src of active)try{src.stop()}catch{} active.clear()}
  return {unlock,say,impact,
    setVoice(value){silence();voice=value},
    effects(value){enabled=value;if(enabled)unlock();else mute()},
    stop(){silence();mute();ctx?.suspend().catch(()=>{})},
    drop(){play(0,.42)},
    join(n){play(4,.49);play(n===7?6:5,.95,.025)},
    split(){play(1,.5,0,1.18);play(1,.36,.075,.88)},
    clear(){play(1,.38);play(1,.28,.07,.91);play(1,.24,.14,.84)}
  };
})();
