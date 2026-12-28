const SandScenes=(()=>{
 const {W,H,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,STORM,ROCKET,CORN,COPY,SALT,BRINE,COTTON}=SandWorld;
 const maps=[
  {id:0,key:'free',name:'じゆうあそび',tool:SAND,tip:'すきな ものを えらんで かいてみよう'},
  {id:1,key:'house',name:'かじのおうち',tool:WATER,tip:'やねの ひに みずを かけてみよう'},
  {id:2,key:'volcano',name:'かざんのしま',tool:LAVA,tip:'やまの したの マグマだまりを おそう'},
  {id:3,key:'ice',name:'こおりのうみ',tool:LAVA,tip:'こおりに ようがんを のせてみよう'},
  {id:4,key:'flowers',name:'おはなをそだてよう',tool:WATER,tip:'じょうろに みずを いれてみよう'},
  {id:5,key:'rainbow',name:'にじいろのすな',tool:'erase',tip:'まんなかの いしを けそう'},
  {id:6,key:'fireworks',name:'はなびたいかい',tool:FIRE,tip:'はなびの さきに ひを つけよう'},
  {id:7,key:'popcorn',name:'ポップコーン',tool:FIRE,tip:'ピンクの コピーきに ひを つけよう'},
  {id:8,key:'thunder',name:'かみなり',tool:STORM,tip:'くもを ながおしで かみなり'},
  {id:9,key:'maze',name:'かぜのめいろ',tool:'fan',tip:'みぎうえの かぜで たねを とばそう'},
  {id:10,key:'factory',name:'おはなのこうじょう',tool:'erase',tip:'しおの ふたを けすか、みずを おそう'},
  {id:11,key:'stone',name:'いしをつくろう',tool:'bomb',tip:'いしの こなを ばくだんで とばそう'}
 ];
 function load(id,sound){
  const w=SandWorld.create(sound);
  const {put}=w;
  function rect(x,y,width,height,t,v){
   for(let a=x;a<x+width;a++)for(let b=y;b<y+height;b++)put(a,b,t,v);
  }
  function line(x,y,u,v,t,r=1){
   const steps=Math.max(Math.abs(x-u),Math.abs(y-v));
   for(let s=0;s<=steps;s++)rect(Math.round(x+(u-x)*s/steps)-r,Math.round(y+(v-y)*s/steps)-r,2*r+1,2*r+1,t);
  }
  function house(x,t){
   rect(x-26,91,53,49,t);rect(x+13,60,7,30,t);
   for(let a=-33;a<=33;a++)rect(x+a,61+Math.floor(Math.abs(a)*.87),1,32-Math.floor(Math.abs(a)*.87),t);
   rect(x-6,115,13,25,0);
   for(const side of [-1,1]){
    const mid=x+side*15;
    rect(mid-6,99,13,13,0);rect(mid,99,1,13,t);rect(mid-6,105,13,1,t);
   }
   rect(x-3,78,7,7,0);
  }
  switch(id){
   case 1:
    rect(0,140,W,10,SOIL);house(90,WOOD);
    for(let a=0;a<11;a++)rect(90+a,59+a,1,5,FIRE,100);
    break;
   case 2:{
    // A cutaway island. The ridges dip towards the vent and the flanks
    // continue under the sea. Rock attributes only identify strata for drawing.
    rect(0,82,W,H-82,WATER);
    for(let x=0;x<W;x++){
     const d=Math.abs(x-90);
     const rim=d<13?52-d:39+(d-13)*.89;
     const surface=Math.round(rim+Math.sin(d*.26)*Math.min(1,d/18));
     for(let y=surface;y<H;y++){
      const depth=y-surface;
      const layer=y>116?4:1+Math.floor((depth+2*Math.sin(x/8)+4)/(8+d*.03))%3;
      put(x,y,ROCK,layer);
     }
    }
    const vent=48,roof=108;
    rect(87,vent,7,roof-vent+1,0);
    for(let x=56;x<=124;x++)for(let y=roof;y<=140;y++){
     if(((x-90)/34)**2+((y-124)/16)**2<=1)put(x,y,LAVA);
    }
    // A pulse of magma supplied from below pushes a continuous column up
    // the conduit. Never cross a plug or eject from an empty chamber.
    const tick=w.tick;
    w.erupt=()=>{
     if(w.pressure||w.grid[124*W+90]!==LAVA)return false;
     w.pressure=158;w.surfaced=false;return true;
    };
    w.tick=()=>{
     tick();
     if(!w.pressure)return;
     w.pressure--;
     if(w.grid[124*W+90]!==LAVA){w.pressure=0;return}
     for(let x=87;x<=93;x++){
      let y=120;
      while(y>=32&&w.grid[y*W+x]===LAVA)y--;
      if(y>=39){
       if(!w.grid[y*W+x])put(x,y,LAVA);
       continue;
      }
      if(y<32||w.grid[y*W+x])continue;
      w.surfaced=true;
      const dx=(x-90)*.48+(Math.random()-.5)*.9;
      w.eject(x,y,dx,-3.8-Math.random()*1.1);
     }
    };
    break;
   }
   case 3:
    rect(0,87,W,63,WATER);
    for(let a=-62;a<=62;a++){
     const top=Math.round(25+Math.abs(a)*1.05+9*Math.sin(a*.16));
     rect(90+a,top,1,134-Math.abs(a)*.54-top,ICE);
    }
    break;
   case 4:
    // Side view. The spout descends into a perforated rose. No scripted drops.
    line(31,19,22,60,ROCK,2);line(22,60,76,77,ROCK,2);
    line(31,27,12,25,ROCK);line(12,25,7,45,ROCK);line(7,45,24,54,ROCK);
    line(86,35,79,65,ROCK,2);
    line(79,65,125,85,ROCK,2);line(76,77,111,92,ROCK,2);
    line(111,92,111,102,ROCK);line(125,85,147,93,ROCK);
    line(147,93,147,102,ROCK);rect(110,101,39,3,ROCK);
    for(const x of [116,129,142]){
     rect(x,101,x===142?2:1,3,0);
     put(x,140,SEED);
    }
    rect(0,141,W,9,SOIL);
    break;
   case 5:
    for(const s of [-1,1]){
     const edge=90+s*62,neck=90+s*9;
     line(edge,10,edge,31,ROCK,2);line(edge,31,neck,72,ROCK,2);
     line(neck,72,edge,113,ROCK,2);line(edge,113,edge,141,ROCK,2);
     w.tools.push({x:90+s*37,y:130,t:'fan',dir:s<0?0:2,on:false});
    }
    rect(26,140,129,5,ROCK);rect(26,8,129,5,ROCK);
    rect(81,70,19,5,ROCK);
    for(let y=15;y<70;y++){
     const half=Math.floor(58-Math.max(0,y-29)*1.29);
     rect(90-half,y,half*2+1,1,SAND,1+Math.floor((y-15)/7));
    }
    break;
   case 6:
    rect(0,140,W,10,ROCK);
    for(let x=26;x<170;x+=32){
     rect(x-6,131,13,9,WOOD);rect(x-4,120,9,11,ROCKET);
     rect(x-6,118,2,13,ROCK);rect(x+5,118,2,13,ROCK);
    }
    break;
   case 7:
    rect(41,105,98,4,ROCK);rect(41,70,4,36,ROCK);rect(135,70,4,36,ROCK);
    rect(25,74,19,5,ROCK);rect(136,74,19,5,ROCK);
    for(let x=50;x<=130;x+=8)rect(x,102,3,3,CORN);
    rect(68,120,44,4,COPY);
    break;
   case 10:{
    // Two metered hoppers feed separate mixing tanks. The seed beds have
    // no direct opening to the salt, even while waiting for the water.
    const beds=[14,34,54,74,106,126,146,166];
    w.beds=beds;
    rect(64,3,53,21,ROCK);rect(68,7,45,4,COPY,WATER);
    rect(68,11,45,10,WATER);
    rect(88,21,5,129,ROCK);
    for(const sign of [-1,1]){
     const X=d=>90+sign*d;
     line(X(3),24,X(50),50,ROCK,2);
     const left=Math.min(X(7),X(83));
     rect(left-3,46,3,32,ROCK);rect(left+77,46,3,32,ROCK);
     rect(left-3,73,83,5,ROCK);
     rect(left,71,77,2,WATER);
     rect(left-3,141,83,5,ROCK);
     rect(left-3,121,3,20,ROCK);rect(left+77,121,3,20,ROCK);
     rect(left,136,77,5,COTTON);
    }
    for(const x of beds)put(x,135,SEED);
    rect(133,5,40,29,ROCK);rect(137,9,32,5,COPY,SALT);rect(137,14,32,16,SALT);
    const waterGate=t=>{for(const x of [68,95])rect(x,21,18,3,t)};
    const saltGate=t=>rect(137,30,32,4,t);
    w.startWater=()=>{
     if(w.flowing)return;
     w.flowing=true;w.fillAt=w.time;waterGate(0);
    };
    w.openSalt=()=>{
     if(w.saltOpen||w.flowing)return;
     w.saltOpen=true;saltGate(0);w.startWater();
    };
    const tick=w.tick;
    w.tick=()=>{
     tick();
     if(!w.flowing)return;
     const age=w.time-w.fillAt;
     if(age===23){
      waterGate(ROCK);
      if(w.saltOpen)saltGate(ROCK);
     }
     // Screened outlets draw the denser liquid first, never solid salt.
     // Both tanks use the same rule, regardless of which gate was opened.
     if(age<105||age%2||age>280)return;
     for(const left of [7,97]){
      const fresh=[],brine=[];
      for(let y=72;y>=54;y--)for(let x=left;x<left+77;x++){
       const j=y*W+x;
       if(w.grid[j]===BRINE)brine.push(j);
       else if(w.grid[j]===WATER)fresh.push(j);
      }
      for(const x of beds){
       if(x<left||x>=left+77||w.grid[77*W+x]!==ROCK||w.grid[78*W+x])continue;
       const j=brine.shift()??fresh.shift();
       if(j===undefined)break;
       put(x,78,w.grid[j],w.attr[j]);put(j%W,Math.floor(j/W),0);
      }
     }
    };
    break;
   }
   case 11:
    for(const sign of [-1,1]){
     const X=d=>90+d*sign,t=sign<0?WATER:LAVA;
     rect(X(61)-19,9,39,4,ROCK);
     rect(X(79)-2,10,5,47,ROCK);rect(X(43)-2,10,5,21,ROCK);
     rect(X(61)-15,13,31,9,COPY,t);
     rect(X(61)-15,22,31,8,t);
     line(X(79),55,X(11),99,ROCK,2);
     line(X(42),29,X(9),51,ROCK,2);
     rect(X(51)-2,107,5,37,ROCK);
    }
    rect(37,140,107,5,ROCK);
    break;
   case 9:
    // Open ends alternate. Only wind and gravity move the copied grains.
    rect(9,4,4,145,ROCK);rect(167,79,4,70,ROCK);
    // A separate wind chute ends over a shallow pool with soil underneath.
    rect(98,0,3,28,ROCK);rect(101,25,43,3,ROCK);rect(137,28,4,50,ROCK);
    rect(173,4,4,75,ROCK);rect(137,76,40,4,ROCK);
    rect(141,73,32,3,SOIL);rect(141,69,32,4,WATER);
    line(174,19,158,31,ROCK,1);
    put(135,24,SEED);
    w.tools.push({x:112,y:16,t:'fan',dir:0,on:false,starter:true});
    rect(9,46,100,4,ROCK);rect(71,90,100,4,ROCK);
    rect(9,147,162,3,ROCK);
    // Stone sleeves leave a five-cell outlet below each circular copier.
    for(const [cx,color] of [[47,1],[64,2],[81,3]]){
     for(let dx=-7;dx<=7;dx++)for(let dy=-7;dy<=7;dy++){
      const r2=dx*dx+dy*dy;
      if(r2<=30)put(cx+dx,13+dy,COPY,SAND+256*color);
      else if(r2<=51&&(dy<0||Math.abs(dx)>2))put(cx+dx,13+dy,ROCK);
     }
    }
    // A few grains show the path before the first new grains reach the outlet.
    for(const [x,y,c] of [[46,22,1],[63,22,2],[80,22,3],[97,32,3],[119,46,1],[120,67,2],[96,72,3],[70,79,1],[55,101,2],[60,132,3],[90,131,1],[112,124,2]])rect(x,y,4,2,SAND,c);
    for(const [x,y,dir] of [[40,43,0],[134,82,2],[43,137,0]])w.tools.push({x,y,dir,t:'fan',on:true});
    w.tools.push({x:126,y:120,t:'hole',on:true});
    break;
   case 8:
    rect(0,140,W,10,SOIL);
    house(45,WOOD);house(135,ROCK);
    w.cloud(45,26,STORM);w.cloud(135,26,STORM);
    break;
  }
  return w;
 }
 return {maps,load};
})();
