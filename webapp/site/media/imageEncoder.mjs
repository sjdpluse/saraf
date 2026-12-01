import {IMAGE_LIMITS} from './imagePolicy.mjs';

// Keep the photograph's full proportions in Display. The market cards already
// crop to 4:3, so render that same centered crop before branding the Thumbnail.
export function photoGeometry(width,height,side,variant){
  let sw=width,sh=height;
  if(variant==='thumb'){
    if(width/height>4/3)sw=height*4/3;else sh=width*3/4;
  }
  const scale=Math.min(1,side/Math.max(sw,sh));
  return {sx:(width-sw)/2,sy:(height-sh)/2,sw,sh,
    width:Math.max(1,Math.round(sw*scale)),height:Math.max(1,Math.round(sh*scale))};
}

export function tintMark(mark){
  const canvas=document.createElement('canvas');
  canvas.width=mark.naturalWidth;canvas.height=mark.naturalHeight;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(mark,0,0);
  ctx.globalCompositeOperation='source-in';
  ctx.fillStyle='#EA3815';ctx.fillRect(0,0,canvas.width,canvas.height);
  return canvas;
}

export function drawBrand(ctx,mark,width,height){
  ctx.save();
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  ctx.font='700 18px Arial, sans-serif';
  ctx.direction='ltr';
  const logoWidth=30,logoHeight=logoWidth*(mark.naturalHeight||mark.height)/(mark.naturalWidth||mark.width);
  const gap=6,contentHeight=Math.max(logoHeight,18);
  const lockupWidth=logoWidth+gap+ctx.measureText('Pakat').width;
  const inset=Math.min(width,height)*.035;
  const scale=Math.min(width*.25/lockupWidth,height*.10/contentHeight,(width-2*inset)/lockupWidth,(height-2*inset)/contentHeight);
  ctx.translate(inset,inset);ctx.scale(scale,scale);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(mark,0,(contentHeight-logoHeight)/2,logoWidth,logoHeight);
  ctx.fillStyle='#102A43';ctx.textAlign='left';ctx.textBaseline='middle';
  ctx.fillText('Pakat',logoWidth+gap,contentHeight/2);
  ctx.restore();
}

export async function encodePhoto(img,mark,variant){
  const limit=IMAGE_LIMITS[variant];
  if(!limit)throw Error('Invalid photo variant');
  const sides=variant==='thumb'?[limit.side,560,480,400,320,256]:[limit.side,1120,784,548];
  const qualities=variant==='thumb'?[.88,.84,.80,.76]:[.79,.65,.50,.36];
  for(const side of sides){
    const g=photoGeometry(img.naturalWidth||img.width,img.naturalHeight||img.height,side,variant);
    const canvas=document.createElement('canvas');
    canvas.width=g.width;canvas.height=g.height;
    try{
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw Error('مرورگر نتوانست عکس را آماده کند.');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,g.sx,g.sy,g.sw,g.sh,0,0,g.width,g.height);
    drawBrand(ctx,mark,g.width,g.height);
    for(const quality of side===sides.at(-1)&&variant==='thumb'?[...qualities,.65,.50,.36]:qualities){
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
      if(blob?.type!=='image/webp')throw Error('این مرورگر نمی‌تواند عکس WebP بسازد. مرورگر را به‌روز کنید.');
      if(blob.size<=limit.bytes)return blob;
    }
    }finally{canvas.width=canvas.height=1}
  }
  throw Error('فشرده‌سازی این عکس ممکن نشد. عکس دیگری انتخاب کنید.');
}
