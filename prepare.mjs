import { addToolGuides } from './tool-guides.mjs';
import {build} from 'esbuild';import {mkdir,cp,readdir,readFile,writeFile} from 'node:fs/promises';import {join} from 'node:path';
const output='dist';await mkdir(output,{recursive:true});for(const e of await readdir('.',{withFileTypes:true})){if(e.name==='assets'||(e.isDirectory()&&!['node_modules','dist','.git','.vercel'].includes(e.name))||['index.html','robots.txt','sitemap.xml','404.html','1a2aa9869a74b44ca4b9ad1ae53cd165.txt','google479d07a73cf8816c.html','vercel.json'].includes(e.name))await cp(e.name,join(output,e.name),{recursive:true});}
const v=join(output,'assets','vendor');await mkdir(v,{recursive:true});await build({stdin:{contents:'export * from "pdf-lib";',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:join(v,'pdf-lib.mjs')});await build({stdin:{contents:'import QRCode from "qrcode";export default QRCode;',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,outfile:join(v,'qr.mjs')});for(const f of ['pdf.mjs','pdf.worker.mjs'])await cp(join('node_modules/pdfjs-dist/build',f),join(v,f));for(const d of ['cmaps','standard_fonts'])await cp(join('node_modules/pdfjs-dist',d),join(v,d),{recursive:true});
// Set SITE_URL to the final production origin (not a temporary preview). Vercel's production URL is a fallback.
const raw=process.env.SITE_URL||'https://toolnova-nine.vercel.app';if(raw){const origin=new URL(raw).origin;const routes=[];for(const e of await readdir(output,{withFileTypes:true})){if(!e.isDirectory()||e.name==='assets')continue;const f=join(output,e.name,'index.html');let s;try{s=await readFile(f,'utf8')}catch{continue;}const parent=["compress-image-to-20kb","resize-image-150x150","resize-image-1200x628"].includes(e.name)?e.name:/^compress-image-to-\d+kb$/.test(e.name)?'compress-image':/^resize-image-\d+x\d+$/.test(e.name)?'resize-image':e.name;if(parent===e.name)routes.push('/'+e.name+'/');s=s.replace(/<link rel="canonical"[^>]*>/g,'').replace('</head>',`<link rel="canonical" href="${origin}/${parent}/"></head>`);await writeFile(f,s);}let home=await readFile(join(output,'index.html'),'utf8');await writeFile(join(output,'index.html'),home.replace(/<link rel="canonical"[^>]*>/g,'').replace('</head>',`<link rel="canonical" href="${origin}/"></head>`));await writeFile(join(output,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...routes.sort()].map(r=>`<url><loc>${origin}${r}</loc></url>`).join('')+'</urlset>');await writeFile(join(output,'robots.txt'),`User-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);}else console.log('SITE_URL is not set; sitemap and canonical URLs deferred.');

// Optional Search Console ownership meta tag. Never use an API token here.
const verification=process.env.GOOGLE_SITE_VERIFICATION;if(verification){if(!/^[A-Za-z0-9_-]+$/.test(verification))throw Error('Invalid Search Console verification value');let f=join(output,'index.html');let s=await readFile(f,'utf8');await writeFile(f,s.replace('</head>',`<meta name="google-site-verification" content="${verification}"></head>`));}

await addToolGuides(output);

 // Public AI-readable site guide and social metadata.
 const publicOrigin=new URL(process.env.SITE_URL||'https://toolnova-nine.vercel.app').origin;
 const guideGroups=[['Image tools',['compress-image','compress-image-to-20kb','resize-image','resize-image-150x150','image-converter','jpg-to-png','png-to-webp','webp-to-jpg']],['PDF tools',['jpg-to-pdf','pdf-to-jpg','merge-pdf','split-pdf','rotate-pdf','compress-pdf']],['Application and text tools',['signature-resizer','passport-photo-maker','resume-builder','qr-code-generator','json-formatter','hi']]];
 const esc=s=>s.replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
 const pages=['',...(await readdir(output,{withFileTypes:true})).filter(e=>e.isDirectory()&&e.name!=='assets').map(e=>e.name)];
 const info=new Map();
 for(const route of pages){
   const file=join(output,route,'index.html');let html;try{html=await readFile(file,'utf8')}catch{continue;}
   const title=html.match(/<title>(.*?)<\/title>/is)?.[1]||'ToolNova';
   const description=html.match(/<meta name="description" content="([^"]*)"/i)?.[1]||'Free browser-based tools from ToolNova.';
   const url=publicOrigin+(route?'/'+route+'/':'/');
   const tags={'og:title':title,'og:description':description,'og:site_name':'ToolNova','og:type':'website','og:url':url};
   for(const [key,value] of Object.entries(tags)){if(!html.includes('property="'+key+'"'))html=html.replace('</head>','<meta property="'+key+'" content="'+esc(value)+'"></head>');}
   if(!html.includes('name="twitter:card"'))html=html.replace('</head>','<meta name="twitter:card" content="summary"></head>');
   await writeFile(file,html);
   info.set(route,{title,description,url});
 }
 const lines=['# ToolNova','','> Free online image, PDF, application and text tools. Files are processed in the browser; no account is required.','','Official website: '+publicOrigin+'/','','Tools have browser and file size limits. Check official application requirements before submitting generated documents.'];
 for(const [heading,routes] of guideGroups){lines.push('','## '+heading,'');for(const route of routes){const item=info.get(route);if(item)lines.push('- ['+item.title.replace(/ &amp; /g,' & ').replace(/\\| ToolNova$/,'').trim()+']('+item.url+'): '+item.description.replace(/&amp;/g,'&'));}}
 lines.push('','## More information','','- [All tools]('+publicOrigin+'/)','- [Sitemap]('+publicOrigin+'/sitemap.xml)','- [Privacy]('+publicOrigin+'/privacy/)','- [About]('+publicOrigin+'/about/)','');
 await writeFile(join(output,'llms.txt'),lines.join('\n'));
