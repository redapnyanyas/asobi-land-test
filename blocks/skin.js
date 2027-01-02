// Optional artwork shared via the home screen. Each cell is painted once in a 100 x 100 frame.
// No URLs, scripts, image decoders or changes to the physics body.
const BlockSkin=(()=>{
  'use strict';
  const key='asobi-block-skin-v1:'+new URL('blocks.html',location.href).pathname,limit=128*1024;
  const $=id=>document.getElementById(id);
  const color=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
  let tiles=null,on=false;
  function check(ok){if(!ok)throw new Error('Invalid block skin')}
  function validateCell(cell){
    check(cell && Object.keys(cell).every(k=>k==='fill' || k==='shapes'));
    const {fill,shapes}=cell;
    // v374 files may include a cell colour. Only BlockShapes.paint owns it now.
    check(fill==null || color(fill));
    delete cell.fill;
    check(Array.isArray(shapes) && shapes.length<=64);
    for(const row of shapes){
      check(Array.isArray(row) && row.length<=130);
      const [type,ink,...a]=row;
      check(color(ink) && a.every(v=>Number.isFinite(v) && v>=0 && v<=100));
      check(type==='oval'?a.length===4:type==='poly' && a.length>=6 && a.length%2===0);
    }
  }
  function tile({shapes}){
    if(!shapes.length)return null;
    const art=document.createElement('canvas');
    art.width=art.height=200;
    const g=art.getContext('2d');
    g.scale(2,2);
    for(const [type,ink,...a] of shapes){
      g.beginPath();
      if(type==='oval'){
        g.ellipse(...a,0,0,Math.PI*2);
      }else{
        g.moveTo(a[0],a[1]);
        for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
        g.closePath();
      }
      g.fillStyle=ink;g.fill();
    }
    return art;
  }
  function validate(raw){
    check(typeof raw==='string' && raw.length<=limit);
    const data=JSON.parse(raw);
    check(data?.format==='block-skin-v1' && Object.keys(data).length===2 && Array.isArray(data.pieces) && [10,20,30].includes(data.pieces.length));
    let count=0;
    data.pieces.forEach((rows,i)=>{
      check(Array.isArray(rows) && rows.length===i+1);
      rows.forEach(cell=>{validateCell(cell);if(cell.shapes.length)count++});
    });
    check(count<=64);
    return data;
  }
  // Recognise the layered dice skin only. Preserve arbitrary six-cell artwork
  // and keep all original shapes intact for family sync and export.
  function diceArt(rows){
    const face=rows[0].shapes;
    const dots=face.slice(34,40);
    if(face.length!==45 || dots.some(([type,,x,y],i)=>
      type!=='oval' || x!==(i<3?42:58) || y!==20+20*(i%3)) ||
      !rows.slice(1).every(({shapes},i)=>shapes.length===5-i &&
        shapes.every(([type])=>type==='oval')))return null;
    return {
      eyes:[tile({shapes:face.slice(0,17)}),tile({shapes:face.slice(17,34)})],
      mouth:tile({shapes:face.slice(40)}),
      pip:tile({shapes:[['oval',dots[0][1],50,50,19,19]]}),
      body:rows.slice(1).map(({shapes})=>tile({
        shapes:shapes.map(([type,,...coords])=>[type,'#885dc9',...coords])
      }))
    };
  }
  function render(data){
    const sets=data.pieces.map(rows=>rows.map(tile));
    sets[5].dice=diceArt(data.pieces[5]);
    return sets;
  }
  function refresh(message=''){
    $('skinToggle').disabled=!tiles;
    $('skinToggle').setAttribute('aria-pressed',on);
    $('skinToggle').textContent=on?'あり':'なし';
    $('skinStatus').textContent=message;
    $('skinStatus').hidden=!message;
  }
  function restore(){
    try{
      const raw=localStorage.getItem(key);
      tiles=raw?render(validate(raw)):null;
      on=!!tiles && localStorage.getItem(key+'-off')!=='1'
    }catch{tiles=null;on=false}
    refresh();
  }
  function init(redraw){
    restore();
    // A home-screen sync may have replaced the saved artwork while away.
    addEventListener('pageshow',e=>{if(e.persisted){restore();redraw()}});
    addEventListener('storage',e=>{if(e.key===key || e.key===key+'-off'){restore();redraw()}});
    $('skinToggle').onclick=()=>{
      on=!on;redraw();
      try{localStorage.setItem(key+'-off',on?'0':'1');refresh()}
      catch{refresh('この かいだけ かわったよ')}
    };
    const input=$('skinFile'),load=$('skinLoad');
    load.onclick=()=>input.click();
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file)return;
      input.value='';load.disabled=true;
      try{
        check(file.size<=limit);
        const data=validate(await file.text());
        tiles=render(data);on=true;redraw();
        try{
          localStorage.setItem(key,JSON.stringify(data));
          localStorage.removeItem(key+'-off');
          refresh('かおを よみこんだよ');
        }catch{refresh('この かいだけ つかえるよ')}
      }catch{refresh('よみこめなかったよ')}
      finally{load.disabled=false}
    };
  }
  // Artwork uses the piece's own coordinates, so turning a block also turns
  // its face. The first tile is the face, followed by markings and accessories.
  const cache=new WeakMap();
  function layout(cells){
    const n=cells.length,set=on && tiles[n-1];
    if(!set)return null;
    const prior=cache.get(cells);
    if(prior?.set===set)return prior.result;
    const sorted=cells.slice().sort(BlockShapes.order);
    const {left,right,top,bottom}=BlockShapes.box(sorted);
    const at=(x,y)=>sorted.find(c=>c.x===x && c.y===y);
    const hat=n===21 || n===26 || n===30;
    const low=n>10 && n!==21 && n!==30,neck=n===3 || n===20 || n===26;
    const middle=(left+right)/2,three=right-left===2;
    const result=[],taken=new Set();
    function put(art,x,y,w=1,h=1){
      if(art)result.push({art,x,y,w,h});
    }
    // Choose a solid pair, preferably a 2x2 square, close to the desired end.
    // A missing corner must never leave an eye over empty space.
    const solid=row=>at(left,row) && at(middle,row) && at(right,row);
    let best,score=Infinity;
    for(const {x,y} of sorted){
      // Three columns share a centre line, including partial stacks. Prefer
      // a full row there, falling back to a single centre cell on thin shapes.
      if(three && x!==middle)continue;
      const w=three?(solid(y)?3:1):at(x+1,y)?2:1;
      const below=three?solid(y+1):at(x,y+1) && at(x+1,y+1);
      const h=w>1 && n!==6 && below?2:1;
      const tie=neck && (at(x,y+h) || (w===2 && at(x+1,y+h)));
      let distance=low?bottom-y-h+1:y-top;
      if(n===24)distance=Math.abs(y+(h-1)/2-(top+bottom)/2);
      if(hat && !low)distance=Math.abs(distance-1);
      if(n===26 || n===28)distance=Math.abs(distance-2);
      if(n===29)distance=Math.abs(distance-1);
      if(n>10 && left===right)distance=y-top;
      const cost=(neck && !tie?100:0)+(w===1?50:0)+distance*3+
        (three?0:Math.abs(x+(w-1)/2-middle))+(w>1 && h===1?4:0);
      if(cost<score){score=cost;best={x:w===3?left:x,y,w,h,tie}}
    }
    const {x,y,w,h,tie}=best;
    if(set.dice){
      const {eyes,mouth,pip,body}=set.dice;
      if(w===2){
        // A pip per square. Keep the eyes on the outer edges of the pair.
        const deep=at(x,y+1) && at(x+1,y+1);
        for(const c of sorted)put(pip,c.x,c.y);
        const scale=deep?1.62:1;
        const eyeY=y+(deep ? .5:-.04);
        for(let i=0;i<2;i++){
          put(eyes[i],x+i+(2*i-1)*((deep ? .39 : .32)-.32*scale),eyeY+.1*scale,scale,scale);
        }
        put(mouth,x+.5,y+(deep?1.065:.03),deep?1.84:1.22,deep?1.38:1);
      }else{
        const head=at(w===3?middle:x,y);
        put(set[0],head.x,head.y);
        sorted.filter(c=>c!==head).forEach((c,i)=>put(body[i],c.x,c.y));
      }
      cache.set(cells,{set,result});
      return result;
    }
    let cx=x+(w-1)/2;
    const cy=y+(h-1)/2;
    // Centre the face across a solid odd-width row, never across a gap.
    if(n>20 && n!==29 && w===2 && Math.abs(cx-middle)===.5){
      const side=middle>cx?x+2:x-1;
      if(at(side,y) && (h===1 || at(side,y+1))){
        cx=middle;
        for(let j=0;j<h;j++)taken.add(at(side,y+j));
      }
    }
    for(let i=0;i<w;i++)for(let j=0;j<h;j++)taken.add(at(x+i,y+j));
    // Keep a shallow row readable without stretching eyes to double width.
    const fw=h===2?1.84:w>1?1.42:1;
    if((n===20 || n===26 || (n===3 && three)) && !tie){
      // Even a horizontal bar needs its bow below the chin, clear of the hat.
      put(set[0],cx,cy-.13,fw*.82,.74);
      put(set[1],cx,cy+.27,.8,.45);
    }else{
      put(set[0],cx,cy,fw,h===2?1.84:1);
      if(neck){
        const c=tie || sorted.find(c=>!taken.has(c));
        const both=w===3?solid(y+h):w===2 && at(x,y+h) && at(x+1,y+h);
        if(c){
          const center=n===26 && at(cx,c.y);
          put(set[1],center||both?cx:c.x,c.y,neck && both && n!==3?1.36:1);
          taken.add(c);
          if(both)for(let i=0;i<w;i++)taken.add(at(x+i,c.y));
          if(center)taken.add(center);
        }
      }
    }
    if(n===14 || n===20){
      const cap=sorted.find(c=>!taken.has(c) && c!==tie);
      if(cap){
        const span=n===14 && at(cap.x+1,cap.y) && !taken.has(at(cap.x+1,cap.y));
        put(set[n-1],cap.x+(span ? .5 : 0),cap.y,span?2:1,1);
      }
    }
    if(hat){
      const cap=sorted.filter(c=>!taken.has(c)).sort((a,b)=>a.y-b.y || Math.abs(a.x-cx)-Math.abs(b.x-cx))[0];
      if(cap){
        const neighbour=at(cap.x+1,cap.y);
        const pair=neighbour && !taken.has(neighbour) && Math.abs(cap.x+.5-cx)<Math.abs(cap.x-cx);
        put(set[n-1],cap.x+(pair ? .5 : 0),cap.y,pair?1.65:1,1);
      }
    }
    if(n===29){
      const spots=sorted.filter(c=>!taken.has(c)).sort((a,b)=>b.y-a.y || a.x-b.x);
      spots.slice(0,5).forEach((c,i)=>put(set[i+1],c.x,c.y,.78,.78));
    }
    if(n===6 || n===17){
      const free=sorted.filter((c,i)=>!taken.has(c) && (n!==17 || i>=n-10));
      if(n===6)free.sort((a,b)=>a.x-b.x || a.y-b.y);
      // A centred face can use part of all three cells. Share the
      // remaining cells when needed to keep every mark clear of the eyes.
      const marks=n===17?7:set.slice(1).filter(Boolean).length;
      const shift=three ? .2:.16,size=three ? .6:.66;
      free.forEach((c,i)=>{
        if(i<marks-free.length){
          put(set[i+1],c.x-shift,c.y-shift,size,size);
          put(set[free.length+i+1],c.x+shift,c.y+shift,size,size);
        }else put(set[i+1],c.x,c.y);
      });
    }
    cache.set(cells,{set,result});
    return result;
  }
  function draw(ctx,layout,unit){
    for(const {art,x,y,w,h} of layout){
      const width=w*unit-2,height=h*unit-2;
      ctx.drawImage(art,x*unit-width/2,y*unit-height/2,width,height);
    }
  }
  return {key,validate,init,layout,draw,enabled:()=>on};
})();
