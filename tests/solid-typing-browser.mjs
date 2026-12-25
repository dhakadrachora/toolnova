import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const p=new URL(req.url,'http://localhost').pathname,f=resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));
  if(!f.startsWith(root+'/'))throw Error('Invalid path');
  res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');res.end(await readFile(f));
 }catch{res.statusCode=404;res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,...(process.env.TOOLNOVA_CHROMIUM?{executablePath:process.env.TOOLNOVA_CHROMIUM}:{})});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
try{
 await page.goto(base+'/solid-background-remover/');
 const fixture=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=5;
   const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,5,5);ctx.fillStyle='blue';ctx.fillRect(1,1,3,3);
   ctx.fillStyle='white';ctx.fillRect(2,2,1,1);return c.toDataURL('image/png').split(',')[1];
 });
 const pic={name:'synthetic.png',mimeType:'image/png',buffer:Buffer.from(fixture,'base64')};
 await page.locator('#bg-file').setInputFiles(pic);await page.locator('#bg-source').waitFor({state:'visible'});
 await page.locator('#bg-run').click();await page.locator('#bg-download').waitFor({state:'visible'});
 const result=await page.locator('#bg-download').evaluate(async a=>{
   const b=await (await fetch(a.href)).blob();const img=await createImageBitmap(b);
   const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
   return {type:b.type,w:img.width,h:img.height,edge:ctx.getImageData(0,0,1,1).data[3],middle:ctx.getImageData(2,2,1,1).data[3],blue:Array.from(ctx.getImageData(1,1,1,1).data)};
 });
 assert.deepEqual(result,{type:'image/png',w:5,h:5,edge:0,middle:255,blue:[0,0,255,255]});
 await page.locator('#bg-color').fill('#000000');assert.equal(await page.locator('#bg-download').isVisible(),false);
 await page.locator('#bg-run').click();await page.locator('#bg-download').waitFor({state:'visible'});
 assert.match(await page.locator('#bg-status').innerText(),/0 pixels made transparent/);
 await page.locator('#bg-file').setInputFiles({name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not a picture')});
 await page.waitForFunction(()=>document.getElementById('bg-status').textContent!=='Settings changed. Select Remove background to make a new PNG.');
 assert.equal(await page.locator('#bg-download').isVisible(),false);assert.equal(await page.locator('#bg-run').isDisabled(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
 console.log('PASS solid background: real PNG transparency, protected interior, color change invalidates, invalid file and mobile width');

 await page.goto(base+'/typing-speed-test/');await page.clock.install();
 await page.locator('#typing-duration').selectOption('30');await page.locator('#typing-start').click();
 await page.locator('#typing-input').fill('Every');
 await page.clock.fastForward(30000);
 assert.equal(await page.locator('#typing-input').isDisabled(),true);
 assert.equal(await page.locator('#typing-left').innerText(),'0 s');
 assert.equal(await page.locator('#typing-correct').innerText(),'2.0');
 assert.equal(await page.locator('#typing-accuracy').innerText(),'100.0%');
 await page.locator('#typing-reset').click();await page.locator('#typing-language').selectOption('hi');
 await page.locator('#typing-start').click();const reference=await page.locator('#typing-passage').textContent();
 const sample=Array.from(new Intl.Segmenter('hi',{granularity:'grapheme'}).segment(reference),x=>x.segment).slice(0,5).join('');
 await page.locator('#typing-input').fill(sample);
 await page.clock.fastForward(15000);await page.locator('#typing-finish').click();
 assert.equal(await page.locator('#typing-count').innerText(),'5 / 5');
 assert.equal(await page.locator('#typing-correct').innerText(),'4.0');
 assert.equal(await page.locator('#typing-accuracy').innerText(),'100.0%');
 assert.equal(await page.locator('#typing-input').isDisabled(),true);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
 assert.deepEqual(errors,[]);
 assert.ok(requests.every(x=>x.startsWith(base)||x.startsWith('blob:')||x.startsWith('data:')),requests.join('\n'));
 console.log('PASS typing: actual 30s timeout, English WPM, Hindi graphemes, early finish, mobile width and no external requests');
}finally{await browser.close();server.close();}
