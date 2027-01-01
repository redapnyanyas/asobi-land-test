const BlockSound=(()=>{
  const files=['pop-medium-in.wav','pop-large-out.wav','impact-medium-soft.wav','impact-light-firm.wav',
    'otologic-robot10-4.wav?v=322','otologic-accent03-2.wav?v=322','otologic-explosion03-2.wav','otologic-serious01-1.wav','otologic-panic03-1.wav'];
  let ctx,enabled=true,voice='ja',lastImpact=-Infinity,generation=0,previousType;
  const active=new Set(),media=new Set();
  const urls=files.map(name=>'./blocks/'+name).concat(
    ['./cues/SNES-Action01-01.mp3','./cues/SNES-Action01-02.mp3','./cues/SNES-Action01-03.mp3','./cues/bloom.mp3']);
  const extra=document.getElementById('materials')?['popcorn','grain','place','cannon','wind','storm','rain','rumble','crackle']:['appear'];
  const offset=urls.length;
  for(const name of extra)urls.push('./cues/'+name+'.mp3');
  const loops=new Set(['rain','magnet','grain','rumble','crackle']);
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
  // With repeated taps, retire the previous cue in the same group. A pending
  // decode must not restart an effect after it was switched off.
  const channels=new Map();
  function release(channel){
    channels.get(channel)?.stop?.();
    channels.delete(channel);
  }
  function fallback(i,volume,speed,cue,channel){
    const audio=new Audio(urls[i]);
    audio.loop=loops.has(channel);media.add(audio);
    if(cue)cue.stop=()=>{audio.pause();media.delete(audio)};
    const done=()=>{media.delete(audio);if(cue)cue.stop=null};
    audio.onended=audio.onerror=done;
    audio.volume=Math.min(1,volume);
    audio.playbackRate=speed;
    audio.play().catch(done);
  }
  async function play(i,volume,delay=0,speed=1,channel='') {
    if(!enabled || document.hidden || active.size+media.size>=8)return;
    const cue=channel?{}:null;
    if(cue){release(channel);channels.set(channel,cue)}
    const token=generation,at=performance.now();
    const valid=()=>(!cue||channels.get(channel)===cue) && token===generation && enabled && !document.hidden && performance.now()-at<600;
    if(!buffers){fallback(i,volume,speed,cue,channel);return}
    // Retain the first tap while the local WAV is being decoded.
    const buffer=await buffers[i];
    if(ctx.state!=='running')await new Promise(resolve=>setTimeout(resolve,75));
    if(!valid() || active.size+media.size>=8){
      if(cue&&channels.get(channel)===cue)channels.delete(channel);
      return;
    }
    if(!buffer || ctx.state!=='running'){fallback(i,volume,speed,cue,channel);return}
    const src=ctx.createBufferSource(),gain=ctx.createGain();
    src.buffer=buffer;src.loop=loops.has(channel);
    if(channel==='rain'&&buffer.duration>3){src.loopStart=.25;src.loopEnd=buffer.duration-1}
    src.playbackRate.value=cue?speed:speed*(.97+Math.random()*.06);
    gain.gain.value=volume;
    src.connect(gain).connect(ctx.destination);
    active.add(src);
    if(cue)cue.stop=()=>{
      const t=ctx.currentTime;
      gain.gain.setValueAtTime(gain.gain.value,t);
      gain.gain.linearRampToValueAtTime(0,t+.025);
      src.stop(t+.026);
    };
    src.onended=()=>{if(cue)cue.stop=null;active.delete(src);src.disconnect();gain.disconnect()};
    src.start(ctx.currentTime+delay);
  }
  let lastBlast=-Infinity;
  function impact(wall,speed,bounce){
    const now=performance.now();
    if(speed<1.7 || now-lastImpact<130) return;
    lastImpact=now;
    play(wall&&bounce?9:11,Math.min(.94,speed*.10));
  }
  const ja='ぜろ いち に さん よん ご ろく なな はち きゅう じゅう じゅういち じゅうに じゅうさん じゅうよん じゅうご じゅうろく じゅうなな じゅうはち じゅうきゅう にじゅう'.split(' ');
  ja.push(...ja.slice(1,10).map(d=>ja[20]+d),'さんじゅう');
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
    generation++;channels.clear();lastBlast=lastImpact=-Infinity;
    for(const src of active)try{src.stop()}catch{}
    active.clear();
    for(const audio of media)audio.pause();
    media.clear();
  }
  function stop(){silence();mute()}
  function join(){play(4,1,0,1,'join')}
  return {unlock,say,impact,join,stop,speak,
    hiss(){
      if(!enabled||document.hidden||ctx?.state!=='running'||active.size>=8)return;
      // A short decaying spray of filtered noise, shared with the effects mute/stop path.
      const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate);
      const samples=buffer.getChannelData(0);
      for(let i=0;i<samples.length;i++){
        const t=i/samples.length;
        samples[i]=(Math.random()*2-1)*Math.min(1,t*35)*(1-t)**3*.36;
      }
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      filter.type='bandpass';filter.frequency.value=4200;filter.Q.value=.65;
      src.buffer=buffer;src.connect(filter).connect(ctx.destination);
      active.add(src);src.onended=()=>active.delete(src);src.start();
    },
    boom(){
      silence();
      const now=performance.now();
      lastImpact=now+720;
      if(now-lastBlast<180)return;
      const rapid=now-lastBlast<1500;
      lastBlast=now;
      play(6,rapid?.62:1,0,1,'blast');
    },
    setVoice(value){silence();voice=value},
    effects(value){
      enabled=value;
      if(enabled)unlock();
      else{mute();session(false)}
    },
    pause(){stop();session(false);ctx?.suspend().catch(()=>{})},
    preview(){stop();unlock();join()},
    burst(thunder){play(6,thunder ? .55:.39,0,thunder ? .82:1.35,'weather')},
    spring(){play(10,.86,0,1,'spring')},
    bloom(){play(12,.95,0,1,'bloom')},
    effect(name,volume=.6,on=true,speed=1){
      const i=extra.indexOf(name);
      if(i<0)return;
      if(!on){release(name);return}
      if(loops.has(name)&&channels.has(name))return;
      play(offset+i,volume,0,speed,name);
    },
    drop(){play(0,.88)},
    split(){play(5,1,0,1,'split')},
    magnet(on){if(on)play(8,.48,0,1,'magnet');else release('magnet')},
    space(on){if(on)play(7,1,0,1,'space');else release('space')},
    clear(){play(1,.72);play(1,.57,.07,.91);play(1,.48,.14,.84)}
  };
})();
