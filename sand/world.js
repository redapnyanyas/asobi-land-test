// One fixed grid per session. Each cell is updated at most once per 30 Hz tick.
const SandWorld=(()=>{
 const W=180,H=150,N=W*H;
 const [AIR,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,STEAM,ASH,SALT,BRINE,COTTON,SNOW,GRAVEL,BLIZZARD]=Array.from({length:26},(_,i)=>i);
 const palette=['#eac28b','#ff5879','#ff9948','#ffdf43','#93da42','#23cdac','#46bafd','#136bff','#be71e7','#ff8bcc','#fcf8ed','#705665'];
 const directions=[[1,0],[0,1],[-1,0],[0,-1]];
 const rand=n=>Math.floor(Math.random()*n);
 const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
 const mobile=t=>t===GRAVEL||t===SAND||t===SOIL||t===SEED||t===WATER||t===LAVA||t===FIRE||t===STEAM||t===ASH||t===POP||t===ROCKET||t===CORN||t===SALT||t===BRINE||t===COTTON||t===SNOW;
 function create(sound=()=>{}){
  const grid=new Uint8Array(N),attr=new Uint16Array(N),heat=new Uint8Array(N),moved=new Uint32Array(N);
  const flakes=[],clouds=[],tools=[],plants=[],effects=[];
  let time=0,copies=0,iceContacts=0,freezeInterval=36;
  const flying=new Map();
  // Local grid axes. Scan from the low edge so a whole column can fall together.
  let down=W,across=1,span=W,stir=0;
  let gx=0,gy=1,carry=0;
  function gravity(x=0,y=1){
   if(!Number.isFinite(x)||!Number.isFinite(y)||(!x&&!y)){x=0;y=1}
   const scale=Math.max(Math.abs(x),Math.abs(y));
   gx=x/scale;gy=y/scale;
   if(!gx||!gy)carry=0;
  }
  function axes(){
   // Accumulate the fractional pull across ticks. Alternating the axes also
   // lets a level pool start moving under a small tilt, even when tightly packed.
   carry+=Math.abs(gx)/(Math.abs(gx)+Math.abs(gy));
   const horizontal=carry>=1;
   if(horizontal)carry--;
   down=horizontal?Math.sign(gx):Math.sign(gy)*W;
   across=horizontal?W:1;span=horizontal?H:W;
  }
  function mix(){stir=36}
  function settle(){gravity();stir=0}
  const onBoard=(i,j)=>j>=0&&j<N&&Math.abs(i%W-j%W)<=1;
  const powder=t=>t===GRAVEL||t===SAND||t===SALT||t===SOIL||t===ASH||t===SNOW||t===COTTON||t===SEED||t===CORN||t===POP||t===ROCKET;
  const damp=new Uint8Array(N),fuel=new Uint8Array(N);
  const copyable=t=>t>0&&(t<=CORN||t===SALT||t===COTTON);
  function set(i,t,v=0){
   if(flying.size)flying.delete(i);
   if(grid[i]===COPY)copies--;
   if(t===COPY)copies++;
   fuel[i]=t===FIRE&&[WOOD,STEM,PETAL,SEED,POP,COTTON].includes(grid[i])?1:0;
   damp[i]=0;grid[i]=t;attr[i]=t===FIRE&&!v?44+rand(26):v;heat[i]=0;moved[i]=time;
   // Capture the first contact even when a falling grain moves away this tick.
   if(copies&&(t===COPY||copyable(t))){
    for(const d of around){
     const j=i+d;
     if(Math.abs(j%W-i%W)>1)continue;
     const target=t===COPY?i:j,source=t===COPY?j:i;
     if(grid[target]===COPY&&!attr[target]&&copyable(grid[source]))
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
   const t=grid[j],v=attr[j],h=heat[j],f=fuel[j];
   set(j,grid[i],attr[i]);heat[j]=heat[i];fuel[j]=fuel[i];set(i,t,v);heat[i]=h;fuel[i]=f;
  }
  function grab(x,y,r){
   const grains=[];
   disk(x,y,r,(i,a,b)=>{
    const t=grid[i];
    if(!mobile(t)&&t!==ICE&&t!==ROCK)return;
    grains.push({dx:a-x,dy:b-y,t:t===ICE?SNOW:t===ROCK?SAND:t,v:attr[i],h:heat[i],f:fuel[i],i});
    set(i,AIR);
   });
   return grains;
  }
  function drop(grains,x,y){
   // Prefer the original shape. Spill blocked grains into the closest free ring.
   for(const g of grains){
    const a=Math.max(0,Math.min(W-1,x+g.dx)),b=Math.max(0,Math.min(H-1,y+g.dy));
    let i=a+b*W;
    if(grid[i]){
     i=-1;
     for(let r=1;r<=16&&i<0;r++){
      for(let k=-r;k<=r&&i<0;k++)for(const [u,v] of [[a+k,b-r],[a+k,b+r],[a-r,b+k],[a+r,b+k]]){
       if(inside(u,v)&&!grid[u+v*W]){i=u+v*W;break}
      }
     }
     if(i<0)i=grid[g.i]?grid.indexOf(AIR):g.i;
    }
    if(i<0)continue;
    set(i,g.t,g.v);heat[i]=g.h;fuel[i]=g.f;
   }
  }
  // A cold gust has a short lifetime even in moving air. It never occupies
  // a grid cell, so it can also cool the centre of a solid pile of corn.
  function cool(i){
   switch(grid[i]){
    case FIRE:set(i,AIR);break;
    case WATER:set(i,ICE);break;
    case LAVA:set(i,GRAVEL,12);break;
    case CORN:case ROCK:heat[i]=0;break;
   }
  }
  function chillCloud(x,y,r){
   for(const c of clouds)if(c.t===RAIN&&(x-c.x)**2+(y-c.y)**2<=(r+9)**2)c.t=SNOW;
  }
  // Sample the same fan cone and spiral field at a flake's fractional position.
  function drift(){
   for(let i=flakes.length-1;i>=0;i--){
    const f=flakes[i];
    let fanX=0,fanY=0,spinX=0,spinY=0;
    let dx=gx*.55+Math.sin(f.life*.22+f.phase)*.58,dy=gy*.55;
    for(const o of tools){
     if(!o.on)continue;
     const u=f.x-o.x,v=f.y-o.y;
     if(o.t==='fan'){
      const [ax,ay]=directions[o.dir],d=u*ax+v*ay,k=v*ax-u*ay;
      if(d<0||d>=fanReach)continue;
      const speed=fanPower(d)*Math.max(0,1-(k/fanRadius(d))**2);
      fanX+=ax*speed;fanY+=(ay-(ax?.24:0))*speed;
     }else if(o.t==='typhoon'){
      const d=Math.hypot(u,v);
      if(d<4||d>=reach)continue;
      const pull=inward(d),scale=swirlScale(d,pull);
      spinX+=(v-u*pull)*scale;spinY+=(-u-v*pull)*scale;
     }else if(o.t==='hole'){
      const d=Math.hypot(u,v);
      if(d<5){f.life=1;break}
      const speed=suction(d);
      fanX-=u*speed;fanY-=v*speed;
     }
    }
    const weight=swirlWeight(fanX,fanY);
    dx+=fanX+spinX*weight;dy+=fanY+spinY*weight;
    // Check every crossed cell so strong wind cannot blow through a wall.
    const n=Math.max(1,Math.min(8,Math.ceil(Math.hypot(dx,dy))));
    const scale=1/Math.max(n,Math.hypot(dx,dy));
    for(let k=0;k<n&&f.life>1;k++){
     f.x+=dx*scale;f.y+=dy*scale;
     const x=Math.round(f.x),y=Math.round(f.y);
     if(!inside(x,y)){f.life=1;break}
     chillCloud(x,y,0);
     const j=x+y*W;
     if(grid[j]){cool(j);f.life=1}
    }
    if(--f.life<=0){flakes[i]=flakes[flakes.length-1];flakes.pop()}
   }
  }
  function paint(x,y,r,t,color){
   if(t===BLIZZARD){
    chillCloud(x,y,r);
    disk(x,y,r,cool);
    for(let i=0;i<r*3&&flakes.length<600;i++){
     const phase=Math.random()*Math.PI*2,d=Math.random()*r;
     flakes.push({x:x+d*Math.cos(phase),y:y+d*Math.sin(phase),life:26+rand(24),phase});
    }
    return;
   }
   if(!t)for(const f of flakes)if((f.x-x)**2+(f.y-y)**2<=r*r)f.life=1;
   disk(x,y,r,(i)=>{
    if(!t)set(i,AIR);
    else if(t===FIRE&&grid[i]===ROCKET)ignite(i);
    else if(t===FIRE&&grid[i]===CORN)catchHeat(i);
    else if(t===FIRE&&grid[i]===BRINE)evaporate(i);
    else if(t===WATER&&grid[i]===FIRE)soak(i);
    else if(grid[i]===COPY&&!attr[i]&&copyable(t))attr[i]=t+256*(t===SAND?(color===-1?1+rand(9):color):0);
    else if(!grid[i])set(i,t,t===SAND?(color===-1?1+rand(9):color):0);
   });
  }
  function fx(type,x,y,life,color){
   if(effects.length>=150)return;
   const e={type,x,y,life,total:life,color};
   effects.push(e);return e;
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
    if(!c.fixed&&time%12===0){
     if(c.x<=10)c.dx=1;
     if(c.x>=W-11)c.dx=-1;
     c.x+=c.dx;
    }
    if(time%(c.t===STORM?11:3)===0){
     const x=c.x+rand(17)-8,y=c.y+5;
     if(inside(x,y)&&!grid[x+y*W])put(x,y,c.t===SNOW?SNOW:WATER);
    }
    if(c.t===STORM&&time>=c.next)strike(c);
   }
  }
  // Keep the dissolved salt at the contact point. Steam needs a free cell.
  function evaporate(i,life=24,source=i){
   if(grid[i]!==BRINE){set(i,STEAM,life);return}
   set(i,SALT);
   for(const d of [-down,across,-across,down]){
    if(onBoard(source,source+d)&&!grid[source+d]){set(source+d,STEAM,life);return}
   }
  }
  let lastHiss=-30;
  function quench(lava,coolant){
   set(lava,GRAVEL,12);
   if(grid[coolant]===ICE){
    set(coolant,WATER);heat[coolant]=120;
    return;
   }
   evaporate(coolant,34+rand(16),lava);
   if(time-lastHiss<5)return;
   fx('hiss',lava%W,Math.floor(lava/W),19);
   lastHiss=time;sound('hiss');
  }
  function sprout(i){
   const x=i%W,y=Math.floor(i/W);
   let rich=false;
   disk(x,y,5,j=>{if(grid[j]===SOIL)rich=true});
   if(plants.length>=35||near(plants,x,y,12))return;
   for(let a=Math.max(0,x-9);a<=Math.min(W-1,x+9);a++)
    for(let b=Math.max(0,y-2);b<=Math.min(H-1,y+2);b++)if(grid[a+b*W]===STEM)return;
   if(grid[i+W]===WATER)fx('splash',x,y,18,'#229be3');
   set(i,STEM);
   const type=rand(4),height=[6,12,19,13][type]+rand(6)+(rich?7:0);
   plants.push({x,y,type,height,rich,lean:(rand(7)-3)/18,steps:0,color:type===2?3:[1,2,8,9,10][rand(5)]});
  }
  function grow(){
   if(time%3)return;
   for(let n=plants.length-1;n>=0;n--){
    const p=plants[n],{y,type,steps,height,color,rich}=p;
    const x=p.x+Math.round(steps*p.lean);
    const top=y-steps;
    if(grid[x+top*W]!==STEM&&grid[x+top*W]!==PETAL){plants.splice(n,1);continue}
    const draw=(a,b,t,v=0)=>{
     if(!inside(a,b))return;
     const i=a+b*W;
     if(!grid[i]||grid[i]===WATER||grid[i]===COTTON||grid[i]===STEM||grid[i]===PETAL)set(i,t,v);
    };
    if(steps<height&&top>5){
     p.steps++;draw(p.x+Math.round(p.steps*p.lean),top-1,STEM);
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
  function soak(i){
   disk(i%W,Math.floor(i/W),17,j=>{
    if(grid[j]===WOOD)damp[j]=210;
    if(grid[j]===FIRE)set(j,AIR);
   });
  }
  function ignite(i){
   const x=i%W,y=Math.floor(i/W);
   switch(grid[i]){
    case WOOD:
     if(!damp[i]&&rand(115)===0)set(i,FIRE,92+rand(38));break;
    case STEM: case PETAL: case SEED: case POP:
     if(rand(30)===0)set(i,FIRE,90+rand(45));break;
    case ICE:set(i,WATER);heat[i]=90;break;
    case ROCKET:
     // A small cluster is one shell. Stagger launches within a rack.
     disk(x,y,7,j=>{if(grid[j]===ROCKET)set(j,AIR)});
     for(const d of [8,-8,8*W,-8*W]){
      if(grid[i+d]===ROCKET&&!attr[i+d]&&Math.abs((i+d)%W-x)<=8)attr[i+d]=9+rand(12);
     }
     {
      const target=24+rand(36),ticks=Math.max(3,Math.ceil((y-target)/3));
      const e=fx('launch',x,y,ticks,palette[1+rand(9)]);
      if(e){
       e.delay=rand(24);e.dx=(Math.max(20,Math.min(W-20,x+rand(49)-24))-x)/ticks;
       e.dy=Math.max(0,y-target)/ticks;
      }
     }
     break;
    case CORN:
     set(i,AIR);
     disk(x,Math.max(2,y-7-rand(20)),2,(j,a,b)=>{if(!grid[j])set(j,POP,rand(3)+4*(7+rand(8)))});
     sound('pop');break;
   }
  }
  const around=[-W,1,W,-1];
  function update(i,x,t,carried=false){
   const side=rand(2)?1:-1;
   const base=i+down,above=i-down,next=i+side*across;
   const below=onBoard(i,base),room=onBoard(i,next);
   if(t===COTTON&&attr[i]){
    // A wet fibre passes its drop down to a dry neighbour, freeing the surface.
    for(const d of [down,down+side*across,down-side*across]){
     const j=i+d;
     if(grid[j]===COTTON&&Math.abs(j%W-x)<=1&&!attr[j]){
      attr[j]=attr[i];attr[i]=0;moved[j]=time;break;
     }
    }
   }
   if(t===WOOD&&damp[i])damp[i]--;
   if(t===POP&&attr[i]>=4){
    attr[i]-=4;
    if(onBoard(i,above)&&!grid[above])swap(i,above);
    return;
   }
   if(t===SALT||t===BRINE||t===COTTON||t===SNOW){
    for(const d of around){
     const j=i+d,b=grid[j];
     if(!b||Math.abs(j%W-x)>1)continue;
     if(t===SALT&&(b===WATER||b===BRINE&&!attr[j])){set(j,BRINE,1);set(i,AIR);return}
     // A dissolved grain retains one melt. Diluted brine cannot start a chain.
     if(b===ICE&&(t===SALT||t===BRINE&&attr[i])&&rand(t===SALT?35:75)===0){
      if(t===SALT){set(j,BRINE);set(i,AIR)}
      else{attr[i]=0;set(j,WATER);heat[j]=90}
      return;
     }
     if(t===COTTON&&(b===WATER||b===BRINE)&&!attr[i]){set(i,COTTON,b===WATER?1:2);set(j,AIR);return}
     if(t===BRINE&&b===ROCK&&heat[j]>=58){evaporate(i);return}
     if(b===LAVA||b===FIRE){
      if(t===COTTON)set(i,attr[i]?COTTON:FIRE);
      if(t===SNOW)set(i,WATER);
      if(t===BRINE){if(b===LAVA)quench(j,i);else{set(j,AIR);evaporate(i)}}
      return;
     }
    }
    if(t===SNOW||(t===COTTON&&!attr[i])){
     if(t===SNOW&&rand(700)===0){set(i,WATER);heat[i]=60;return}
     if(time%3)return;
     if((t===SNOW||!below||!grid[base])&&room&&!grid[next]&&rand(3)===0){swap(i,next);return}
    }
   }
   if(t===ROCK||t===WOOD||t===STEM||t===PETAL||t===ICE||t===ROCKET||t===CORN||t===SEED||t===POP||t===COPY||t===WATER){
    let thermal=0,wet=-1;
    for(const d of around){
     if((x===0&&d===-1)||(x===W-1&&d===1))continue;
     const j=i+d,b=grid[j];
     if(b===FIRE||(b===LAVA&&t!==ICE))thermal=100;
     if(t===SEED&&b===COTTON&&attr[j]===1)wet=j;
     if(t!==ICE&&b===ROCK&&heat[j]>thermal)thermal=heat[j];
     if(t===CORN&&b===CORN)thermal=Math.max(thermal,heat[j]-4);
     if(t===WATER&&b===LAVA){quench(j,i);return}
     if(b===WATER)wet=j;
     if(t===ICE&&!b&&grid[j+d]===FIRE&&Math.abs((j+d)%W-x)<=2&&rand(12)===0)thermal=100;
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
    if(t===ROCK){
     // Limit transfer both per tick and per cell, even along the scan direction.
     const target=Math.max(0,thermal>55?Math.max(55,thermal-9):thermal-1);
     heat[i]=Math.max(heat[i]-3,Math.min(target,heat[i]+4));
     return;
    }
    if(t===WOOD&&wet>=0){
     if(!damp[i]&&thermal)soak(i);
     damp[i]=210;
    }
    // A short flash near a stone should not light a wood base or a fuse.
    if((t===WOOD||t===ROCKET)&&thermal<100){
     heat[i]=thermal>=58&&!damp[i]?Math.min(60,heat[i]+1):Math.max(0,heat[i]-2);
     if(heat[i]<45)thermal=0;
    }
    if(t===SEED&&wet>=0){
     // A fresh drop in a salty seed bed cannot start germination.
     let salty=false;
     disk(x,Math.floor(i/W),4,j=>{if(grid[j]===BRINE||grid[j]===SALT||grid[j]===COTTON&&attr[j]===2)salty=true});
     if(!salty)sprout(i);
     return;
    }
    if(t===SEED&&below&&grid[base]===SOIL)return;
    if(t===ICE&&wet>=0&&!heat[wet]&&!thermal){
     iceContacts++;
     const isolated=!around.some(d=>grid[wet+d]===WATER&&Math.abs((wet+d)%W-wet%W)<=1);
     if(rand(isolated?20:freezeInterval)===0)set(wet,ICE);
    }
    if(t===WATER){
     if(heat[i])heat[i]--;
     if(thermal===100)soak(i);
     else if(thermal>=58){evaporate(i);return}
    }else{
     if(t===ROCKET){
      // Direct taps fire immediately. Heat and adjacent shells light a short fuse.
      if(!attr[i]&&thermal>=35)attr[i]=9+rand(12);
      if(attr[i]&&--attr[i]===0){ignite(i);return}
      thermal=0;
     }
     if(t===CORN){
      if(!attr[i])attr[i]=55+rand(150);
      if(carried&&thermal===100)catchHeat(i);
      if(thermal>=15||heat[i]>=30)heat[i]=Math.min(255,heat[i]+1);
      else if(heat[i]&&time%4===0)heat[i]--;
      if(heat[i]>=attr[i]){ignite(i);return}
      thermal=0;
     }
     if(thermal>=35&&(t!==POP||thermal===100))ignite(i);
     if(!mobile(t)||grid[i]!==t)return;
    }
   }
   if(t===LAVA){
    for(const d of around){
     const j=i+d,b=grid[j];
     if(Math.abs(j%W-x)>1||!(b===ICE||b===WATER||b===BRINE))continue;
     quench(i,j);
     return;
    }
    if(time%3)return;
   }
   if(t===FIRE){
    for(const d of around){
     const j=i+d;
     if(grid[j]===WATER&&Math.abs(j%W-x)<=1){soak(j);set(j,STEAM,18);return}
    }
    if(carried){if(--attr[i]===0)set(i,AIR);return}
    // Rising air lifts loose grains above the flame. Stacked fire only acts at the surface.
    if(onBoard(i,above)&&grid[above]!==FIRE&&rand(3)===0){
     const dx=rand(5)-2,cross=across===1?x:Math.floor(i/W);
     let j=i+dx*across;
     if(cross+dx>=0&&cross+dx<span)for(let k=1;k<=8;k++){
      j-=down;
      if(!onBoard(j+down,j)||!onBoard(j,j-down))break;
      if(!grid[j])continue;
      const t=grid[j];
      if((t===ASH||t===SNOW||t===COTTON&&!attr[j]||t===SAND||t===POP||t===SEED)&&moved[j]!==time){
       const drift=j-down+(Math.sign(dx)||side)*across;
       let top=onBoard(j,drift)&&!grid[drift]?drift:j-down;
       if(!grid[top]){
        for(let lift=0;lift<3&&onBoard(top,top-down)&&!grid[top-down];lift++)top-=down;
        swap(j,top);
       }
      }
      break;
     }
    }
   }
   if(t===STEAM||t===FIRE){
    if(--attr[i]===0||!onBoard(i,above)){set(i,AIR);return}
    if(t===FIRE&&fuel[i]&&attr[i]===44&&rand(8)===0){set(i,ASH);return}
    if(t===FIRE&&attr[i]>44)return;
    if(carried)return;
    if(t===STEAM&&(grid[above]===WATER||grid[above]===BRINE)){swap(i,above);return}
    const j=above+side*across;
    if(room&&!grid[j]&&rand(3)===0)swap(i,j);
    else if(!grid[above])swap(i,above);
    return;
   }
   if(carried)return;
   // Cooled grains settle through sand and liquids, while steam rises past them.
   if(t===GRAVEL&&attr[i])attr[i]--;
   const liquid=t===WATER||t===LAVA||t===BRINE;
   const can=j=>!grid[j]||(grid[j]===WATER&&((!liquid&&t!==POP)||t===BRINE))||
    (t===GRAVEL&&(grid[j]===BRINE||grid[j]===STEAM||grid[j]===SALT||grid[j]===LAVA||grid[j]===SAND));
   if(t===BRINE&&below&&grid[base]===WATER&&room&&
      grid[next]===WATER&&grid[base+side*across]===WATER&&rand(3)===0){
    swap(i,base+side*across);return;
   }
   const cross=across===1?x:Math.floor(i/W);
   if(below&&can(base)){swap(i,base);return}
   if(below)for(let s=side,k=0;k<2;k++,s=-s){
    if(cross+s<0||cross+s>=span)continue;
    const offset=s*across;
    if(can(base+offset)&&(!liquid||can(i+offset))){swap(i,base+offset);return}
   }
   if(!liquid)return;
   if(!below&&t!==BRINE){
    if(room&&!grid[next])swap(i,next);
    return;
   }
   for(let s=side,k=0;k<2;k++,s=-s){
    let a=cross;
    for(let l=0;l<4&&a+s>=0&&a+s<span&&can(i+(a-cross+s)*across);l++){
     a+=s;
     if(below&&can(base+(a-cross)*across))break;
    }
    if(a!==cross){swap(i,i+(a-cross)*across);return}
   }
  }
  // Short, uneven currents lift grains through the liquid. Every intervening
  // cell must be open to the current, even at the thin edge of a wall.
  function agitate(){
   const phase=36-stir--,strength=Math.min(1,(36-phase)/12);
   for(let x=0;x<W;x++){
    const wave=Math.sin(x*.127+phase*.14);
    for(let i=x;i<N;i+=W){
     const t=grid[i];
     if(!(powder(t)||t===WATER||t===BRINE)||moved[i]===time)continue;
     const lift=Math.random()<strength*(.6+.34*wave);
     const step=lift?-W:Math.cos(phase*.26+i/N*8)>0?1:-1;
     const distance=1+rand(3);
     let dest=i;
     for(let k=0;k<distance;k++){
      const j=dest+step,v=grid[j];
      if(!onBoard(dest,j)||v&&v!==SAND&&v!==WATER&&v!==BRINE)break;
      if(v&&moved[j]===time)break;
      dest=j;
     }
     if(dest!==i)swap(i,dest);
    }
   }
  }
  // Accumulate fan and black hole velocity for the vortex pass. A particle may only move
  // once per tick, so overlapping winds must agree before moving it.
  const windX=new Float32Array(N),windY=new Float32Array(N);
  const fanReach=92,fanRadius=d=>11+d*.27,fanPower=d=>6*(1-d/fanReach)**1.45;
  const reach=104,inward=d=>Math.max(-.48,Math.min(.64,(d-23)/32));
  const swirlScale=(d,p)=>5.5*(1-d/reach)/(d*Math.sqrt(1+p*p));
  // The core of the jet deflects the vortex. At the fringe it bends
  // back into the circulating air instead of forming a pocket at the fan.
  const swirlWeight=(x,y)=>1/(1+.85*(x*x+y*y));
  const carriedAt=new Uint32Array(N);
  function catchHeat(i){
   if(grid[i]===ROCKET&&!attr[i])attr[i]=9+rand(12);
   if(grid[i]===CORN)heat[i]=Math.max(30,heat[i]);
  }
  function carryWind(i,j){
   // A momentary contact counts even if the two cells separate in this gust.
   const t=grid[i];
   if(t===FIRE||t===LAVA||t===CORN||t===ROCKET){
    for(const d of around){
     const k=i+d;
     if(!onBoard(i,k))continue;
     if(t===FIRE||t===LAVA)catchHeat(k);
     else if(grid[k]===FIRE||grid[k]===LAVA)catchHeat(i);
    }
   }
   swap(i,j);carriedAt[j]=time;
  }
  function blow({x,y,dir},collect=false){
   const [dx,dy]=directions[dir],reach=fanReach;
   // Process the leading edge first so a gust can lift a layer off a pile.
   for(let d=reach-1;d>=0;d--){
    const radius=fanRadius(d),strength=fanPower(d);
    for(let k=-Math.floor(radius);k<=radius;k++){
     const a=x+d*dx-k*dy,b=y+d*dy+k*dx;
     if(!inside(a,b))continue;
     const i=a+b*W;
     if(!mobile(grid[i])||moved[i]===time)continue;
     const speed=strength*(1-(k/radius)**2);
     if(collect){
      windX[i]+=dx*speed;windY[i]+=dy*speed-(dx?speed*.24:0);
      continue;
     }
     const steps=Math.floor(speed+Math.random());
     if(!steps)continue;
     const lift=dx&&Math.random()<.8*(1-d/reach)?1:0;
     let target=i;
     for(let n=1;n<=steps;n++){
      const tx=a+n*dx,ty=b+n*dy-lift*Math.ceil(n/3);
      if(ty<0){target=-1;break}
      if(!inside(tx,ty)||grid[tx+ty*W])break;
      target=tx+ty*W;
     }
     if(target<0)set(i,AIR);
     else if(target!==i)carryWind(i,target);
     else if(lift&&b>0&&!grid[i-W])carryWind(i,i-W);
    }
   }
  }
  // Counterclockwise in screen coordinates. Wind curls inward at the rim
  // and turns outward near the quiet eye, so grains keep circulating.
  function typhoon({x,y},mixed){
   const reverse=time%2===0;
   const left=Math.max(0,x-reach),right=Math.min(W-1,x+reach);
   const top=Math.max(0,y-reach),bottom=Math.min(H-1,y+reach);
   for(let b=reverse?bottom:top;b>=top&&b<=bottom;b+=reverse?-1:1){
    const v=b-y,step=v>=0?-1:1;
    // Work from the leading side to lift grains packed against the floor.
    for(let a=step<0?right:left;a>=left&&a<=right;a+=step){
     const i=a+b*W;
     if(!grid[i]||moved[i]===time||!mobile(grid[i]))continue;
     const u=a-x,d=Math.sqrt(u*u+v*v);
     if(d<4||d>=reach)continue;
     // Pull in sooner, with a small outward current close to the eye.
     const radial=inward(d),weight=mixed?swirlWeight(windX[i],windY[i]):1;
     const scale=swirlScale(d,radial)*weight;
     const dx=(v-u*radial)*scale+(mixed?windX[i]:0);
     const dy=(-u-v*radial)*scale+(mixed?windY[i]:0);
     const length=Math.sqrt(dx*dx+dy*dy);
     const n=Math.min(7,Math.floor(length+Math.random()));
     if(!n){if(mixed&&(windX[i]||windY[i]))carriedAt[i]=moved[i]=time;continue}
     let dest=i;
     for(let k=1;k<=n;k++){
      const tx=a+Math.round(k*dx/length),ty=b+Math.round(k*dy/length);
      const j=tx+ty*W;
      if(!inside(tx,ty)||grid[j])break;
      dest=j;
     }
     if(dest===i){
      // A crowded ring needs some lateral escape. Try the leading side
      // first, then drift across the flow without displacing solid walls.
      const sx=Math.sign(dx),sy=Math.sign(dy);
      const horizontal=Math.abs(dx)>=Math.abs(dy);
      const forward=horizontal?sx:sy*W,side=horizontal?W:1;
      const sign=rand(2)?1:-1;
      for(const step of [forward,forward+side*sign,forward-side*sign,side*sign,-side*sign]){
       const j=i+step;
       if(!onBoard(i,j)||grid[j])continue;
       if(weight<.35&&(j%W-a)*windX[i]+(Math.floor(j/W)-b)*windY[i]<-.5)continue;
       if(Math.abs(step)>1&&Math.abs(step)!==W&&grid[i+forward]&&grid[j-forward])continue;
       dest=j;break;
      }
     }
     if(dest!==i)carryWind(i,dest);
     else if(mixed&&(windX[i]||windY[i]))carriedAt[i]=moved[i]=time;
    }
   }
  }
  // A moving grain remains a real grid cell. Erasing, picking up or moving it
  // by another tool cancels its old trajectory in set().
  function fly(i,p){
   const x=i%W,y=Math.floor(i/W);
   const steps=Math.ceil(Math.max(Math.abs(p.vx),Math.abs(p.vy)));
   let dest=i;
   for(let n=1;n<=steps;n++){
    const a=x+Math.round(p.vx*n/steps),b=y+Math.round(p.vy*n/steps);
    if(!inside(a,b))break;
    const obstacle=grid[a+b*W];
    if(obstacle&&!(grid[i]===GRAVEL&&(obstacle===WATER||obstacle===BRINE)))break;
    dest=a+b*W;
   }
   if(dest===i){flying.delete(i);return}
   swap(i,dest);
   p.vx=p.vx*.93+gx*.26;
   p.vy=p.vy*.94+gy*.26;
   if(--p.life>0)flying.set(dest,p);
  }
  function blast({x,y}){
   // Collect first, so displaced cells cannot be blasted a second time.
   const cells=[];
   const radius=22;
   disk(x,y,radius,(i,a,b)=>{
    if(!grid[i])return;
    const u=a-x,v=b-y,d=Math.hypot(u,v);
    const strength=(1-d/radius)**1.3;
    if(!strength)return;
    // A solid core fractures reliably. In the outer band the pressure
    // falls below the breaking threshold of more and more particles.
    if(!mobile(grid[i])&&d>14&&Math.random()>(radius-d)/(radius-14))return;
    if(grid[i]===ROCK)set(i,SAND);
    else if(grid[i]===ICE)set(i,SNOW);
    else if(grid[i]===ASH){if(Math.random()<.8*strength){set(i,AIR);return}}
    else if(!mobile(grid[i])){set(i,AIR);return}
    const water=grid[i]===WATER||grid[i]===BRINE;
    if(water&&Math.random()<.38*strength)set(i,STEAM,34+rand(18));
    cells.push({i,a,b,u,v,d,water,strength});
   });
   cells.sort((a,b)=>a.b-b.b||b.d-a.d);
   for(const {i,a,b,u,v,d,water,strength} of cells){
    if(powder(grid[i])){
     // Lift even grains lying below the charge, where a radial push hits the floor.
     const speed=(8+Math.random()*.5)*strength*(grid[i]===GRAVEL ? .85 : 1);
     const vx=speed*(u/(d||1)+(Math.random()-.5)*.16);
     const vy=-speed*(.68+Math.max(0,-v/(d||1))*.55+Math.random()*.32);
     fly(i,{vx,vy,life:19});
     continue;
    }
    const power=Math.floor((21+rand(7))*strength+Math.random());
    const vx=u/(d||1),vy=water?Math.min(-.55,v/(d||1)-.65):v/(d||1);
    for(let n=power;n>0;n--){
     const tx=a+Math.round(vx*n),ty=b+Math.round(vy*n);
     if(inside(tx,ty)&&!grid[tx+ty*W]){swap(i,tx+ty*W);break}
    }
   }
  }
  // Fractional pulls become less frequent near the edge, as with the fan.
  function pull(d,range){
   return d>=range?0:Math.floor(force(d,range)+Math.random());
  }
  function force(d,range){
   return d>=range?0:4*(1-d/range)**1.35;
  }
  // Keep fractional suction until the combined wind has a direction.
  function suction(d){return force(d,42)/d}
  function collectHole({x,y}){
   disk(x,y,42,(i,a,b)=>{
    if(!mobile(grid[i])||moved[i]===time)return;
    const u=x-a,v=y-b,d=Math.hypot(u,v);
    if(d<5){set(i,AIR);return}
    const speed=suction(d);
    windX[i]+=u*speed;windY[i]+=v*speed;
   });
  }
  function absorb({x,y}){
   for(let j=clouds.length-1;j>=0;j--){
    const c=clouds[j],dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy);
    if(d<5){clouds.splice(j,1);continue}
    const n=pull(d,42);
    c.x+=Math.round(n*dx/d);c.y+=Math.round(n*dy/d);
   }
   disk(x,y,42,(i,a,b)=>{
    if(!grid[i])return;
    const u=x-a,v=y-b,d=Math.hypot(u,v);
    if(d<5){set(i,AIR);return}
    if(moved[i]===time)return;
    const n=pull(d,mobile(grid[i])?42:26);
    let dest=i;
    for(let k=1;k<=n;k++){
     const j=a+Math.round(k*u/d)+(b+Math.round(k*v/d))*W;
     if(grid[j])break;
     dest=j;
    }
    if(dest!==i)swap(i,dest);
   });
  }
  function tick(){
   time++;axes();
   // Small patches freeze readily. Limit growth across a long shoreline so
   // it cannot replace an entire lava pour while the player is melting ice.
   freezeInterval=Math.max(36,iceContacts*7);
   iceContacts=0;
   for(let j=effects.length-1;j>=0;j--){
    const e=effects[j];
    if(e.type==='launch'){if(e.delay>0){e.delay--;continue}e.x+=e.dx;e.y-=e.dy}
    if(--e.life>0)continue;
    effects.splice(j,1);
    if(e.type==='launch'){const stars=fx('shell',e.x,e.y,78+rand(19),e.color);if(stars){stars.kind=rand(4);stars.inner=palette[1+rand(9)]}sound('fireworks')}
   }
   if(flakes.length)drift();
   weather();grow();
   if(flying.size)for(const [i,p] of [...flying])if(flying.get(i)===p)fly(i,p);
   const mixed=tools.some(o=>o.on&&o.t==='typhoon')&&tools.some(o=>o.on&&(o.t==='fan'||o.t==='hole'));
   if(mixed){
    windX.fill(0);windY.fill(0);
    for(const o of tools)if(o.on){
     if(o.t==='fan')blow(o,true);
     if(o.t==='hole')collectHole(o);
    }
    for(const o of tools)if(o.on&&o.t==='typhoon')typhoon(o,true);
   }
   for(let k=tools.length-1;k>=0;k--){
    const o=tools[k];
    if(!o.on)continue;
    if(o.t==='bomb'){
     const dx=across===W?down:0,dy=across===1?down/W:0;
     if(!o.held&&inside(o.x+9*dx,o.y+9*dy)&&!grid[(o.y+8*dy)*W+o.x+8*dx]){
      o.x+=dx;o.y+=dy;
     }
     if(--o.life===0){
      tools.splice(k,1);blast(o);fx('blast',o.x,o.y,22,'#ffac30');sound('boom');
     }else if(o.life%30===0)sound(o.life/30);
    }else if(o.t==='fan')blow(o);
    else if(o.t==='typhoon'&&!mixed)typhoon(o,false);
    else if(o.t==='hole')absorb(o);
   }
   if(stir)agitate();
   const depth=across===1?H:W;
   for(let row=depth-1;row>=0;row--){
    const inc=rand(2)?1:-1;
    const start=(down>0?row:depth-1-row)*Math.abs(down);
    for(let col=inc>0?0:span-1;col>=0&&col<span;col+=inc){
     const i=start+col*across;
     const t=grid[i];
     if(!t)continue;
     if(moved[i]!==time)update(i,i%W,t);
     // Advection replaces gravity, never a fuse, heat transfer or lifetime.
     else if(carriedAt[i]===time&&(t===CORN||t===ROCKET||t===FIRE||t===STEAM||t===BRINE||t===WATER))
      update(i,i%W,t,true);
    }
   }
  }
  return {grid,attr,heat,tools,clouds,flakes,effects,plants,cloud,near,strike,paint,grab,drop,put,tick,gravity,mix,settle,get mixing(){return stir>0},get time(){return time}};
 }
 return {W,H,create,palette,directions,AIR,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,RAIN,STORM,ROCKET,CORN,COPY,STEM,PETAL,POP,STEAM,ASH,SALT,BRINE,COTTON,SNOW,GRAVEL,BLIZZARD};
})();
