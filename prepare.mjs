import { polishPage, addPracticalGuide } from './page-polish.mjs';
import { addToolGuides } from './tool-guides.mjs';
import {build} from 'esbuild';import {mkdir,cp,readdir,readFile,writeFile} from 'node:fs/promises';import {join} from 'node:path';
const output='dist';await mkdir(output,{recursive:true});for(const e of await readdir('.',{withFileTypes:true})){if(e.name==='assets'||(e.isDirectory()&&!['node_modules','dist','.git','.vercel'].includes(e.name))||['index.html','robots.txt','sitemap.xml','404.html','1a2aa9869a74b44ca4b9ad1ae53cd165.txt','google479d07a73cf8816c.html','vercel.json'].includes(e.name))await cp(e.name,join(output,e.name),{recursive:true});}
const v=join(output,'assets','vendor');await mkdir(v,{recursive:true});await build({stdin:{contents:'import JSZip from "jszip";export default JSZip;',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:join(v,'zip.mjs')});await build({stdin:{contents:'export * from "pdf-lib";',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:join(v,'pdf-lib.mjs')});await build({stdin:{contents:'import QRCode from "qrcode";export default QRCode;',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:join(v,'qr.mjs')});for(const f of ['pdf.mjs','pdf.worker.mjs'])await cp(join('node_modules/pdfjs-dist/build',f),join(v,f));for(const d of ['cmaps','standard_fonts'])await cp(join('node_modules/pdfjs-dist',d),join(v,d),{recursive:true});
// Index curated size and language routes; consolidate the other size alternatives.
const hindi50='hi/compress-image-to-50kb';
const english50='compress-image-to-50kb';
const publicRoutes=[...(await readdir(output,{withFileTypes:true})).filter(e=>e.isDirectory()&&e.name!=='assets').map(e=>e.name),hindi50];
// Set SITE_URL to the final production origin (not a temporary preview). Vercel's production URL is a fallback.
const raw=process.env.SITE_URL||'https://toolnova-nine.vercel.app';if(raw){const origin=new URL(raw).origin;const routes=[];for(const route of publicRoutes){const f=join(output,route,'index.html');let s;try{s=await readFile(f,'utf8')}catch{continue;}const parent=["compress-image-to-20kb",english50,"compress-image-to-300kb","resize-image-150x150","resize-image-1200x628"].includes(route)?route:/^compress-image-to-\d+kb$/.test(route)?'compress-image':/^resize-image-\d+x\d+$/.test(route)?'resize-image':route;if(parent===route)routes.push('/'+route+'/');s=s.replace(/<link rel="canonical"[^>]*>/g,'').replace('</head>',`<link rel="canonical" href="${origin}/${parent}/"></head>`);await writeFile(f,s);}let home=await readFile(join(output,'index.html'),'utf8');await writeFile(join(output,'index.html'),home.replace(/<link rel="canonical"[^>]*>/g,'').replace('</head>',`<link rel="canonical" href="${origin}/"></head>`));await writeFile(join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...routes.sort()].map(r=>`<url><loc>${origin}${r}</loc></url>`).join('')+'</urlset>');await writeFile(join(output,'robots.txt'),`User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);}else console.log('SITE_URL is not set; sitemap and canonical URLs deferred.');

// Optional Search Console ownership meta tag. Never use an API token here.
const verification=process.env.GOOGLE_SITE_VERIFICATION;if(verification){if(!/^[A-Za-z0-9_-]+$/.test(verification))throw Error('Invalid Search Console verification value');let f=join(output,'index.html');let s=await readFile(f,'utf8');await writeFile(f,s.replace('</head>',`<meta name="google-site-verification" content="${verification}"></head>`));}

// Optional public AdSense verification only. This does not load ad or analytics code.
const adsenseOrigin=new URL(process.env.SITE_URL||'https://toolnova-nine.vercel.app').origin;
const publisherId=adsenseOrigin==='https://toolnova-nine.vercel.app'&&process.env.VERCEL_ENV!=='preview'?'pub-2229349785904510':null;
if(publisherId){
  const f=join(output,'index.html');
  const home=await readFile(f,'utf8');
  await writeFile(f,home.replace(/<meta name="google-adsense-account"[^>]*>/g,'').replace('</head>',`<meta name="google-adsense-account" content="ca-${publisherId}"></head>`));
  await writeFile(join(output,'ads.txt'),`google.com, ${publisherId}, DIRECT, f08c47fec0942fa0\n`);
}

await addToolGuides(output);

 // Public AI-readable site guide and social metadata.
 const publicOrigin=new URL(process.env.SITE_URL||'https://toolnova-nine.vercel.app').origin;
 const guideGroups=[['Image tools',['compress-image','compress-image-to-20kb','resize-image','resize-image-150x150','image-converter','jpg-to-png','png-to-webp','webp-to-jpg']],['PDF tools',['jpg-to-pdf','pdf-to-jpg','merge-pdf','split-pdf','rotate-pdf','compress-pdf']],['Application and text tools',['signature-resizer','passport-photo-maker','resume-builder','qr-code-generator','json-formatter','hi']]];
 const esc=s=>s.replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const pages=['',...publicRoutes];
 const info=new Map();
 for(const route of pages){
   const file=join(output,route,'index.html');let html;try{html=await readFile(file,'utf8')}catch{continue;}
   const title=html.match(/<title>(.*?)<\/title>/is)?.[1]||'ToolNova';
   const description=html.match(/<meta name="description" content="([^"]*)"/i)?.[1]||'Free browser-based tools from ToolNova.';
   const url=publicOrigin+(route?'/'+route+'/':'/');
   const tags={'og:title':title,'og:description':description,'og:site_name':'ToolNova','og:type':'website','og:url':url};
   for(const [key,value] of Object.entries(tags)){if(!html.includes('property="'+key+'"'))html=html.replace('</head>','<meta property="'+key+'" content="'+esc(value)+'"></head>');}
   if(!html.includes('name="twitter:card"'))html=html.replace('</head>','<meta name="twitter:card" content="summary"></head>');
   if(route && html.includes('class="crumb"') && !html.includes('"@type":"BreadcrumbList"')){
     const h1=html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1].replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').trim();
     if(h1){
       const crumbs={"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[
         {"@type":"ListItem",position:1,name:"ToolNova",item:publicOrigin+'/'},
         {"@type":"ListItem",position:2,name:h1,item:url}
       ]};
       html=html.replace('</head>',`<script type="application/ld+json">${JSON.stringify(crumbs).replace(/</g,'\\u003c')}</script></head>`);
     }
   }
   if(route===english50||route===hindi50){
     const bilingual=[['en',english50],['hi',hindi50],['x-default',english50]].map(([language,target])=>
       '<link rel="alternate" hreflang="'+language+'" href="'+publicOrigin+'/'+target+'/">').join('');
     html=html.replace('</head>',bilingual+'</head>');
     if(!html.includes('"@type":"WebApplication"')&&!html.includes('"@type": "WebApplication"')){
       const tool={"@context":"https://schema.org","@type":"WebApplication",name:route===hindi50?"फोटो 50 KB कंप्रेसर":"50 KB JPG Photo Compressor",url:publicOrigin+'/'+route+'/',applicationCategory:"UtilitiesApplication",operatingSystem:"Any",inLanguage:route===hindi50?"hi":"en",offers:{"@type":"Offer",price:0,priceCurrency:"INR"}};
       html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify(tool).replace(/</g,'\\u003c')+'</script></head>');
     }
   }
   html=addPracticalGuide(polishPage(html,route),route);
   await writeFile(file,html);
   info.set(route,{title,description,url});
 }
 const lines=['# ToolNova','','> Free online image, PDF, application and text tools. Files are processed in the browser; no account is required.','','Official website: '+publicOrigin+'/','','Tools have browser and file size limits. Check official application requirements before submitting generated documents.'];
 for(const [heading,routes] of guideGroups){lines.push('','## '+heading,'');for(const route of routes){const item=info.get(route);if(item)lines.push('- ['+item.title.replace(/ &amp; /g,' & ').replace(/\\| ToolNova$/,'').trim()+']('+item.url+'): '+item.description.replace(/&amp;/g,'&'));}}
 lines.push('','## More information','','- [All tools]('+publicOrigin+'/)','- [Sitemap]('+publicOrigin+'/sitemap.xml)','- [Privacy]('+publicOrigin+'/privacy/)','- [About]('+publicOrigin+'/about/)','');
 await writeFile(join(output,'llms.txt'),lines.join('\n'));

// Build-time SEO audit: reports real crawlability issues, never creates artificial traffic.
const audit={pages:0,indexable:0,canonicalized:0,issues:[]};
const sitemapText=await readFile(join(output,'sitemap.xml'),'utf8');
const sitemapUrls=new Set([...sitemapText.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
const pageMap=new Map([...info].map(([route,item])=>[item.url,route]));
const seenTitles=new Map();
const incoming=new Map([...pageMap.keys()].map(url=>[url,0]));
for(const [route,item] of info){
 const html=await readFile(join(output,route,'index.html'),'utf8');
 const canonical=html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
 audit.pages++;
 if(!canonical||!pageMap.has(canonical))audit.issues.push({route,issue:'missing or invalid canonical'});
 if(canonical===item.url){audit.indexable++;if(!sitemapUrls.has(item.url))audit.issues.push({route,issue:'self-canonical page missing from sitemap'});}
 else if(canonical){audit.canonicalized++;if(sitemapUrls.has(item.url))audit.issues.push({route,issue:'alternate canonical in sitemap'});}
 if(!/<title>\s*[^<]+<\/title>/i.test(html))audit.issues.push({route,issue:'missing title'});
 if(!/<meta name="description" content="[^"]+"/i.test(html))audit.issues.push({route,issue:'missing description'});
 if(!/<h1(?:\s|>)/i.test(html))audit.issues.push({route,issue:'missing H1'});
 if(seenTitles.has(item.title))audit.issues.push({route,issue:'duplicate title',other:seenTitles.get(item.title)});else seenTitles.set(item.title,route);
 for(const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)){
  let target;try{target=new URL(m[1],item.url)}catch{continue;}
  if(target.origin!==publicOrigin)continue;
  const normalized=target.origin+(target.pathname.endsWith('/')?target.pathname:target.pathname+'/');
  if(pageMap.has(normalized)&&normalized!==item.url)incoming.set(normalized,incoming.get(normalized)+1);
  else if(!pageMap.has(normalized)&&!/\.[a-z0-9]+$/i.test(target.pathname))audit.issues.push({route,issue:'unresolved internal page link',target:target.pathname});
 }
}
for(const [url,route] of pageMap)if(route&&sitemapUrls.has(url)&&incoming.get(url)===0)audit.issues.push({route,issue:'no incoming internal links'});
for(const url of sitemapUrls)if(!pageMap.has(url))audit.issues.push({url,issue:'sitemap URL missing from build'});
console.log('ToolNova SEO audit:',JSON.stringify(audit,null,2));
