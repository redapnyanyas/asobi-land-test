// Each outline winds clockwise around a shared interior point (0,0).
// A puzzle piece spans a consecutive set of triangular facets.
const outlines=[
 [[0,-102],[33,-36],[106,-26],[53,26],[65,100],[0,65],[-65,100],[-53,26],[-106,-26],[-33,-36]],
 [[0,-54],[34,-87],[77,-81],[105,-45],[99,1],[68,43],[0,100],[-68,43],[-99,1],[-105,-45],[-77,-81],[-34,-87]],
 [[0,-24],[46,-68],[104,-92],[100,-29],[75,1],[101,42],[72,92],[28,73],[0,28],[-28,73],[-72,92],[-101,42],[-75,1],[-100,-29],[-104,-92],[-46,-68]],
 [[0,-75],[61,-75],[110,-23],[0,99],[-110,-23],[-61,-75]],
 Array.from({length:24},(_,i)=>{
  const a=i*Math.PI/12-Math.PI/2,r=[102,94,56,94][i%4];
  return [r*Math.cos(a),r*Math.sin(a)];
 }),
 [[0,-92],[48,-12],[107,-64],[88,38],[80,77],[0,77],[-80,77],[-88,38],[-107,-64],[-48,-12]].map(([x,y])=>[x,y-45])
];
export function prism(n,first=0,end=outlines[n].length){
 const outline=outlines[n],whole=end-first===outline.length;
 const edge=Array.from({length:end-first+1},(_,i)=>outline[(first+i)%outline.length]);
 const points=whole?outline:[[0,0],...edge];
 const path=new Path2D();
 for(const [x,y] of points)path.lineTo(x,y);
 path.closePath();
 const min=[0,1].map(k=>Math.min(...points.map(p=>p[k])));
 const max=[0,1].map(k=>Math.max(...points.map(p=>p[k])));
 const facets=[];
 for(let i=1;i<edge.length;i++){
  const triangle=new Path2D();
  triangle.moveTo(0,0);triangle.lineTo(...edge[i-1]);triangle.lineTo(...edge[i]);triangle.closePath();
  facets.push(triangle);
 }
 return {path,facets,first,end,size:outline.length,x:(min[0]+max[0])/2,y:(min[1]+max[1])/2,
  span:Math.max(max[0]-min[0],max[1]-min[1])};
}
const gleam=['#ffffff38','#ffffff10','#10103c18','#ffffff24','#1213402a','#ffffff07'];
export function jewel(c,shape,x,y,scale,color,light,turn=0){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(turn*Math.PI/2);c.translate(-shape.x,-shape.y);
 c.lineJoin='round';
 const g=c.createLinearGradient(-45,-95,44,93);
 g.addColorStop(0,'#ffffff50');g.addColorStop(.48,'#ffffff00');g.addColorStop(1,'#0a0b402b');
 if(light){c.shadowColor=color;c.shadowBlur=30*scale}
 c.fillStyle=color;c.fill(shape.path);c.shadowBlur=0;
 c.fillStyle=g;c.fill(shape.path);
 shape.facets.forEach((f,i)=>{c.fillStyle=gleam[(i+shape.first)%gleam.length];c.fill(f)});
 c.strokeStyle=light?'#ffffffd9':'#ffffffa8';c.lineWidth=1.55/scale;c.stroke(shape.path);
 c.restore();
}
