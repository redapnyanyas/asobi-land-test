 const frame=document.querySelector('iframe'),sizes=document.querySelector('select');
 sizes.onchange=()=>{[frame.width,frame.height]=sizes.value.split('×')};
 document.querySelector('button').onclick=()=>{[frame.width,frame.height]=[frame.height,frame.width]};
 frame.onload=()=>{
  const doc=frame.contentDocument,canvas=doc.getElementById('paintCanvas');
  if(!canvas)return;
  const measure=new ResizeObserver(()=>{
   const r=canvas.getBoundingClientRect();
   document.querySelector('output').textContent=r.width?
    'キャンバス '+Math.round(r.width)+' × '+Math.round(r.height)+' px':'ぬりえをひらいてください';
  });
  measure.observe(canvas);
 };
