import {keywordIntent,applyKeywordIntent,searchIntentDirectory} from './keyword-intent.mjs';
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


const targetedGuides = {
  'base64-encoder': {
    title:'Base64 Encoder Online for UTF-8 Text | ToolNova',
    description:'Encode UTF-8 text to standard Base64 in your browser. Copy the encoded string and learn when to use Base64, including its limitations.',
    summary:'Convert plain text, including Hindi and other Unicode characters, into standard Base64. Paste the text, select Process, and copy the encoded result. The browser performs the conversion locally. Base64 changes the representation of data; it does not encrypt, anonymize, or compress your text.',
    guide:'<h2>How does Base64 encoding work?</h2><p>Base64 represents bytes using a set of 64 printable characters. The encoder first converts text into UTF-8 bytes, then encodes those bytes. For example, the five ASCII letters Hello become SGVsbG8=, an eight-character string. The equals sign is padding, not part of the original text.</p><h2>When should you use this encoder?</h2><p>Use it for test data, text fields that require Base64, or debugging a small sample of an API payload. Check the receiving system first: some interfaces require URL-safe Base64 instead of the standard alphabet used here. This tool accepts text rather than arbitrary binary files.</p><h2>Does Base64 keep a password secret?</h2><p>No. Anyone who has the encoded string can decode it. Do not treat encoding as encryption, password hashing, or access control. For sensitive information use an appropriate security mechanism, not Base64.</p><h2>How can you check the result?</h2><p>Copy the encoded value into the <a href="/base64-decoder/">Base64 Decoder</a> and compare the decoded text with the original, including spaces and line breaks. Base64 typically needs four output characters for each three input bytes, so it generally increases the size rather than reducing it. For URL query components use the appropriate URL encoding instead.</p>'
  },
  'base64-decoder': {
    title:'Base64 Decoder Online to UTF-8 Text | ToolNova',
    description:'Decode standard Base64 strings into readable UTF-8 text locally in your browser. Check encoded samples and copy the result without signing up.',
    summary:'Turn a standard Base64 string back into readable UTF-8 text. Paste the encoded string, select Process, and copy the output. Invalid input or bytes that are not valid UTF-8 may produce an error. This decoder is for text and does not open arbitrary encoded binary files.',
    guide:'<h2>What does a Base64 decoder do?</h2><p>It reverses Base64 encoding by recovering bytes from printable characters and interpreting those bytes as UTF-8 text. For example, SGVsbG8= decodes to Hello. The original can contain Unicode characters, not just English letters, if it was encoded as UTF-8.</p><h2>Why is an encoded string rejected?</h2><p>Check that the input is actually standard Base64 and that you copied the whole string. A data URL can contain a prefix such as data:text/plain;base64, which is not part of the encoded payload. A URL-safe variant may use different characters. This decoder also rejects bytes that are not valid UTF-8 text, such as many encoded image files.</p><h2>Can decoding execute the original text?</h2><p>No. The result is displayed as text in the output field. Treat unexpected scripts, commands, or links as untrusted data rather than executing them. Do not paste decoded secrets into public websites or messages.</p><h2>How do you verify a round trip?</h2><p>Start with a short known sample, encode it using the <a href="/base64-encoder/">Base64 Encoder</a>, and decode the output here. Compare punctuation, spaces and Unicode characters. If a receiving system expects a particular representation, check its documentation rather than assuming every Base64 variant is interchangeable.</p>'
  },
  'blur-image': {
    title:'Blur Image Online with Adjustable Photo Blur | ToolNova',
    description:'Blur a whole photo in your browser with an adjustable 0 to 20 pixel filter. Preview the result and download a separate edited image without signing up.',
    summary:'Apply adjustable blur across an entire photo using a browser-based image filter. Choose an image, set the blur amount from 0 to 20, process it and inspect the preview before downloading. Keep your original file. This tool is not designed for selective redaction or face detection.',
    guide:'<h2>How do you blur a photo?</h2><p>Choose a supported image from your device. Move the Amount slider to set the blur strength, then select Process. Start with a small value such as 4 and compare the result with the original. Increase the value if you need a softer appearance. Download the result only when it looks right.</p><h2>Does this tool blur one face or the whole image?</h2><p>The filter applies across the entire image. It does not detect faces or let you select a rectangular region. It can help soften a background-style image or create a visual effect, but it is not a targeted face-blurring editor.</p><h2>Is blur safe for hiding confidential information?</h2><p>Do not rely on blur to permanently conceal names, document numbers, faces or other sensitive details. Use an opaque redaction or remove the sensitive region entirely, then inspect the exported copy. Blurring alone can leave information recognizable.</p><h2>What should you check after downloading?</h2><p>Open the result in an image viewer and check its appearance, dimensions and file size. The amount describes a filter strength, not a target file size. If the destination requires a smaller image, use the <a href="/compress-image/">image compressor</a> separately. If it specifies dimensions, use the <a href="/resize-image/">image resizer</a>. Preserve the unedited original so you can try different settings later.</p>'
  },
  'resize-image-300x300': {
    title:'300x300 Photo Resizer Online Free | ToolNova',
    description:'Resize a photo to 300x300 pixels free. Crop or fit, preview and download a JPG. Set an optional 300 KB limit and check the exact dimensions.',
    guide:'<h2>300 × 300 photo size: quick examples</h2><p>A 300 × 300 pixel image is a square with 90,000 pixels. It is not automatically a 300 KB file. For example, a portrait photo taken at 600 × 800 pixels must be cropped or padded to fit a 300 × 300 square. The sample-image button lets you test the process before choosing your own picture.</p><h3>Crop versus Fit for a 300 × 300 picture</h3><p>Choose Crop when the image should fill the square edge to edge. Choose Fit when you need to keep the whole portrait, including its top and bottom, with possible blank space on either side. Choose Stretch only when distortion is acceptable. Check the output preview before downloading.</p><h3>300 × 300 pixels with a 300 KB limit</h3><p>Set Width and Height to 300 and enter 300 in the optional Maximum JPG size field. The limit is 300,000 bytes, not a promise that the download will be exactly 300 KB. After downloading, verify the actual file size and dimensions against the application instructions.</p><h3>More photo sizes and formats</h3><p>Need a different square? Use the <a href="/resize-image-150x150/">150 × 150 photo resizer</a>. For a general size, use the <a href="/resize-image/">custom image resizer</a>. To convert a PNG to JPG first, use the <a href="/image-converter/">image format converter</a>.</p>'
  },
  'about': {
    guide:'<h2>Is ToolNova an official government service?</h2><p>No. ToolNova is an independent browser utility website. Always check the current instructions on the official application portal before submitting a photo, signature or document.</p><h2>How do you report a problem with a tool?</h2><p>Use the <a href="/contact/">contact page</a> to describe the tool, browser, input format and what went wrong. Avoid sending sensitive documents or passwords. Keep the original file and describe the error without including private data.</p>'
  }
};
function improveTargetedPage(html,route) {
  const item=targetedGuides[route];
  if(!item)return html;
  if(item.title)html=html.replace(/<title>[\s\S]*?<\/title>/i,'<title>'+encode(item.title)+'</title>');
  if(item.description)html=html.replace(/<meta name="description" content="[^"]*">/i,'<meta name="description" content="'+encode(item.description)+'">');
  if(item.summary)html=html.replace(/<p class="muted">[\s\S]*?<\/p>/,'<p class="muted">'+encode(item.summary)+'</p>');
  return html.replace('</main>','<section class="panel application-guide">'+item.guide+'</section></main>');
}

// Relevant search-intent navigation, generated for every matching tool page.
// Links are checked against actual build routes, avoiding broken URLs and keyword stuffing.
function relatedSearches(route,available) {
  const groups=[
    [/^(?:compress-image|compress-image-to-\d+kb)$/,['compress-image-to-20kb','compress-image-to-50kb','compress-image-to-100kb','compress-image-to-300kb','resize-image','signature-resizer']],
    [/^(?:resize-image|resize-image-\d+x\d+)$/,['resize-image-150x150','resize-image-300x300','resize-image-600x600','compress-image-to-300kb','crop-image']],
    [/^(?:signature-resizer|passport-photo-maker)$/,['signature-resizer','passport-photo-maker','compress-image-to-20kb','resize-image-300x300']],
    [/^(?:jpg-to-pdf|pdf-to-jpg|compress-pdf|merge-pdf|split-pdf|rotate-pdf)$/,['jpg-to-pdf','pdf-to-jpg','compress-pdf','merge-pdf','split-pdf','rotate-pdf']],
    [/^(?:jpg-to-png|png-to-webp|webp-to-jpg|image-converter)$/,['jpg-to-png','png-to-webp','webp-to-jpg','image-converter']],
    [/^(?:uppercase-text|lowercase-text|title-case|sort-lines|remove-duplicate-lines|remove-extra-spaces|reverse-text)$/,['uppercase-text','lowercase-text','title-case','sort-lines','remove-duplicate-lines']],
    [/^(?:base64-encoder|base64-decoder|url-encoder|url-decoder|json-formatter)$/,['base64-encoder','base64-decoder','url-encoder','url-decoder','json-formatter']]
  ];
  const labels={'compress-image-to-20kb':'Compress image to 20 KB','compress-image-to-50kb':'Compress image to 50 KB','compress-image-to-100kb':'Compress image to 100 KB','compress-image-to-300kb':'Compress image to 300 KB','resize-image':'Resize image in pixels','resize-image-150x150':'Resize photo to 150 × 150','resize-image-300x300':'Resize photo to 300 × 300','resize-image-600x600':'Resize photo to 600 × 600','signature-resizer':'Resize signature for forms','passport-photo-maker':'Make passport-size photo','crop-image':'Crop image online','jpg-to-pdf':'Convert JPG to PDF','pdf-to-jpg':'Convert PDF to JPG','compress-pdf':'Compress PDF','merge-pdf':'Merge PDF files','split-pdf':'Split PDF pages','rotate-pdf':'Rotate PDF pages','jpg-to-png':'Convert JPG to PNG','png-to-webp':'Convert PNG to WebP','webp-to-jpg':'Convert WebP to JPG','image-converter':'Convert image format'};
  const match=groups.find(([pattern])=>pattern.test(route));
  if(!match)return '';
  // Keep the same PDF destinations, but put the likely next step first.
  const pdfWorkflow={
    'jpg-to-pdf': ['merge-pdf','rotate-pdf','compress-pdf','split-pdf','pdf-to-jpg'],
    'merge-pdf': ['split-pdf','rotate-pdf','compress-pdf','jpg-to-pdf','pdf-to-jpg'],
    'split-pdf': ['merge-pdf','rotate-pdf','compress-pdf','pdf-to-jpg','jpg-to-pdf'],
    'rotate-pdf': ['merge-pdf','split-pdf','compress-pdf','pdf-to-jpg','jpg-to-pdf'],
    'compress-pdf': ['split-pdf','merge-pdf','rotate-pdf','pdf-to-jpg','jpg-to-pdf'],
    'pdf-to-jpg': ['split-pdf','jpg-to-pdf','rotate-pdf','merge-pdf','compress-pdf']
  };
  const pdfIntro={
    'jpg-to-pdf':'Combine the PDF with other documents if needed; correct orientation and check the upload size before submitting.',
    'merge-pdf':'After combining files, extract only the required pages or correct orientation if necessary. Compress only if the final readable copy exceeds the upload limit.',
    'split-pdf':'Merge extracted pages with other documents if needed, or correct their orientation before submitting a new copy.',
    'rotate-pdf':'If only selected pages need a separate copy, extract them; merge document groups back into the intended order.',
    'compress-pdf':'If only some pages are required, extracting them may be preferable to reducing the readability of a whole document.',
    'pdf-to-jpg':'Extract selected pages if needed; combine the resulting pictures into a PDF only when the receiving form asks for that format.'
  };
  const links=(pdfWorkflow[route]||match[1]).filter(target=>target!==route&&available.has(target)).slice(0,5);
  if(!links.length)return '';
  return '<section class="panel search-related"><h2>Related online tools</h2><p>'+encode(pdfIntro[route]||'Choose the tool that matches your file format, pixel dimensions or upload size requirement.')+'</p><ul>'+links.map(target=>'<li><a href="/'+target+'/">'+encode(labels[target]||target.replace(/-/g,' '))+'</a></li>').join('')+'</ul></section>';
}

// A small reciprocal bridge for established tools and their new, distinct destinations.
// No extra indexable pages, no repeated anchors already present within the visible main content.
const contextualNextSteps={
  'cuet-pg-2027-document-checklist': [
    ['age-calculator','calculate your age on a cutoff date','If the applicable admission or recruitment notice specifies an age reference date, you can ',' to help check your calendar age. This is not an eligibility decision; follow the official notice.']
  ],
  'hi/cuet-pg-2027-document-checklist': [
    ['age-calculator','निर्धारित तारीख पर उम्र की गणना करें','अगर संबंधित प्रवेश या भर्ती नोटिस में उम्र जाँचने की तारीख दी गई है, तो ','। पात्रता का अंतिम निर्णय संबंधित आधिकारिक नियमों से ही करें।']
  ],
  'signature-resizer': [
    ['age-calculator','age calculator for the notice cutoff date','While preparing a recruitment form, use the ',' only if the official notice asks for an age calculation. Check category and eligibility rules separately.']
  ],
  'passport-photo-maker': [
    ['age-calculator','calendar age calculator','If you are preparing a recruitment application as well as a photo, a ',' can help compare dates when the notice gives a cutoff; it does not determine eligibility.']
  ],
  'age-calculator': [
    ['resize-image','photo resizer for the required dimensions','When the corresponding form asks for a photo, check its actual pixel requirements and use the ',' if a resized upload is accepted.']
  ],
  'json-formatter': [
    ['json-to-csv','JSON to CSV converter','If your valid JSON contains rows you need to review in a spreadsheet, use the ',' and inspect the exported columns. Formatting and conversion are different tasks.']
  ],
  'qr-code-generator': [
    ['upi-qr-generator','UPI payment QR generator','For a payment-specific QR rather than ordinary text or a URL, use the ','; verify the actual recipient in your payment app before sending money.']
  ],
  'image-converter': [
    ['solid-background-remover','solid-colour background remover','If a transparent PNG needs a uniform background removed first, use the ',' and review its preview. It is not general AI subject segmentation.']
  ],
  'word-counter': [
    ['typing-speed-test','typing speed test','To measure typing speed and accuracy rather than just the length of text, try the ',' using its practice passage.'],
    ['writer-helper','local writing helper','To revise wordy phrasing, try the ',' and review the draft yourself before publishing.']
  ]
};
function contextualLinks(html,route,available){
  const main=html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]||'';
  const existing=new Set([...main.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map(match=>match[1]));
  const links=(contextualNextSteps[route]||[]).filter(([target])=>available.has(target)&&!existing.has('/'+target+'/'));
  if(!links.length)return '';
  const heading=route.startsWith('hi/')?'अगला उपयोगी टूल':'Useful next steps';
  return '<section class="panel search-related"><h2>'+encode(heading)+'</h2>'+links.map(([target,label,before,after])=>'<p>'+encode(before)+'<a href="/'+target+'/">'+encode(label)+'</a>'+encode(after)+'</p>').join('')+'</section>';
}

export function applySeoHead(html,route,origin,available) {
  html=applyKeywordIntent(improveTargetedPage(html,route),route);
  if(isTool(route)&&!keywordIntent.has(route))throw Error('Missing tool search intent: '+route);
  if(!route)html=searchIntentDirectory(html,available);
  if(isTool(route) && !route.startsWith('hi/')) html=html.replace('</main>',relatedSearches(route,available)+'</main>');
  html=html.replace('</main>',contextualLinks(html,route,available)+'</main>');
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
      const label=plain(match[2].match(/<h[34][^>]*>([\s\S]*?)<\/h[34]>/i)?.[1]??match[2]);
      if(label)labeled.set(path,label);
    }
    const org={'@type':'Organization','@id':origin+'/#organization',name:'ToolNova',url:origin+'/',logo:origin+'/assets/social-card.png',contactPoint:{'@type':'ContactPoint',contactType:'technical support',url:origin+'/contact/'}};
    const website={'@type':'WebSite','@id':origin+'/#website',name:'ToolNova',url,description:desc,inLanguage:['en','hi'],publisher:{'@id':org['@id']},subjectOf:{'@id':origin+'/about/#about'}};
    const list={'@type':'ItemList','@id':url+'#tools',name:'ToolNova tools and presets',numberOfItems:labeled.size,
      itemListElement:[...labeled].map(([path,label],i)=>({'@type':'ListItem',position:i+1,name:label,url:identifier(origin,path)}))};
    const collection={'@type':'CollectionPage','@id':url+'#collection',name,title,url,description:desc,isPartOf:{'@id':website['@id']},mainEntity:{'@id':list['@id']}};
    head+=schema({'@context':'https://schema.org','@graph':[org,website,collection,list]});
  } else if(isTool(route)){
    let faqs=matchingFAQ(html);
    if(!faqs.length){
      faqs=newFAQ(route,name,desc);
      const faqSection='<section class="panel tool-faq"><h2>'+(lang==='hi'?'अक्सर पूछे जाने वाले सवाल':'Frequently asked questions')+'</h2>'+
        faqs.map(([q,a])=>'<details><summary>'+encode(q)+'</summary><p>'+encode(a)+'</p></details>').join('')+'</section>';
      html=html.replace('</main>',faqSection+'</main>');
    }
    const app={'@type':'SoftwareApplication','@id':url+'#app',name,url,description:desc,inLanguage:lang,applicationCategory:'UtilitiesApplication',operatingSystem:'Any modern web browser',publisher:{'@id':origin+'/#organization'},isPartOf:{'@id':origin+'/#website'},offers:{'@type':'Offer',price:0,priceCurrency:'INR'}};
    const faq={'@type':'FAQPage','@id':url+'#faq',inLanguage:lang,mainEntity:faqs.map(([q,a])=>({'@type':'Question',name:q,acceptedAnswer:{'@type':'Answer',text:a}}))};
    head+=schema({'@context':'https://schema.org','@graph':[app,faq]});
  }
  return {html:html.replace('</head>',head+'</head>'),title,description:desc,url};
}
