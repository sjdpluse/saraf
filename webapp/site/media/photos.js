import {photoUrl} from '../listings';
import brandMarkUrl from '../assets/mark-144.webp';
import {encodePhoto,tintMark,loadBrandFont} from './imageEncoder.mjs';
import {loadImage,openPhoto} from './imageDecoder.mjs';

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
    brandMarkReady=loadImage(brandMarkUrl).then(tintMark).catch(()=>{
      brandMarkReady=undefined;
      throw Error('نشان پاکت بارگیری نشد. عکس را دوباره انتخاب کنید.');
    });
  }
  return brandMarkReady;
}

export async function preparePhoto(file){
  const opened=await openPhoto(file);
  try{
    const [mark]=await Promise.all([loadBrandMark(),loadBrandFont()]);
    const display=await encodePhoto(opened.image,mark,'display');
    const thumb=await encodePhoto(opened.image,mark,'thumb');
    return {key:crypto.randomUUID(),display,thumb,preview:URL.createObjectURL(thumb)};
  }finally{opened.close()}
}
