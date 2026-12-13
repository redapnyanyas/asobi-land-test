/* Same-origin photo assets only. Average exactly the area each display pixel
   covers when shrinking. Premultiplied alpha avoids a fringe from the RGB
   stored in transparent pixels. No post-scale blur or hard alpha threshold. */
'use strict';
const SauceResample=(()=>{
 const file=/^(?:sauce-flow-[012]-18\.webp\?v=flow14|shell-photo-[012]-[124]\.webp\?v=(?:cold1|milk2))$/;
 const original=new Map(),scaled=new Map();
 function memo(map,key,value,limit){
  if(map.has(key))map.delete(key);map.set(key,value);
  if(map.size>limit)map.delete(map.keys().next().value);
  return value;
 }
 function load(src){
  if(original.has(src))return memo(original,src,original.get(src),4);
  const job=(async()=>{
   const image=new Image();image.src=src;await image.decode();
   const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;
   const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
   return ctx.getImageData(0,0,c.width,c.height);
  })().catch(()=>{original.delete(src);return null});
  return memo(original,src,job,4);
 }
 function coverage(src,dst){
  const ratio=src/dst;
  return Array.from({length:dst},(_,i)=>{
   const x=i*ratio;
   if(ratio<1){
    // Linear interpolation on an axis which is growing, not nearest neighbour.
    const center=Math.max(0,Math.min(src-1,x+ratio/2-.5)),left=Math.floor(center);
    return left===src-1?[left,[1]]:[left,[1-(center-left),center-left]];
   }
   const lo=Math.floor(x),hi=Math.min(src,Math.ceil((i+1)*ratio)),weights=[];
   for(let p=lo;p<hi;p++)weights.push((Math.min(p+1,(i+1)*ratio)-Math.max(p,x))/ratio);
   return [lo,weights];
  });
 }
 function average(source,w,h,output){
  const xs=coverage(source.width,w),ys=coverage(source.height,h);
  const src=source.data,stride=source.width*4;
  for(let y=0;y<h;y++){
   const [sy,yw]=ys[y];
   for(let x=0;x<w;x++){
    const [sx,xw]=xs[x];let a=0,r=0,g=0,b=0;
    for(let iy=0;iy<yw.length;iy++){
     let off=(sy+iy)*stride+sx*4;
     for(let ix=0;ix<xw.length;ix++,off+=4){
      const weight=xw[ix]*yw[iy]*src[off+3];
      a+=weight;r+=src[off]*weight;g+=src[off+1]*weight;b+=src[off+2]*weight;
     }
    }
    const o=(y*w+x)*4;output[o+3]=a;
    if(a){output[o]=r/a;output[o+1]=g/a;output[o+2]=b/a}
   }
  }
 }
 async function data(src,screenW,screenH){
  if(!file.test(src)||!Number.isFinite(screenW)||!Number.isFinite(screenH)||screenW<=0||screenH<=0)return null;
  const source=await load(src);if(!source)return null;
  // Keep the full photo when displaying/exporting close to original resolution.
  const w=Math.min(source.width,Math.max(1,Math.round(screenW)));
  const h=Math.min(source.height,Math.max(1,Math.round(screenH)));
  if(w>=source.width*.94&&h>=source.height*.94)return null;
  const key=src+'/'+w+'/'+h;
  if(scaled.has(key))return memo(scaled,key,scaled.get(key),6);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
  average(source,w,h,image.data);ctx.putImageData(image,0,0);
  return memo(scaled,key,c.toDataURL('image/png'),6);
 }
 const stage=document.getElementById('preview'),layer=document.getElementById('sauce');
 let frame=0,job=0;
 function draw(){
  frame=0;
  const token=++job,node=layer.querySelector('[data-sauce-original]');
  if(!node)return;
  const m=node.getScreenCTM();if(!m)return;
  const dpr=window.devicePixelRatio||1,src=node.dataset.sauceOriginal;
  const w=Number(node.getAttribute('width'))*Math.hypot(m.a,m.b)*dpr;
  const h=Number(node.getAttribute('height'))*Math.hypot(m.c,m.d)*dpr;
  data(src,w,h).then(url=>{
   if(token!==job||!node.isConnected)return;
   const href=url||src;
   if(node.getAttribute('href')!==href)node.setAttribute('href',href);
  }).catch(()=>{});
 }
 function queue(){if(!frame)frame=requestAnimationFrame(draw)}
 new MutationObserver(queue).observe(layer,{childList:true});
 if(typeof ResizeObserver==='function')new ResizeObserver(queue).observe(stage);
 window.addEventListener('resize',queue,{passive:true});
 return {data,average};
})();
