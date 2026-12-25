import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.xml':'application/xml'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost').pathname;const path=resolve(root,'.'+(url.endsWith('/')?url+'index.html':url));assert.ok(path.startsWith(root+'/'));res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.statusCode=404;res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,...(process.env.TOOLNOVA_CHROMIUM?{executablePath:process.env.TOOLNOVA_CHROMIUM}:{}),args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:390,height:844}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:'+server.address().port;
try {
 await page.goto(base+'/');await page.getByRole('button',{name:'Planning Calculators',exact:true}).click();
 for(const route of ['/solar-subsidy-estimator/','/sip-calculator/'])assert.equal(await page.locator('[data-tool-group="Planning"] a[href="'+route+'"]').isVisible(),true);
 await page.goto(base+'/solar-subsidy-estimator/');
 await page.locator('#quote').fill('180000');await page.locator('#tariff').fill('8');await page.getByRole('button',{name:'Calculate estimate',exact:true}).click();
 assert.equal(await page.locator('#subsidy-result').innerText(),'₹78,000');assert.equal(await page.locator('#net-result').innerText(),'₹1,02,000');assert.equal(await page.locator('#savings-result').innerText(),'₹1,728');assert.equal(await page.locator('#payback-result').innerText(),'4.9 years');
 await page.locator('#region').selectOption('special');assert.equal(await page.locator('#estimate-result').isVisible(),false);await page.getByRole('button',{name:'Calculate estimate',exact:true}).click();assert.equal(await page.locator('#subsidy-result').innerText(),'₹85,800');
 await page.locator('#bill').fill('500');await page.getByRole('button',{name:'Calculate estimate',exact:true}).click();assert.equal(await page.locator('#savings-result').innerText(),'₹500');
 await page.locator('#capacity').fill('-1');await page.getByRole('button',{name:'Calculate estimate',exact:true}).click();assert.equal(await page.locator('#estimate-result').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 await page.goto(base+'/sip-calculator/');await page.getByRole('button',{name:'Calculate illustration',exact:true}).click();assert.equal(await page.locator('#invested-result').innerText(),'₹3,00,000');assert.equal(await page.locator('#value-result').innerText(),'₹3,00,000');assert.equal(await page.locator('#change-result').innerText(),'₹0');
 for(const annual of ['5','-5']){await page.locator('#annual').fill(annual);assert.equal(await page.locator('#estimate-result').isVisible(),false);await page.getByRole('button',{name:'Calculate illustration',exact:true}).click();assert.equal((await page.locator('#change-result').innerText()).startsWith('-'),annual.startsWith('-'));}
 await page.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await page.locator('#estimate-result').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);
 console.log('PASS actual browser: home discovery, Solar standard/special/cap/range/stale, SIP zero/positive/negative/reset, mobile width, no JS errors');
}finally{await browser.close();server.close();}
