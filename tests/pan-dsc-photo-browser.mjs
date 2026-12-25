import assert from 'node:assert/strict';
import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {readJfifDensity,readJpegDimensions} from '../assets/pan-dsc-photo.mjs';
const root=resolve(process.env.TOOLNOVA_PAN_TEST_ROOT||'dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{const pathname=new URL(req.url,'http://localhost').pathname,file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
 assert(file.startsWith(root+'/'));res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.end(await readFile(file));}
 catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.TOOLNOVA_CHROMIUM?{executablePath:process.env.TOOLNOVA_CHROMIUM}:{})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.goto(base+'/pan-dsc-photo-signature-resizer/');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 // Artificial geometry and random RGB pixels are encoder test fixtures, not a portrait or signature.
 const fixture=async (w,h,texture=false)=>{
  const data=await page.evaluate(({w,h,texture})=>{
   const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
   if(texture){const d=ctx.createImageData(w,h);let seed=12345;for(let i=0;i<d.data.length;i+=4){for(let j=0;j<3;j++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;d.data[i+j]=seed>>>24;}d.data[i+3]=255;}ctx.putImageData(d,0,0);}
   else {ctx.fillStyle='#327f99';ctx.fillRect(w*.15,h*.15,w*.35,h*.35);ctx.strokeStyle='#722a40';ctx.lineWidth=5;ctx.strokeRect(w*.1,h*.1,w*.8,h*.8);}
   return c.toDataURL('image/png').split(',')[1];
  },{w,h,texture});return {name:'synthetic-fixture.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')};
 };
 const photo=await fixture(197,276,true),sig=await fixture(354,157,false);
 await page.locator('#pan-file').setInputFiles(photo);
 await page.locator('#pan-go').click();
 assert.match(await page.locator('#pan-status').innerText(),/Confirm/);
 async function checkResult(width,height,max,filename){
  await page.locator('#pan-attest').check();
  await page.locator('#pan-go').click();
  await page.waitForFunction(()=>!document.getElementById('pan-go').disabled);
  assert.match(await page.locator('#pan-status').innerText(),/JPEG ready/);
  assert(await page.locator('#pan-download').isHidden());
  await page.locator('#pan-review').check();
  assert.equal(await page.locator('#pan-download').getAttribute('download'),filename);
  const bytes=Uint8Array.from(await page.locator('#pan-download').evaluate(async a=>Array.from(new Uint8Array(await(await fetch(a.href)).arrayBuffer()))));
  assert(bytes.length<=max);assert.deepEqual(Array.from(bytes.slice(0,2)),[255,216]);assert.deepEqual(readJpegDimensions(bytes),{width,height,components:3});
  assert.deepEqual(readJfifDensity(bytes),{unit:1,x:200,y:200});
  const dimensions=await page.locator('#pan-preview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight];});
  assert.deepEqual(dimensions,[width,height]);
  return bytes.length;
 }
 const photoBytes=await checkResult(197,276,20000,'PAN-photo.jpg');
 await page.locator('#pan-kind').selectOption('signature');
 assert(await page.locator('#pan-download').isHidden());assert.equal(await page.locator('#pan-attest').isChecked(),false);assert.equal(await page.locator('#pan-file').evaluate(e=>e.files.length),0);
 await page.locator('#pan-file').setInputFiles(sig);
 const sigBytes=await checkResult(354,157,10000,'PAN-signature.jpg');
 await page.locator('#pan-frame').selectOption('crop');
 assert(await page.locator('#pan-result').isHidden());assert(await page.locator('#pan-download').isHidden());
 await page.locator('#pan-file').setInputFiles(await fixture(50,50));await page.locator('#pan-attest').check();await page.locator('#pan-go').click();
 await page.waitForFunction(()=>!document.getElementById('pan-go').disabled);assert.match(await page.locator('#pan-status').innerText(),/at least as large/);
 await page.locator('#pan-file').setInputFiles(await fixture(354,157,true));await page.locator('#pan-attest').check();
 // Force the test encoder to use quality 1 so all attempts exceed the cap; no padding involved.
 await page.evaluate(()=>{const original=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(cb,type){return original.call(this,cb,type,1);}});
 await page.locator('#pan-go').click();await page.waitForFunction(()=>!document.getElementById('pan-go').disabled);
 assert.match(await page.locator('#pan-status').innerText(),/Could not reach the byte cap/);assert(await page.locator('#pan-download').isHidden());
 await page.locator('#pan-file').setInputFiles(sig);await page.locator('#pan-attest').check();
 await page.evaluate(()=>{const original=window.createImageBitmap;window.createImageBitmap=async(...args)=>{await new Promise(r=>setTimeout(r,200));return original(...args);};});
 await page.locator('#pan-go').click();await page.locator('#pan-kind').selectOption('photo');await page.waitForTimeout(500);
 assert(await page.locator('#pan-result').isHidden());assert(await page.locator('#pan-download').isHidden());assert.deepEqual(errors,[]);
 assert(requests.every(url=>url.startsWith(base)||url.startsWith('blob:')),'No external request during processing');
 console.log('PASS actual photo JPEG '+photoBytes+' bytes 197×276 and signature-mode JPEG '+sigBytes+' bytes 354×157; both JFIF 200×200 DPI, no upload, cap failure and stale race, 390px mobile.');
}finally{await browser.close();server.close();}
