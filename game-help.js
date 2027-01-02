'use strict';
(()=>{
 const guide=document.getElementById('gameGuide');
 const reset=PlayPractice.bind(guide,guide,()=>guide.dispatchEvent(new Event('practice')));
 document.getElementById('gameHelp').onclick=()=>{
  reset();
  guide.showModal();
  guide.scrollTop=0;
 };
 document.getElementById('gameGuideClose').onclick=()=>guide.close();
 window.addEventListener('pagehide',()=>guide.close());
})();
