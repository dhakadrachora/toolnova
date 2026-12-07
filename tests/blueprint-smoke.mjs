import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
import {PDFDocument} from 'pdf-lib';
import JSZip from 'jszip';

const root=resolve('dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.xml':'application/xml'};
const server=createServer(async (req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost').pathname;
  const file=resolve(root,'.'+(u.endsWith('/')?u+'index.html':u));
  assert.ok(file.startsWith(root+'/'));
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
  res.end(await readFile(file));
 }catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true, ...(process.env.TOOLNOVA_CHROMIUM ? {executablePath:process.env.TOOLNOVA_CHROMIUM} : {})});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const checkDownload = locator => locator.evaluate(async a=>Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer()))).then(Buffer.from);
const fixture=async (id,width)=>{const doc=await PDFDocument.create();doc.addPage([width,400]).drawText(id);doc.addPage([width,380]).drawText(id+' page two');return {name:id+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};};
try{
 await page.goto(base+'/');
 assert.equal(await page.locator('#core-tools .tile:visible').count(),14);
 assert.equal(await page.locator('#noresults').isVisible(),false);
 await page.locator('#search').fill('20 KB');
 assert.equal(await page.locator('#core-tools .tile:visible').count(),1);
 await page.locator('#search').fill('not-a-tool-c19');
 assert.equal(await page.locator('#noresults').isVisible(),true);
 await page.locator('#search').fill('');
 await page.getByRole('button',{name:'PDF Tools',exact:true}).click();
 assert.equal(await page.locator('#core-tools .tile:visible').count(),4);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('PASS compact 14-tool home, mobile, category/search/empty state');

 const image = await page.evaluate(()=>{const c=document.createElement('canvas');c.width=480;c.height=240;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,480,240);g.fillStyle='black';g.font='42px Arial';g.fillText('Test signature',30,120);return c.toDataURL('image/png').split(',')[1];});
 const file={name:'test-signature.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')};
 await page.goto(base+'/compress-image-to-20kb/');
 assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app/compress-image-to-20kb/');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#run').click();
 await page.locator('#download').waitFor({state:'visible'});
 let bytes=await checkDownload(page.locator('#download'));
 assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
 assert.ok(bytes.length<=20480);
 assert.match(await page.locator('#before-size').innerText(),/bytes/);
 assert.match(await page.locator('#after-size').innerText(),/bytes/);
 console.log('PASS live-format JPG, 20 KB ceiling, before/after byte counts, existing Google canonical');

 await page.goto(base+'/signature-resizer/');
 await page.locator('#exam-preset').selectOption('ibps-sign');
 assert.equal(await page.locator('#width').inputValue(),'140');
 assert.equal(await page.locator('#height').inputValue(),'60');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#run').click();
 await page.locator('#download').waitFor({state:'visible'});
 const dim=await page.locator('#preview').evaluate(i=>[i.naturalWidth,i.naturalHeight]);
 assert.deepEqual(dim,[140,60]);
 bytes=await checkDownload(page.locator('#download'));
 assert.ok(bytes.length<=20000);
 assert.match(await page.locator('#status').innerText(),/Below the preset minimum/);
 console.log('PASS fixed output dimensions and undersized exam file warning');

 const a=await fixture('first-file',300),b=await fixture('second-file',210);
 await page.goto(base+'/merge-pdf/');
 await page.locator('#file').setInputFiles([a,b]);
 await page.getByRole('button',{name:'Move up second-file.pdf'}).click();
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 bytes=await checkDownload(page.locator('#download'));
 const merged=await PDFDocument.load(bytes);
 assert.equal(merged.getPageCount(),4);
 assert.equal(merged.getPage(0).getWidth(),210);
 console.log('PASS reordered merge retains page order and dimensions');

 await page.goto(base+'/pdf-to-jpg/');
 await page.locator('#file').setInputFiles(a);
 await page.locator('#all-pages').check();
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 bytes=await checkDownload(page.locator('#download'));
 const zip=await JSZip.loadAsync(bytes);
 assert.deepEqual(Object.keys(zip.files),['page-001.jpg','page-002.jpg']);
 assert.equal((await zip.file('page-002.jpg').async('nodebuffer')).subarray(0,2).toString('hex'),'ffd8');
 await page.locator('#all-pages').uncheck();
 await page.locator('#page').fill('2');
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 bytes=await checkDownload(page.locator('#download'));
 assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
 console.log('PASS all pages ZIP and existing single JPG mode');

 const sitemap=await (await page.request.get(base+'/sitemap.xml')).text();
 assert.ok(sitemap.includes('https://toolnova-nine.vercel.app/compress-image-to-20kb/'));
 assert.ok(sitemap.includes('https://toolnova-nine.vercel.app/hi/'));
 assert.ok(sitemap.includes('https://toolnova-nine.vercel.app/terms/'));
 assert.ok((await (await page.request.get(base+'/robots.txt')).text()).includes('https://toolnova-nine.vercel.app/sitemap.xml'));
 const rich=await page.locator('script[type="application/ld+json"]').allTextContents();
 const crumbs=rich.map(x=>JSON.parse(x)).find(x=>x['@type']==='BreadcrumbList');
 assert.equal(crumbs?.itemListElement?.at(-1)?.item,'https://toolnova-nine.vercel.app/pdf-to-jpg/');
 assert.deepEqual(errors,[]);
 console.log('PASS sitemap, robots and breadcrumbs; no browser script errors');
}finally{await browser.close();await new Promise(r=>server.close(r));}
