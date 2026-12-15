/* Paint-by-reveal must use the same coordinates in the dry and painted states.
   Derive the dry-paper outlines from the exact pixels that are revealed underneath. */
function drawScratchOutline(source){
 const s=Math.min(420,source.width),t=Math.round(s*source.height/source.width);
 const img=document.createElement('canvas');
 img.width=s;img.height=t;
 const ctx=img.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(source,0,0,s,t);
 const pixels=ctx.getImageData(0,0,s,t), input=pixels.data;
 const red=new Float32Array(s*t),green=new Float32Array(s*t),blue=new Float32Array(s*t);
 // A small low-pass suppresses shaded texture without moving an edge.
 for(let y=1;y<t-1;y++)for(let x=1;x<s-1;x++){
  const i=y*s+x,k=i*4;
  for(let n=0;n<3;n++){
   const a=k+n;
   const value=(input[a]*4+(input[a-4]+input[a+4]+input[a-4*s]+input[a+4*s])*2+
    input[a-4*s-4]+input[a-4*s+4]+input[a+4*s-4]+input[a+4*s+4])/16;
   (n===0?red:n===1?green:blue)[i]=value;
  }
 }
 const edges=new Float32Array(s*t), swell=new Float32Array(s*t), closed=new Float32Array(s*t);
 for(let y=0;y<t;y++)for(let x=0;x<s;x++){
  const i=y*s+x;
  let ink=0;
  if(x>1&&x<s-2&&y>1&&y<t-2){
   let gx=0,gy=0;
   for(const q of [red,green,blue]){
    const u=q[i+1]-q[i-1],v=q[i+s]-q[i-s];
    gx+=u*u;gy+=v*v;
   }
   const strength=Math.sqrt((gx+gy)/3);
   const a=Math.max(0,Math.min(1,(strength-19)/37));
   ink=a*a*(3-2*a);
  }
  edges[i]=ink;
 }
 // Close the narrow gap between the two edges of an existing ink stroke.
 for(let y=1;y<t-1;y++)for(let x=1;x<s-1;x++){
  const i=y*s+x;
  swell[i]=Math.max(edges[i],edges[i-1],edges[i+1],edges[i-s],edges[i+s],
   edges[i-s-1],edges[i-s+1],edges[i+s-1],edges[i+s+1]);
 }
 for(let y=2;y<t-2;y++)for(let x=2;x<s-2;x++){
  const i=y*s+x;
  closed[i]=Math.min(swell[i],swell[i-1],swell[i+1],swell[i-s],swell[i+s],
   swell[i-s-1],swell[i-s+1],swell[i+s-1],swell[i+s+1]);
 }
 // Give real contours a heavier pen weight without bringing the source shading back.
 const out=ctx.createImageData(s,t),d=out.data;
 for(let y=0;y<t;y++)for(let x=0;x<s;x++){
  const i=y*s+x,j=i*4;
  let ink=0;
  if(x>0&&x<s-1&&y>0&&y<t-1){
   ink=Math.max(closed[i],.68*Math.max(closed[i-1],closed[i+1],closed[i-s],closed[i+s]),
    .40*Math.max(closed[i-s-1],closed[i-s+1],closed[i+s-1],closed[i+s+1]));
  }
  d[j]=d[j+1]=d[j+2]=255-229*ink;d[j+3]=255;
 }
 ctx.putImageData(out,0,0);
 return img;
}
