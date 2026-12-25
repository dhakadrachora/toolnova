import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.xml':'application/xml'};
const server=createServer(async(req,res)=>{
  try{
    const p=new URL(req.url,'http://localhost').pathname;
    const f=resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));
    assert.ok(f.startsWith(root+'/'));
    res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream');
    res.end(await readFile(f));
  }catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.TOOLNOVA_CHROMIUM?{executablePath:process.env.TOOLNOVA_CHROMIUM}:{})});
const page=await browser.newPage({viewport:{width:360,height:820}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const sample=async(w,h,noise)=>Buffer.from(await page.evaluate(async({w,h,noise})=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
 if(noise){let d=ctx.createImageData(w,h);let n=42;for(let i=0;i<d.data.length;i+=4){n=(Math.imul(n,1664525)+1013904223)>>>0;d.data[i]=d.data[i+1]=d.data[i+2]=n>>>24;d.data[i+3]=255;}ctx.putImageData(d,0,0);}
 else{ctx.fillStyle='white';ctx.fillRect(0,0,w,h);}
 return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/png'))).arrayBuffer()));
},{w,h,noise}));
try{
 for(const [key,w,h,min,max] of [['nabard-thumb',240,240,20000,50000],['nabard-declaration',800,400,50000,100000]]){
  await page.goto(base+'/nabard-grade-a-2026-photo-signature-checklist/');
  await page.locator('a[data-next-link][href*="preset='+key+'"]').click();
  await page.waitForURL('**/?preset='+key);
  assert.equal(await page.locator('#nabard-preset').inputValue(),key);
  assert.equal(await page.locator('#w').inputValue(),String(w));assert.equal(await page.locator('#h').inputValue(),String(h));
  assert.equal(await page.locator('#resize-cap').inputValue(),String(max/1000));assert.equal(await page.locator('#fit').inputValue(),'contain');
  for(const id of ['w','h','resize-cap','fit','resize-sample'])assert.equal(await page.locator('#'+id).isDisabled(),true);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app/resize-image-300x300/');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'preset layout at 360px');
  await page.locator('#file').setInputFiles({name:'synthetic-test.png',mimeType:'image/png',buffer:await sample(w,h,true)});
  await page.locator('#go').click();
  const download=page.locator('#download');await download.waitFor({state:'visible'});
  const bytes=Buffer.from(await download.evaluate(async a=>Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer()))));
  assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
  assert.ok(bytes.length>=min&&bytes.length<=max,'actual preset bytes '+bytes.length);
  assert.deepEqual(await page.locator('#outimg').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}),[w,h]);
  assert.match(await page.locator('#status').innerText(),/Within preset byte range/);
  await page.locator('#file').setInputFiles({name:'synthetic-flat.png',mimeType:'image/png',buffer:await sample(w,h,false)});
  assert.equal(await download.isVisible(),false,'new file resets stale result');
  await page.locator('#go').click();
  await page.locator('#go').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.getElementById('go').disabled);
  assert.match(await page.locator('#status').innerText(),/Below the required .* minimum/);assert.equal(await download.isVisible(),false);
  await page.locator('#nabard-preset').selectOption('');
  assert.equal(await page.locator('#w').inputValue(),'300');assert.equal(await page.locator('#w').isDisabled(),false);
  assert.equal(await page.locator('#resize-cap').inputValue(),'');
  await page.locator('#go').click();await download.waitFor({state:'visible'});
  assert.match(await page.locator('#status').innerText(),/300 × 300/);
  console.log('PASS '+key+' '+w+' × '+h+' JPEG actual '+bytes.length+' bytes, strict min refusal, stale reset, custom recovery');
 }
 for(const query of ['?preset=constructor','?preset=nabard-thumb&preset=nabard-declaration','?w=800&h=400&max=50']){
  await page.goto(base+'/resize-image-300x300/'+query);
  assert.equal(await page.locator('#nabard-preset').inputValue(),'');
  assert.equal(await page.locator('#w').inputValue(),'300');
  assert.equal(await page.locator('#h').inputValue(),'300');
 }
 assert.deepEqual(errors,[]);
 console.log('PASS fixed allowlist query rejection and clean canonical');
}finally{await browser.close();server.close();}
