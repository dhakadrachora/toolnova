import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {PDFDocument} from 'pdf-lib';
const root=resolve('dist'),mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.xml':'application/xml'};
const server=createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const f=resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));if(!f.startsWith(root+'/'))throw Error('Invalid path');res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');res.end(await readFile(f));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))external.push(r.url());});
async function download(){await page.locator('#download').waitFor({state:'visible',timeout:90000});return Buffer.from(await page.locator('#download').evaluate(async el=>Array.from(new Uint8Array(await (await fetch(el.href)).arrayBuffer()))));}
async function noDownloadMatching(pattern){await page.waitForFunction(({pattern,selector})=>new RegExp(pattern,'i').test(document.querySelector(selector).textContent),{pattern,selector:'#status'},{timeout:90000});assert.equal(await page.locator('#download').isVisible(),false);}
try{
 await page.goto(base+'/jpg-to-pdf/');
 const source=await page.evaluate(async()=>{
   const make=async(w,h,color,label)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#fafafa';ctx.fillRect(0,0,w,h);const data=ctx.getImageData(0,0,w,h);let seed=5123;for(let k=0;k<data.data.length;k+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed>>>24)%18;data.data[k]=data.data[k+1]=data.data[k+2]=245-noise;}ctx.putImageData(data,0,0);
   ctx.fillStyle=color;ctx.fillRect(30,30,w-60,100);ctx.fillStyle='#fff';ctx.font='bold 35px sans-serif';ctx.fillText(label,50,85);ctx.fillStyle='#222';ctx.font='22px sans-serif';
   for(let y=190;y<h-100;y+=48){ctx.fillText('SYNTHETIC TEST DOCUMENT - ITEM '+String(y).padStart(4,'0')+'  TEST 123 ABC',45,y);ctx.strokeRect(35,y-30,w-70,42);}
   return Array.from(new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',.96))).arrayBuffer()));};return [await make(1200,1600,'#b21d34','PAGE ONE'),await make(1600,1200,'#2060b5','PAGE TWO')];
 });
 const images=source.map((x,i)=>({name:'synthetic-'+(i+1)+'.jpg',mimeType:'image/jpeg',buffer:Buffer.from(x)}));
 await page.locator('#file').setInputFiles(images);await page.locator('#image-pdf-order li').first().waitFor();assert.deepEqual(await page.locator('#image-pdf-order li').allTextContents(),['synthetic-1.jpg','synthetic-2.jpg']);await page.locator('#pdf-min-kb').fill('100');await page.locator('#pdf-max-kb').fill('300');await page.locator('#run').click();
 const converted=await download(),cv=await PDFDocument.load(converted);assert.equal(cv.getPageCount(),2);assert.ok(converted.length>=100000&&converted.length<=300000,'actual target PDF bytes '+converted.length);assert.ok(cv.getPage(0).getWidth()<cv.getPage(0).getHeight());assert.ok(cv.getPage(1).getWidth()>cv.getPage(1).getHeight());console.log('PASS two synthetic marksheet pages in input order, actual bytes '+converted.length);
 await page.locator('#pdf-min-kb').fill('');await page.locator('#pdf-max-kb').fill('1');assert.equal(await page.locator('#download').isVisible(),false);await page.locator('#run').click();await noDownloadMatching('Could not meet the maximum');
 await page.locator('#pdf-min-kb').fill('9000');await page.locator('#pdf-max-kb').fill('10000');await page.locator('#run').click();await noDownloadMatching('below');console.log('PASS marksheet impossible maximum and below minimum withheld, stale result hidden');
 await page.goto(base+'/hi/jpg-to-pdf/');
 await page.locator('#file').setInputFiles(images);await page.locator('#image-pdf-order li').first().waitFor();
 assert.deepEqual(await page.locator('#image-pdf-order li').allTextContents(),['synthetic-1.jpg','synthetic-2.jpg']);
 await page.locator('#pdf-min-kb').fill('50');await page.locator('#pdf-max-kb').fill('300');await page.locator('#run').click();
 const hindiPDF=await download(),hv=await PDFDocument.load(hindiPDF);assert.equal(hv.getPageCount(),2);assert.ok(hindiPDF.length>=50000&&hindiPDF.length<=300000);
 assert.match(await page.locator('#status').innerText(),/तैयार.*पन्ने.*बाइट/);assert.match(await page.locator('#pdf-limit-summary').innerText(),/बाइट सीमा/);
 await page.locator('#pdf-min-kb').fill('300');await page.locator('#pdf-max-kb').fill('100');assert.equal(await page.locator('#download').isVisible(),false);await page.locator('#run').click();await noDownloadMatching('न्यूनतम सीमा अधिकतम सीमा');
 await page.locator('#pdf-min-kb').fill('');await page.locator('#pdf-max-kb').fill('1');await page.locator('#run').click();await noDownloadMatching('अधिकतम फ़ाइल सीमा पूरी नहीं हुई');
 await page.locator('#pdf-min-kb').fill('9000');await page.locator('#pdf-max-kb').fill('10000');await page.locator('#run').click();await noDownloadMatching('न्यूनतम सीमा से कम');
 console.log('PASS Hindi JPG-to-PDF target actual bytes '+hindiPDF.length+', localized success, invalid range, failure and below-minimum messages');
 const doc=await PDFDocument.create();
 for(const [i,dim] of [[0,[595,842]],[1,[842,595]]]){const p=doc.addPage(dim),img=await doc.embedJpg(images[i].buffer);p.drawImage(img,{x:0,y:0,width:dim[0],height:dim[1]});}
 const original=Buffer.from(await doc.save());assert.ok(original.length>200000);
 await page.goto(base+'/compress-pdf/');await page.locator('#file').setInputFiles({name:'synthetic-scan.pdf',mimeType:'application/pdf',buffer:original});await page.locator('#pdf-max-kb').fill('200');await page.locator('#go').click();await noDownloadMatching('acknowledge the warning');
 await page.locator('#pdf-raster-confirm').check();await page.locator('#go').click();const compressed=await download(),pv=await PDFDocument.load(compressed);assert.equal(pv.getPageCount(),2);assert.ok(compressed.length<=200000,'actual compressed PDF bytes '+compressed.length);assert.deepEqual(pv.getPage(0).getSize(),{width:595,height:842});assert.deepEqual(pv.getPage(1).getSize(),{width:842,height:595});console.log('PASS two-page scanned PDF, actual bytes '+original.length+' -> '+compressed.length+', page order and dimensions preserved');
 await page.locator('#pdf-max-kb').fill('10000');assert.equal(await page.locator('#download').isVisible(),false);await page.locator('#pdf-raster-confirm').uncheck();await page.locator('#go').click();const unchanged=await download();assert.deepEqual(unchanged,original);assert.match(await page.locator('#status').innerText(),/unchanged/);console.log('PASS already-fitting PDF returned byte-for-byte unchanged');
 await page.locator('#pdf-max-kb').fill('1');await page.locator('#pdf-raster-confirm').check();await page.locator('#go').click();await noDownloadMatching('Could not meet the maximum');
 const malformed=Buffer.from('not a PDF');await page.locator('#file').setInputFiles({name:'malformed.pdf',mimeType:'application/pdf',buffer:malformed});await page.locator('#go').click();await noDownloadMatching('invalid|PDF');console.log('PASS impossible compression and malformed PDF do not expose a download');
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS no page errors or external network requests');
}finally{await browser.close();server.close();}
