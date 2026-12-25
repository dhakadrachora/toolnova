import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
// This uses synthetic pixels solely to stress the JPEG encoder. No candidate portrait.
const root=resolve(process.env.TOOLNOVA_PHOTO_TEST_ROOT||'dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,'.'+(pathname.endsWith('/')?pathname+'index.html':pathname));
  assert(file.startsWith(root+'/'));
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.TOOLNOVA_CHROMIUM?{executablePath:process.env.TOOLNOVA_CHROMIUM}:{})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date('2026-12-25T10:00:00Z'));
 await page.goto(base+'/tnpsc-photo-name-date-maker/');
 assert.equal(await page.locator('#photo-date').inputValue(),'');
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const fixture=async flat=>{
  const b64=await page.evaluate(flat=>{
   const canvas=document.createElement('canvas');canvas.width=130;canvas.height=115;
   const c=canvas.getContext('2d');const img=c.createImageData(130,115);let seed=8541;
   for(let i=0;i<img.data.length;i+=4){
    for(let j=0;j<3;j++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;img.data[i+j]=flat?255:(seed>>>24);}
    img.data[i+3]=255;
   }
   c.putImageData(img,0,0);return canvas.toDataURL('image/png').split(',')[1];
  },flat);
  return {name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(b64,'base64')};
 };
 const detailed=await fixture(false), low=await fixture(true);
 await page.locator('#photo-file').setInputFiles(detailed);
 await page.locator('#photo-name').fill('Synthetic QA');
 await page.locator('#photo-date').fill('2026-12-03');
 await page.locator('#photo-attest').check();
 await page.locator('#photo-make').click();
 assert.match(await page.locator('#photo-status').innerText(),/on or after/);
 await page.locator('#photo-date').fill('2099-01-01');
 await page.locator('#photo-make').click();
 assert.match(await page.locator('#photo-status').innerText(),/future/);
 await page.locator('#photo-date').fill('2026-12-12');
 assert.equal(await page.locator('#photo-attest').isChecked(),false);
 await page.locator('#photo-attest').check();
 await page.locator('#photo-make').click();
 await page.waitForFunction(()=>!document.getElementById('photo-make').disabled);
 assert.match(await page.locator('#photo-status').innerText(),/preview ready/);
 assert(await page.locator('#photo-download').isHidden());
 await page.locator('#photo-review').check();
 assert.equal(await page.locator('#photo-download').getAttribute('download'),'Photograph.jpg');
 const check=await page.locator('#photo-download').evaluate(async a=>{
  const blob=await(await fetch(a.href)).blob();
  const img=await createImageBitmap(blob);
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  const pixel=(x,y)=>Array.from(pixels.slice((y*c.width+x)*4,(y*c.width+x)*4+3));
  let ink=false;
  for(let y=119;y<165;y++)for(let x=8;x<122;x++)if(Math.max(...pixel(x,y))<100)ink=true;
  const magic=Array.from(new Uint8Array(await blob.slice(0,2).arrayBuffer()));
  return {width:img.width,height:img.height,size:blob.size,type:blob.type,magic,ink,white:[0,5,65,125,129].every(x=>Math.min(...pixel(x,168))>=220)};
 });
 assert.equal(check.width,130);assert.equal(check.height,170);assert.equal(check.type,'image/jpeg');
 assert.deepEqual(check.magic,[255,216]);assert(check.size>=20480&&check.size<=50000);assert(check.ink);assert(check.white);
 await page.locator('#photo-name').fill('Alternate Synthetic QA');
 assert(await page.locator('#photo-download').isHidden());assert(await page.locator('#photo-result').isHidden());
 await page.locator('#photo-file').setInputFiles(low);
 await page.locator('#photo-attest').check();
 await page.locator('#photo-make').click();
 await page.waitForFunction(()=>!document.getElementById('photo-make').disabled);
 assert.match(await page.locator('#photo-status').innerText(),/No JPEG met/);
 assert(await page.locator('#photo-download').isHidden());
 // Invalidate an in-flight image decode to prove stale output cannot reappear.
 await page.locator('#photo-file').setInputFiles(detailed);
 await page.locator('#photo-attest').check();
 await page.evaluate(()=>{const original=window.createImageBitmap;window.createImageBitmap=async(...args)=>{await new Promise(r=>setTimeout(r,250));return original(...args);};});
 await page.locator('#photo-make').click();
 await page.locator('#photo-name').fill('Changed while decoding');
 await page.waitForTimeout(600);
 assert(await page.locator('#photo-download').isHidden());assert(await page.locator('#photo-result').isHidden());
 assert.deepEqual(errors,[]);
 console.log('PASS TNPSC photo actual JPEG '+check.size+' bytes, 130×170, ink in bottom strip, explicit review, low-size refusal, stale race, mobile');
}finally{await browser.close();server.close();}
