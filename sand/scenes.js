const SandScenes=(()=>{
 const {W,H,SAND,WATER,FIRE,ICE,ROCK,SOIL,WOOD,SEED,LAVA,STORM,ROCKET,CORN,COPY}=SandWorld;
 const names=['じゆうあそび','かじのおうち','かざんのしま','こおりのうみ','おはなをそだてよう','にじいろのすな','はなびたいかい','ポップコーン','かみなり'];
 const choices=[SAND,WATER,LAVA,FIRE,WATER,SAND,FIRE,FIRE,STORM];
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
   case 2:
    rect(0,100,W,50,WATER);
    for(let a=-88;a<=88;a++){
     const y=40+Math.round(Math.max(0,Math.abs(a)-15)*1.17);
     rect(90+a,y,1,H-y,ROCK);
    }
    rect(79,35,22,42,LAVA);
    line(75,34,105,34,LAVA,3);
    break;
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
     line(90+s*20,16,90+s*20,39,ROCK,2);
     line(90+s*20,39,90+s*46,55,ROCK,2);
     line(90+s*46,55,90+s*46,140,ROCK,2);
     rect(90+s*20-5,15,11,5,ROCK);
    }
    rect(42,139,97,5,ROCK);
    for(let k=0;k<8;k++)rect(47,59+10*k,87,10,SAND,k+1);
    break;
   case 6:
    rect(0,140,W,10,ROCK);
    for(let x=26;x<170;x+=32){
     rect(x-4,131,9,9,WOOD);rect(x-2,118,5,13,ROCKET);
     for(let k=0;k<5;k++)rect(x-k,113+k,k*2+1,1,ROCKET);
    }
    break;
   case 7:
    rect(41,105,98,4,ROCK);rect(41,70,4,36,ROCK);rect(135,70,4,36,ROCK);
    rect(25,74,19,5,ROCK);rect(136,74,19,5,ROCK);
    for(let x=50;x<=130;x+=8)rect(x,102,3,3,CORN);
    rect(68,120,44,4,COPY);
    break;
   case 8:
    rect(0,140,W,10,SOIL);
    house(45,WOOD);house(135,ROCK);
    w.cloud(45,26,STORM);w.cloud(135,26,STORM);
    break;
  }
  return w;
 }
 return {names,choices,load};
})();
