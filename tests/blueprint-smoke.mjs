import {keywordIntent} from '../keyword-intent.mjs';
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
const base=process.env.TOOLNOVA_TEST_ORIGIN||'http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true, ...(process.env.TOOLNOVA_TEST_ORIGIN&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}), ...(process.env.TOOLNOVA_CHROMIUM ? {executablePath:process.env.TOOLNOVA_CHROMIUM} : {})});
const page=await browser.newPage({ignoreHTTPSErrors:!!process.env.TOOLNOVA_TEST_ORIGIN,viewport:{width:390,height:844}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const checkDownload = locator => locator.evaluate(async a=>Array.from(new Uint8Array(await (await fetch(a.href)).arrayBuffer()))).then(Buffer.from);
const fixture=async (id,width)=>{const doc=await PDFDocument.create();doc.addPage([width,400]).drawText(id);doc.addPage([width,380]).drawText(id+' page two');return {name:id+'.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};};
try{
 await page.goto(base+'/');
 const expectedCoreRoutes=["/compress-image/","/resize-image/","/signature-resizer/","/passport-photo-maker/","/jpg-to-png/","/png-to-webp/","/webp-to-jpg/","/merge-pdf/","/compress-pdf/","/pdf-to-jpg/","/jpg-to-pdf/","/hi/cuet-pg-2027-document-checklist/","/resume-builder/","/qr-code-generator/","/word-counter/","/json-formatter/"];
 assert.equal(await page.locator('#core-tools .tile:visible').count(),expectedCoreRoutes.length);
 assert.equal(await page.locator('#core-tools > .tool-group:visible').count(),5);
 for(const route of ['/solar-subsidy-estimator/','/sip-calculator/','/age-calculator/','/json-to-csv/','/meta-checker/','/solid-background-remover/','/typing-speed-test/','/upi-qr-generator/','/writer-helper/']) assert.equal(await page.locator('#core-tools a[href="'+route+'"]:visible').count(),1);
 assert.deepEqual(await page.locator('#core-tools .tile:visible > a.tool-primary').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),expectedCoreRoutes);
 const cuetCard=page.locator('#core-tools .tile').filter({has:page.locator('a[href="/hi/cuet-pg-2027-document-checklist/"]')});
 assert.equal(await cuetCard.locator('a[href="/cuet-pg-2027-document-checklist/"]').count(),1);
 for(const route of ['/hi/cuet-pg-2027-document-checklist/','/cuet-pg-2027-document-checklist/']){
   const response=await page.request.get(base+route);
   assert.equal(response.status(),200);
   const content=await response.text();
   assert.match(content,/<html lang="(?:hi|en)">/);
   assert.match(content,/Notice_20261221224400\.pdf/);
   assert.match(content,/CUET_PG_2027_FA_Qs_0841dd1b37\.pdf/);
   assert.match(content,/CUET_PG_Information_Bulletin_db3ff863f3\.pdf/);
   assert.match(content,/10[–-]200 KB/);
   assert.match(content,/10[–-]50 KB/);
   assert.match(content,/50[–-]300 KB/);
   assert.match(content,/href="\/compress-image-to-200kb\/"/);
   assert.doesNotMatch(content,/before the CUET PG 2027 form opens/);
 }
 assert.equal(await page.locator('#noresults').isVisible(),false);
 assert.equal(await page.locator('#noresults').textContent(),'');
 await page.locator('#search').fill('   ');
 assert.equal(await page.locator('#noresults').textContent(),'');
 assert.equal(await page.locator('header a[href="/about/"]').count(),1);
 assert.equal(await page.locator('header a[href="/contact/"]').count(),1);
 assert.equal(await page.locator('#core-tools .tile svg').count(),15);
 assert.equal(await page.locator('#core-tools .tile').filter({has:page.locator('a[href="/word-counter/"]')}).count(),1);
 assert.equal(await page.locator('#core-tools .tile').filter({has:page.locator('a[href="/json-formatter/"]')}).count(),1);
 assert.equal(await page.locator('#exam-presets').count(),1);
 const presetLinks=await page.locator('#exam-presets a').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
 assert.equal(new Set(presetLinks).size,presetLinks.length);
 assert.ok(presetLinks.includes('/compress-image-to-20kb/'));
 assert.ok(presetLinks.includes('/resize-image-1200x628/'));
 const recommended=await page.locator('#core-tools .tile').filter({has:page.locator('.tool-start-tag')}).locator('a.tool-primary').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
 assert.deepEqual(recommended,['/compress-image/','/signature-resizer/']);
 const gap=await page.locator('#tool-search').evaluate(el=>parseFloat(getComputedStyle(el).marginBottom));
 assert.ok(gap>=18);

 assert.equal(await page.locator('#quick-tools').count(),0);
 assert.ok((await page.locator('#form-guide').locator('..').innerText()).trim().split(/\s+/).length>=300);
 await page.locator('#search').fill('20 KB');
 assert.equal(await page.locator('#core-tools .tile:visible').count(),1);
 const current=page.url();await page.locator('#search').press('Enter');assert.equal(page.url(),current);assert.equal(await page.locator('#search').inputValue(),'20 KB');
 await page.locator('#search').fill('300*300 photo resize');
 assert.ok(await page.locator('#tools a[href="/resize-image-300x300/"]:visible').count());
 await page.locator('#search').fill('300 kb jpg converter');
 assert.ok(await page.locator('#tools a[href="/compress-image-to-300kb/"]:visible').count());
 // Each mapped tool or preset route must return a working direct result.
 assert.equal(await page.locator('#intent-results .intent-result').count(),keywordIntent.size);
 for(const [route,item] of keywordIntent){
  await page.locator('#search').fill(item.keyword);
  assert.equal(await page.locator('#intent-results a[href="/'+route+'/"]').isVisible(),true,route+' keyword search');
 }
 // Each added observed phrase must discover its exact working route.
 const observed=[["pan-dsc-photo-signature-resizer","pan card photo signature resize"],["pan-dsc-photo-signature-resizer","pan card photo signature resizer online"],["pan-dsc-photo-signature-resizer","pan card photo signature resize nsdl"],["jee-main-2027-document-checklist","jee main photo size 2027"],["jee-main-2027-document-checklist","jee main signature size in kb"],["nabard-grade-a-2026-photo-signature-checklist","nabard grade a photo size"],["nabard-grade-a-2026-photo-signature-checklist","nabard grade a handwritten declaration 2026"],["tnpsc-photo-name-date-maker","tnpsc photo with name and date"],["tnpsc-photo-name-date-maker","tnpsc photo resizer with name and date"],["tnpsc-photo-name-date-maker","tnpsc photo name and date online free"],["hi/compress-image-to-20kb","फोटो 20 kb jpg में कन्वर्ट"],["hi/compress-image-to-20kb","photo ko 20 kb mein kaise banaen"],["hi/signature-resizer","सिग्नेचर साइज"],["hi/signature-resizer","signature resize hindi"],["hi/jpg-to-pdf","फोटो से pdf कैसे बनाएं"],["hi/jpg-to-pdf","jpg to pdf converter hindi"],["hi/merge-pdf","pdf join kaise kare"],["hi/merge-pdf","merge pdf hindi"],["resize-image-300x300","300x300 image converter 100 kb"],["json-to-csv","json to csv excel"],["age-calculator","age calculator for govt exams"],["json-to-csv","json to csv file converter"],["age-calculator","age calculator by dob online"],["meta-checker","meta title and description preview tool"],["meta-checker","title tag and meta description preview"],["meta-checker","google search snippet preview"],["compress-pdf","compress scanned pdf file size"],["compress-pdf","compress scanned pdf online"],["cuet-pg-2027-document-checklist","cuet pg 2027 documents required"],["flip-image","flip image online horizontal"],["hi/compress-image-to-50kb","photo ko 50 kb mein kaise karen"],["hi/compress-image-to-50kb","photo ko 50 kb se kam kaise kare"],["image-brightness","photo brightness editor"],["lowercase-text","lowercase letters converter"],["upi-qr-generator","upi qr code generator with amount"],["upi-qr-generator","upi qr code generator without amount"],["remove-image-metadata","remove image metadata online"],["resize-image","resize image to exact pixels online"],["resume-builder","resume maker fresher pdf"],["resume-builder","resume builder for freshers with no experience"],["signature-resizer","signature resize 10 to 20 kb"],["signature-resizer","signature resize width and height in px"],["uppercase-text","caps text converter"],["solid-background-remover","solid color background remover"],["typing-speed-test","hindi english typing test"],["typing-speed-test","typing speed test hindi online"],["typing-speed-test","typing speed test hindi & english"],["compress-image-to-10kb","10 kb photo size converter"],["compress-image-to-15kb","compress image to 15 kb jpg"],["compress-image-to-20kb","compress image to 20 kb jpg"],["compress-image-to-25kb","compress photo to 25 kb"],["compress-image-to-30kb","compress image to 30 kb jpg"],["compress-image-to-40kb","compress image to 40 kb jpg"],["compress-image-to-50kb","50 kb photo size converter"],["compress-image-to-60kb","compress photo to 60 kb"],["compress-image-to-75kb","compress photo to 75 kb"],["compress-image-to-100kb","compress image to 100 kb jpg"],["compress-image-to-150kb","compress image to 150 kb jpg"],["compress-image-to-200kb","compress image to 200 kb jpg"],["compress-image-to-300kb","300 kb picture size"],["compress-image-to-300kb","photo 300kb jpg"],["compress-image-to-300kb","compress photo 300kb"],["compress-image-to-500kb","compress image to 500 kb jpg"],["resize-image-100x100","100x100 image resizer"],["resize-image-150x150","150x150 image resizer"],["resize-image-200x200","200x200 image resizer"],["resize-image-300x300","resize 300x300"],["resize-image-300x300","photo resizer 300x300"],["resize-image-300x300","300x300 photo resize online"],["resize-image-600x600","600x600 image resizer"],["resize-image-1080x1080","1080x1080 image resizer"],["resize-image-1080x1920","1080x1920 image resizer"],["resize-image-1200x628","image resizer 1200x628"],["solar-subsidy-estimator","solar rooftop subsidy calculator"],["sip-calculator","sip calculator monthly investment"]];
 for(const [route,phrase] of observed){
  await page.locator('#search').fill(phrase);
  assert.equal(await page.locator('#intent-results a[href="/'+route+'/"]').isVisible(),true,route+' observed search '+phrase);
 }
 await page.locator('#search').fill('resize 300x365');
 assert.equal(await page.locator('#intent-results a[href="/resize-image-300x300/"]').isVisible(),false,'wrong dimensions must not point to fixed 300x300');
 console.log('PASS '+keywordIntent.size+' primary and '+observed.length+' newly observed query aliases, wrong preset excluded');
 await page.locator('#search').fill('not-a-tool-c19');
 assert.equal(await page.locator('#noresults').isVisible(),true);
 assert.equal(await page.locator('#noresults').textContent(),'No tools found. Try another search.');
 await page.locator('#search').fill('signature');
 assert.equal(await page.locator('#noresults').isVisible(),false);
 assert.equal(await page.locator('#noresults').textContent(),'');
 await page.locator('#search').fill('');
 assert.equal(await page.locator('#noresults').isVisible(),false);
 assert.equal(await page.locator('#noresults').textContent(),'');
 await page.getByRole('button',{name:'PDF Tools',exact:true}).click();
 assert.equal(await page.locator('#core-tools .tile:visible').count(),4);
 assert.equal(await page.locator('#core-tools > .tool-group:visible').count(),1);
 assert.equal(await page.locator('#core-tools > .tool-group:visible').getAttribute('data-tool-group'),'PDF');
 await page.getByRole('button',{name:'Planning Calculators',exact:true}).click();
 assert.equal(await page.locator('#core-tools > .tool-group:visible').count(),1);
 assert.equal(await page.locator('#core-tools a[href="/age-calculator/"]:visible').count(),1);
 await page.getByRole('button',{name:'All',exact:true}).click();
 await page.locator('#search').fill('rotate image');
 assert.equal(await page.locator('#core-tools a[href="/rotate-image/"]:visible').count(),1);
 assert.equal(await page.locator('#core-tools > .tool-group:visible').count(),1);
 await page.locator('#search').fill('');
 assert.equal(await page.locator('#core-tools > .tool-group:visible').count(),5);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('PASS compact 16-tool home (including bilingual CUET checklist), mobile, category/search/empty state');

 const image = await page.evaluate(()=>{const c=document.createElement('canvas');c.width=480;c.height=240;const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,480,240);g.fillStyle='black';g.font='42px Arial';g.fillText('Test signature',30,120);return c.toDataURL('image/png').split(',')[1];});
 const file={name:'test-signature.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')};
 await page.goto(base+'/compress-image-to-20kb/');
 assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app/compress-image-to-20kb/');
 assert.match(await page.locator('.local-file-note').innerText(),/not uploaded/);
 const requests=[];const record=req=>requests.push(req.method());page.on('request',record);
 await page.locator('#file').setInputFiles(file);
 await page.locator('#run').click();
 await page.locator('#download').waitFor({state:'visible'});
 let bytes=await checkDownload(page.locator('#download'));
 assert.equal(bytes.subarray(0,2).toString('hex'),'ffd8');
 assert.ok(bytes.length<=20480);
 assert.match(await page.locator('#before-size').innerText(),/bytes/);
 assert.match(await page.locator('#after-size').innerText(),/bytes/);
 assert.equal(await page.locator('#preview').isVisible(),true);
 assert.equal(await page.locator('#output-preview').isVisible(),true);
 assert.notEqual(await page.locator('#preview').getAttribute('src'),await page.locator('#output-preview').getAttribute('src'));
 assert.ok(!requests.some(x=>x==='POST'||x==='PUT'));page.off('request',record);
 console.log('PASS live-format JPG, 20 KB ceiling, before/after byte counts, existing Google canonical');

 // Hold a real canvas encoder callback to make input-change races deterministic.
 await page.goto(base+'/image-converter/');
 const holdEncoding=()=>page.evaluate(()=>{
   const encode=HTMLCanvasElement.prototype.toBlob;
   HTMLCanvasElement.prototype.toBlob=function(callback,...options){
     HTMLCanvasElement.prototype.toBlob=encode;
     return encode.call(this,blob=>{window.__releaseImageEncoding=()=>{delete window.__releaseImageEncoding;callback(blob);};},...options);
   };
 });
 const releaseEncoding=()=>page.evaluate(async()=>{window.__releaseImageEncoding();await new Promise(resolve=>setTimeout(resolve,0));});
 await page.locator('#file').setInputFiles(file);
 await holdEncoding();
 await page.locator('#run').click();
 await page.waitForFunction(()=>typeof window.__releaseImageEncoding==='function');
 await page.locator('#format').selectOption('image/png');
 await releaseEncoding();
 assert.equal(await page.locator('#download').isVisible(),false);
 assert.equal(await page.locator('#run').isEnabled(),true);
 await holdEncoding();
 await page.locator('#run').click();
 await page.waitForFunction(()=>typeof window.__releaseImageEncoding==='function');
 await page.locator('#file').setInputFiles({...file,name:'replacement.png'});
 await page.locator('#run').waitFor({state:'visible'});
 await page.waitForFunction(()=>!document.querySelector('#run').disabled);
 await releaseEncoding();
 assert.equal(await page.locator('#download').isVisible(),false);
 assert.match(await page.locator('#fileinfo').innerText(),/replacement.png/);
 await page.locator('#run').click();
 await page.locator('#download').waitFor({state:'visible'});
 assert.equal((await checkDownload(page.locator('#download'))).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 console.log('PASS stale image encoding cancelled on settings or replacement file; new PNG remains downloadable');

 await page.goto(base+'/signature-resizer/');
 await page.locator('#exam-preset').selectOption('ibps-sign');
 assert.equal(await page.locator('#width').inputValue(),'140');
 assert.equal(await page.locator('#height').inputValue(),'60');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#run').click();
 await page.locator('#download').waitFor({state:'visible'});
 const dim=await page.locator('#output-preview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight];});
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
 // Native picker remains keyboard-focusable; drop uses the same validation and ordered output.
 assert.equal(await page.locator('#file').getAttribute('aria-label'),'Choose PDF files');
 await page.locator('#file').focus();assert.equal(await page.locator('#file').evaluate(e=>e===document.activeElement),true);
 const dropFiles=async files=>page.locator('#pdf-drop').evaluate((zone,files)=>{
  const dt=new DataTransfer();for(const f of files)dt.items.add(new File([new Uint8Array(f.bytes)],f.name,{type:f.type}));
  zone.dispatchEvent(new DragEvent('dragover',{dataTransfer:dt,bubbles:true,cancelable:true}));
  zone.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
 },files);
 const f1={name:a.name,type:a.mimeType,bytes:Array.from(a.buffer)},f2={name:b.name,type:b.mimeType,bytes:Array.from(b.buffer)};
 await dropFiles([f1,f2]);
 assert.equal(await page.locator('#download').isVisible(),false,'replacement must invalidate previous PDF');
 assert.match(await page.locator('#merge-selection').innerText(),/2 PDFs selected/);
 await page.getByRole('button',{name:'Move up second-file.pdf'}).click();
 await page.locator('#go').click();await page.locator('#download').waitFor({state:'visible'});
 const droppedPDF=await PDFDocument.load(await checkDownload(page.locator('#download')));
 assert.deepEqual(droppedPDF.getPages().map(p=>p.getWidth()),[210,210,300,300]);
 await dropFiles([{name:'not-a-pdf.txt',type:'text/plain',bytes:[1,2,3]}]);
 assert.match(await page.locator('#status').innerText(),/Choose PDF files only/);
 assert.equal(await page.locator('#pdf-order li').count(),0);assert.equal(await page.locator('#download').isVisible(),false);
 await page.locator('#file').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('not a PDF')});
 assert.match(await page.locator('#status').innerText(),/Choose PDF files only/);
 await page.locator('#file').setInputFiles({name:'corrupt.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a PDF')});
 await page.locator('#go').click();
 await page.locator('#status.error').waitFor({state:'visible'});assert.equal(await page.locator('#download').isVisible(),false);
 await dropFiles(Array.from({length:21},(_,i)=>({...f1,name:'fixture-'+i+'.pdf'})));
 assert.match(await page.locator('#status').innerText(),/Limit: 20 files/);
 await page.locator('#pdf-drop').evaluate(zone=>{
  const dt=new DataTransfer();dt.items.add(new File([new Uint8Array(30*1024*1024+1)],'oversize.pdf',{type:'application/pdf'}));
  zone.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}));
 });
 assert.match(await page.locator('#status').innerText(),/30 MiB each/);
 assert.equal(await page.locator('#pdf-order li').count(),0);
 await page.locator('#file').setInputFiles([a,b]);await page.locator('#go').click();await page.locator('#download').waitFor({state:'visible'});
 assert.equal((await PDFDocument.load(await checkDownload(page.locator('#download')))).getPageCount(),4);
 console.log('PASS native picker and drag/drop PDFs, ordering, invalid/corrupt/too-many/oversize files, stale result removal and recovery');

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
 await page.goto(base+'/resize-image-150x150/');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#go').click();
 await page.locator('#outimg').waitFor({state:'visible'});
 assert.match(await page.locator('#before-size').innerText(),/bytes/);
 assert.match(await page.locator('#after-size').innerText(),/B/);
 console.log('PASS preset resize before/after and preview');
 const advancedRoutes=['compress-image-to-15kb','compress-image-to-25kb','compress-image-to-30kb','compress-image-to-40kb','compress-image-to-60kb','compress-image-to-75kb','compress-image-to-150kb','compress-image-to-200kb','compress-image-to-300kb','compress-image-to-500kb','resize-image-100x100','resize-image-200x200','resize-image-300x300','resize-image-600x600','resize-image-1080x1080','resize-image-1080x1920','resize-image-1200x628','crop-image','rotate-image','flip-image','grayscale-image','invert-image','sepia-image','blur-image','image-brightness','image-contrast','remove-image-metadata','passport-photo-maker'];
 for(const route of advancedRoutes){
  await page.goto(base+'/'+route+'/');
  await page.locator('#file').setInputFiles(file);
  await page.locator('#go').click();
  await page.locator('#download').waitFor({state:'visible'});
  const jpg=await checkDownload(page.locator('#download'));
  assert.equal(jpg.subarray(0,2).toString('hex'),'ffd8',route);
  const cap=route.match(/compress-image-to-(\d+)kb/);
  if(cap)assert.ok(jpg.length<=Number(cap[1])*1000,route);
  const dim=route.match(/resize-image-(\d+)x(\d+)/);
  if(dim)assert.deepEqual(await page.locator('#outimg').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}),dim.slice(1).map(Number),route);
  await page.locator('#file').setInputFiles([]);
  assert.equal(await page.locator('#download').isVisible(),false,route+' stale download');
 }
 await page.goto(base+'/resize-image-300x300/');
 assert.equal(await page.locator('#w').inputValue(),'300');
 assert.equal(await page.locator('#h').inputValue(),'300');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#resize-cap').fill('100');
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 const fixed100=await checkDownload(page.locator('#download'));
 assert.equal(fixed100.subarray(0,2).toString('hex'),'ffd8');
 assert.ok(fixed100.length<=100000,'strict 100 KB cap at 300 × 300');
 assert.deepEqual(await page.locator('#outimg').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight]}),[300,300]);
 console.log('PASS 300 × 300 pixel JPEG and strict 100 KB combined requirement');
 await page.goto(base+'/compress-image-to-300kb/');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#min-cap').fill('100');
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 assert.match(await page.locator('#status').innerText(),/Below your minimum/);
 await page.locator('#cap').fill('50');
 assert.equal(await page.locator('#download').isVisible(),false);
 await page.locator('#go').click();
 assert.match(await page.locator('#status').innerText(),/Minimum must be/);
 await page.locator('#min-cap').fill('');
 await page.locator('#go').click();
 await page.locator('#download').waitFor({state:'visible'});
 assert.ok((await checkDownload(page.locator('#download'))).length<=50000);
 console.log('PASS all 28 advanced image routes, accurate 300 KB size range and stale downloads');
 const routes=['/compress-image-to-50kb/','/hi/compress-image-to-50kb/'];
 for(const [i,route] of routes.entries()){
  await page.goto(base+route);
  assert.equal(await page.locator('html').getAttribute('lang'),i?'hi':'en');
  assert.equal(await page.locator('#target').inputValue(),'50');
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app'+route);
  for(const [j,lang] of ['en','hi'].entries()){
   assert.equal(await page.locator('link[rel=alternate][hreflang='+lang+']').getAttribute('href'),'https://toolnova-nine.vercel.app'+routes[j]);
  }
  assert.equal(await page.locator('link[rel=alternate][hreflang=x-default]').getAttribute('href'),'https://toolnova-nine.vercel.app'+routes[0]);
  assert.ok(sitemap.includes('https://toolnova-nine.vercel.app'+route));
  await page.locator('#file').setInputFiles(file);
  await page.locator('#run').click();
  await page.locator('#download').waitFor({state:'visible'});
  const jpg=await checkDownload(page.locator('#download'));
  assert.equal(jpg.subarray(0,2).toString('hex'),'ffd8');
  assert.ok(jpg.length<=50000);
  assert.equal(await page.locator('#output-preview').isVisible(),true);
 }
 await page.goto(base+'/compress-image-to-100kb/');
 assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app/compress-image-to-100kb/');
 assert.ok(sitemap.includes('https://toolnova-nine.vercel.app/compress-image-to-100kb/'));
 console.log('PASS 50 KB English/Hindi pages, strict byte limit, reciprocal alternates and self-canonical 100 KB preset');
 for(const slug of ['compress-image-to-20kb','compress-image-to-50kb','signature-resizer','jpg-to-pdf','merge-pdf']){
  const paths=['/'+slug+'/','/hi/'+slug+'/'];
  for(const [i,route] of paths.entries()){
    await page.goto(base+route);
    assert.equal(await page.locator('html').getAttribute('lang'),i?'hi':'en');
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://toolnova-nine.vercel.app'+route);
    for(const [j,lang] of ['en','hi'].entries())assert.equal(await page.locator('link[rel=alternate][hreflang='+lang+']').getAttribute('href'),'https://toolnova-nine.vercel.app'+paths[j]);
    assert.equal(await page.locator('link[rel=alternate][hreflang=x-default]').getAttribute('href'),'https://toolnova-nine.vercel.app'+paths[0]);
    assert.ok(sitemap.includes('https://toolnova-nine.vercel.app'+route));
    assert.ok(await page.locator('a[href="'+paths[1-i]+'"]').count());
  }
 }
 for(const [slug,cap] of [['compress-image-to-20kb',20000],['compress-image-to-50kb',50000]]){
  await page.goto(base+'/hi/'+slug+'/');
  await page.locator('#file').setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('bad')});
  await page.locator('#status.error').waitFor({state:'visible'});assert.match(await page.locator('#status').innerText(),/इमेज फ़ाइल चुनें/);
  await page.locator('#file').setInputFiles(file);await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});
  const jpg=await checkDownload(page.locator('#download'));assert.equal(jpg.subarray(0,2).toString('hex'),'ffd8');assert.ok(jpg.length<=cap);
  assert.match(await page.locator('#status').innerText(),/तैयार/);assert.match(await page.locator('#after-size').innerText(),/बाइट/);
 }
 await page.goto(base+'/hi/signature-resizer/');
 await page.locator('#file').setInputFiles(file);
 await page.locator('#exam-preset').selectOption('ibps-sign');
 assert.match(await page.locator('#exam-note').innerText(),/वर्तमान सूचना जाँचें/);
 await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});
 const hindiSignature=await checkDownload(page.locator('#download'));
 assert.ok(hindiSignature.length<=20000);
 if(hindiSignature.length<10000)assert.match(await page.locator('#status').innerText(),/प्रीसेट की 10 KB न्यूनतम सीमा/);
 assert.deepEqual(await page.locator('#output-preview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}),[140,60]);
 assert.match(await page.locator('#status').innerText(),/तैयार/);
 await page.goto(base+'/hi/jpg-to-pdf/');
 await page.locator('#file').setInputFiles([file,{...file,name:'sample-two.jpg'}]);await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});
 assert.equal((await PDFDocument.load(await checkDownload(page.locator('#download')))).getPageCount(),2);assert.match(await page.locator('#status').innerText(),/2 पन्ने/);assert.match(await page.locator('#fileinfo').innerText(),/2 फोटो चुनी/);
 await page.goto(base+'/hi/merge-pdf/');
 await dropFiles([f1,f2]);assert.match(await page.locator('#merge-selection').innerText(),/2 PDF चुनी/);
 await page.getByRole('button',{name:'ऊपर ले जाएँ second-file.pdf'}).click();
 await page.locator('#go').click();await page.locator('#download').waitFor({state:'visible'});
 assert.deepEqual((await PDFDocument.load(await checkDownload(page.locator('#download')))).getPages().map(p=>p.getWidth()),[210,210,300,300]);assert.match(await page.locator('#status').innerText(),/तैयार/);
 await dropFiles([{name:'invalid.txt',type:'text/plain',bytes:[1]}]);assert.match(await page.locator('#status').innerText(),/केवल PDF/);assert.equal(await page.locator('#download').isVisible(),false);
 await page.locator('#file').setInputFiles([a,b]);await page.locator('#go').click();await page.locator('#download').waitFor({state:'visible'});assert.equal((await PDFDocument.load(await checkDownload(page.locator('#download')))).getPageCount(),4);
 console.log('PASS five Hindi tool pairs, actual JPEG and PDF outputs, translated status/error/controls, strict limits and reciprocal language links');

 // Supplement coverage for every remaining live tool/preset route, on the exact current source.
 const basicRoutes=['/compress-image/','/compress-image-to-10kb/','/compress-image-to-100kb/','/resize-image/'];
 for(const route of basicRoutes){
  assert.equal((await page.goto(base+route)).status(),200);
  await page.locator('#file').setInputFiles(file);
  if(route==='/resize-image/'){
   await page.locator('#width').fill('123');await page.locator('#height').fill('87');
  }else if(route==='/compress-image/')await page.locator('#target').fill('25');
  await page.locator('#run').click();
  await page.locator('#download').waitFor({state:'visible'});
  const b=await checkDownload(page.locator('#download'));
  assert.equal(b.subarray(0,2).toString('hex'),'ffd8',route);
  if(route==='/resize-image/')assert.deepEqual(await page.locator('#output-preview').evaluate(async i=>{await i.decode();return [i.naturalWidth,i.naturalHeight]}),[123,87]);
  else assert.ok(b.length<=({'/compress-image/':25*1024,'/compress-image-to-10kb/':10000,'/compress-image-to-100kb/':100000}[route]),route);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  console.log('PASS additional browser '+route+' bytes='+b.length);
 }
 const imagePayloads=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=180;c.height=120;
   const g=c.getContext('2d');g.fillStyle='orange';g.fillRect(0,0,180,120);g.fillStyle='black';g.fillRect(20,20,80,60);
   return Object.fromEntries(['image/jpeg','image/png','image/webp'].map(t=>[t,c.toDataURL(t).split(',')[1]]));
 });
 for(const [route,type,filename,outputType] of [
  ['/jpg-to-png/','image/jpeg','a.jpg','png'],['/png-to-webp/','image/png','b.png','webp'],['/webp-to-jpg/','image/webp','c.webp','jpg']]){
  assert.equal((await page.goto(base+route)).status(),200);
  await page.locator('#file').setInputFiles({name:filename,mimeType:type,buffer:Buffer.from(imagePayloads[type],'base64')});
  await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});
  const b=await checkDownload(page.locator('#download'));
  if(outputType==='png')assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  else if(outputType==='webp'){assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');}
  else assert.equal(b.subarray(0,2).toString('hex'),'ffd8');
  assert.deepEqual(await page.locator('#output-preview').evaluate(async im=>{await im.decode();return [im.naturalWidth,im.naturalHeight]}),[180,120]);
  console.log('PASS additional browser '+route+' bytes='+b.length);
 }
 await page.goto(base+'/jpg-to-pdf/');
 const jpg={name:'synthetic-a.jpg',mimeType:'image/jpeg',buffer:Buffer.from(imagePayloads['image/jpeg'],'base64')};
 await page.locator('#file').setInputFiles([jpg,{...jpg,name:'synthetic-b.jpg'}]);
 await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});
 const documentBytes=await checkDownload(page.locator('#download'));const generatedPdf=await PDFDocument.load(documentBytes);
 assert.equal(generatedPdf.getPageCount(),2);assert.deepEqual(generatedPdf.getPages().map(p=>[p.getWidth(),p.getHeight()]),[[841.89,595.28],[841.89,595.28]]);
 console.log('PASS additional browser JPG-to-PDF, pages 2, real downloaded PDF bytes='+documentBytes.length);
 await page.goto(base+'/word-counter/');
 await page.locator('#words').fill('Hello world');
 assert.equal(await page.locator('#wordcount').textContent(),'2');assert.equal(await page.locator('#chars').textContent(),'11');
 await page.locator('#clear').click();assert.equal(await page.locator('#words').inputValue(),'');assert.equal(await page.locator('#wordcount').textContent(),'0');
 console.log('PASS additional browser word counter, count and clear');
 await page.goto(base+'/resume-builder/');
 await page.locator('#name').fill('Synthetic Name');await page.locator('#role').fill('Example Role');await page.locator('#summary').fill('Synthetic test only');
 await page.locator('#go').click();assert.equal(await page.locator('#resume h1').textContent(),'Synthetic Name');
 assert.equal(await page.locator('#print').isVisible(),true);
 // Verify browser print control invokes print without sending a real print job.
 await page.evaluate(()=>{window.print=()=>{window.__printCalled=true;};});await page.locator('#print').click();assert.ok(await page.evaluate(()=>window.__printCalled===true));
 await page.locator('#name').fill(' ');await page.locator('#go').click();assert.equal(await page.locator('#print').isVisible(),false);
 console.log('PASS additional browser resume preview, print invocation, invalid reset');
 for(const route of ['/cuet-pg-2027-document-checklist/','/hi/cuet-pg-2027-document-checklist/']){
  await page.goto(base+route);
  for(const [id,value] of [['match','no'],['aadhaar','ok'],['locker','unknown'],['category','na'],['disability','na'],['livephoto','no'],['scannedphoto','unknown'],['signature','no']])await page.locator('#'+id).selectOption(value);
  await page.locator('#quiz button[type=submit]').click();
  assert.equal(await page.locator('#result').isVisible(),true);assert.equal(await page.locator('#next li').count(),5);
  const actions=await page.locator('#next a').evaluateAll(as=>as.map(x=>new URL(x.href).pathname));
  assert.ok(actions.includes('/compress-image-to-200kb/'));assert.ok(actions.includes(route.startsWith('/hi/')?'/hi/compress-image-to-50kb/':'/compress-image-to-50kb/'));
  assert.ok((await page.locator('#next a').evaluateAll(as=>as.map(x=>x.href))).includes('https://nta.gov.in/exams/cuet-pg/'));
  for(const id of ['match','locker','livephoto','scannedphoto','signature'])await page.locator('#'+id).selectOption('ok');await page.locator('#quiz button[type=submit]').click();
  assert.equal(await page.locator('#next li').count(),0);assert.equal(await page.locator('#result').isVisible(),true);
  await page.locator('#aadhaar').selectOption('na');await page.locator('#locker').selectOption('na');await page.locator('#quiz button[type=submit]').click();assert.equal(await page.locator('#next li').count(),0);
  await page.locator('#quiz button[type=reset]').click();assert.equal(await page.locator('#result').isVisible(),false);
  assert.equal(await page.locator('#signature').inputValue(),'');
  console.log('PASS additional browser '+route+' eight checks, photo/signature action links, alternate identity route, completed/reset');
 }
 assert.deepEqual(errors,[]);


 // Current official exam checklists are local self-checks, not application submitters.
 const examRoutes=['/jee-main-2027-document-checklist/','/hi/jee-main-2027-document-checklist/','/nabard-grade-a-2026-photo-signature-checklist/'];
 for(const [i,route] of examRoutes.entries()){
   await page.goto(base+route);
   const nabard=i===2,hi=i===1;
   const fields=page.locator('select[data-readiness]');assert.equal(await fields.count(),nabard?5:7);
   const html=await page.content();
   if(nabard){
    assert.match(html,/23 December 2026 through 11 January 2027/);assert.match(html,/20–50 KB/);assert.match(html,/10–20 KB/);assert.match(html,/50–100 KB/);
    assert.ok((await page.locator('a[href*="ibpsreg.ibps.in/nabrdamdec26/uploads/loadpdf.php"]').count())>=1);
    assert.equal(await page.locator('link[rel=alternate][hreflang]').count(),0);
   }else{
    assert.match(html,/10–200 KB/);assert.match(html,/10–100 KB/);assert.match(html,/50–300 KB/);
    assert.ok((await page.locator('a[href*="202610241890224107.pdf"]').count())>=1);
    for(const [j,lang] of ['en','hi'].entries())assert.equal(await page.locator('link[rel=alternate][hreflang='+lang+']').getAttribute('href'),'https://toolnova-nine.vercel.app'+examRoutes[j]);
    assert.equal(await page.locator('link[rel=alternate][hreflang=x-default]').getAttribute('href'),'https://toolnova-nine.vercel.app'+examRoutes[0]);
   }
   assert.equal(await page.locator('input[type=file],input[type=email],input[type=text]').count(),0);
   for(let k=0;k<await fields.count();k++)await fields.nth(k).selectOption(k===0?'no':k===1?'unknown':k>=4&&!nabard?'na':'ok');
   await page.locator('#readiness-form button[type=submit]').click();
   assert.equal(await page.locator('#readiness-result').isVisible(),true);
   assert.equal(await page.locator('#readiness-next li').count(),2);
   assert.equal(await page.locator('#readiness-next li a').count(),2);
   assert.match(await page.locator('#readiness-status').innerText(),hi?/बाकी जाँच: 2/:/2 items to check/);
   await fields.nth(0).selectOption('ok');assert.equal(await page.locator('#readiness-result').isVisible(),false);
   await fields.nth(1).selectOption('ok');await page.locator('#readiness-form button[type=submit]').click();
   assert.match(await page.locator('#readiness-status').innerText(),hi?/स्व-जाँच पूरी/:/self-check is complete/);
   assert.equal(await page.locator('#readiness-next li').count(),0);
   await page.locator('#readiness-form button[type=reset]').click();assert.equal(await page.locator('#readiness-result').isVisible(),false);
   assert.equal(await fields.nth(0).inputValue(),'');
 }
 await page.goto(base+'/passport-photo-maker/');
 assert.ok(await page.locator('a[href="https://tin.tin.proteantech.in/pan/form49Adsc.html"]').count());
 assert.ok(await page.locator('a[href="https://www.incometax.gov.in/iec/foportal/help/e-filing-generate-instant-e-pan-faq"]').count());
 console.log('PASS JEE English/Hindi and NABARD source-backed local readiness, mandatory/optional checks, pending action links, reset, reciprocal alternates, PAN channel distinction');
 // Responsive and local-load audit for every existing page at phone sizes.
 const allPublic=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
 assert.equal(allPublic.length,88);
 assert.ok(allPublic.includes("/pan-dsc-photo-signature-resizer/"));
 assert.ok(allPublic.includes("/tnpsc-photo-name-date-maker/"));
 const representative=['/','/resize-image-300x300/','/compress-image-to-20kb/','/json-to-csv/','/sip-calculator/','/hi/cuet-pg-2027-document-checklist/','/hi/','/merge-pdf/','/contact/','/hi/compress-image-to-20kb/','/hi/compress-image-to-50kb/','/hi/signature-resizer/','/hi/jpg-to-pdf/','/hi/merge-pdf/','/jee-main-2027-document-checklist/','/hi/jee-main-2027-document-checklist/','/nabard-grade-a-2026-photo-signature-checklist/'];
 const layoutErrors=[];
 const timing=[];
 const checkLayout=async(route,width)=>{
  const response=await page.goto(base+route,{waitUntil:'load'});
  assert.equal(response.status(),200,route);
  const metrics=await page.evaluate(()=>{
   const root=document.documentElement;
   const nav=performance.getEntriesByType('navigation')[0];
   const paints=performance.getEntriesByType('paint');
   const resources=performance.getEntriesByType('resource');
   const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
   const targets=[...document.querySelectorAll('header nav a,.navlinks a,.btn,.chip,.quick-links a,#quiz button,#readiness-form button,.tool-alt')].filter(e=>visible(e)&&!e.disabled);
   return {width:root.clientWidth,scrollWidth:root.scrollWidth,heroHeight:document.querySelector('.home-hero')?.getBoundingClientRect().height||null,
    smallTarget:targets.filter(e=>e.getBoundingClientRect().height<43).map(e=>e.textContent.trim().slice(0,45)),
    loadMs:Math.round(nav?.loadEventEnd||0),fcpMs:Math.round(paints.find(p=>p.name==='first-contentful-paint')?.startTime||0),
    resources:resources.length,bytes:resources.reduce((n,r)=>n+r.transferSize,nav?.transferSize||0),
    external:resources.filter(r=>!r.name.startsWith(location.origin+'/')&&!r.name.startsWith('blob:')&&!r.name.startsWith('data:')).map(r=>r.name)};
  });
  if(metrics.scrollWidth>width||metrics.smallTarget.length||metrics.external.length||(route==='/'&&metrics.heroHeight>(width<700?610:420)))layoutErrors.push({route,width,...metrics});
  if(route==='/'){
   const card=await page.locator('#core-tools .tile').filter({has:page.locator('a[href="/hi/cuet-pg-2027-document-checklist/"]')}).evaluate(el=>{const a=el.querySelector('.tool-alt');const r=el.getBoundingClientRect(),l=a.getBoundingClientRect();return {contained:l.left>=r.left+1&&l.right<=r.right-1&&l.top>=r.top&&l.bottom<=r.bottom-1,height:l.height};});
   assert.ok(card.contained&&card.height>=43,'English link within the CUET card '+width);
  }
  if(route==='/hi/'){
   const grid=await page.locator('.hindi-tool-grid').evaluate(el=>({cols:getComputedStyle(el).gridTemplateColumns.split(' ').length,descriptions:[...el.querySelectorAll('.tile p')].map(e=>e.textContent.trim()),count:el.querySelectorAll('.tile').length}));
   assert.equal(grid.cols,width>=851?4:2);assert.equal(grid.count,8);assert.equal(grid.descriptions.length,8);assert.ok(grid.descriptions.every(Boolean));
   for(const slug of ['compress-image-to-20kb','compress-image-to-50kb','signature-resizer','jpg-to-pdf','merge-pdf'])assert.equal(await page.locator('.hindi-tool-grid a[href="/hi/'+slug+'/"]').count(),1);
  }
  if(route==='/contact/'){
   assert.equal(await page.locator('#report-template').count(),1);assert.ok((await page.locator('#report-template').inputValue()).includes('Tool name'));
   assert.equal(await page.locator('form').count(),0,'no deceptive support submission');
   assert.equal(await page.locator('a[href="https://github.com/dhakadrachora/toolnova/issues"]').count(),1);
   assert.equal(await page.locator('a[href="mailto:photogram.grievance@gmail.com?subject=ToolNova%20support"]').count(),2);
   assert.deepEqual(await page.locator('a[href^="mailto:"]').evaluateAll(as=>[...new Set(as.map(a=>a.getAttribute('href')))]),['mailto:photogram.grievance@gmail.com?subject=ToolNova%20support']);
  }
  if(representative.includes(route))timing.push({route,width,heroHeight:metrics.heroHeight,loadMs:metrics.loadMs,fcpMs:metrics.fcpMs,resources:metrics.resources,bytes:metrics.bytes});
 };
 for(const width of [360,390]){
  await page.setViewportSize({width,height:844});
  for(const route of allPublic)await checkLayout(route,width);
 }
 await page.setViewportSize({width:1440,height:900});
 for(const route of representative)await checkLayout(route,1440);
 assert.deepEqual(layoutErrors,[],'responsive width, visible touch targets and local-only resources');
 console.log('PASS all '+allPublic.length+' pages at 360px and 390px, '+representative.length+' desktop pages, touch targets and zero third-party resource requests');
 console.log('UI_LOCAL_TIMING '+JSON.stringify(timing));
 // One-time low-resolution review snapshots for the redesign PR; no user data.
 if(['premium-responsive-ui','polish-four-qa-issues-dec25','hindi-core-tools-dec25','official-exam-readiness-dec25'].includes(process.env.GITHUB_HEAD_REF)||process.env.TOOLNOVA_UI_SCREENSHOTS==='1'){
  for(const [route,width,height,label] of [['/',360,820,'home-360'],['/resize-image-300x300/',390,820,'resizer-390'],['/hi/cuet-pg-2027-document-checklist/',390,820,'cuet-390'],['/',1440,900,'home-1440'],['/#form-tools',360,820,'cuet-card-360'],['/#form-tools',1440,900,'cuet-card-1440'],['/hi/',390,820,'hindi-390'],['/hi/',1440,900,'hindi-1440'],['/merge-pdf/',390,820,'merge-390'],['/merge-pdf/',1440,900,'merge-1440'],['/contact/',390,820,'contact-390'],['/hi/compress-image-to-20kb/',390,820,'hi20-390'],['/hi/compress-image-to-50kb/',390,820,'hi50-390'],['/hi/signature-resizer/',390,820,'hisign-390'],['/hi/jpg-to-pdf/',390,820,'hijpgpdf-390'],['/hi/merge-pdf/',390,820,'himerge-390'],['/hi/merge-pdf/',1440,900,'himerge-1440'],['/jee-main-2027-document-checklist/',390,820,'jee-390'],['/hi/jee-main-2027-document-checklist/',390,820,'hijee-390'],['/nabard-grade-a-2026-photo-signature-checklist/',390,820,'nabard-390']]){
   await page.setViewportSize({width,height});await page.goto(base+route,{waitUntil:'load'});
   const snap=await page.screenshot({type:'jpeg',quality:53,fullPage:false});
   console.log('UI_VISUAL_'+label+' '+snap.toString('base64'));
  }
 }
 assert.deepEqual(errors,[]);

}finally{await browser.close();await new Promise(r=>server.close(r));}
