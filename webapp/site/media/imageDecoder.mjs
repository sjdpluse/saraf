// Mobile browsers can reject Image.decode() even when the load event succeeds.
// Keep object URLs alive until both variants have been encoded.
export function loadImage(src){
  return new Promise((resolve,reject)=>{
    const image=new Image();
    const cleanup=()=>{clearTimeout(timer);image.onload=null;image.onerror=null};
    const fail=()=>{cleanup();image.src='';reject(Error('IMAGE_DECODE'))};
    const timer=setTimeout(fail,15000);
    image.onload=()=>{if(!image.naturalWidth||!image.naturalHeight)return fail();cleanup();resolve(image)};
    image.onerror=fail;
    image.src=src;
  });
}
function dataUrl(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    const timer=setTimeout(()=>{reader.abort();reject(Error('IMAGE_READ'))},15000);
    reader.onload=()=>{clearTimeout(timer);resolve(reader.result)};
    reader.onerror=reader.onabort=()=>{clearTimeout(timer);reject(Error('IMAGE_READ'))};
    reader.readAsDataURL(blob);
  });
}
export async function isHeif(file){
  if(/\.(heic|heif|heics|heifs|hif)$/i.test(file.name||'')||/^image\/hei[cf]/i.test(file.type))return true;
  try{
    const bytes=new Uint8Array(await file.slice(0,64).arrayBuffer());
    const tag=i=>String.fromCharCode(...bytes.subarray(i,i+4));
    if(tag(4)!=='ftyp')return false;
    for(let i=8;i+4<=bytes.length;i+=4)if(['heic','heix','hevc','hevx','heim','heis','hevm','hevs','mif1','msf1'].includes(tag(i)))return true;
  }catch{}
  return false;
}
export async function nativePhoto(file){
  let url;
  try{
    url=URL.createObjectURL(file);
    const image=await loadImage(url);
    return {image,close:()=>URL.revokeObjectURL(url)};
  }catch{if(url)URL.revokeObjectURL(url)}
  if(typeof createImageBitmap==='function'){
    try{const image=await createImageBitmap(file);if(image.width&&image.height)return {image,close:()=>image.close()};image.close()}catch{}
  }
  const image=await loadImage(await dataUrl(file));
  return {image,close:()=>{}};
}
export async function convertHeif(file){
  const {heicTo}=await import('heic-to/csp');
  return heicTo({blob:file,type:'image/jpeg',quality:.92});
}
export async function openPhoto(file,{native=nativePhoto,convert=convertHeif}={}){
  if(!file||!file.size||file.size>15*1024*1024)throw Error('یک عکس سالم و کوچک‌تر از ۱۵ مگابایت انتخاب کنید.');
  const heif=await isHeif(file);
  if(!heif&&file.type&&!file.type.startsWith('image/')&&file.type!=='application/octet-stream'&&!/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name||''))throw Error('یک فایل تصویری انتخاب کنید.');
  try{return await native(file)}catch{}
  if(heif){
    try{return await native(await convert(file))}catch{throw Error('این عکس HEIC/HEIF در دستگاه شما باز نشد. آن را به JPG تبدیل کرده و دوباره انتخاب کنید.')}
  }
  throw Error('این عکس خوانده نشد؛ ممکن است فایل ناقص یا فرمت آن پشتیبانی نشود. یک عکس JPG یا PNG انتخاب کنید.');
}
