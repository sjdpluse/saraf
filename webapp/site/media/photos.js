import {photoUrl} from '../listings';
import brandMarkUrl from '../assets/mark-144.webp';

export function galleryOf(ad) {
  return ad?.gallery ?? (ad?.has_photo?['legacy']:[]);
}
export function mediaUrl(listing,id,variant='display') {
  return id==='legacy'?photoUrl(listing,variant==='thumb'?'thumbnail':'photo'):
    '/media/'+listing+'/'+id+'/'+variant+'.webp';
}

let brandMarkReady;
function loadBrandMark(){
  if(!brandMarkReady){
    const mark=new Image();
    mark.src=brandMarkUrl;
    brandMarkReady=mark.decode().then(()=>mark).catch(()=>{
      brandMarkReady=undefined;
      throw Error('نشان پاکت بارگیری نشد. عکس را دوباره انتخاب کنید.');
    });
  }
  return brandMarkReady;
}

async function webp(img,mark,side,maximum){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  const markWidth=Math.min(mark.naturalWidth,canvas.width*.11,canvas.height*.22);
  const inset=Math.min(16,markWidth*.18);
  ctx.save();
  ctx.globalAlpha=.1;
  ctx.drawImage(mark,inset,inset,markWidth,markWidth*mark.naturalHeight/mark.naturalWidth);
  ctx.restore();
  for(const quality of [.79,.65,.50,.36]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    if(blob?.type!=='image/webp')throw Error('این مرورگر نمی‌تواند عکس WebP بسازد. مرورگر را به‌روز کنید.');
    if(blob.size<=maximum)return blob;
  }
  if(side>600)return webp(img,mark,Math.floor(side*.7),maximum);
  throw Error('فشرده‌سازی این عکس ممکن نشد. عکس دیگری انتخاب کنید.');
}

export async function preparePhoto(file){
  if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('برای هر عکس، یک فایل تصویری کوچک‌تر از 15 مگابایت انتخاب کنید.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    img.src=url;
    const [,mark]=await Promise.all([
      img.decode().catch(()=>{throw Error('مرورگر نتوانست این عکس را بخواند.')}),
      loadBrandMark(),
    ]);
    const display=await webp(img,mark,1600,500000);
    const thumb=await webp(img,mark,320,45000);
    return {key:crypto.randomUUID(),display,thumb,preview:URL.createObjectURL(thumb)};
  }finally{URL.revokeObjectURL(url)}
}
