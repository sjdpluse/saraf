import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
const root=new URL('../../website-dist/',import.meta.url);
for(const page of ['index.html','ads.html','ad-new.html','market.html']){
 const html=await readFile(new URL(page,root),'utf8');
 const links=[...html.matchAll(/<link\b[^>]*\brel="preload"[^>]*>/g)].map(m=>m[0]).filter(s=>/as="font"/.test(s));
 assert.equal(links.length,4,page+' font preloads');
 for(const link of links){
  const href=link.match(/href="([^"]+)"/)[1];assert.ok(href.startsWith('/'),href);
  assert.ok((await stat(new URL(href.slice(1),root))).size>1000,href);
  assert.match(link,/crossorigin/);
 }
}
console.log('PASS all font preload assets exist on public, editor and market routes');
