const SandScenes=(()=>{
 const {W,H,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,STORM,ROCKET,CORN,COPY,SALT,COTTON,BLIZZARD}=SandWorld;
 const maps=[
  {id:0,key:'free',name:'じゆうあそび',tool:SAND,tip:'すきな ものを えらんで かいてみよう'},
  {id:12,key:'bottle',name:'ゆらゆらボトル',tool:SAND,tip:'「かたむき」を オンにしてみよう'},
  {id:1,key:'house',name:'かじのおうち',tool:WATER,tip:'やねの ひに みずを かけてみよう'},
  {id:2,key:'volcano',name:'かざんのしま',tool:BLIZZARD,tip:'ふぶきや みずで ようがんを とめて おうちを まもろう！'},
  {id:3,key:'ice',name:'こおりのうみ',tool:LAVA,tip:'こおりに ようがんを のせてみよう'},
  {id:4,key:'flowers',name:'おはなをそだてよう',tool:WATER,tip:'じょうろに みずを いれてみよう'},
  {id:5,key:'rainbow',name:'にじいろのすな',tool:'erase',tip:'まんなかの いしを けそう'},
  {id:6,key:'fireworks',name:'はなびたいかい',tool:FIRE,tip:'はなびの さきに ひを つけよう'},
  {id:7,key:'popcorn',name:'ポップコーン',tool:FIRE,tip:'ピンクの コピーきに ひを つけよう'},
  {id:8,key:'thunder',name:'かみなり',tool:STORM,tip:'くもを ながおしで かみなり'},
  {id:9,key:'maze',name:'かぜのめいろ',tool:'fan',tip:'ひだりうえの せんぷうきを おそう'},
  {id:10,key:'factory',name:'おはなのこうじょう',tool:'erase',tip:'みずを いれて しおを まぜよう'},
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
   case 12:{
    // A cork, a closed stone outline and loose layers of ordinary coloured sand.
    const bands=[1,2,3,4,5,7,8,9];
    for(let y=20;y<=143;y++){
     const half=y<33?23:y<62?23+Math.round(40*Math.sin((y-33)*Math.PI/58)):
      y<=123?63:43+Math.round(Math.sqrt(400-(y-123)**2));
     rect(90-half,y,2*half+1,1,ROCK);
     if(y>=139)continue;
     for(let x=95-half;x<=85+half;x++){
      const layer=y-103+Math.round(4*Math.sin(x*.069)+2*Math.cos(x*.14));
      if(layer>=0)put(x,y,SAND,bands[Math.min(bands.length-1,Math.floor(layer/5))]);
      else put(x,y,y>=76?WATER:0);
     }
    }
    rect(71,9,39,16,WOOD);rect(67,7,47,9,WOOD);
    rect(63,19,55,6,ROCK);
    break;
   }
   case 1:
    rect(0,140,W,10,SOIL);house(90,WOOD);
    for(let a=0;a<11;a++){rect(90+a,59+a,1,5,0);rect(90+a,59+a,1,5,FIRE)}
    break;
   case 2:{
    // A high left rim sends the overflow down the right slope. The shallow
    // pond cools the first wave, leaving a short window to save the house.
    rect(0,126,W,H-126,WATER);
    for(let x=4;x<=173;x++){
     const top=x<34?Math.round(28+(34-x)*3.65):
      x<52?28:x<104?Math.round(48+(x-52)*1.3):
      x<162?116:116+2*(x-162);
     rect(x,top,1,H-top,ROCK);
    }
    rect(35,35,17,35,LAVA);
    rect(40,68,7,36,LAVA);
    for(let x=25;x<=65;x++)for(let y=93;y<=126;y++)
     if(((x-45)/20)**2+((y-110)/16)**2<=1)put(x,y,LAVA);
    rect(105,116,19,7,WATER);
    rect(134,92,27,24,WOOD);
    for(let i=-17;i<=17;i++)rect(147+i,76+Math.abs(i),1,19-Math.abs(i),WOOD);
    rect(155,76,4,12,WOOD);
    rect(144,103,7,13,0);
    for(const x of [137,152]){
     rect(x,97,6,6,0);rect(x+3,97,1,6,WOOD);rect(x,100,6,1,WOOD);
    }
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
    // Perforated trays water the beds. All three plugs are ordinary rock.
    function tank(x,y,width,depth,wall=2){
     rect(x-2,y,2,depth+wall,ROCK);rect(x+width,y,2,depth+wall,ROCK);
     rect(x,y+depth,width,wall,ROCK);
    }
    for(const left of [6,96]){
     tank(left,74,78,16,3);
     tank(left,120,78,19,3);
     rect(left,136,78,3,COTTON);
     for(let x=left+9;x<left+78;x+=20){
      rect(x,90,1,3,0);
      put(x,135,SEED);
     }
    }
    tank(18,6,54,23);
    rect(18,16,54,13,WATER);
    for(let x=25;x<=65;x+=20)rect(x,29,2,2,0);
    tank(96,5,34,21);
    rect(96,11,34,15,WATER);
    tank(140,5,34,21);
    rect(140,8,34,18,SALT);
    // A sloping hopper lets loose salt reach the hole in the middle.
    for(let d=0;d<14;d++){
     rect(140+d,12+d,1,14-d,ROCK);
     rect(173-d,12+d,1,14-d,ROCK);
    }
    tank(112,41,47,24);
    line(102,31,121,50,ROCK);
    line(169,31,149,51,ROCK);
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
   case 9:{
    // One fan starts both journeys. A shelf separates the seed from the lava.
    const fan=(x,y,dir,on=true)=>w.tools.push({x,y,dir,t:'fan',on});
    fan(14,19,0,false);
    rect(28,3,150,3,ROCK);
    rect(29,18,41,3,ROCK);put(46,17,SEED);
    rect(29,23,3,11,ROCK);rect(32,31,22,3,ROCK);
    rect(48,27,3,4,ROCK);
    rect(32,27,16,4,LAVA);
    // A slow fall to the fireworks.
    rect(51,34,3,100,ROCK);rect(67,21,3,113,ROCK);
    rect(6,144,68,4,ROCK);rect(6,131,3,13,ROCK);rect(71,131,3,13,ROCK);
    rect(10,138,60,6,ROCKET);
    // Two long bends and a final descent to the flower bed.
    // Stone pockets hold the coloured sand under each ledge.
    function ledge(x,y,width,colors){
     rect(x,y,width,3,ROCK);
     for(let k=0;k<colors.length;k++){
      const middle=x+Math.floor(width*(k+.5)/colors.length);
      for(let row=0;row<7;row++){
       const half=6-row;
       rect(middle-half-1,y+3+row,2*half+3,1,ROCK);
       if(half>0)rect(middle-half+1,y+3+row,2*half-1,1,SAND,colors[k]);
      }
     }
    }
    ledge(70,35,64,[1,2,3,4]);
    fan(78,12,0);
    rect(175,4,3,72,ROCK);
    line(173,14,159,28,ROCK);
    fan(166,64,2);fan(151,13,1);
    ledge(106,76,72,[8,7,6,5]);
    ledge(70,117,56,[9,1,3]);
    fan(79,109,0);fan(89,59,1);
    rect(173,88,3,59,ROCK);
    rect(111,120,3,28,ROCK);
    rect(111,145,65,3,ROCK);
    rect(114,142,59,3,SOIL);rect(114,139,59,3,WATER);
    break;
   }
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
