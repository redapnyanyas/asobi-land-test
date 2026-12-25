// Each step uses the real board. Keep the user's game and undo list separate.
function BlockLesson(game){
  const $=id=>document.getElementById(id);
  const guide=$('guide'),hint=$('hint'),finger=$('finger');
  const steps=[
    ['drop','すきな かずを だそう','Choose a number and tap the sky.'],
    ['move','つみきを うごかそう','Drag the blocks.'],
    ['join','おしつけて ちょっと まとう','Hold the two blocks together.'],
    ['split','そとから なぞって わけよう','Swipe across the middle to split.'],
    ['rotate','トントンと ２かい おそう','Tap twice to turn.'],
    ['bomb','ばくだんを えらぼう','Choose the bomb.'],
    ['collect','じしゃくを おさえてみよう','Hold the magnet.'],
    ['space','どせいを おして うちゅうへ','Tap Saturn to float in space.'],
    ['bounce','トランポリンで はねよう','Tap the trampoline to bounce.']
  ];
  let saved,index,nextAt,retryAt,armed;
  function labels(on){
    for(const id of ['help','home'])$(id).hidden=on;
    for(const id of ['repeat','exit'])$(id).hidden=!on;
    $('reset').querySelector('span').textContent=on?'もういちど':'さいしょから';
  }
  function clear(){
    hint.hidden=finger.hidden=true;
    document.querySelectorAll('.toy.target').forEach(el=>el.classList.remove('target'));
  }
  function position(){
    if(!saved || nextAt)return;
    clear();
    const [key,label]=armed?['place','そらを おして おこう']:steps[index],r=$('field').getBoundingClientRect(),u=game.unit;
    const center=r.left+r.width/2,low=r.bottom-1.5*u;
    let x=center,y=r.top+r.height*.44,dx=0,dy=0;
    if(key==='collect')y=r.bottom-u*.5;
    if(key==='move'){y=low;dx=1.9*u;dy=-2.4*u}
    if(key==='join'){x=r.left+.28*r.width;y=low;dx=.44*r.width-.85*u}
    if(key==='split'){x-=u*1.8;y=r.bottom-2*u;dx=u*3.6}
    if(key==='rotate')y=low;
    if($(key)?.classList.contains('toy')){
      const button=$(key),b=button.getBoundingClientRect();
      button.classList.add('target');
      x=b.left+b.width/2;y=key==='bomb'?b.bottom-8:b.top+6;
    }
    hint.textContent=label;hint.hidden=false;
    const h=hint.getBoundingClientRect();
    hint.style.left=Math.max(6,Math.min(innerWidth-h.width-6,x+dx/2-h.width/2))+'px';
    const above=key==='split'?4.35:key==='move'?4.2:3.35;
    const top=key==='bomb'?r.top+u*.9+h.height:['move','join','split','rotate'].includes(key)?r.bottom-u*above:y-u*1.2;
    hint.style.top=Math.max(r.top+4,Math.min(r.bottom-10,top)-h.height)+'px';
    finger.style.left=x+'px';finger.style.top=y+'px';
    finger.style.setProperty('--dx',dx+'px');finger.style.setProperty('--dy',dy+'px');
    finger.className=dx?'slide':key==='rotate'?'twice':'tap';
    finger.hidden=false;
  }
  function speak(){
    if(!saved)return;
    if(armed)return game.speak('そらを おして おこう','Tap the sky to place it.');
    const [,ja,en]=steps[index];
    game.speak(ja,en);
  }
  function retry(){
    if(!saved)return;
    nextAt=retryAt=0;
    armed=false;game.scene(steps[index][0]);
    position();speak();
  }
  function exit(){
    if(!saved)return;
    const original=saved;
    saved=null;nextAt=retryAt=0;clear();labels(false);game.load(original);
  }
  $('help').onclick=()=>{guide.querySelector('details').open=false;guide.showModal()};
  $('try').onclick=()=>{
    guide.close();saved=game.save();index=0;labels(true);retry();
  };
  $('repeat').onclick=speak;
  $('exit').onclick=exit;
  return {exit,retry,position,get active(){return !!saved},
    arm(on){
      if(!saved || nextAt)return;
      if(steps[index][0]!=='bomb'){retryAt=performance.now()+1400;return}
      armed=on;position();speak();
    },
    placed(){if(saved && steps[index][0]==='bomb'){clear();retryAt=0}},
    success(action){
      if(armed && action==='move')return;
      if(!saved || nextAt)return;
      if(action!==steps[index][0]){
        retryAt=performance.now()+1400;return;
      }
      clear();retryAt=0;
      nextAt=performance.now()+(index>=5?1600:850);
    },
    tick(now){
      if(!saved || game.busy)return;
      if(retryAt && now>=retryAt)retry();
      if(nextAt && now>=nextAt){
        if(index===steps.length-1)exit();
        else{index++;retry()}
      }
    }
  };
}
