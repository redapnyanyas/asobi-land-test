// Local, optional artwork. Each cell is painted once in a 100 x 100 frame.
// No URLs, scripts, image decoders or changes to the physics body.
const BlockSkin=(()=>{
  'use strict';
  const key='asobi-block-skin-v1:'+location.pathname,limit=128*1024;
  const $=id=>document.getElementById(id);
  const color=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
  let tiles=null,on=false;
  function check(ok){if(!ok)throw new Error('Invalid block skin')}
  function tile(cell){
    check(cell && Object.keys(cell).every(k=>k==='fill' || k==='shapes'));
    const {fill,shapes}=cell;
    check(fill==null || color(fill));
    check(Array.isArray(shapes) && shapes.length<=64);
    if(!shapes.length)return {fill};
    const art=document.createElement('canvas');
    art.width=art.height=200;
    const g=art.getContext('2d');
    g.scale(2,2);
    for(const row of shapes){
      check(Array.isArray(row) && row.length<=130);
      const [type,ink,...a]=row;
      check(color(ink) && a.every(v=>Number.isFinite(v) && v>=0 && v<=100));
      g.beginPath();
      if(type==='oval'){
        check(a.length===4);
        g.ellipse(...a,0,0,Math.PI*2);
      }else{
        check(type==='poly' && a.length>=6 && a.length%2===0);
        g.moveTo(a[0],a[1]);
        for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
        g.closePath();
      }
      g.fillStyle=ink;g.fill();
    }
    return {art,fill};
  }
  function read(raw){
    check(typeof raw==='string' && raw.length<=limit);
    const data=JSON.parse(raw);
    check(data?.format==='block-skin-v1' && Object.keys(data).length===2 && Array.isArray(data.pieces) && data.pieces.length===10);
    return data.pieces.map((rows,i)=>{
      check(Array.isArray(rows) && rows.length===i+1);
      return rows.map(tile);
    });
  }
  function refresh(message=''){
    $('skinToggle').disabled=!tiles;
    $('skinToggle').setAttribute('aria-pressed',on);
    $('skinToggle').textContent=on?'あり':'なし';
    $('skinStatus').textContent=message;
    $('skinStatus').hidden=!message;
  }
  function init(redraw){
    try{
      const raw=localStorage.getItem(key);
      if(raw){tiles=read(raw);on=localStorage.getItem(key+'-off')!=='1'}
    }catch{}
    refresh();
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
        const raw=await file.text();
        tiles=read(raw);on=true;redraw();
        try{
          localStorage.setItem(key,raw);
          localStorage.removeItem(key+'-off');
          refresh('かおを よみこんだよ');
        }catch{refresh('この かいだけ つかえるよ')}
      }catch{refresh('よみこめなかったよ')}
      finally{load.disabled=false}
    };
  }
  // Assign in the body's own frame. Prefer the top cell of a column,
  // then its neighbour below. A single row uses the next cell instead.
  const cache=new WeakMap();
  function layout(cells){
    const set=on && tiles[cells.length-1];
    if(!set)return null;
    const prior=cache.get(cells);
    if(prior?.set===set)return prior.result;
    const sorted=cells.slice().sort(BlockShapes.order);
    const below=c=>sorted.find(d=>d.x===c.x && d.y===c.y+1);
    const head=sorted.find(c=>c.y===sorted[0].y && below(c)) || sorted[0];
    const second=below(head);
    const rest=sorted.filter(c=>c!==head && c!==second).sort((a,b)=>a.x-b.x || a.y-b.y);
    const sequence=[head,second,...rest].filter(Boolean);
    const result=cells.map(c=>set[sequence.indexOf(c)]);
    cache.set(cells,{set,result});
    return result;
  }
  return {init,layout,enabled:()=>on};
})();
