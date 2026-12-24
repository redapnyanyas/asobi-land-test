'use strict';
const W=420,H=400,IW=260,IH=260,OX=80,OY=67,STEP=1;
const canvas=document.getElementById('art'),ctx=canvas.getContext('2d'),paintCanvas=document.createElement('canvas'),pctx=paintCanvas.getContext('2d',{willReadFrequently:true});paintCanvas.width=IW;paintCanvas.height=IH;
ctx.scale(canvas.width/W,canvas.height/H);
const pixels=pctx.createImageData(IW,IH),masks=new Map();
let left=0,topEdge=0,right=IW,bottom=IH,frame=0;
function invalidate(){left=topEdge=0;right=IW;bottom=IH;dirty=true}
function scheduleRender(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()})}
function syncControls(){
 document.getElementById('undo').disabled=!history.length;
 for(const key of ['paint','light'])document.getElementById(key).setAttribute('aria-pressed',key===mode);
}
const channels=new Float32Array(IW*IH*7);let mode='paint',chosen='red',down=false,last=null,history=[],pointer=null,dirty=true;
const colors={
 paint:[['あか','red','#e8444c'],['あお','blue','#317bd7'],['きいろ','yellow','#f9d735'],['しろ','white','#fff9ef'],['くろ','black','#35333c'],['むらさき','purple','#974bbb'],['みどり','green','#359b60']],
 light:[['あか','red','#ff3447'],['みどり','green','#42f36b'],['あお','blue','#4a8fff']]
};
const iceShape=new Path2D('M92 226 C87 210 92 191 104 179 C105 162 119 146 137 134 C146 116 165 112 182 102 C192 86 211 81 222 93 C246 94 252 115 271 129 C289 141 305 157 314 181 C327 198 323 220 309 231 C300 258 263 270 210 270 C150 270 102 255 92 226Z');
const gemShape=new Path2D('M208 82 L267 105 L312 165 L286 260 L208 319 L128 259 L106 164 L151 106Z');
const bowl=new Image();bowl.onload=()=>{dirty=true;render()};bowl.src='ice-bowl-glass.webp';
function say(s){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.lang='ja-JP';u.rate=.87;speechSynthesis.speak(u)}catch(e){}}
function channelFor(name){return mode==='light'?{red:0,green:1,blue:2}[name]:{red:0,blue:1,yellow:2,white:3,black:4,purple:5,green:6}[name]}
function palette(){const root=document.getElementById('palette');root.innerHTML='';for(const [label,key,color] of colors[mode]){const b=document.createElement('button');b.className='ink'+(key===chosen?' selected':'');b.type='button';b.setAttribute('aria-pressed',key===chosen);b.style.background=mode==='light'?'#d7dafa':'#fff9ee';b.innerHTML='<span class="swatch" style="background:'+color+'"></span>'+label;b.onclick=()=>{chosen=key;for(const item of root.children){item.classList.toggle('selected',item===b);item.setAttribute('aria-pressed',item===b)}document.getElementById('feedback').textContent=label+'を えらんだよ';say(label)};root.append(b)}}
function reset(announce=false){down=false;pointer=null;channels.fill(0);history=[];last=null;invalidate();render();syncControls();
document.getElementById('shine').textContent='';
document.getElementById('feedback').textContent='すきな いろを えらんでね！';if(announce)document.getElementById('feedback').textContent=mode==='paint'?'まっしろに なったよ':'はじめから あそぼう！'}
function switchMode(next){if(next===mode)return;mode=next;chosen='red';document.body.classList.toggle('magic',mode==='light');document.getElementById('paint').classList.toggle('selected',mode==='paint');document.getElementById('light').classList.toggle('selected',mode==='light');document.getElementById('tip').textContent=mode==='paint'?'こおりを なぞると シロップが じわ〜っと しみこむよ':'ひかりを かさねて しろい ダイヤモンドに しよう！';document.getElementById('heading').textContent=mode==='paint'?'🍧 いろまぜ かきごおり':'💎 まほうの ひかる いし';document.getElementById('shine').textContent='';reset();palette();}
// Rasterize the boundary once per shape in logical coordinates.
function shapeMask(){
 if(!masks.has(mode)){
  const c=document.createElement('canvas');c.width=IW;c.height=IH;
  const m=c.getContext('2d');m.translate(-OX,-OY);m.fill(mode==='paint'?iceShape:gemShape);
  const data=m.getImageData(0,0,IW,IH).data;
  masks.set(mode,Uint8Array.from({length:IW*IH},(_,i)=>data[4*i+3]>=128));
 }
 return masks.get(mode);
}
function within(x,y){
 const i=Math.floor(x-OX),j=Math.floor(y-OY);
 return i>=0&&j>=0&&i<IW&&j<IH&&!!shapeMask()[j*IW+i];
}
function daub(x,y,power=1){const mask=shapeMask();const radius=mode==='paint'?17:26;const r2=radius*radius;
 const minx=Math.max(0,Math.floor((x-radius-OX))),maxx=Math.min(IW-1,Math.ceil(x+radius-OX)),miny=Math.max(0,Math.floor(y-radius-OY)),maxy=Math.min(IH-1,Math.ceil(y+radius-OY));
 if(maxx<minx||maxy<miny)return;
 left=Math.min(left,minx);topEdge=Math.min(topEdge,miny);right=Math.max(right,maxx+1);bottom=Math.max(bottom,maxy+1);
 const ch=channelFor(chosen);for(let yy=miny;yy<=maxy;yy++){for(let xx=minx;xx<=maxx;xx++){const cx=OX+xx+.5,cy=OY+yy+.5,dx=cx-x,dy=cy-y,d2=dx*dx+dy*dy;if(d2>r2||!mask[yy*IW+xx])continue;
 const fall=Math.pow(1-Math.sqrt(d2)/radius,1.45);const off=(yy*IW+xx)*7+ch;channels[off]=Math.min(1,channels[off]+fall*.22*power);
 }}dirty=true;}
function stroke(x,y){if(last){const dx=x-last.x,dy=y-last.y,dist=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(dist/4));for(let i=1;i<=n;i++)daub(last.x+dx*i/n,last.y+dy*i/n)}else daub(x,y);last={x,y};scheduleRender();}
function point(e){const r=canvas.getBoundingClientRect();const scale=Math.min(r.width/W,r.height/H),left=r.left+(r.width-W*scale)/2,top=r.top+(r.height-H*scale)/2;return {x:(e.clientX-left)/scale,y:(e.clientY-top)/scale};}
canvas.addEventListener('pointerdown',e=>{if(down||e.button!==0)return;const p=point(e);if(!within(p.x,p.y))return;e.preventDefault();pointer=e.pointerId;down=true;history.push(channels.slice());if(history.length>12)history.shift();syncControls();canvas.setPointerCapture(e.pointerId);stroke(p.x,p.y)});
canvas.addEventListener('pointermove',e=>{if(!down||e.pointerId!==pointer)return;e.preventDefault();const p=point(e);stroke(p.x,p.y)});
function stop(e){if(!down||(e?.pointerId!=null&&e.pointerId!==pointer))return;down=false;pointer=null;last=null;render();updateMessage();}canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);canvas.addEventListener('lostpointercapture',stop);window.addEventListener('blur',stop);window.addEventListener('resize',stop);
// A small palette of child-friendly paint mixtures, with continuous ratios.
const pigmentRGB=[[232,65,75],[49,123,215],[249,209,48],[255,255,255],[53,53,53],[151,75,187],[53,155,96]];
// Ordered by pigment channel: red, blue, yellow, white, black, purple, green.
const paintPairs={
 '0,1':[147,96,171], '0,2':[245,151,50], '0,3':[245,160,184],
 '0,4':[143,48,61], '0,5':[188,75,147], '0,6':[148,99,68],
 '1,2':[72,167,98], '1,3':[139,205,240], '1,4':[48,61,138],
 '1,5':[99,85,187], '1,6':[52,132,147],
 '2,3':[255,241,172], '2,4':[137,131,59], '2,5':[175,151,91],
 '2,6':[165,204,77], '3,4':[165,165,167],
 '3,5':[199,170,231], '3,6':[169,217,162],
 '4,5':[80,50,101], '4,6':[24,92,66], '5,6':[103,113,130]
};
function mixRYB(a,b,c,w,k,p,g){
 const inks=[a,b,c,w,k,p,g],active=[0,1,2,5,6].filter(i=>inks[i]>.005);
 const sum=active.reduce((n,i)=>n+inks[i],0);
 // No pigment: shaved-ice white. White/black alone still make visible shades.
 if(sum<.002&&w<.002&&k<.002)return [247,251,255];
 active.sort((i,j)=>inks[j]-inks[i]);
 let rgb;
 if(active.length){
  const first=active[0],second=active[1],primary=pigmentRGB[first],strength=inks[first];
  rgb=primary.slice();
  if(second!==undefined){
   const pair=paintPairs[[first,second].sort((x,y)=>x-y).join(',')];
   // Equal amounts give the named mixture; repeated paint pushes toward that pigment.
   // Slightly favor the named middle as soon as two pigments visibly overlap.
   const portion=inks[second]/(strength+inks[second]);
   const blend=portion<=.5?Math.min(1,portion*2.2):1;
   rgb=rgb.map((v,i)=>v*(1-blend)+pair[i]*blend);
   if(active.length>2){
    const extra=active.slice(2).reduce((n,i)=>n+inks[i],0);
    const muddy=Math.min(.65,extra/(strength+inks[second]+extra)*1.5);
    rgb=rgb.map((v,i)=>v*(1-muddy)+[116,91,77][i]*muddy);
   }
  }
 }else rgb=[247,251,255];
 // Mix by relative paint quantities, then apply the amount of syrup deposited.
 // White and black are neutral pigments, so equal quantities produce grey.
 const total=sum+w+k, intensity=Math.min(1,Math.pow(total,.72));
 return rgb.map((v,i)=>Math.round([247,251,255][i]*(1-intensity)+intensity*(v*sum+255*w+53*k)/Math.max(.001,total)));
}
function drawPaint(){if(right<=left||bottom<=topEdge)return;
 const d=pixels.data;
 for(let y=topEdge;y<bottom;y++)for(let x=left;x<right;x++){const i=(y*IW+x),p=i*7,o=i*4;const val=mode==='paint'?mixRYB(channels[p],channels[p+1],channels[p+2],channels[p+3],channels[p+4],channels[p+5],channels[p+6]):[Math.round(18+237*channels[p]),Math.round(24+231*channels[p+1]),Math.round(48+207*channels[p+2])];d[o]=val[0];d[o+1]=val[1];d[o+2]=val[2];d[o+3]=255;}pctx.putImageData(pixels,0,0,left,topEdge,right-left,bottom-topEdge);
 left=IW;topEdge=IH;right=bottom=0;}
function render(){if(!dirty)return;dirty=false;ctx.clearRect(0,0,W,H);
 if(mode==='paint'){
 const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#e9f9ff');bg.addColorStop(1,'#fff7db');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#ffffffa8';ctx.beginPath();ctx.roundRect(18,16,384,365,29);ctx.fill();
 if(bowl.complete&&bowl.naturalWidth)ctx.drawImage(bowl,76,190,268,164);
 ctx.save();ctx.clip(iceShape);ctx.fillStyle='#f8fdff';ctx.fillRect(80,80,260,200);drawPaint();ctx.globalAlpha=.98;ctx.imageSmoothingEnabled=true;ctx.drawImage(paintCanvas,OX,OY,IW,IH);ctx.globalAlpha=1;
 const frost=ctx.createLinearGradient(138,105,245,257);
 frost.addColorStop(0,'#ffffff40');frost.addColorStop(.5,'#ffffff00');frost.addColorStop(1,'#4279ba20');
 ctx.fillStyle=frost;ctx.fillRect(OX,OY,IW,IH);
 ctx.fillStyle='#ffffff70';
 for(let i=0;i<430;i++){
  const x=90+(i*47+i*i*3)%241,y=86+(i*73+i*i*2)%173,r=1+(i%4)*.6;
  ctx.fillRect(x,y,r,r*.75);
 }
 ctx.lineCap='round';ctx.strokeStyle='#ffffffb0';ctx.lineWidth=2;
 for(const [x,y,r] of [[148,152,4],[216,119,5],[270,180,4],[186,216,3],[111,195,3]]){
  ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x+r,y);ctx.moveTo(x,y-r);ctx.lineTo(x,y+r);ctx.stroke();
 }
 ctx.restore();ctx.strokeStyle='#c5e9f8';ctx.lineWidth=2;ctx.stroke(iceShape);
 // Front glass rim occludes the ice naturally, while the full rear bowl remains visible.
 if(bowl.complete&&bowl.naturalWidth){ctx.save();ctx.clip(new Path2D('M76 221 C89 243 143 254 210 256 C277 254 331 243 344 221 L344 354 L76 354 Z'));ctx.drawImage(bowl,76,190,268,164);ctx.restore();}
 ctx.fillStyle='#8c5878';ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.fillText('シロップを かけてね！',210,366);
 }else{
 ctx.fillStyle='#111832';ctx.fillRect(0,0,W,H);const stars=54;for(let i=0;i<stars;i++){const x=(i*97+27)%420,y=(i*137+13)%370;ctx.fillStyle='rgba(222,232,255,'+(.15+(i%5)*.12)+')';ctx.beginPath();ctx.arc(x,y,.7+(i%3)*.35,0,Math.PI*2);ctx.fill();}
 ctx.save();ctx.shadowBlur=25;ctx.shadowColor='#7d96ff';ctx.fillStyle='#263974';ctx.fill(gemShape);ctx.restore();
 ctx.save();ctx.clip(gemShape);drawPaint();ctx.drawImage(paintCanvas,OX,OY,IW,IH);
 const gl=ctx.createLinearGradient(110,80,305,320);gl.addColorStop(0,'#ffffff85');gl.addColorStop(.52,'#879cf729');gl.addColorStop(1,'#0b123f99');ctx.fillStyle=gl;ctx.fillRect(90,80,235,250);
 ctx.strokeStyle='#ffffff75';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(151,106);ctx.lineTo(208,163);ctx.lineTo(267,105);ctx.moveTo(106,164);ctx.lineTo(208,163);ctx.lineTo(312,165);ctx.moveTo(128,259);ctx.lineTo(208,163);ctx.lineTo(286,260);ctx.moveTo(208,163);ctx.lineTo(208,319);ctx.stroke();ctx.restore();
 ctx.save();ctx.strokeStyle='#aebeff';ctx.lineWidth=3;ctx.shadowBlur=22;ctx.shadowColor='#7aabff';ctx.stroke(gemShape);ctx.restore();
 ctx.font='bold 21px system-ui';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText('ひかりを かさねよう！',210,372);
 }}
function updateMessage(){let strengths=Array(7).fill(0),count=0;for(let y=30;y<IH-20;y+=7)for(let x=35;x<IW-35;x+=7){if(!within(x+OX,y+OY))continue;count++;for(let k=0;k<7;k++)strengths[k]+=channels[(y*IW+x)*7+k]};if(mode==='light'){const all=[strengths[0],strengths[1],strengths[2]];const enough=all.every(x=>x>6);document.getElementById('feedback').textContent=enough?'✨ しろく かがやいた！':'ひかりが ひろがったよ！';document.getElementById('shine').textContent=enough?'💎 まほうの ダイヤモンド！':'';if(enough)say('ダイヤモンド！');}else{document.getElementById('feedback').textContent='いろが じわ〜っと しみこんだよ！';}}
document.getElementById('paint').onclick=()=>switchMode('paint');document.getElementById('light').onclick=()=>switchMode('light');document.getElementById('clear').onclick=()=>reset(true);document.getElementById('undo').onclick=()=>{if(history.length){down=false;pointer=null;last=null;channels.set(history.pop());invalidate();render();syncControls();document.getElementById('shine').textContent='';document.getElementById('feedback').textContent='ひとつ もどしたよ'}};
document.getElementById('save').onclick=()=>{render();const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=mode==='paint'?'kakigori.png':'magic-gem.png';a.click();};
palette();syncControls();render();
