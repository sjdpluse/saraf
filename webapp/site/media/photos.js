import {photoUrl} from '../listings';

export function galleryOf(ad) {
  return ad?.gallery ?? (ad?.has_photo?['legacy']:[]);
}
export function mediaUrl(listing,id,variant='display') {
  return id==='legacy'?photoUrl(listing,variant==='thumb'?'thumbnail':'photo'):
    '/media/'+listing+'/'+id+'/'+variant+'.webp';
}

async function webp(img,side,maximum){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,side/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
  canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  for(const quality of [.79,.65,.50,.36]){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
    if(blob?.type!=='image/webp')throw Error('این مرورگر نمی‌تواند عکس WebP بسازد. مرورگر را به‌روز کنید.');
    if(blob.size<=maximum)return blob;
  }
  if(side>600)return webp(img,Math.floor(side*.7),maximum);
  throw Error('فشرده‌سازی این عکس ممکن نشد. عکس دیگری انتخاب کنید.');
}

export async function preparePhoto(file){
  if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('برای هر عکس، یک فایل تصویری کوچک‌تر از 15 مگابایت انتخاب کنید.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    img.src=url;
    await img.decode().catch(()=>{throw Error('مرورگر نتوانست این عکس را بخواند.')});
    const display=await webp(img,1600,500000);
    const thumb=await webp(img,320,45000);
    return {key:crypto.randomUUID(),display,thumb,preview:URL.createObjectURL(thumb)};
  }finally{URL.revokeObjectURL(url)}
}
