// One fixed grid per session. Each cell is updated at most once per 30 Hz tick.
const SandWorld=(()=>{
 const W=180,H=150,N=W*H;
 const [AIR,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,STEAM,ASH]=Array.from({length:20},(_,i)=>i);
 const palette=['#eac28b','#ff5879','#ff9948','#ffdf43','#93da42','#23cdac','#46bafd','#716af4','#be71e7','#ff8bcc','#fcf8ed','#705665'];
 const directions=[[1,0],[0,1],[-1,0],[0,-1]];
 const rand=n=>Math.floor(Math.random()*n);
 const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
 const mobile=t=>t===SAND||t===SOIL||t===SEED||t===WATER||t===LAVA||t===FIRE||t===STEAM||t===ASH||t===POP;
 function create(sound=()=>{}){
  const grid=new Uint8Array(N),attr=new Uint16Array(N),heat=new Uint8Array(N),moved=new Uint32Array(N);
  const clouds=[],tools=[],plants=[],effects=[];
  let time=0,copies=0;
  function set(i,t,v=0){
   if(grid[i]===COPY)copies--;
   if(t===COPY)copies++;
   grid[i]=t;attr[i]=t===FIRE&&!v?18+rand(28):v;heat[i]=0;moved[i]=time;
   // Capture the first contact even when a falling grain moves away this tick.
   if(copies&&t&&t<=COPY){
    for(const d of around){
     const j=i+d;
     if(Math.abs(j%W-i%W)>1)continue;
     const target=t===COPY?i:j,source=t===COPY?j:i;
     if(grid[target]===COPY&&!attr[target]&&grid[source]&&grid[source]<=CORN)
      attr[target]=grid[source]+(grid[source]===SAND?256*attr[source]:0);
    }
   }
  }
  function put(x,y,t,v=0){
   if(inside(x,y))set(y*W+x,t,v);
  }
  function disk(x,y,r,fn){
   for(let b=Math.max(0,y-r);b<=Math.min(H-1,y+r);b++)
    for(let a=Math.max(0,x-r);a<=Math.min(W-1,x+r);a++)
     if((a-x)**2+(b-y)**2<=r*r)fn(a+b*W,a,b);
  }
  function swap(i,j){
   const t=grid[j],v=attr[j],h=heat[j];
   set(j,grid[i],attr[i]);heat[j]=heat[i];set(i,t,v);heat[i]=h;
  }
  function paint(x,y,r,t,color){
   disk(x,y,r,(i)=>{
    if(!t)set(i,AIR);
    else if(grid[i]===COPY&&!attr[i]&&t<=CORN)attr[i]=t+256*(t===SAND?(color===-1?1+rand(9):color):0);
    else if(!grid[i])set(i,t,t===SAND?(color===-1?1+rand(9):color):0);
   });
  }
  function fx(type,x,y,life,color){
   if(effects.length<150)effects.push({type,x,y,life,total:life,color});
  }
  function near(list,x,y,r=10){
   for(let i=list.length-1;i>=0;i--)if(Math.hypot(x-list[i].x,y-list[i].y)<r)return list[i];
  }
  function cloud(x,y,t){
   disk(x,y,4,i=>{if(grid[i]===COPY&&!attr[i])attr[i]=t});
   x=Math.max(9,Math.min(W-10,x));y=Math.max(6,Math.min(H-7,y));
   if(clouds.length<24&&!near(clouds,x,y,14))
    clouds.push({x,y,t,dx:rand(2)?1:-1,next:time+45+rand(70)});
  }
  function strike(c){
   const x=c.x;
   let y=c.y+4;
   while(y<H&&(!grid[y*W+x]||grid[y*W+x]===WATER||grid[y*W+x]===FIRE))y++;
   fx('bolt',x,c.y+2,8,y);
   disk(x,y,5,i=>{
    if(grid[i]===WOOD||grid[i]===PETAL||grid[i]===STEM)set(i,FIRE,85);
    else if(grid[i]===WATER)set(i,STEAM,25);
    else if(!grid[i]&&rand(4)===0)set(i,FIRE);
   });
   c.next=time+115+rand(80);sound('bolt');
  }
  function weather(){
   for(const c of clouds){
    if(time%12===0){
     if(c.x<=10)c.dx=1;
     if(c.x>=W-11)c.dx=-1;
     c.x+=c.dx;
    }
    if(time%(c.t===STORM?11:3)===0){
     const x=c.x+rand(17)-8,y=c.y+5;
     if(inside(x,y)&&!grid[x+y*W])put(x,y,WATER);
    }
    if(c.t===STORM&&time>=c.next)strike(c);
   }
  }
  function sprout(i){
   const x=i%W,y=Math.floor(i/W);
   let rich=false;
   disk(x,y,5,j=>{if(grid[j]===SOIL)rich=true});
   if(plants.length>=50)return;
   set(i,STEM);
   const type=rand(4),height=[7,14,21,15][type]+(rich?8:0);
   plants.push({x,y,type,height,rich,steps:0,color:type===2?3:[1,2,8,9,10][rand(5)]});
  }
  function grow(){
   if(time%3)return;
   for(let n=plants.length-1;n>=0;n--){
    const p=plants[n],{x,y,type,steps,height,color,rich}=p;
    const top=y-steps;
    if(grid[x+top*W]!==STEM&&grid[x+top*W]!==PETAL){plants.splice(n,1);continue}
    const draw=(a,b,t,v=0)=>{
     if(!inside(a,b))return;
     const i=a+b*W;
     if(!grid[i]||grid[i]===WATER||grid[i]===STEM||grid[i]===PETAL)set(i,t,v);
    };
    if(steps<height&&top>5){
     p.steps++;draw(x,top-1,STEM);
     if(steps%5===2){
      const side=steps%10===2?1:-1;
      for(let k=1;k<=(rich?6:4);k++){
       draw(x+side*k,top-(k>>1),STEM,1);
       if(k>1&&k<4)draw(x+side*k,top-(k>>1)+1,STEM,1);
      }
     }
     continue;
    }
    function flower(cx,cy,r){
     disk(cx,cy,r+1,(_,a,b)=>{
      const u=a-cx,v=b-cy,d=Math.hypot(u,v);
      if(type===1){
       if(Math.abs(u)<r&&v<=1&&v>=-r+Math.abs(u%3)&&d<r+.8)draw(a,b,PETAL,color);
      }else if(d<r+.9*Math.cos(Math.atan2(v,u)*[5,0,12,4][type])){
       draw(a,b,PETAL,d<r*(type===2?.56:.34)?(type===0?3:11):color);
      }
     });
    }
    flower(x,top,(type===2?5:3)+(rich?2:0));
    if(type===0)for(const side of [-1,1]){
     for(let k=1;k<=9;k++)draw(x+k*side,top+5-(k>>2),STEM);
     flower(x+9*side,top+3,rich?4:3);
    }
    fx('bloom',x,top,23,'#ffe438');sound('bloom');plants.splice(n,1);
   }
  }
  function ignite(i){
   const x=i%W,y=Math.floor(i/W);
   switch(grid[i]){
    case WOOD: case STEM: case PETAL: case SEED: case POP:
     if(rand(15)===0)set(i,FIRE,65+rand(55));break;
    case ICE:set(i,WATER);heat[i]=50;break;
    case ROCKET:
     for(const d of around)if(grid[i+d]===ROCKET&&Math.abs((i+d)%W-x)<2)set(i+d,FIRE,10);
     set(i,AIR);fx('launch',x,y,Math.max(4,Math.min(36,Math.floor((y-16)/3))),palette[1+rand(9)]);break;
    case CORN:
     for(const d of around)if(grid[i+d]===CORN&&Math.abs((i+d)%W-x)<2)heat[i+d]=95;
     set(i,AIR);
     disk(x,Math.max(2,y-5-rand(14)),2,j=>{if(!grid[j])set(j,POP,rand(3))});
     sound('pop');break;
   }
  }
  const around=[-W,1,W,-1];
  function update(i,x,t){
   const side=rand(2)?1:-1;
   if(t===ROCK||t===WOOD||t===STEM||t===PETAL||t===ICE||t===ROCKET||t===CORN||t===SEED||t===POP||t===COPY||t===WATER){
    let thermal=0,wet=-1;
    for(const d of around){
     if((x===0&&d===-1)||(x===W-1&&d===1))continue;
     const j=i+d,b=grid[j];
     if(b===FIRE||b===LAVA)thermal=100;
     if(b===ROCK&&heat[j]>thermal)thermal=heat[j];
     if(t===CORN&&b===CORN)thermal=Math.max(thermal,heat[j]-4);
     if(b===WATER)wet=j;
    }
    if(t===COPY){
     if(attr[i]&&time%4===0){
      const d=around[rand(4)],j=i+d;
      if(j>=0&&j<N&&Math.abs(j%W-x)<=1&&!grid[j]){
       const kind=attr[i]&255;
       if(kind===RAIN||kind===STORM)cloud(x,Math.floor(j/W),kind);
       else set(j,kind,attr[i]>>8);
      }
     }
     return;
    }
    if(t===ROCK){heat[i]=Math.max(0,thermal-1,heat[i]-3);return}
    if(t===SEED&&wet>=0){sprout(i);return}
    if(t===ICE&&wet>=0&&!heat[wet]&&!thermal&&rand(24)===0)set(wet,ICE);
    if(t===WATER){
     if(heat[i])heat[i]--;
    }else{
     if(t===CORN)thermal=heat[i]=Math.max(thermal,heat[i]-1);
     if(thermal>=35&&(t!==POP||thermal===100))ignite(i);
     if(!mobile(t)||grid[i]!==t)return;
    }
   }
   if(t===FIRE||t===LAVA){
    for(const d of around){
     const j=i+d;
     if(grid[j]!==WATER||Math.abs(j%W-x)>1)continue;
     set(i,t===LAVA?ROCK:AIR);set(j,STEAM,20+rand(22));return;
    }
    if(t===LAVA&&time%3)return;
   }
   if(t===STEAM||t===FIRE){
    if(--attr[i]===0||i<W){set(i,AIR);return}
    if(attr[i]===44&&rand(8)===0){set(i,ASH);return}
    if(attr[i]>44)return;
    const j=i-W+side;
    if(x+side>=0&&x+side<W&&!grid[j]&&rand(3)===0)swap(i,j);
    else if(!grid[i-W])swap(i,i-W);
    return;
   }
   if(i+W>=N){
    if((t===WATER||t===LAVA)&&x+side>=0&&x+side<W&&!grid[i+side])swap(i,i+side);
    return;
   }
   const liquid=t===WATER||t===LAVA;
   const can=j=>!grid[j]||(!liquid&&grid[j]===WATER&&t!==POP);
   if(can(i+W)){swap(i,i+W);return}
   for(let s=side,k=0;k<2;k++,s=-s){
    if(x+s<0||x+s>=W)continue;
    if(can(i+W+s)&&(!liquid||!grid[i+s])){swap(i,i+W+s);return}
   }
   if(liquid){
    for(let s=side,k=0;k<2;k++,s=-s){
     let a=x;
     for(let l=0;l<4&&a+s>=0&&a+s<W&&!grid[i+a-x+s];l++){
      a+=s;
      if(!grid[i+W+a-x])break;
     }
     if(a!==x){swap(i,i+a-x);return}
    }
   }
  }
  function force(o,blast=false){
   const {x,y,t,dir}=o;
   const fan=t==='fan',radius=blast?22:fan?43:27;
   const [dx,dy]=directions[dir||0];
   disk(x,y,radius,(i,a,b)=>{
    if(!grid[i]||(!blast&&moved[i]===time))return;
    const u=a-x,v=b-y,d=Math.hypot(u,v);
    if(fan&&(!mobile(grid[i])||u*dx+v*dy<0||Math.abs(u*dy-v*dx)>6+d*.17))return;
    if(!fan&&(d<4||blast&&!mobile(grid[i]))){set(i,AIR);return}
    const k=blast?rand(15)+9:fan?3:2;
    const tx=a+Math.round(k*(fan?dx:(blast?1:-1)*u/d)),ty=b+Math.round(k*(fan?dy:(blast?1:-1)*v/d));
    if(ty<0){set(i,AIR);return}
    if(inside(tx,ty)&&!grid[tx+ty*W])swap(i,tx+ty*W);
    else if(!fan&&!blast&&rand(4)===0)set(i,AIR);
   });
  }
  function tick(){
   time++;
   for(let j=effects.length-1;j>=0;j--){
    const e=effects[j];
    if(e.type==='launch')e.y=Math.max(6,e.y-3);
    if(--e.life>0)continue;
    effects.splice(j,1);
    if(e.type==='launch'){fx('stars',e.x,e.y,32,e.color);sound('fireworks')}
   }
   weather();grow();
   for(let k=tools.length-1;k>=0;k--){
    const o=tools[k];
    if(!o.on)continue;
    if(o.t==='bomb'){
     if(--o.life===0){
      tools.splice(k,1);force(o,true);fx('stars',o.x,o.y,18,'#ffac30');sound('boom');
     }else if(o.life%30===0)sound(o.life/30);
    }else force(o);
   }
   for(let y=H-1;y>=0;y--){
    const inc=rand(2)?1:-1;
    for(let x=inc>0?0:W-1;x>=0&&x<W;x+=inc){
     const i=x+y*W;
     if(grid[i]&&moved[i]!==time)update(i,x,grid[i]);
    }
   }
  }
  return {grid,attr,heat,tools,clouds,effects,plants,cloud,near,strike,paint,put,tick,get time(){return time}};
 }
 return {W,H,create,palette,directions,AIR,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,STEAM,ASH};
})();
