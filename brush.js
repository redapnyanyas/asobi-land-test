function setupBrush(root,select){
 for(const [size,dot,label] of [[10,7,'とてもほそい'],[16,10,'ほそい'],[24,16,'ふつう'],[36,23,'ふとい']]){
  const b=document.createElement('button'),icon=document.createElement('i');
  b.className='brush-choice';b.dataset.brush=size;b.setAttribute('aria-label',label);
  icon.className='brush-dot';icon.style.setProperty('--dot',dot+'px');b.append(icon);
  b.onclick=()=>{
   if(select(size)===false)return;
   for(const other of root.children){
    other.classList.toggle('chosen',other===b);other.setAttribute('aria-pressed',other===b);
   }
  };
  root.append(b);b.setAttribute('aria-pressed',size===24);b.classList.toggle('chosen',size===24);
 }
}
