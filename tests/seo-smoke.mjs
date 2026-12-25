import {keywordIntent} from '../keyword-intent.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {isTool,publicPages,robots} from '../seo-head.mjs';
const root=process.env.TOOLNOVA_TEST_ORIGIN;
const origin=(process.env.SITE_URL||'https://toolnova-nine.vercel.app').replace(/\/$/,'');
const read=async path=>{
  if(!root)return readFile(join('dist',path), 'utf8');
  const pagePath=path.replace(/index\.html$/,'');
  const response=await fetch(new URL('/'+pagePath,root),{redirect:'error',signal:AbortSignal.timeout(15000)});
  assert.equal(response.status,200,path);
  return response.text();
};
const paths=(await publicPages('dist'));
const sitemap=await read('sitemap.xml');
const locations=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.deepEqual(new Set(locations),new Set(paths.map(r=>origin+'/'+(r?r+'/':''))));
assert.equal(locations.length,new Set(locations).size);
assert.match(await read('robots.txt'),/User-agent: \*\nAllow: \//);
assert.ok((await read('robots.txt')).includes('Sitemap: '+origin+'/sitemap.xml'));
assert.deepEqual(new Set(paths.filter(isTool)),new Set(keywordIntent.keys()));
assert.equal(new Set([...keywordIntent.values()].map(x=>x.keyword)).size,keywordIntent.size);
assert.ok(paths.filter(r=>/^(?:compress-image-to-\d+kb|resize-image-\d+x\d+)$/.test(r)).length>=20);
const types=obj=>obj.flatMap(x=>x['@graph']??[x]);
const encode=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
for(let i=0;i<paths.length;i+=8)await Promise.all(paths.slice(i,i+8).map(async route=>{
  const path=(route?route+'/':'')+'index.html';
  const html=await read(path);
  const url=origin+'/'+(route?route+'/':'');
  const one=(pattern,label)=>assert.equal([...html.matchAll(pattern)].length,1,path+': '+label);
  one(/<title>[^<]+<\/title>/gi,'title');
  const levels=[...html.matchAll(/<h([1-6])(?:\s|>)/gi)].map(m=>Number(m[1]));
  assert.ok(levels.every((level,i)=>i===0||level<=levels[i-1]+1),path+': heading levels');
  one(/<meta name="description" content="[^"]+">/gi,'description');
  one(/<link rel="canonical" href="[^"]+">/gi,'canonical');
  assert.ok(html.includes('<link rel="canonical" href="'+url+'">'),path);
  one(/<meta name="robots" content="[^"]+">/gi,'robots');
  assert.ok(html.includes('<meta name="robots" content="'+robots+'">'),path);
  for(const m of ['title','description','type','url'])one(new RegExp('<meta property="og:'+m+'" content="[^"]+">','gi'),'og:'+m);
  for(const m of ['title','description','card'])one(new RegExp('<meta name="twitter:'+m+'" content="[^"]+">','gi'),'twitter:'+m);
  const graph=types([...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)].map(x=>JSON.parse(x[1])));
  if(!route){
    for(const type of ['CollectionPage','ItemList','WebSite'])assert.equal(graph.filter(n=>n['@type']===type).length,1);
    const list=graph.find(n=>n['@type']==='ItemList');
    assert.equal(list.numberOfItems,list.itemListElement.length);
    assert.ok(list.numberOfItems>=35);
    assert.ok(list.itemListElement.every(x=>locations.includes(x.url)));
    assert.match(html,/<p id="noresults" class="hidden" hidden role="status"><\/p>/);
  }
  if(isTool(route)){
    const intent=keywordIntent.get(route);
    assert.ok(html.includes('<title>'+encode(intent.title)+'</title>'),path);
    assert.ok(html.includes('<meta name="description" content="'+encode(intent.description)+'">'),path);
    assert.equal(graph.filter(n=>n['@type']==='SoftwareApplication').length,1,path);
    const faqs=graph.filter(n=>n['@type']==='FAQPage');
    assert.equal(faqs.length,1,path);
    assert.ok(faqs[0].mainEntity.length,path);
    for(const q of faqs[0].mainEntity)assert.ok(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').includes(q.name)||html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').includes(encode(q.name)),path+': '+q.name);
  }
}));
console.log(`PASS ${paths.length} canonical and sitemap URLs, ${paths.filter(isTool).length} tool/preset schema graphs, robots, unique head tags and visible FAQ questions`);
