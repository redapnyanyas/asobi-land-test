/* Shared image validation and safe rendering. */
const AsobiSecurity=(()=>{
 const maxBytes=32*1024*1024,maxPixels=50000000;

function rasterData(v,limit,pixels){
 if(typeof v!=='string'||v.length>limit||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v))return false;
 const start=v.indexOf(',')+1;
 if((v.length-start)%4!==0)return false;
 try{
  const h=atob(v.slice(start,start+44));
  if(v.startsWith('data:image/jpeg;'))return h.startsWith('\xff\xd8\xff');
  if(v.startsWith('data:image/webp;'))return h.startsWith('RIFF')&&h.slice(8,12)==='WEBP'&&['VP8 ','VP8L','VP8X'].includes(h.slice(12,16));
  if(!h.startsWith('\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR')||h.length<24)return false;
  const d=new DataView(Uint8Array.from(h,c=>c.charCodeAt(0)).buffer);
  const w=d.getUint32(16),height=d.getUint32(20);
  return w>0&&height>0&&w*height<=pixels;
 }catch{return false}
}
 const storedImage=v=>rasterData(v,maxBytes,maxPixels);
 const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 async function checkFile(file){
  if(!file||!file.size||file.size>maxBytes)throw Error('画像サイズが大きすぎます');
  const b=new Uint8Array(await file.slice(0,32).arrayBuffer());
  const at=(i,s)=>[...s].every((c,j)=>b[i+j]===c.charCodeAt(0));
  const png=b[0]===137&&at(1,'PNG')&&b[4]===13&&b[5]===10&&b[6]===26&&b[7]===10;
  const jpg=b[0]===255&&b[1]===216&&b[2]===255;
  const gif=at(0,'GIF87a')||at(0,'GIF89a');
  const webp=at(0,'RIFF')&&at(8,'WEBP');
  const heif=at(4,'ftyp')&&['heic','heix','hevc','hevx','mif1','msf1','avif','avis'].some(s=>at(8,s));
  const bmp=at(0,'BM');
  if(!(png||jpg||gif||webp||heif||bmp))throw Error('対応していない画像です');
  if(png&&b.length>=24){const d=new DataView(b.buffer);if(d.getUint32(16)*d.getUint32(20)>maxPixels)throw Error('画像が大きすぎます')}
  if(gif&&b.length>=10){const d=new DataView(b.buffer);if(d.getUint16(6,true)*d.getUint16(8,true)>maxPixels)throw Error('画像が大きすぎます')}
 }
 // Strict img-src pages can decode without a blob: URL.
 async function bitmap(file){
  await checkFile(file);
  const im=await createImageBitmap(file);
  if(!im.width||!im.height||im.width*im.height>maxPixels){im.close();throw Error('画像が大きすぎます')}
  return im;
 }
 async function load(file){
  await checkFile(file);
  const url=URL.createObjectURL(file);
  try{return await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>maxPixels)reject(Error('画像が大きすぎます'));else resolve(im)};im.onerror=()=>reject(Error('画像を開けません'));im.src=url})}finally{URL.revokeObjectURL(url)}
 }
 async function resize(file,size){const im=await load(file),cv=document.createElement('canvas'),k=Math.min(1,size/Math.max(im.width,im.height));cv.width=Math.max(1,Math.round(im.width*k));cv.height=Math.max(1,Math.round(im.height*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/png')}
 function records(key,valid){try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(valid):[]}catch{return []}}
 return {load,bitmap,resize,storedImage,escapeHTML,records};
})();
