import { readdir, mkdir, writeFile } from 'node:fs/promises';
import { crc32, deflateSync } from 'node:zlib';
import { join } from 'node:path';

export const robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const informational = new Set(['', 'hi', 'about', 'contact', 'privacy', 'terms']);
export const isTool = route => !informational.has(route);
const encode = s => s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const entities = {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',times:'×',rsquo:'’',ndash:'–',mdash:'—'};
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(raw,k) => {
  if (k.startsWith('#')) {
    const n=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1));
    return Number.isInteger(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):raw;
  }
  return entities[k] ?? raw;
});
const plain = s => decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
const schema = obj => '<script type="application/ld+json">'+JSON.stringify(obj).replace(/</g,'\\u003c')+'</script>';
const identifier = (origin,route) => origin+(route?'/'+route+'/':'/');


// Generate a real 1200 × 630 PNG for social sharing using only Node built-ins.
async function writeSocialCard(root) {
  const width=1200,height=630;
  const raw=Buffer.alloc((width*3+1)*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*(width*3+1)+1+x*3;
    const tile=x>=440&&x<760&&y>=155&&y<475;
    const glyph=(x>=505&&x<695&&y>=228&&y<270)||(x>=577&&x<623&&y>=270&&y<402);
    const c=glyph?[37,79,232]:tile?[255,255,255]:[37,79,232];
    raw[i]=c[0];raw[i+1]=c[1];raw[i+2]=c[2];
  }
  const chunk=(name,data)=>{
    const type=Buffer.from(name,'ascii'), length=Buffer.alloc(4), crc=Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    crc.writeUInt32BE(crc32(Buffer.concat([type,data])));
    return Buffer.concat([length,type,data,crc]);
  };
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=2;
  await mkdir(join(root,'assets'),{recursive:true});
  await writeFile(join(root,'assets','social-card.png'),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}

export async function publicPages(root, route='') {
  if(!route) await writeSocialCard(root);
  const entries=await readdir(join(root,route),{withFileTypes:true});
  const pages=entries.some(e=>e.isFile()&&e.name==='index.html')?[route]:[];
  for(const e of entries) if(e.isDirectory()&&!e.name.startsWith('.')&&!['assets','tests','node_modules','dist'].includes(e.name))
    pages.push(...await publicPages(root,route?route+'/'+e.name:e.name));
  return pages.sort();
}

function matchingFAQ(html) {
  const pairs=[];
  for(const match of html.matchAll(/<details\b[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>\s*<p[^>]*>([\s\S]*?)<\/p>\s*<\/details>/gi)){
    const [q,a]=match.slice(1).map(plain);
    if(q.endsWith('?')&&a) pairs.push([q,a]);
  }
  return pairs;
}

function newFAQ(route,name,desc) {
  const cap=route.match(/(?:^|\/)compress-image-to-(\d+)kb$/);
  const px=route.match(/^resize-image-(\d+)x(\d+)$/);
  if(route.startsWith('hi/'))return [['क्या फोटो का आकार ठीक 50 KB होगा?', 'नहीं। यह टूल 50 KB की अधिकतम सीमा के अंदर JPG बनाने की कोशिश करता है। डाउनलोड के बाद फ़ाइल का असली आकार और फोटो की साफ़-सफ़ाई जाँचें।']];
  if(cap)return [[`Will the downloaded image be exactly ${cap[1]} KB?`, `No. ${cap[1]} KB is the target maximum, not an exact output size. Check the downloaded file against both the minimum and maximum stated in your application notice.`]];
  if(px)return [[`Does ${px[1]} × ${px[2]} specify the file size?`, `No. ${px[1]} × ${px[2]} is the width and height in pixels. Check the downloaded file size separately if the form also has a KB limit.`]];
  if(route==='signature-resizer')return [['How do I prepare a signature when both pixels and KB are specified?', 'Enter the exact width and height from the current instructions and set the optional file-size limit when needed. Check the downloaded JPG size and make sure all pen strokes remain readable.']];
  if(route==='merge-pdf')return [['Can I choose the page order before merging PDFs?', 'Yes. Arrange the input PDFs in the order you want, then merge and open the saved copy to check that the pages are in the expected order.']];
  if(route==='compress-image')return [['What should I check after compressing a photo?', 'Open the downloaded image and check its clarity, dimensions, format and exact size. An application may require a minimum as well as a maximum file size.']];
  return [[`What does ${name} do?`,desc]];
}

export function applySeoHead(html,route,origin,available) {
  const url=identifier(origin,route);
  const title=plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]??'');
  const desc=plain(html.match(/<meta name="description" content="([^"]*)"/i)?.[1]??'');
  const name=plain(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]??'');
  if(!title||!desc||!name)throw Error('Missing SEO content: '+route);
  const lang=(route==='hi'||route.startsWith('hi/'))?'hi':'en';
  let head='<link rel="canonical" href="'+encode(url)+'"><meta name="robots" content="'+robots+'">';
  for(const [key,value] of Object.entries({'og:site_name':'ToolNova','og:title':title,'og:description':desc,'og:url':url,'og:type':'website','og:image':origin+'/assets/social-card.png','og:image:width':'1200','og:image:height':'630','og:image:alt':'ToolNova logo','twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':origin+'/assets/social-card.png','twitter:image:alt':'ToolNova logo'})) {
    head+='<meta '+(key.startsWith('og:')?'property':'name')+'="'+key+'" content="'+encode(value)+'">';
  }
  html=html.replace(/<link\b[^>]*\brel="canonical"[^>]*>/gi,'').replace(/<meta\b[^>]*\b(?:name|property)="(?:robots|og:[^"]+|twitter:[^"]+)"[^>]*>/gi,'');
  if(!route||isTool(route)){
    const typesToReplace=new Set(!route?['WebSite','CollectionPage','ItemList']:['SoftwareApplication','WebApplication','FAQPage']);
    html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi,(whole,data)=>{
      const obj=JSON.parse(data);return [obj['@type']].flat().some(t=>typesToReplace.has(t))?'':whole;
    });
  }
  if(!route){
    const labeled=new Map();
    for(const match of html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)){
      if(!match[1].startsWith('/')||match[1].startsWith('//'))continue;
      const path=match[1].replace(/^\/|\/$/g,'');
      if(!available.has(path)||!isTool(path)||labeled.has(path)) continue;
      const label=plain(match[2].match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1]??match[2]);
      if(label)labeled.set(path,label);
    }
    const website={'@type':'WebSite','@id':origin+'/#website',name:'ToolNova',url,description:desc,inLanguage:['en','hi'],subjectOf:{'@id':origin+'/about/#about'}};
    const list={'@type':'ItemList','@id':url+'#tools',name:'ToolNova tools and presets',numberOfItems:labeled.size,
      itemListElement:[...labeled].map(([path,label],i)=>({'@type':'ListItem',position:i+1,name:label,url:identifier(origin,path)}))};
    const collection={'@type':'CollectionPage','@id':url+'#collection',name,title,url,description:desc,isPartOf:{'@id':website['@id']},mainEntity:{'@id':list['@id']}};
    head+=schema({'@context':'https://schema.org','@graph':[website,collection,list]});
  } else if(isTool(route)){
    let faqs=matchingFAQ(html);
    if(!faqs.length){
      faqs=newFAQ(route,name,desc);
      const faqSection='<section class="panel tool-faq"><h2>'+(lang==='hi'?'अक्सर पूछे जाने वाले सवाल':'Frequently asked questions')+'</h2>'+
        faqs.map(([q,a])=>'<details><summary>'+encode(q)+'</summary><p>'+encode(a)+'</p></details>').join('')+'</section>';
      html=html.replace('</main>',faqSection+'</main>');
    }
    const app={'@type':'SoftwareApplication','@id':url+'#app',name,url,description:desc,inLanguage:lang,applicationCategory:'UtilitiesApplication',operatingSystem:'Any modern web browser',offers:{'@type':'Offer',price:0,priceCurrency:'INR'}};
    const faq={'@type':'FAQPage','@id':url+'#faq',inLanguage:lang,mainEntity:faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))};
    head+=schema({'@context':'https://schema.org','@graph':[app,faq]});
  }
  return {html:html.replace('</head>',head+'</head>'),title,description:desc,url};
}
