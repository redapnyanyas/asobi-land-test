/* Shared by the kana/ABC picture cards and custom stickers. */
const AsobiWordCardArt=(()=>{
'use strict';
/* Remove only edge-connected near-white pixels; preserve enclosed white details. */
const wordTransparentCache=new Map();
function wordTransparent(value){
 if(wordTransparentCache.has(value))return wordTransparentCache.get(value);
 const task=new Promise(resolve=>{
  const im=new Image();im.onerror=()=>resolve(value);
  im.onload=()=>{try{
   const cv=document.createElement('canvas'),k=Math.min(1,256/Math.max(im.naturalWidth,im.naturalHeight));
   cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));
   const ctx=cv.getContext('2d',{willReadFrequently:true}),w=cv.width,h=cv.height;
   ctx.drawImage(im,0,0,w,h);const data=ctx.getImageData(0,0,w,h),p=data.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let tail=0,head=0,changed=false;
   const add=i=>{if(seen[i])return;seen[i]=1;const j=i*4,r=p[j],g=p[j+1],b=p[j+2];if(p[j+3]<=8||(Math.min(r,g,b)>=235&&Math.max(r,g,b)-Math.min(r,g,b)<=18))queue[tail++]=i};
   for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
   while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w),j=i*4;if(p[j+3]){p[j+3]=0;changed=true}if(x>0)add(i-1);if(x<w-1)add(i+1);if(y>0)add(i-w);if(y<h-1)add(i+w)}
   if(!changed){resolve(value);return}ctx.putImageData(data,0,0);resolve(cv.toDataURL('image/png'));
  }catch{resolve(value)}};
  im.src=value;
 });
 if(wordTransparentCache.size>=128)wordTransparentCache.delete(wordTransparentCache.keys().next().value);
 wordTransparentCache.set(value,task);return task;
}
return {transparentBackground:wordTransparent};
})();
