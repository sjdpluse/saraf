import {createServer} from 'vite';
import {writeFile,unlink} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const root=new URL('../site/',import.meta.url);
const html=new URL('__qa_editor.html',root),entry=new URL('__qa_editor.jsx',root);
await writeFile(html,'<!doctype html><html lang="fa" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/__qa_editor.jsx"></script></body></html>');
await writeFile(entry,`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {Editor} from './Classifieds.jsx';
import './site.css';
let gpsCalls=0,submitted=null;
Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(ok){gpsCalls++;setTimeout(()=>ok({coords:{latitude:34.5,longitude:69.2,accuracy:10}}),30)}}});
window.turnstile={render(host,opts){setTimeout(()=>opts.callback('qa-token'),0);return 1},remove(){}};
const original=window.fetch.bind(window);
window.fetch=async(input,opts)=>{
 const url=String(input);
 if(url==='/api/gallery-config')return Response.json({sitekey:'qa',uploads:true,mapsKey:''});
 if(url==='/api/gallery-save'){submitted=JSON.parse(opts.body.get('listing'));return Response.json({id:submitted.id})}
 return original(input,opts);
};
const wait=async(fn)=>{for(let i=0;i<150;i++){if(fn())return;await new Promise(r=>setTimeout(r,40))}throw Error('timeout')};
const check=(value,message)=>{if(!value)throw Error(message)};
function fill(name,value){const input=document.querySelector('[name="'+name+'"]');const proto=input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}))}
try{
 createRoot(document.getElementById('root')).render(<div className="sw"><Editor/></div>);
 await wait(()=>document.querySelector('.pk-studio-submit')&&!document.querySelector('.pk-studio-submit').disabled);
 check(gpsCalls===0,'GPS requested before opt-in');
 check(!document.querySelector('.pk-map'),'map loaded before opt-in');
 for(const [name,value] of [['title','QA product'],['description','A complete test description'],['city','Kabul'],['price','250'],['contact','0700000123']])fill(name,value);
 await wait(()=>document.querySelector('.pk-preview-body h3')?.textContent==='QA product');
 check(document.querySelector('.pk-preview-body strong').textContent.includes('250'),'price preview');
 const grid=document.querySelector('.pk-studio-grid'),main=document.querySelector('.pk-studio-main'),side=document.querySelector('.pk-studio-side');
 if(innerWidth<=760)check(side.getBoundingClientRect().top>=main.getBoundingClientRect().bottom,'mobile columns overlap');
 else check(Math.abs(side.getBoundingClientRect().top-main.getBoundingClientRect().top)<4,'desktop columns not aligned');
 check(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
 document.querySelector('.pk-location-add').click();
 await wait(()=>document.querySelector('.pk-location-summary')?.textContent.includes('موقعیت انتخاب شد'));
 check(gpsCalls===1,'GPS opt-in');
 check(!document.querySelector('.pk-map'),'old map auto-loaded');
 check(document.querySelector('.pk-location-summary a').href.includes('google.com/maps'),'Google Maps link missing');
 document.querySelector('.pk-studio-submit').click();
 await wait(()=>submitted);
 check(submitted.latitude===34.5&&submitted.longitude===69.2&&submitted.title==='QA product'&&submitted.price===250,'submission payload');
 await original('/__qa_result',{method:'POST',body:'PASS viewport '+innerWidth});
}catch(e){await original('/__qa_result',{method:'POST',body:'FAIL '+e.stack})}
`);
let server;
try{
 let resolveResult;const queue=[];
 server=await createServer({configFile:fileURLToPath(new URL('../vite.website.config.js',import.meta.url)),server:{host:'127.0.0.1',port:0},plugins:[{name:'pakat-editor-test',configureServer(s){s.middlewares.use('/__qa_result',async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;res.end('ok');if(resolveResult)resolveResult(body);else queue.push(body)})}}]});
 await server.listen();
 const port=server.httpServer.address().port;
 for(const size of ['1200,1000','390,844']){
  const child=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--window-size='+size,'--remote-debugging-port=0','http://127.0.0.1:'+port+'/__qa_editor.html'],{stdio:['ignore','ignore','pipe']});
  let err='',timer;child.stderr.on('data',v=>err+=v);
  try{
   const value=await Promise.race([new Promise(r=>{resolveResult=r;if(queue.length)r(queue.shift())}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('browser timeout '+err)),60000);child.once('error',reject);child.once('exit',c=>reject(Error('browser exit '+c)))})]);
   assert.match(value,/^PASS /);console.log(value);
  }finally{resolveResult=null;clearTimeout(timer);child.kill()}
 }
}finally{await server?.close();await unlink(html).catch(()=>{});await unlink(entry).catch(()=>{})}
