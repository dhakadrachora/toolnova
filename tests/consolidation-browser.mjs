import { chromium } from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve('dist'),mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  try{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const f=resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));if(!f.startsWith(root+'/'))throw Error('Invalid path');res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');res.end(await readFile(f))}
  catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(base+'/')&&!r.url().startsWith('blob:'))external.push(r.url())});
  assert.equal((await page.goto(base+'/upi-qr-generator/')).status(),200);
  await page.locator('#upi-id').fill('demo-only@invalid');
  await page.locator('#upi-name').fill('Synthetic & Name');
  await page.locator('#upi-amount').fill('125.50');
  await page.locator('#upi-generate').click();
  await page.locator('#upi-download').waitFor({state:'visible'});
  assert.equal(await page.locator('#upi-uri').inputValue(),'upi://pay?pa=demo-only%40invalid&pn=Synthetic%20%26%20Name&am=125.50&cu=INR');
  const png=Buffer.from(await page.locator('#upi-download').evaluate(async a=>Array.from(new Uint8Array(await(await fetch(a.href)).arrayBuffer()))));
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  await page.locator('#upi-id').fill('invalid');
  assert.equal(await page.locator('#upi-result').isVisible(),false);
  await page.locator('#upi-generate').click();
  assert.match(await page.locator('#upi-status').textContent(),/UPI ID/);
  assert.equal(await page.locator('#upi-download').getAttribute('href'),null);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  assert.equal((await page.goto(base+'/writer-helper/')).status(),200);
  await page.locator('#writer-input').fill('Kota sunset');
  await page.locator('#writer-generate').click();
  assert.match(await page.locator('#writer-output').inputValue(),/Kota sunset/);
  await page.locator('#writer-mode').selectOption('hinglish');
  assert.equal(await page.locator('#writer-result').isVisible(),false);
  await page.locator('#writer-input').fill('aaj ghar gaya');
  await page.locator('#writer-generate').click();
  assert.match(await page.locator('#writer-output').inputValue(),/aaj → today/);
  await page.locator('#writer-mode').selectOption('rewrite');
  await page.locator('#writer-input').fill('In order to submit, utilize the checklist.');
  await page.locator('#writer-generate').click();
  assert.equal(await page.locator('#writer-output').inputValue(),'To submit, use the checklist.');
  await page.locator('#writer-mode').selectOption('summary');
  await page.locator('#writer-input').fill('Dr. Rao reviewed data. Solar energy data improved. The team reviewed solar data. A final observation followed.');
  await page.locator('#writer-generate').click();
  assert.equal((await page.locator('#writer-output').inputValue()).split('\n\n').length,2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS mobile UPI QR PNG output, stale/invalid state, writer modes and local-only requests');
}finally{await browser.close();server.close()}
