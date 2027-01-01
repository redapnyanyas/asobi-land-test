// Local coordinates are cell centres, in units of one square.
const BlockShapes = (()=>{
  const maxCount=30;
  const palette = ['','#f13543','#ff8e25','#ffdf19','#51ba3c','#19bcdc','#683db5','','#eb199c','#aaa'];
  const rainbow = ['#b069d6','#7047eb','#50d8f9','#5ddb06','#f0ec1d','#f68e2b','#f03c2e'];
  function paint(n,i) {
    if (n===30) return ['#fff896','#e6c920'];
    if (n>20) return i<n-20?paint(n-20,i):paint(20,0);
    if (n===20) return ['#ffca8d','#ed7812'];
    if (n>=10 && i>=n-10) return ['#fffdfb','#ee3841'];
    const digit=n%10;
    if (digit===7) return [rainbow[i],'#61374b77'];
    if (digit===9) return [['#909094','#afafb4','#cfcfd3'][Math.floor(i/3)],'#60565999'];
    return [palette[digit],'#62352277'];
  }
  const order=(a,b)=>a.y-b.y || a.x-b.x;
  const turn=({x,y},angle)=>({x:x*Math.cos(angle)-y*Math.sin(angle),y:y*Math.cos(angle)+x*Math.sin(angle)});
  const shift=(cells,dx,dy)=>cells.map(c=>({...c,x:c.x+dx,y:c.y+dy}));
  function box(cells) {
    const xs=cells.map(c=>c.x), ys=cells.map(c=>c.y);
    return {left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)};
  }
  // The twenty base cells stay peach. Rank the extra cells by location,
  // keeping the correct counts even for a staircase or an incomplete row.
  const ranks=new WeakMap();
  function colors(cells){
    const n=cells.length;
    if(n<=20 || n===30)return null;
    if(ranks.has(cells))return ranks.get(cells);
    const {left,right,top,bottom}=box(cells);
    const mid=(left+right)/2,mx=Math.floor(mid),my=(top+bottom)/2;
    // Use a complete rim if one fits. The central cell remains a real block
    // unless the player built a ring with a hole.
    let rim;
    if(n===28){
      const candidates=cells.filter(c=>c.x>left && c.x<right).map(c=>({x:c.x,y:c.y+1}));
      rim=candidates.sort((a,b)=>a.y-b.y || Math.abs(a.x-mid)-Math.abs(b.x-mid))
        .find(p=>cells.filter(c=>Math.max(Math.abs(c.x-p.x),Math.abs(c.y-p.y))===1).length===8);
    }
    function priority({x,y}){
      const u=Math.abs(x-mx),v=Math.abs(y-my);
      switch(n){
        case 21:return u+v;
        case 22:return (y-top)*32+u;
        case 23:case 29:return (right-x)*32+(bottom-y);
        case 24:return Math.abs(x-mid)*32+v;
        case 27:return u*32+v;
        case 25:return (bottom-y)*32+u;
        case 26:return (bottom-y)*32-u;
        case 28:return rim?Math.abs(Math.max(Math.abs(x-rim.x),Math.abs(y-rim.y))-1):(y-top)*4+u;
      }
    }
    const extra=cells.slice().sort((a,b)=>priority(a)-priority(b)||order(a,b)).slice(0,n-20).sort(order);
    const result=cells.map(c=>{const i=extra.indexOf(c);return i<0?paint(20,0):paint(n,i)});
    ranks.set(cells,result);
    return result;
  }
  // Merge solid runs to avoid internal seams in the physics solver.
  function rectangles(cells) {
    const free=new Set(cells.map(c=>c.x+','+c.y)), rects=[];
    for (const {x,y} of cells) {
      if (!free.has(x+','+y)) continue;
      let w=1,h=1;
      while (free.has((x+w)+','+y)) w++;
      rows: while (true) {
        for (let i=0;i<w;i++) if (!free.has((x+i)+','+(y+h))) break rows;
        h++;
      }
      for(let i=0;i<w;i++) for(let j=0;j<h;j++) free.delete((x+i)+','+(y+j));
      rects.push({x:x+(w-1)/2,y:y+(h-1)/2,w,h});
    }
    return rects;
  }
  const adjacent=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;
  // Find a shared edge crossed by a stroke; split along that grid line.
  // Flood fill keeps disconnected arms of a U-shaped piece independent.
  function cut(cells,start,end) {
    const dx=end.x-start.x,dy=end.y-start.y;
    const u=Math.abs(dx)>=Math.abs(dy)?'x':'y', v=u==='x'?'y':'x';
    const length=end[u]-start[u];
    if(Math.abs(length)<.66 || Math.abs(end[v]-start[v])>Math.abs(length)*.75) return;
    let best;
    for(const a of cells) {
      if (!cells.some(b=>b[u]===a[u] && b[v]===a[v]+1)) continue;
      const t=(a[u]-start[u])/length;
      if(t<0 || t>1.01) continue;
      const line=a[v]+.5, dist=Math.abs(start[v]+t*(end[v]-start[v])-line);
      if(dist<=.43 && (!best || t<best.t)) best={line,t};
    }
    if (!best) return;
    const {line,t}=best, remaining=new Set(cells), groups=[];
    while(remaining.size) {
      const group=[remaining.values().next().value];
      remaining.delete(group[0]);
      for(const c of group) for(const b of remaining) {
        if((c[v]<line)===(b[v]<line) && adjacent(c,b)) {
          group.push(b);
          remaining.delete(b);
        }
      }
      groups.push(group);
    }
    const edges=cells.filter(a=>a[v]===line-.5 && cells.some(b=>b[u]===a[u] && b[v]===line+.5));
    return {groups,edges,u,v,t};
  }
  // Round only the relative orientation. Keep the stationary piece's frame.
  function dock(base,held,delta,offset,allowed) {
    if(base.length+held.length>maxCount) return;
    const rotation=Math.round(delta/(Math.PI/2))*Math.PI/2;
    const aligned=held.map(c=>{
      const p=turn(c,rotation);
      return {...c,x:Math.round(p.x),y:Math.round(p.y)};
    });
    let best;
    const ox=Math.round(offset.x),oy=Math.round(offset.y);
    for(let x=ox-1;x<=ox+1;x++) for(let y=oy-1;y<=oy+1;y++) {
      const distance=Math.hypot(offset.x-x,offset.y-y);
      if(distance>1.08 || (best && distance>=best.distance)) continue;
      const moved=shift(aligned,x,y);
      if(moved.some(a=>base.some(b=>a.x===b.x && a.y===b.y))) continue;
      const links=[];
      for(const a of moved) for(const b of base) if(adjacent(a,b)) links.push({a,b});
      if(!links.length) continue;
      // A bare gap is not a push. At least one face must touch.
      if(!links.some(({a,b})=>(offset.x-x)*(a.x-b.x)+(offset.y-y)*(a.y-b.y)<=.1)) continue;
      const joined=base.concat(moved);
      if(allowed(joined)) best={distance,moved,joined,links};
    }
    return best;
  }
  return {maxCount,colors,paint,order,turn,shift,box,rectangles,cut,dock};
})();
