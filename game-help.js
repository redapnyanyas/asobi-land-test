'use strict';
(()=>{
 const guide=document.getElementById('gameGuide');
 document.getElementById('gameHelp').onclick=()=>{
  guide.showModal();
  guide.scrollTop=0;
 };
 document.getElementById('gameGuideClose').onclick=()=>guide.close();
 window.addEventListener('pagehide',()=>guide.close());
})();
