'use strict';
const coneNames=['ワッフル','チョコワッフル','カラフル','フラワー','ビッグ','ワッフルカップ'];
const shapes=['まるまる','ぐるぐる','クレミアふう'];
const flavors=['バニラ','いちご','ラズベリー','抹茶','チョコ','ラムネ','みかん','ラベンダー','レモン','キャラメル'];
const flavorColor=['#fff0d2','#f5a0bc','#d92748','#77a057','#865237','#85d8f2','#f7a13d','#bba3dd','#f4e34f','#f4c545'];
const coneBase=[{x:43,y:196,w:164,h:193},{x:43,y:196,w:164,h:193},{x:43,y:196,w:164,h:193},{x:43,y:196,w:164,h:193},{x:37,y:191,w:176,h:200},{x:34,y:174,w:182,h:171}];
const iceBase=[{x:41,y:44,w:168,h:224},{x:41,y:39,w:168,h:224},{x:41,y:30,w:168,h:224}];
const files=['soft-round.png','soft-classic.png','soft-fine.png'];

/* Create a real textured continuation from the lower opaque pixels of each
   original swirl. Generated once per shape; never changes PNG files. */
const extendedCreamSources={};
const extendedCreamFactor={};
function prepareCreamExtensions(onReady){
 files.forEach((file,shape)=>{
  const im=new Image();
  im.onload=()=>{
   try{
    const w=im.naturalWidth,h=im.naturalHeight;
    const src=document.createElement('canvas');src.width=w;src.height=h;
    const sc=src.getContext('2d',{willReadFrequently:true});sc.drawImage(im,0,0);
    const pixels=sc.getImageData(0,0,w,h).data;
    let minX=w,maxX=0,maxY=0;
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
      if(pixels[(y*w+x)*4+3]>180){minX=Math.min(minX,x);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
    }
    if(maxX<=minX)return;
    const extra=Math.round(h*.22);
    const out=document.createElement('canvas');out.width=w;out.height=h+extra;
    const ctx=out.getContext('2d',{willReadFrequently:true});
    const width=maxX-minX,center=(minX+maxX)/2;
    // Follow the actual visible bottom of the photographed swirl.
    const edgeXs=[];
    for(let x=minX;x<=maxX;x++){
      let last=-1;
      for(let y=maxY;y>=Math.max(0,maxY-Math.round(h*.23));y--){
       if(pixels[(y*w+x)*4+3]>140){last=y;break;}
      }
      edgeXs[x]=last;
    }
    const img=ctx.createImageData(w,h+extra),dst=img.data;
    const depth=Math.round(h*.14);
    for(let x=minX;x<=maxX;x++){
      let bottom=edgeXs[x];if(bottom<maxY-depth)continue;
      const distance=Math.abs(x-center)/(width/2);
      if(distance>.75)continue;
      const fullDepth=Math.round(extra*(.98-.55*Math.pow(distance/.75,2)));
      for(let t=-Math.round(h*.012);t<fullDepth;t++){
       const y=bottom+t;if(y<0||y>=h+extra)continue;
       // Maintain original photographic folds by carrying neighboring
       // lower rows down, with gently varying source sampling.
       const sampleY=Math.max(0,Math.min(h-1,bottom-Math.round(h*(.016+.012*Math.sin(t/Math.max(1,h)*34+x/Math.max(1,w)*10)))));
       let sampleX=x+Math.round(Math.sin(t*.045+x*.017)*w*.003);
       sampleX=Math.max(0,Math.min(w-1,sampleX));
       let index=(sampleY*w+sampleX)*4;
       if(pixels[index+3]<50){
        index=(Math.max(0,bottom-Math.round(h*.03))*w+x)*4;
       }
       if(pixels[index+3]<20)continue;
       const z=(y*w+x)*4;dst[z]=pixels[index];dst[z+1]=pixels[index+1];dst[z+2]=pixels[index+2];
       const edgeFade=Math.min(1,(.75-distance)*18);
       dst[z+3]=Math.round(255*Math.min(1,Math.max(0,edgeFade)));
      }
    }
    ctx.putImageData(img,0,0);ctx.drawImage(im,0,0);
    extendedCreamSources[shape]=out.toDataURL('image/png');
    extendedCreamFactor[shape]=(h+extra)/h;
    onReady();
   }catch(error){console.warn('cream texture continuation unavailable',error);}
  };
  im.src=file;
 });
}
function creamSource(shape){return extendedCreamSources[shape]||files[shape];}
function creamImageGeometry(p,shape){
 return {x:p.x,y:p.y,w:p.w,h:p.h*(extendedCreamFactor[shape]||1)};
}

const storeKey='asobiland-softcream-adjust-v9';
const approvedPresets={"commonCone":{"cw":120,"ch":120,"cx":0,"cy":0,"iw":80,"ih":80,"ix":0,"iy":21},"commonColor":{"blend":"auto","tint":null,"opacity":100,"saturation":100,"contrast":100,"brightness":100},"coneOverrides":{"ビッグ":{"cw":126,"ch":133,"cx":0,"cy":-15,"iw":80,"ih":80,"ix":0,"iy":0},"ワッフルカップ":{"cw":88,"ch":112,"cx":0,"cy":0,"iw":80,"ih":80,"ix":0,"iy":31}},"flavorOverrides":{"いちご":{"blend":"multiply","tint":"#ff83b0","opacity":72,"saturation":100,"contrast":100,"brightness":100},"ラズベリー":{"blend":"auto","tint":"#f98db5","opacity":80,"saturation":90,"contrast":200,"brightness":80},"抹茶":{"blend":"auto","tint":"#8f9e61","opacity":90,"saturation":90,"contrast":200,"brightness":100},"チョコ":{"blend":"multiply","tint":"#673519","opacity":90,"saturation":100,"contrast":110,"brightness":100},"ラムネ":{"blend":"multiply","tint":"#64ccff","opacity":70,"saturation":100,"contrast":100,"brightness":100},"みかん":{"blend":"multiply","tint":"#ff9a38","opacity":80,"saturation":100,"contrast":100,"brightness":105},"ラベンダー":{"blend":"multiply","tint":"#bb91f8","opacity":66,"saturation":100,"contrast":100,"brightness":100},"レモン":{"blend":"multiply","tint":"#ffe04a","opacity":76,"saturation":100,"contrast":100,"brightness":104},"キャラメル":{"blend":"multiply","tint":"#c88c4e","opacity":78,"saturation":100,"contrast":100,"brightness":106}}};
const defaults=()=>({
 commonCone:{...approvedPresets.commonCone},
 commonColor:{...approvedPresets.commonColor},
 backCropPercent:{0:100},
 coneOverrides:Object.fromEntries(Object.entries(approvedPresets.coneOverrides).map(([name,v])=>[coneNames.indexOf(name),{...v}])),
 colorOverrides:Object.fromEntries(Object.entries(approvedPresets.flavorOverrides).map(([name,v])=>[flavors.indexOf(name),{...v}])),
 toppings:{
  sauce:{kind:'none',style:'shell',x:0,y:0,w:100,h:100,opacity:100,shadeOpacity:18,shadeBlur:1.5,shadeBlend:'soft-light',shadeSource:'gray'},
  sprinkle:{style:'original',x:1,y:-1,w:120,h:130,opacity:100,double:false,secondX:24,secondY:-42,edge:true}
 }
});
let data=defaults();
// Rebuild saved controls from typed values before using them in SVG.
function readControls(base,source){
 const result={...base};
 for(const key of Object.keys(base)){
  const v=source?.[key];
  if(key==='tint'){
   if(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))result[key]=v;
  }else if(typeof base[key]==='number'){
   if(Number.isFinite(v)&&Math.abs(v)<=1000)result[key]=v;
  }else if(typeof base[key]==='boolean'){
   if(typeof v==='boolean')result[key]=v;
  }else if(typeof v==='string'&&Array.from(document.querySelectorAll('option')).some(o=>o.value===v))result[key]=v;
 }
 return result;
}
try{
 const saved=JSON.parse(localStorage.getItem(storeKey));
 if(saved?.commonCone&&saved.commonColor&&saved.toppings){
  for(const key of ['commonCone','commonColor'])data[key]=readControls(data[key],saved[key]);
  for(const key of ['sauce','sprinkle'])data.toppings[key]=readControls(data.toppings[key],saved.toppings[key]);
  for(const [key,base,n] of [['coneOverrides',data.commonCone,coneNames.length],['colorOverrides',data.commonColor,flavors.length]]){
   if(!saved[key])continue;
   data[key]={};
   for(let i=0;i<n;i++)if(saved[key][i])data[key][i]=readControls(base,saved[key][i]);
  }
  for(let i=0;i<coneNames.length;i++){
   const v=saved.backCropPercent?.[i];
   if(Number.isFinite(v)&&v>=20&&v<=100)data.backCropPercent[i]=v;
  }
 }
}catch{}
function coneSettings(){return data.coneOverrides[chosen.cone]||data.commonCone;}
function cropPercent(){return Math.max(20,Math.min(100,Number(data.backCropPercent[chosen.cone]??100)));}
function syncCrop(){ $('backCrop').value=cropPercent();$('backCropLabel').textContent=cropPercent()+'%';$('cropStatus').textContent=cropPercent()===100?'100%なら切り抜きなし':'赤線より下を切り抜く設定：'+cropPercent()+'%';}
function colorSettings(){return data.colorOverrides[chosen.flavor]||data.commonColor;}
function selectedTint(){return colorSettings().tint||flavorColor[chosen.flavor];}
const $=id=>document.getElementById(id);
$('backCrop').addEventListener('input',()=>{data.backCropPercent[chosen.cone]=Number($('backCrop').value);syncCrop();render();});
$('downloadCroppedBack').addEventListener('click',async()=>{const index=chosen.cone,percent=cropPercent();const name=(index===5?'cone-waffle-cup-raster':'cone-raster-'+index)+'-back.png';const im=new Image();im.onload=()=>{const height=Math.max(1,Math.round(im.naturalHeight*percent/100));const canvas=document.createElement('canvas');canvas.width=im.naturalWidth;canvas.height=height;canvas.getContext('2d').drawImage(im,0,0,im.naturalWidth,height,0,0,im.naturalWidth,height);canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name.replace('.png','-cropped.png');a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);$('cropStatus').textContent='切り抜き済みPNGを書き出しました。画面表示用の高さ補正は設定データに含まれます。';},'image/png');};im.onerror=()=>{$('cropStatus').textContent='元の背面画像を読み込めませんでした。';};im.src=name;});
let chosen={cone:0,shape:1,flavor:new URLSearchParams(location.search).get('flavor')==='caramel'?9:0};
if(chosen.flavor===9&&!data.colorOverrides[9])data.colorOverrides[9]={...data.commonColor,tint:flavorColor[9],blend:'multiply'};
for(const [id,items] of [['cone',coneNames],['shape',shapes],['flavor',flavors]]){$(id).innerHTML=items.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('');}
$('shape').value='1';$('flavor').value=String(chosen.flavor);
const coneDefs=[
 ['cw','コーン横幅',65,190,1,'%'],['ch','コーン高さ',70,160,1,'%'],
 ['cx','コーン左右位置',-65,65,1,''],['cy','コーン上下位置',-90,90,1,'']
];
const iceDefs=[
 ['iw','アイス横幅',65,165,1,'%'],['ih','アイス高さ',65,165,1,'%'],
 ['ix','アイス左右位置',-80,80,1,''],['iy','アイス上下位置',-100,110,1,'']
];
const colorDefs=[
 ['opacity','色の濃さ',0,100,1,'%'],['saturation','彩度',0,180,1,'%'],
 ['contrast','コントラスト',50,220,1,'%'],['brightness','明るさ',60,160,1,'%']
];
function controls(where,defs,type){
 $(where).innerHTML=defs.map(([key,label,min,max,step,unit])=>'<div class="slide"><label for="'+key+'">'+label+' <output id="o_'+key+'"></output></label><input id="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></div>').join('');
 for(const [key,,,,,unit] of defs){
  $(key).addEventListener('input',()=>{
   const obj=type==='cone'?coneSettings():colorSettings();
   obj[key]=Number($(key).value);$('o_'+key).textContent=obj[key]+unit;render();
  });
 }
}
controls('coneSliders',coneDefs,'cone');controls('iceSliders',iceDefs,'cone');controls('colorSliders',colorDefs,'color');
const toppingDefs=[
 ['x','左右位置',-120,120,1,''],['y','上下位置',-120,120,1,''],
 ['w','横幅',40,200,1,'%'],['h','高さ',40,200,1,'%'],['opacity','不透明度',0,100,1,'%']
];
function toppingControls(group){
 const root=group==='sauce'?'sauceSliders':'sprinkleSliders';
 const extra=group==='sprinkle'?[['secondX','2枚目の左右ずらし',-60,60,1,''],['secondY','2枚目の上下ずらし',-60,60,1,'']]:[];
 const defs=toppingDefs.concat(extra);
 $(root).innerHTML=defs.map(([key,label,min,max,step,unit])=>{
  const id=group+'_'+key;
  return '<div class="slide"><label for="'+id+'">'+label+' <output id="o_'+id+'"></output></label><input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></div>';
 }).join('');
 for(const [key,,,,,unit] of defs){
  const id=group+'_'+key;
  $(id).addEventListener('input',()=>{
   data.toppings[group][key]=Number($(id).value);
   $('o_'+id).textContent=data.toppings[group][key]+unit;render();
  });
 }
}
toppingControls('sauce');toppingControls('sprinkle');
const shadeDefs=[
 ['shadeOpacity','陰影の濃さ',0,100,1,'%'],
 ['shadeBlur','ぼかし',0,6,.5,'px']
];
$('shadeSliders').innerHTML=shadeDefs.map(([key,label,min,max,step])=>'<div class="slide"><label for="'+key+'">'+label+' <output id="o_'+key+'"></output></label><input id="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"></div>').join('');
for(const [key] of shadeDefs){
 $(key).addEventListener('input',()=>{data.toppings.sauce[key]=Number($(key).value);$('o_'+key).textContent=$(key).value+(key==='shadeBlur'?'px':'%');render();});
}
for(const [id,key] of [['sauceShadeBlend','shadeBlend'],['sauceShadeSource','shadeSource']]){
 $(id).addEventListener('change',()=>{data.toppings.sauce[key]=$(id).value;render();});
}

function syncToppings(){
 for(const group of ['sauce','sprinkle']){
  const obj=data.toppings[group],defs=toppingDefs.concat(group==='sprinkle'?[['secondX','',0,0,1,''],['secondY','',0,0,1,'']]:[]);
  for(const [key,,,,,unit] of defs){const id=group+'_'+key;$(id).value=obj[key];$('o_'+id).textContent=obj[key]+unit;}
 }
 for(const [key] of shadeDefs){$(key).value=data.toppings.sauce[key];$('o_'+key).textContent=$(key).value+(key==='shadeBlur'?'px':'%');}
 $('sauceShadeBlend').value=data.toppings.sauce.shadeBlend;
 $('sauceShadeSource').value=data.toppings.sauce.shadeSource;
 $('sauceKind').value=data.toppings.sauce.kind;
 $('sauceStyle').value=data.toppings.sauce.style;
 $('sauceShadePanel').style.display=data.toppings.sauce.style==='long-neutral'?'none':'block';
 syncCrop();
 $('sprinkleStyle').value=data.toppings.sprinkle.style;
 $('sprinkleDouble').checked=data.toppings.sprinkle.double;
 $('edgeSprinkleEnabled').checked=data.toppings.sprinkle.edge!==false;
}
for(const [id,group,key] of [['sauceKind','sauce','kind'],['sauceStyle','sauce','style'],['sprinkleStyle','sprinkle','style']]){
 $(id).addEventListener('change',()=>{data.toppings[group][key]=$(id).value;if(group==='sauce'&&key==='style')$('sauceShadePanel').style.display=$(id).value==='long-neutral'?'none':'block';render();});
}
$('sprinkleDouble').addEventListener('change',()=>{data.toppings.sprinkle.double=$('sprinkleDouble').checked;render();});
$('edgeSprinkleEnabled').addEventListener('change',()=>{data.toppings.sprinkle.edge=$('edgeSprinkleEnabled').checked;render();});
function sync(){
 const c=coneSettings(),f=colorSettings();
 for(const [key,,,,,unit] of [...coneDefs,...iceDefs,...colorDefs]){
  const v=(key in c?c:f)[key];$(key).value=v;$('o_'+key).textContent=v+unit;
 }
 $('blend').value=f.blend;$('tint').value=selectedTint();
 $('coneIndividual').checked=Object.hasOwn(data.coneOverrides,chosen.cone);
 $('colorIndividual').checked=Object.hasOwn(data.colorOverrides,chosen.flavor);
 $('tint').disabled=!$('colorIndividual').checked;
 $('coneMode').textContent=$('coneIndividual').checked?'「'+coneNames[chosen.cone]+'」の個別設定を編集中':'共通設定を編集中（全コーンに適用）';
 $('colorMode').textContent=$('colorIndividual').checked?'「'+flavors[chosen.flavor]+'」の個別設定を編集中':'共通設定を編集中（全味に適用）／色相は味ごと';
}
for(const k of ['cone','shape','flavor'])$(k).addEventListener('change',()=>{chosen[k]=Number($(k).value);sync();syncCrop();render();});
$('coneIndividual').addEventListener('change',()=>{
 if($('coneIndividual').checked)data.coneOverrides[chosen.cone]={...data.commonCone};
 else delete data.coneOverrides[chosen.cone];
 sync();render();
});
$('colorIndividual').addEventListener('change',()=>{
 if($('colorIndividual').checked)data.colorOverrides[chosen.flavor]={...data.commonColor,tint:flavorColor[chosen.flavor]};
 else delete data.colorOverrides[chosen.flavor];
 sync();render();
});
$('blend').addEventListener('change',()=>{colorSettings().blend=$('blend').value;render();});
$('tint').addEventListener('input',()=>{
 if(!data.colorOverrides[chosen.flavor])return;
 colorSettings().tint=$('tint').value;render();
});
$('bg').addEventListener('change',()=>{
 const colors={cream:'linear-gradient(#fffbed,#f7dfb3)',white:'#fff',dark:'#4a454f'};
 document.querySelector('.stage').style.background=colors[$('bg').value];
});
function esc(x){return String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function imageTag(name,p){return '<image href="'+esc(name)+'" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" preserveAspectRatio="none"/>';}
function cp(){
 const p=coneBase[chosen.cone],v=coneSettings();
 const w=p.w*v.cw/100,h=p.h*v.ch/100;
 return {x:p.x+(p.w-w)/2+v.cx,y:p.y+(p.h-h)/2+v.cy,w,h};
}
function ip(){
 const p=iceBase[chosen.shape],v=coneSettings();
 const iw=chosen.cone===5?p.w-8:p.w,ih=chosen.cone===5?p.h-12:p.h;
 const bx=chosen.cone===5?p.x+4:p.x;
 const w=iw*v.iw/100,h=ih*v.ih/100;
 return {x:bx+(iw-w)/2+v.ix,y:p.y+(p.h-ih)/2+v.iy+(chosen.cone===5?45:0),w,h};
}
function coneName(){
 return chosen.cone===5?'cone-waffle-cup-raster.png':'cone-raster-'+chosen.cone+'.png';
}
const ready=new Map();
async function checkLayers(i){
 if(ready.has(i))return;
 const base=i===5?'cone-waffle-cup-raster':'cone-raster-'+i;
 const test=path=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src=path;});
 const ok=await Promise.all([test(base+'-front.png'),test(base+'-back.png')]);
 ready.set(i,ok.every(Boolean));render();
}
// Toppings are clipped by the actual alpha of the extended ice, and remain
// below the foreground cone. The original PNG option uses the game assets.

// A small, deterministic accent layer: the existing sprinkle PNG remains
// clipped as before. Only these boundary-crossing individual grains are free.
// Locate opaque edges from the original scoop alpha once per shape.
const sprinkleEdgePoints={};
function prepareSprinkleEdges(files,onReady){
 files.forEach((file,shape)=>{
  const im=new Image();
  im.onload=()=>{
   try{
    const w=im.naturalWidth,h=im.naturalHeight;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const cx=canvas.getContext('2d',{willReadFrequently:true});
    cx.drawImage(im,0,0);
    const rgba=cx.getImageData(0,0,w,h).data;
    const alpha=(x,y)=>rgba[(y*w+x)*4+3];
    const pts=[];
    // Test: 32 edge grains (twice the previous 16), concentrated higher
    // on the swirl. Two opposing edge samples per height band.
    // Preserve the existing flat colors until the material finish is approved.
    for(let i=0;i<32;i++){
     const side=i%2===0?-1:1;
     const band=Math.floor(i/2);
     const y=Math.round(h*(.12+.56*Math.pow(band/15,1.65)+(i%2)*.008));
     if(y<0||y>=h)continue;
     let boundary=-1;
     if(side<0){
      for(let x=0;x<w;x++){if(alpha(x,y)>=170){boundary=x;break;}}
     }else{
      for(let x=w-1;x>=0;x--){if(alpha(x,y)>=170){boundary=x;break;}}
     }
     if(boundary<0)continue;
     // Move just inside the actual silhouette, keeping the grain center
     // on cream but allowing a visible part to protrude outside.
     let x=boundary-side*(2+(i%3));
     x=Math.max(0,Math.min(w-1,x));
     if(alpha(x,y)<120)x=boundary;
     pts.push({x:x/w,y:y/h,angle:(i*67+23)%150-75,
       width:5.5+(i%4)*.8,color:i%7});
    }
    sprinkleEdgePoints[shape]=pts;
    onReady();
   }catch(e){console.warn('Sprinkle edge calculation skipped',e);}
  };
  im.onerror=()=>{};
  im.src=file;
 });
}
const sprinkleEdgePalette=['#ed556d','#ee91b0','#f39c41','#f2d554','#68b869','#fff3dd','#895337'];
function colorVariant(hex,factor){
 const a=hex.replace('#','');
 const values=[0,2,4].map(i=>parseInt(a.slice(i,i+2),16));
 const v=values.map(n=>Math.max(0,Math.min(255,Math.round(factor>0?n+(255-n)*factor:n*(1+factor)))));
 return '#'+v.map(n=>n.toString(16).padStart(2,'0')).join('');
}

function edgeSprinklesSvg(shape,p){
 const pts=sprinkleEdgePoints[shape]||[];
 // Unlike the underlying sprinkle PNG, this layer has no silhouette mask.
 return pts.map((q,i)=>{
  const x=p.x+q.x*p.w,y=p.y+q.y*p.h;
  const width=q.width,thick=2.7+(i%3)*.35;
  const c=sprinkleEdgePalette[q.color],light=colorVariant(c,.46),dark=colorVariant(c,-.36);
  // Each grain is a miniature rounded cylinder with gloss, side shadow and
  // a tiny cast shadow. No blur filters are needed.
  const x0=(-width/2).toFixed(2),y0=(-thick/2).toFixed(2);
  return '<g transform="translate('+x.toFixed(2)+' '+y.toFixed(2)+') rotate('+q.angle+')">'+
   '<rect x="'+(Number(x0)+.4)+'" y="'+(Number(y0)+1.05)+'" width="'+width+'" height="'+thick+'" rx="'+(thick/2)+'" fill="#654332" opacity=".25"/>'+
   '<rect x="'+x0+'" y="'+y0+'" width="'+width+'" height="'+thick+'" rx="'+(thick/2)+'" fill="'+dark+'"/>'+
   '<rect x="'+x0+'" y="'+y0+'" width="'+width+'" height="'+(thick*.78)+'" rx="'+(thick*.39)+'" fill="'+c+'"/>'+
   '<path d="M'+(-width/2+1.2)+' '+(-thick/2+.78)+' h'+(width-2.4)+'" stroke="'+light+'" opacity=".88" stroke-width=".8" stroke-linecap="round"/>'+
   '<path d="M'+(-width/2+1.7)+' '+(-thick/2+.44)+' h'+(width*.36)+'" stroke="#fff" opacity=".54" stroke-width=".5" stroke-linecap="round"/></g>';
 }).join('');
}


const sauceFiles={chocolate:'sauce-chocolate.png',strawberry:'sauce-strawberry.png',white:'sauce-white.png',pink:'sauce-white.png'};
const sauceColors={chocolate:['#512717','#a56b42'],strawberry:['#b91c4c','#f25b80'],white:['#e9dfc7','#fffaf2'],pink:['#d86d92','#ffb2c7']};
function svgSauce(kind,style){
 const colors=sauceColors[kind]||sauceColors.chocolate;
 if(style==='flow'){
  // Non-pointed, rectangular source field with soft irregular drips.
  return '<defs><linearGradient id="flowSauceGradient" x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="'+colors[1]+'"/><stop offset=".48" stop-color="'+colors[0]+'"/><stop offset="1" stop-color="'+colors[0]+'"/></linearGradient></defs>'+
  '<path d="M0 0 H250 V60 Q232 57 224 73 L220 115 Q216 132 210 113 L205 73 Q188 65 172 78 L168 149 Q161 174 155 149 L149 79 Q134 74 121 82 L117 135 Q109 155 103 133 L99 82 Q85 73 70 78 L65 160 Q57 183 50 159 L46 76 Q30 69 16 79 L12 119 Q7 135 3 117 L0 105 Z" fill="url(#flowSauceGradient)"/>'+
  '<g fill="none" stroke="'+colors[1]+'" opacity=".55" stroke-width="4" stroke-linecap="round"><path d="M20 12 Q35 30 28 62"/><path d="M115 8 Q135 33 124 63"/><path d="M199 8 Q218 35 202 61"/></g>';
 }
 if(style==='pen'){
  const lines=[
   'M30 70 C61 35 91 54 121 30 S184 36 210 14',
   'M18 104 C56 77 87 87 119 65 S175 72 223 42',
   'M31 135 C70 107 101 112 134 93 S175 105 210 74',
   'M49 160 C75 138 118 140 151 123 S177 133 201 115',
   'M69 185 C99 160 127 171 171 147'
  ];
  return '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+lines.map((d,i)=>
   '<path d="'+d+'" stroke="'+colors[0]+'" stroke-width="'+(i%2===0?7:5)+'"/><path d="'+d+'" stroke="'+colors[1]+'" stroke-width="1.8" opacity=".72" transform="translate(0 -1.5)"/>'
  ).join('')+'</g>';
 }
 const paths=[
 'M25 69 Q39 24 75 39 Q86 25 107 37 Q126 17 149 39 Q170 23 192 46 Q214 52 223 79 L210 94 Q205 113 201 139 Q194 151 187 138 L182 92 Q174 89 165 98 L160 154 Q154 172 147 156 L139 100 Q125 106 110 104 L103 159 Q96 179 89 160 L82 103 Q69 103 62 97 L57 131 Q49 143 45 131 L42 90 Q32 92 25 69Z',
 'M58 56 Q72 44 83 54 Q100 42 112 54 Q127 39 146 56 Q164 48 177 57 L172 85 Q154 72 144 83 Q124 71 108 83 Q91 75 74 87Z'
 ];
 return '<g><path d="'+paths[0]+'" fill="'+colors[0]+'" stroke="'+colors[0]+'" stroke-width="2"/><path d="'+paths[1]+'" fill="'+colors[1]+'" opacity=".65"/></g>';
}
const sprinklePalette=['#ef5162','#f386ac','#f4a23d','#f7d64f','#6ab765','#fff3dc','#845130'];
function sprinklesVector(style){
 const count=style==='dense'?174:88;
 let seed=style==='dense'?5291:9104;
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 let out='';
 for(let i=0;i<count;i++){
  const y=16+Math.pow(random(),1.45)*208;
  const x=26+random()*198;
  const len=style==='fine'?4+random()*5:5+random()*7;
  const thick=style==='fine'?1.7+random()*1.5:2.6+random()*2;
  const rot=Math.round(random()*165-82);
  const color=sprinklePalette[Math.floor(random()*sprinklePalette.length)];
  out+='<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+len.toFixed(1)+'" height="'+thick.toFixed(1)+'" rx="'+(thick/2).toFixed(1)+'" fill="'+color+'" transform="rotate('+rot+' '+x.toFixed(1)+' '+y.toFixed(1)+')"/>';
 }
 return out;
}
const sprinkleVectorCache={fine:sprinklesVector('fine'),dense:sprinklesVector('dense')};
function adjustedToppingBounds(p,settings,isSprinkle){
 const w=p.w*(isSprinkle?1.12:.93)*(settings.w/100);
 const h=p.h*(isSprinkle?1.22:.70)*(settings.h/100);
 return {x:p.x+(p.w-w)/2+settings.x,y:p.y+(isSprinkle?-8:33)+settings.y,w,h};
}
function drawToppings(p,ext,iceArt){
 const mask='<defs><mask id="iceToppingMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" style="mask-type:alpha">'+iceArt+'</mask></defs>';
 function drawSauce(){
  const t=data.toppings.sauce;
  if(t.kind==='none')return '';
  const r=adjustedToppingBounds(p,t,false);
  const master=imageTag('sauce-shell-neutral.svg',r);
   const shellMask='<defs><mask id="neutralShellMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" style="mask-type:alpha">'+master+'</mask></defs>';
   const graphic=t.style==='long-neutral' && t.kind!=='strawberry'?
    (()=>{
      const longBounds={x:r.x-p.w*.12,y:r.y-p.h*.13,w:r.w+p.w*.24,h:r.h+p.h*.18};
      const rgb=(sauceColors[t.kind]||sauceColors.chocolate)[0].match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255);
      // Tint via grayscale luminance, keeping only shading produced by the sauce itself.
      const rows=rgb.map(c=>[.55*c,0,0,0,.45*c].join(' ')).join(' ')+' 0 0 0 1 0';
      const id='longSauceTintFilter';
      return '<defs><filter id="'+id+'" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="'+rows+'"/></filter></defs>'+
      '<g filter="url(#'+id+')">'+imageTag('sauce-drip-neutral-long.png',longBounds)+'</g>';
    })():
    t.style==='shell'&&t.kind!=='strawberry'?
    (shellMask+master+'<g mask="url(#neutralShellMask)" style="mix-blend-mode:multiply"><rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" fill="'+sauceColors[t.kind][0]+'" opacity=".97"/></g>'):
    (t.style==='original'||t.style==='shell'||t.style==='long-neutral')&&t.kind!=='pink'?imageTag(sauceFiles[t.kind],{...r}):
    '<svg x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" viewBox="0 0 250 230" preserveAspectRatio="none">'+svgSauce(t.kind,t.style)+'</svg>';
   // Reuse the original cream texture as an optional low-opacity shading layer.
  // Clip that shading to both the sauce alpha and the scoop silhouette.
  const shadeOpacity=t.style==='long-neutral'?0:Math.max(0,Math.min(100,t.shadeOpacity||0))/100;
  let shading='';
  if(shadeOpacity>0){
    const shadeMask='<mask id="sauceShadeMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" style="mask-type:alpha">'+graphic+'</mask>';
    const blur=Math.max(0,Math.min(6,Number(t.shadeBlur)||0));
    const grayscale=t.shadeSource==='original'?'':'<feColorMatrix type="saturate" values="0"/>';
    const filter='<filter id="sauceShadeFilter" filterUnits="userSpaceOnUse" x="'+(p.x-14)+'" y="'+(p.y-14)+'" width="'+(p.w+28)+'" height="'+(ext.h+28)+'" color-interpolation-filters="sRGB">'+grayscale+(blur?'<feGaussianBlur stdDeviation="'+blur+'"/>':'')+'</filter>';
    const mode=['multiply','soft-light','overlay','normal'].includes(t.shadeBlend)?t.shadeBlend:'soft-light';
    shading='<defs>'+shadeMask+filter+'</defs><g mask="url(#sauceShadeMask)" style="mix-blend-mode:'+mode+'" opacity="'+shadeOpacity+'"><g filter="url(#sauceShadeFilter)">'+iceArt+'</g></g>';
  }
  return '<g mask="url(#iceToppingMask)"><g opacity="'+t.opacity/100+'">'+graphic+'</g>'+shading+'</g>';
 }
 function drawSprinkles(){
  const t=data.toppings.sprinkle;
  if(t.style==='none')return '';
  const r=adjustedToppingBounds(p,t,true);
  const one=(dx,dy)=>t.style==='original'?
    imageTag('sprinkles-rainbow.png',{x:r.x+dx,y:r.y+dy,w:r.w,h:r.h}):
    '<svg x="'+(r.x+dx)+'" y="'+(r.y+dy)+'" width="'+r.w+'" height="'+r.h+'" viewBox="0 0 250 230" preserveAspectRatio="none">'+sprinkleVectorCache[t.style]+'</svg>';
  return '<g mask="url(#iceToppingMask)" opacity="'+t.opacity/100+'">'+one(0,0)+(t.double?one(t.secondX,t.secondY):'')+'</g>';
 }
 $('toppingSauce').innerHTML=mask+drawSauce();
 $('toppingSprinkles').innerHTML=mask+drawSprinkles();
 $('edgeSprinkles').innerHTML=data.toppings.sprinkle.style!=='none'&&data.toppings.sprinkle.edge!==false?'<g opacity="'+data.toppings.sprinkle.opacity/100+'">'+edgeSprinklesSvg(chosen.shape,p)+'</g>':'';
}
function render(){
 const c=cp(),p=ip(),fl=colorSettings(),name=coneName(),base=name.replace(/\.png$/,'');
 const layers=ready.get(chosen.cone);
 $('back').innerHTML=imageTag(layers?base+'-back.png':name,c);
 const cropRatio=cropPercent()/100,cutY=c.y+c.h*cropRatio;
 if(layers&&cropRatio<1)$('back').innerHTML='<defs><clipPath id="backCropPreview"><rect x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+(c.h*cropRatio)+'"/></clipPath></defs><g clip-path="url(#backCropPreview)">'+imageTag(base+'-back.png',c)+'</g>';
 $('cropGuide').innerHTML=cropRatio>=1?'':'<path d="M'+c.x+' '+cutY+' H'+(c.x+c.w)+'" stroke="#df443a" stroke-width="2" stroke-dasharray="5 4"/><text x="'+c.x+'" y="'+(cutY-5)+'" fill="#b73532" font-size="10">ここより下をカット</text>';
 $('front').innerHTML=layers?imageTag(base+'-front.png',c):'';
 const ext=creamImageGeometry(p,chosen.shape);
 const art=imageTag(creamSource(chosen.shape),ext);
 {
  // This is the same image-alpha-mask + mix-blend-mode approach as the game.
  const maskId='iceTintMask';
  const contrast=fl.contrast/100, brightness=fl.brightness/100, slope=contrast*brightness, intercept=.5*(1-contrast)*brightness;
  const filter='<filter id="iceColorCorrection" filterUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="'+(fl.saturation/100)+'"/><feComponentTransfer><feFuncR type="linear" slope="'+slope+'" intercept="'+intercept+'"/><feFuncG type="linear" slope="'+slope+'" intercept="'+intercept+'"/><feFuncB type="linear" slope="'+slope+'" intercept="'+intercept+'"/></feComponentTransfer></filter>';
  const mode=fl.blend==='auto'?[2,3,4,9].includes(chosen.flavor)?'multiply':'color':fl.blend;
  $('ice').innerHTML='<defs>'+filter+'<filter id="scoopShadeAdjust" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="table" tableValues="'+(chosen.flavor===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(chosen.flavor)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/><feFuncG type="table" tableValues="'+(chosen.flavor===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(chosen.flavor)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/><feFuncB type="table" tableValues="'+(chosen.flavor===0?'0 .085 .17 .255 .34 .425 .52 .63 .75 .88 1':[2,3,4].includes(chosen.flavor)?'0 .075 .15 .23 .31 .39 .48 .59 .71 .86 1':'0 .06 .12 .20 .28 .36 .44 .56 .68 .85 1')+'"/></feComponentTransfer></filter><mask id="'+maskId+'" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" style="mask-type:alpha">'+art+'</mask></defs>'+
  '<g filter="url(#iceColorCorrection)" style="isolation:isolate"><g filter="url(#scoopShadeAdjust)">'+art+'</g>'+(chosen.flavor===0?'':'<g mask="url(#'+maskId+')" style="mix-blend-mode:'+esc(mode)+'"><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+ext.h+'" fill="'+selectedTint()+'" opacity="'+(fl.opacity/100)+'"/></g>')+'</g>';
 }
 drawToppings(p,ext,art);
 $('stand').innerHTML='';
 $('export').value=JSON.stringify({type:'softcream-adjust',version:10,backCropPercent:data.backCropPercent,commonCone:data.commonCone,commonColor:data.commonColor,coneOverrides:Object.fromEntries(Object.entries(data.coneOverrides).map(([i,v])=>[coneNames[i],v])),flavorOverrides:Object.fromEntries(Object.entries(data.colorOverrides).map(([i,v])=>[flavors[i],v])),toppings:data.toppings},null,2);
 try{localStorage.setItem(storeKey,JSON.stringify(data));}catch(e){}
}
$('copy').onclick=async()=>{
 const t=$('export').value;try{await navigator.clipboard.writeText(t);$('status').textContent='設定をコピーしました。このままチャットに貼ってね。';}
 catch(e){$('export').focus();$('export').select();$('status').textContent='コピーできない場合は、選択した設定データを手動でコピーしてね。';}
};
$('resetSelected').onclick=()=>{
 delete data.coneOverrides[chosen.cone];delete data.colorOverrides[chosen.flavor];
 sync();render();
};
$('resetAll').onclick=()=>{if(!confirm('すべての調整を初期値に戻しますか？'))return;data=defaults();sync();syncToppings();syncCrop();render();};
for(let i=0;i<6;i++)checkLayers(i);
sync();syncToppings();syncCrop();render();prepareCreamExtensions(render);
prepareSprinkleEdges(files,render);
