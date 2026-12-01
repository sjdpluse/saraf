import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../site/',import.meta.url);
const html=`<!doctype html><body>RUNNING<script type="module">
import {encodePhoto} from '/media/imageEncoder.mjs';
import {IMAGE_LIMITS} from '/media/imagePolicy.mjs';
try {
 const mark=new Image();mark.src='/assets/mark-144.webp';await mark.decode();
 const source=document.createElement('canvas');source.width=1600;source.height=1000;
 const ctx=source.getContext('2d');const grad=ctx.createLinearGradient(0,0,1600,1000);grad.addColorStop(0,'#102a43');grad.addColorStop(1,'#0898f8');ctx.fillStyle=grad;ctx.fillRect(0,0,1600,1000);
 for(let i=0;i<300;i++){ctx.fillStyle=i%2?'#f0ca91':'#58b808';ctx.fillRect((i*137)%1600,(i*93)%1000,32,25)}
 const img=new Image();img.src=source.toDataURL();await img.decode();
 const result={};
 for(const variant of ['thumb','display']){
  const blob=await encodePhoto(img,mark,variant);
  if(blob.type!=='image/webp'||blob.size>IMAGE_LIMITS[variant].bytes)throw Error('invalid format or size');
  const decoded=await createImageBitmap(blob);const c=document.createElement('canvas');c.width=decoded.width;c.height=decoded.height;const g=c.getContext('2d');g.drawImage(decoded,0,0);
  if(Math.max(c.width,c.height)!==IMAGE_LIMITS[variant].side)throw Error('unexpected size '+variant+' '+c.width);
  const inset=Math.min(c.width,c.height)*.035;
  const p=g.getImageData(Math.floor(inset+8),Math.floor(inset+9),1,1).data;
  if(p[0]<190||p[1]<190||p[2]<190)throw Error('opaque white brand badge not visible '+variant+' '+p);
  result[variant]={width:c.width,height:c.height,bytes:blob.size};decoded.close();
 }
 await fetch('/result',{method:'POST',body:'PASS '+JSON.stringify(result)});
}catch(e){await fetch('/result',{method:'POST',body:'FAIL '+e.message})}
</script></body>`;
let finish;
const outcome=new Promise(resolve=>{finish=resolve});
const server=createServer(async(req,res)=>{
 try{if(req.url==='/result'&&req.method==='POST'){let value='';for await(const chunk of req)value+=chunk;res.end('ok');finish(value);return}if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(html);return}
 const allowed={'/media/imageEncoder.mjs':'text/javascript','/media/imagePolicy.mjs':'text/javascript','/assets/mark-144.webp':'image/webp'};
 if(!allowed[req.url]){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',allowed[req.url]);res.end(await readFile(new URL(req.url.slice(1),root)));
 }catch{res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
try{
 const chrome=process.env.CHROME_BIN||'google-chrome';
 const child=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','http://127.0.0.1:'+server.address().port],{stdio:['ignore','ignore','pipe']});
 let err='';child.stderr.on('data',v=>err+=v);
 let timer;
 try{const result=await Promise.race([outcome,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser timeout: '+err)),45000);child.once('error',reject);child.once('exit',code=>reject(Error('Browser exited '+code+' '+err)))})]);assert.match(result,/^PASS /);console.log(result)}finally{clearTimeout(timer);child.kill()}
}finally{server.close()}
