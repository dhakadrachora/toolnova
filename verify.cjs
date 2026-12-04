const {chromium}=require('playwright-core');
const sharp=require('sharp'), fs=require('node:fs/promises'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,headless:true});try{
for(const [route,input,output] of [['jpg-to-png','jpeg','png'],['png-to-webp','png','webp'],['webp-to-jpg','webp','jpeg']]){
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2});
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1600000/8,uploadThroughput:750000/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await p.goto('https://toolnova-nine.vercel.app/'+route+'/',{waitUntil:'load'});
 const ms=await p.evaluate(()=>performance.getEntriesByType('navigation')[0].loadEventEnd);
 const sample=await sharp({create:{width:120,height:80,channels:4,background:{r:10,g:80,b:120,alpha:1}}}).toFormat(input).toBuffer();
 await p.locator('#file').setInputFiles({name:'sample.'+input,mimeType:'image/'+input,buffer:sample});await p.locator('#run').click();
 const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#download').click()]);const buf=await fs.readFile(await d.path()),info=await sharp(buf).metadata();
 assert.equal(info.format,output);assert.equal(info.width,120);assert.equal(info.height,80); console.log('RESULT',route,info.format,buf.length,Math.round(ms));await ctx.close();
}}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});