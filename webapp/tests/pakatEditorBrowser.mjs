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
import {Editor,Detail} from './Classifieds.jsx';
import './site.css';
let gpsCalls=0,submitted=null,hasChallenge=false,contactCalls=0;
Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition(ok){gpsCalls++;setTimeout(()=>ok({coords:{latitude:34.5,longitude:69.2,accuracy:10}}),30)}}});
Object.defineProperty(window,'turnstile',{get(){throw Error('Turnstile must not load')}});
const original=window.fetch.bind(window);
window.fetch=async(input,opts)=>{
 const url=String(input);
 if(url==='/api/gallery-config')return Response.json({sitekey:'qa',uploads:true,mapsKey:''});
 if(url.includes('/listings?')&&opts?.method==='POST'){const body=JSON.parse(opts.body);if(body.action==='contacts'){contactCalls++;return Response.json({contact:'0700000123',whatsapp:'+93700000123',telegram:'example'})}if(body.action==='liked')return Response.json([])}
 if(url==='/api/gallery-save'){hasChallenge=opts.body.has('challenge');submitted=JSON.parse(opts.body.get('listing'));return Response.json({id:submitted.id})}
 return original(input,opts);
};
const wait=async(fn)=>{for(let i=0;i<150;i++){if(fn())return;await new Promise(r=>setTimeout(r,40))}throw Error('timeout')};
const check=(value,message)=>{if(!value)throw Error(message)};
function fill(name,value){const input=document.querySelector('[name="'+name+'"]');const proto=input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}))}
try{
 const root=createRoot(document.getElementById('root'));root.render(<div className="sw"><Editor/></div>);
 await wait(()=>document.querySelector('.pk-studio-submit')&&!document.querySelector('.pk-studio-submit').disabled);
 const fontOf=node=>getComputedStyle(node).fontFamily;
 const expected=fontOf(document.querySelector('.pk-studio-header h1'));
 check(expected.includes('Pakat Latin')&&expected.includes('Pakat Dari'),'wrong primary font '+expected);
 for(const [weight,sample,family] of [[400,'پاکت','Pakat Dari'],[500,'پاکت','Pakat Dari'],[700,'پاکت','Pakat Dari'],[400,'Pakat 123','Pakat Latin']]){
   const loaded=await document.fonts.load(weight+' 16px "'+family+'"',sample);
   check(loaded.length>0&&loaded.every(f=>f.status==='loaded'),'font not loaded '+family+' '+weight);
 }
 const selector='.pk-studio-header h1';
 await import('../src/index.css');await import('../src/ui.css');await import('../src/peyda-font.css');
 check(fontOf(document.querySelector(selector))===expected,'legacy CSS changed typography');
 check(fontOf(document.querySelector('[name=title]'))===expected,'input typography changed');
 check(getComputedStyle(document.querySelector('.sw')).getPropertyValue('--font-fa').includes('--pk-font-family')||getComputedStyle(document.querySelector('.sw')).getPropertyValue('--font-fa').includes('Pakat Latin'),'legacy font token leaked');
 check(gpsCalls===0,'GPS requested before opt-in');
 check(!document.querySelector('.pk-map'),'map loaded before opt-in');
 for(const [name,value] of [['title','QA product'],['description','A complete test description'],['price','250'],['contact','0700000123']])fill(name,value);
 const city=document.querySelector('select[name=city]');check(city.options.length===35,'province options');city.value='کابل';city.dispatchEvent(new Event('change',{bubbles:true}));
 await wait(()=>document.querySelector('.pk-preview-body h3')?.textContent==='QA product');
 check(document.querySelector('.pk-preview-body strong').textContent.includes('250'),'price preview');
 const grid=document.querySelector('.pk-studio-grid'),main=document.querySelector('.pk-studio-main'),side=document.querySelector('.pk-studio-side');
 if(innerWidth<=760)check(side.getBoundingClientRect().top>=main.getBoundingClientRect().bottom,'mobile columns overlap');
 else check(Math.abs(side.getBoundingClientRect().top-main.getBoundingClientRect().top)<4,'desktop columns not aligned');
 check(document.documentElement.scrollWidth<=innerWidth+1,'horizontal overflow');
 document.querySelector('.pk-location-add').click();
 await wait(()=>gpsCalls===1&&document.querySelector('.pk-map')&&document.querySelector('.pk-location-remove')?.textContent==='حذف موقعیت');
 check(gpsCalls===1,'GPS opt-in');
 check(!!document.querySelector('.pk-map'),'map missing');
 await wait(()=>document.querySelector('.leaflet-marker-icon'));
 check(fontOf(document.querySelector('.pk-studio-header h1'))===expected,'map changed page typography');
 
 document.querySelector('.pk-studio-submit').click();
 await wait(()=>submitted);
 check(submitted.latitude===34.5&&submitted.longitude===69.2&&submitted.title==='QA product'&&submitted.price===250&&submitted.city==='کابل','submission payload '+JSON.stringify(submitted));
 check(!hasChallenge,'CAPTCHA sent with publish');
 check(!document.querySelector('.pk-challenge'),'CAPTCHA present in editor');
 const ad={id:'660104c4-9dfa-4897-bc22-2176aabfecac',title:'QA product',category:'goods',city:'Kabul',description:'A complete test description',price:250,currency:'AFN',created_at:'2026-12-01T12:00:00Z',gallery:['4da678bd-7688-41bb-bbf9-6a76369029e3','660104c4-9dfa-4897-bc22-2176aabfecac'],contact:'0700000123',whatsapp:'+93700000123',telegram:'example',shop:{slug:'qa-shop',name:'QA Shop'}};
 root.render(<div className="sw"><Detail ad={ad}/></div>);
 await wait(()=>document.querySelector('#pk-detail-title'));
 check(document.querySelector('#pk-detail-title').textContent==='QA product','detail title');
 check(fontOf(document.querySelector('#pk-detail-title'))===expected,'detail typography changed');
 check(document.querySelector('.pk-detail-price').textContent.includes('250'),'detail price');
 check(!document.querySelector('.pk-detail-call'),'guest contact leaked');
 document.querySelector('.pk-contact-reveal').click();await wait(()=>document.querySelector('.pk-contact-gate'));
 check(contactCalls===0,'guest contact requested');
 check(document.querySelector('.pk-contact-gate a').href.includes('returnAd='),'return missing');
 if(innerWidth>760)check(document.querySelector('.pk-detail-media').getBoundingClientRect().left<document.querySelector('.pk-detail-main').getBoundingClientRect().left,'photo not left');
 root.render(<div className="sw"><Detail key="member" ad={ad} viewer={42}/></div>);
 await wait(()=>!document.querySelector('.pk-contact-gate')&&document.querySelector('.pk-contact-reveal'));
 document.querySelector('.pk-contact-reveal').click();await wait(()=>document.querySelector('.pk-detail-call'));
 check(document.querySelector('.pk-detail-call').getAttribute('href')==='tel:0700000123','member contact missing');
 check(contactCalls===1,'contact fetch count');
 check(document.querySelector('.pk-detail-shop').getAttribute('href')==='/store/qa-shop','shop missing');
 document.querySelector('.pk-gallery-next').click();await wait(()=>document.querySelector('.pk-gallery-count')?.textContent==='2 / 2');
 check(document.documentElement.scrollWidth<=innerWidth+1,'detail horizontal overflow');
 await original('/__qa_result',{method:'POST',body:'PASS editor and detail viewport '+innerWidth});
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
