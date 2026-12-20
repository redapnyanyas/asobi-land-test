'use strict';
(() => {
 const art={}, seasons={};
 const sheets=[
  [
   ['halloween','おばけ こうもり みいら まじょのねこ'],
   ['christmas','となかい くりすますのくつした べる さんたのぼうし'],
   ['newyear','はごいた だるま こま しめかざり'],
   ['birthday','おたんじょうびけーき さんかくぼうし くらっかー ふうせん']
  ],[
   ['setsubun','ふくまめ えほうまき あおおに ひいらぎいわし'],
   ['hina','おだいりさま おひなさま ぼんぼり ひしもち'],
   ['kodomo','かぶと かしわもち ちまき きんたろう'],
   ['tanabata','ささかざり たんざく おりひめ ひこぼし']
  ],[
   ['matsuri','ちょうちん きんぎょすくい よーよー りんごあめ'],
   ['beach','うきわ ぱらそる びーちぼーる しゅのーける'],
   ['snow','すきー ゆきかきすこっぷ かまくら すのーぶーつ'],
   ['autumn','もみじ いちょう かしわのは きいろいはっぱ']
  ],[
   ['halloween','かぼちゃらんたん くろねこ がいこつ まじょのぼうし'],
   ['tanabata','たなばたのささ わかざり ふきながし ほしかざり'],
   ['matsuri','やたい うちわ おまつりのげた はっぴ'],
   ['kodomo','あかいこいのぼり みどりのこいのぼり あおいこいのぼり おりがみかぶと']
  ]
 ];
 sheets.forEach((rows,i)=>rows.forEach(([key,text],row)=>{
  const names=text.split(' ');
  (seasons[key]??=[]).push(...names);
  names.forEach((name,j)=>{art[name]={name,atlasAsset:'sticker-art-0'+(i+1)+'.webp',cell:row*4+j};});
 }));
 window.StickerArt=art;window.StickerSeason=seasons;
})();
