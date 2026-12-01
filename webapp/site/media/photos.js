import {photoUrl} from '../listings';
import brandMarkUrl from '../assets/mark-144.webp';
import {encodePhoto} from './imageEncoder.mjs';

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

export async function preparePhoto(file){
  if(!file.type.startsWith('image/')||file.size>15*1024*1024)throw Error('برای هر عکس، یک فایل تصویری کوچک‌تر از 15 مگابایت انتخاب کنید.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
    img.src=url;
    const [,mark]=await Promise.all([
      img.decode().catch(()=>{throw Error('مرورگر نتوانست این عکس را بخواند.')}),
      loadBrandMark(),
    ]);
    const display=await encodePhoto(img,mark,'display');
    const thumb=await encodePhoto(img,mark,'thumb');
    return {key:crypto.randomUUID(),display,thumb,preview:URL.createObjectURL(thumb)};
  }finally{URL.revokeObjectURL(url)}
}
