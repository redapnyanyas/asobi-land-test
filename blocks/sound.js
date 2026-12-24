const BlockSound=(()=>{
  const files=['pop-medium-in','pop-large-out','impact-medium-soft','impact-light-firm',
    'click-clip-firm','shimmer-short-soft','shimmer-short-sparkle','boom-hit-medium','celebration-fireworks'];
  let ctx,enabled=true,voice='ja',lastImpact=-Infinity,generation=0,previousType;
  const active=new Set(),media=new Set();
  const urls=files.map(name=>'./blocks/'+name+'.wav');
  const samples=urls.map(url=>fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));
  let buffers;
  function session(on){
    try{
      const audio=navigator.audioSession;
      if(!audio)return;
      if(on && previousType===undefined){
        previousType=audio.type;
        audio.type='playback';
      }else if(!on && previousType!==undefined){
        if(audio.type==='playback')audio.type=previousType;
        previousType=undefined;
      }
    }catch{}
  }
  function unlock(){
    if(!enabled || document.hidden)return;
    session(true);
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        buffers=samples.map(sample=>sample.then(data=>data && ctx.decodeAudioData(data)).catch(()=>null));
      }
      // Touch activation may be granted only on release. Retry after interruption.
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{}
  }
  function fallback(i,volume,speed){
    const audio=new Audio(urls[i]);
    media.add(audio);
    const done=()=>media.delete(audio);
    audio.onended=audio.onerror=done;
    audio.volume=Math.min(1,volume);
    audio.playbackRate=speed;
    audio.play().catch(done);
  }
  async function play(i,volume,delay=0,speed=1) {
    if(!enabled || document.hidden || active.size+media.size>=8)return;
    const token=generation,at=performance.now();
    const valid=()=>token===generation && enabled && !document.hidden && performance.now()-at<600;
    if(!buffers){fallback(i,volume,speed);return}
    // Retain the first tap while the local WAV is being decoded.
    const buffer=await buffers[i];
    if(ctx.state!=='running')await new Promise(resolve=>setTimeout(resolve,75));
    if(!valid() || active.size+media.size>=8)return;
    if(!buffer || ctx.state!=='running'){fallback(i,volume,speed);return}
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffer;
    src.playbackRate.value=speed*(.97+Math.random()*.06);
    gain.gain.value=volume;
    src.connect(gain).connect(ctx.destination);
    active.add(src);
    src.onended=()=>{active.delete(src);src.disconnect();gain.disconnect()};
    src.start(ctx.currentTime+delay);
  }
  let lastBlast=-Infinity;
  function impact(floor,speed){
    const now=performance.now();
    if(speed<1.7 || now-lastImpact<130) return;
    lastImpact=now;
    play(floor?2:3,Math.min(.94,speed*.10));
  }
  const ja='ぜろ いち に さん よん ご ろく なな はち きゅう じゅう じゅういち じゅうに じゅうさん じゅうよん じゅうご じゅうろく じゅうなな じゅうはち じゅうきゅう にじゅう'.split(' ');
  function silence(){try{window.speechSynthesis?.cancel()}catch{}}
  function say(parts,result,split=false){
    if(voice==='off' || document.hidden || !window.speechSynthesis) return;
    const jp=voice==='ja',word=n=>jp?ja[n]:String(n);
    const list=parts.map(word).join(split?(jp?'と':' and '):(jp?' たす ':' plus '));
    const phrase=result==null?list:split?word(result)+(jp?' は ':' is ')+list:list+(jp?' は ':' equals ')+word(result);
    speak(phrase);
  }
  function speak(phrase){
    if(voice==='off' || document.hidden || !window.speechSynthesis)return;
    const jp=voice==='ja';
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
  function mute(){
    generation++;
    for(const src of active)try{src.stop()}catch{}
    active.clear();
    for(const audio of media)audio.pause();
    media.clear();
  }
  function stop(){silence();mute()}
  function join(n){play(4,.92);play(n===7?6:5,2.45,.025)}
  return {unlock,say,impact,join,stop,speak,
    boom(){
      silence();
      const now=performance.now();
      lastImpact=now+720;
      if(now-lastBlast<180)return;
      lastBlast=now;
      play(8,.94,0,.93);play(7,.62,.025,1.18);
    },
    setVoice(value){silence();voice=value},
    effects(value){
      enabled=value;
      if(enabled)unlock();
      else{mute();session(false)}
    },
    pause(){stop();session(false);ctx?.suspend().catch(()=>{})},
    preview(){stop();unlock();join(7)},
    drop(){play(0,.88)},
    split(){play(1,.95,0,1.18);play(1,.72,.075,.88)},
    clear(){play(1,.72);play(1,.57,.07,.91);play(1,.48,.14,.84)}
  };
})();
