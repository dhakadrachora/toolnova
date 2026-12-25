'use strict';
const $=s=>document.querySelector(s);const kind=document.body.dataset.kind;let files=[],urls=[],outputUrl,selectionId=0,jobId=0,selectionReady=false;const kbBase=Number(document.body.dataset.kbBase)||1024;const fmt=n=>n<kbBase?`${n} B`:n<kbBase**2?`${(n/kbBase).toFixed(1)} KB`:`${(n/kbBase**2).toFixed(2)} MB`;
const hindiUI=document.documentElement.lang==='hi';
const hiText={
 'Not processed':'प्रोसेस नहीं किया','No file selected':'कोई फ़ाइल नहीं चुनी','Ready to process.':'फ़ाइल तैयार है।','Processing locally…':'इसी ब्राउज़र में प्रोसेस हो रहा है…',
 'Choose a supported image file.':'ब्राउज़र द्वारा समर्थित इमेज फ़ाइल चुनें।','Choose at most 30 images.':'अधिकतम 30 फोटो चुनें।','Maximum 30 MB per file.':'हर फ़ाइल अधिकतम 30 MiB हो सकती है।','Could not encode the image.':'फोटो की नई फ़ाइल नहीं बन सकी।','Cannot reach the maximum file size while keeping these dimensions. Try cropping the source first or check the form limit.':'इन पिक्सेल में अधिकतम फ़ाइल साइज़ तक नहीं पहुँच सके। असली फोटो क्रॉप करें या फॉर्म की सीमा जाँचें।','Could not reach the requested size. Try a higher limit.':'मांगा गया साइज़ नहीं बन सका। बड़ी सीमा डालकर देखें।','Enter a target from 1 to 10000 KB.':'1 से 10000 KB तक की सीमा डालें।','Enter valid dimensions below 24 megapixels.':'24 मेगापिक्सेल से कम मान्य चौड़ाई और ऊँचाई डालें।','Use dimensions between 1 and 6000 pixels, maximum 24 megapixels.':'1 से 6000 पिक्सेल के बीच माप रखें, अधिकतम 24 मेगापिक्सेल।','Result is too large.':'परिणाम बहुत बड़ा है।','Enter a maximum from 1 to 10000 KB.':'अधिकतम सीमा 1 से 10000 KB के बीच डालें।','Your browser does not support this output format.':'यह ब्राउज़र इस आउटपुट फ़ॉर्मेट का समर्थन नहीं करता।',
 'Examples are tied to the notice edition below. Always check the notice for your application.':'ये उदाहरण नीचे दी गई सूचना के संस्करण से जुड़े हैं। अपनी वर्तमान सूचना जाँचें।',
 'SSC CGL 2026 uses a live photo. For the scanned signature, the notice gives about 4 × 2 cm, not a pixel size. Enter dimensions only if your form states them.':'SSC CGL 2026 में लाइव फोटो ली जाती है। स्कैन सिग्नेचर का लगभग 4 × 2 cm माप दिया है, पिक्सेल नहीं। फॉर्म में पिक्सेल स्पष्ट हों तभी डालें।',
 'IBPS CSA XV scanned signature example: 140 × 60 px (preferred). Confirm the current notice.':'IBPS CSA XV का स्कैन सिग्नेचर उदाहरण: 140 × 60 px (वांछित)। वर्तमान सूचना जाँचें।',
 'IBPS CSA XV scanned photo example: 200 × 230 px (preferred). Confirm the current notice and whether it also requires a live photo.':'IBPS CSA XV का स्कैन फोटो उदाहरण: 200 × 230 px (वांछित)। वर्तमान सूचना और लाइव फोटो की जरूरत जाँचें।'
};
function localized(text,error=false){
 if(!hindiUI)return text;
 if(hiText[text])return hiText[text];
 if(kind==='pdf'&&error){
  const pdfErrors={
   'Enter valid whole KB limits.':'सही पूर्णांक KB सीमाएँ भरें।',
   'Minimum must be a whole KB number from 1 to 10000.':'न्यूनतम सीमा 1 से 10000 KB तक का पूर्णांक होनी चाहिए।',
   'Maximum must be a whole KB number from 1 to 10000.':'अधिकतम सीमा 1 से 10000 KB तक का पूर्णांक होनी चाहिए।',
   'Set a maximum PDF size as well as the minimum.':'न्यूनतम के साथ अधिकतम PDF साइज़ भी भरें।',
   'Minimum cannot exceed maximum.':'न्यूनतम सीमा अधिकतम सीमा से बड़ी नहीं हो सकती।',
   'Target-size mode accepts at most 20 images. Clear the limits for up to 30 images.':'आकार सीमा वाले मोड में अधिकतम 20 फोटो चुनें। 30 तक फोटो के लिए सीमाएँ खाली करें।',
   'Could not encode JPEG.':'JPG फ़ाइल तैयार नहीं हो सकी।',
   'The PDF could not be generated.':'PDF तैयार नहीं हो सकी।',
   'Invalid PDF size range.':'PDF की आकार सीमा मान्य नहीं है।',
   'Invalid PDF compression plan.':'PDF कंप्रेशन सेटिंग मान्य नहीं है।',
   'No generated PDF met both limits. Try a clearer original or adjust the permitted range; no file was padded or downloaded.':'तैयार PDF दोनों सीमाएँ पूरी नहीं कर सकी। साफ मूल फोटो चुनें या फॉर्म की अनुमत सीमा बदलें। अतिरिक्त डेटा जोड़कर कोई फ़ाइल डाउनलोड नहीं की गई।'
  };
  if(pdfErrors[text])return pdfErrors[text];
  let m=text.match(/^The largest attempted PDF was (.*), below the (.*) minimum\./);
  if(m)return 'सबसे बड़ी तैयार PDF '+m[1].replace('bytes','बाइट')+' थी, जो '+m[2].replace('bytes','बाइट')+' की न्यूनतम सीमा से कम है। अधिक साफ और उच्च रिज़ॉल्यूशन वाली मूल फोटो चुनें; छोटी फ़ाइल जमा न करें।';
  m=text.match(/Smallest attempted PDF: (.*?)\. Try a higher allowed limit/);
  if(m)return 'अधिकतम फ़ाइल सीमा पूरी नहीं हुई। सबसे छोटी तैयार PDF '+m[1].replace('bytes','बाइट')+' थी। फॉर्म अनुमति दे तो बड़ी सीमा या कम पन्ने चुनें।';
 }
 if(text.startsWith('Ready · '))return text.replace('Ready · ','तैयार · ').replace(/([0-9]+) pages/,'$1 पन्ने').replace(/Below the preset minimum of ([0-9]+) KB; do not submit this file without checking your form[.]/,'प्रीसेट की $1 KB न्यूनतम सीमा से कम; फॉर्म की शर्त जाँचे बिना इसे जमा न करें।');
 return error?'फ़ाइल प्रोसेस नहीं हो सकी। फ़ॉर्मेट, साइज़ और फ़ाइल की स्थिति जाँचें।':text;
}
const byteLabel=hindiUI?' बाइट)':' bytes)';
function status(t,c=''){let e=$('#status');e.textContent=localized(t,c==='error');e.className='status '+c;}
function clearOutput(){$('#pdf-limit-summary')?.replaceChildren();$('#image-pdf-order')?.replaceChildren();outputUrl=undefined;const preview=$('#output-preview');if(preview){preview.removeAttribute('src');$('#output-preview-box')?.classList.add('hidden');}$('#after-size')?.replaceChildren(localized('Not processed'));for(const u of urls) URL.revokeObjectURL(u);urls=[];$('#result')?.classList.add('hidden');$('#preview')?.removeAttribute('src');$('#preview')?.classList.add('hidden');}
function blobUrl(b){const u=URL.createObjectURL(b);urls.push(u);return u;}
async function load(f){if(!f||!f.type.startsWith('image/'))throw Error('Choose a supported image file.');return createImageBitmap(f);}
function canvas(img,w,h,white=true){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(white){x.fillStyle='#fff';x.fillRect(0,0,w,h);}x.drawImage(img,0,0,w,h);return c;}
function containCanvas(img,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');const scale=Math.min(w/img.width,h/img.height);const dw=img.width*scale,dh=img.height*scale;x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);return c;}
function encode(c,t,q){return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Could not encode the image.')),t,q));}
async function fit(img,cap,{width,height,fixed=false}={}){let w=width||img.width,h=height||img.height;let scale=fixed?1:Math.min(1,4500/Math.max(w,h));w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));for(let i=0;i<25;i++){let c=fixed?containCanvas(img,w,h):canvas(img,w,h),lo=.03,hi=.98,b=await encode(c,'image/jpeg',lo);if(b.size<=cap){let best=b;for(let j=0;j<10;j++){let q=(lo+hi)/2;let candidate=await encode(c,'image/jpeg',q);if(candidate.size<=cap){best=candidate;lo=q;}else hi=q;}return {blob:best,w,h};}if(fixed)throw Error('Cannot reach the maximum file size while keeping these dimensions. Try cropping the source first or check the form limit.');if(w===1&&h===1)break;w=Math.max(1,Math.floor(w*.76));h=Math.max(1,Math.floor(h*.76));}throw Error('Could not reach the requested size. Try a higher limit.');}
function pdfFromJpegs(pages){const enc=new TextEncoder(),chunks=[],offsets=[0];let len=0;function add(v){let b=typeof v==='string'?enc.encode(v):v;chunks.push(b);len+=b.length;}function obj(n,parts){offsets[n]=len;add(`${n} 0 obj\n`);parts.forEach(add);add('\nendobj\n');}add('%PDF-1.4\n% ToolNova\n');obj(1,['<< /Type /Catalog /Pages 2 0 R >>']);obj(2,[`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}] >>`]);pages.forEach((p,i)=>{let n=3+i*3;let W=595.28,H=841.89;if(p.w>p.h)[W,H]=[H,W];let s=Math.min((W-40)/p.w,(H-40)/p.h),w=p.w*s,h=p.h*s;let content=`q\n${w.toFixed(3)} 0 0 ${h.toFixed(3)} ${((W-w)/2).toFixed(3)} ${((H-h)/2).toFixed(3)} cm\n/Im0 Do\nQ\n`;obj(n,[`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`]);obj(n+1,[`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`,p.bytes,'\nendstream']);obj(n+2,[`<< /Length ${enc.encode(content).length} >>\nstream\n`,content,'endstream']);});let start=len;add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);offsets.slice(1).forEach(o=>add(`${String(o).padStart(10,'0')} 00000 n \n`));add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});}
async function select(fs){const selection=++selectionId;++jobId;selectionReady=false;clearOutput();files=Array.from(fs);if(kind!=='pdf')files=files.slice(0,1);if(!files.length){$('#run').disabled=true;$('#before-size')?.replaceChildren(localized('No file selected'));return;}$('#run').disabled=true;try{if(files.length>30)throw Error('Choose at most 30 images.');if(files.some(f=>f.size>30*1024*1024))throw Error('Maximum 30 MB per file.');const img=await load(files[0]);if(selection!==selectionId){img.close();return;}const order=$('#image-pdf-order');if(order){order.replaceChildren();for(const f of files){const li=document.createElement('li');li.textContent=f.name;order.append(li);}}$('#fileinfo').textContent=files.length>1?(hindiUI?`${files.length} फोटो चुनी गईं`:`${files.length} images selected`): `${files[0].name} · ${img.width} × ${img.height} · ${fmt(files[0].size)}`;if(kind==='resize'){if(!$('#width').value)$('#width').value=img.width;if(!$('#height').value)$('#height').value=img.height;}if($('#before-size'))$('#before-size').textContent=fmt(files[0].size)+' ('+files[0].size.toLocaleString('en-IN')+byteLabel;img.close();if(files.length===1){$('#preview').src=blobUrl(files[0]);$('#preview').classList.remove('hidden');}else $('#preview').classList.add('hidden');status('Ready to process.');selectionReady=true;$('#run').disabled=false;}catch(e){if(selection!==selectionId)return;files=[];status(e.message,'error');}}
const examPresets={'ssc-sign':{max:20,min:10,note:'SSC CGL 2026 uses a live photo. For the scanned signature, the notice gives about 4 × 2 cm, not a pixel size. Enter dimensions only if your form states them.'},'ibps-sign':{max:20,min:10,w:140,h:60,note:'IBPS CSA XV scanned signature example: 140 × 60 px (preferred). Confirm the current notice.'},'ibps-photo':{max:50,min:20,w:200,h:230,note:'IBPS CSA XV scanned photo example: 200 × 230 px (preferred). Confirm the current notice and whether it also requires a live photo.'}};
let presetMin=0;let presetUnit=false;let resultBytes=0;
function limitFor(n){return Math.floor(n*(presetUnit?1000:kbBase));}
async function run(){if(!files.length||!selectionReady)return;const job=++jobId;const selectedFiles=files.slice();const button=$('#run');if($('#after-size'))$('#after-size').textContent=localized('Not processed');$('#result')?.classList.add('hidden');$('#output-preview-box')?.classList.add('hidden');resultBytes=0;button.disabled=true;status('Processing locally…');try{let out,name,detail='';if(kind==='pdf'){
  const {parsePdfSizeRange, IMAGE_PDF_ATTEMPTS, fitPdfByteRange, pdfByteLabel}=await import('/assets/pdf-target-size.mjs');
  const minEl=$('#pdf-min-kb'),maxEl=$('#pdf-max-kb');
  if(minEl?.validity.badInput||maxEl?.validity.badInput)throw Error('Enter valid whole KB limits.');
  const range=parsePdfSizeRange(minEl?.value,maxEl?.value);
  if(range.maxBytes!==null&&selectedFiles.length>20)throw Error('Target-size mode accepts at most 20 images. Clear the limits for up to 30 images.');
  const check=()=>{if(job!==jobId)throw Error('File or settings changed.');};
  const make=async({resolution,quality})=>{
    const pages=[];
    for(const f of selectedFiles){
      check();let i=await load(f),c;
      try{
        check();const scale=Math.min(1,resolution/Math.max(i.width,i.height));
        c=canvas(i,Math.max(1,Math.round(i.width*scale)),Math.max(1,Math.round(i.height*scale)));
        const b=await encode(c,'image/jpeg',quality);
        if(b.type!=='image/jpeg')throw Error('Could not encode JPEG.');
        pages.push({w:c.width,h:c.height,bytes:new Uint8Array(await b.arrayBuffer())});
      }finally{i.close();if(c)c.width=c.height=0;}
    }
    check();return pdfFromJpegs(pages);
  };
  const result=range.maxBytes===null?{blob:await make(IMAGE_PDF_ATTEMPTS[0])}:await fitPdfByteRange(make,range,{attempts:IMAGE_PDF_ATTEMPTS,check});
  out=result.blob;name='toolnova-images.pdf';detail=hindiUI?`${selectedFiles.length} पन्ने · ${pdfByteLabel(out.size).replace('bytes','बाइट')} · PDF खोलकर हर पन्ने की पठनीयता जाँचें।`:`${selectedFiles.length} pages · ${pdfByteLabel(out.size)} · Open the PDF and verify every page is readable.`;
  const summary=$('#pdf-limit-summary');if(summary)summary.textContent=range.maxBytes===null?(hindiUI?'फ़ाइल आकार की सीमा नहीं दी गई।':'No target size set.'):(hindiUI?'तैयार PDF आपकी बाइट सीमा में है। पठनीयता और फॉर्म की आधिकारिक शर्तें जाँचें।':'Finished PDF meets your byte limits. Check readability and the official form requirements.');
}else{let img=await load(selectedFiles[0]);try{if(job!==jobId)return;if(kind==='compress'){let cap=Number($('#target').value);if(!Number.isFinite(cap)||cap<1||cap>10000)throw Error('Enter a target from 1 to 10000 KB.');const dims=$('#exam-dimensions');const fixed=dims&&!dims.classList.contains('hidden');const width=Number($('#width')?.value),height=Number($('#height')?.value);if(fixed&&(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>6000||height>6000||width*height>24000000))throw Error('Enter valid dimensions below 24 megapixels.');let r=await fit(img,limitFor(cap),fixed?{width,height,fixed:true}:{});out=r.blob;name='toolnova-compressed.jpg';detail=`${r.w} × ${r.h}`;}else if(kind==='resize'){let w=Number($('#width').value),h=Number($('#height').value);if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>6000||h>6000||w*h>24000000)throw Error('Use dimensions between 1 and 6000 pixels, maximum 24 megapixels.');if($('#ratio').checked)h=Math.max(1,Math.round(w*img.height/img.width));if(h>6000||w*h>24000000)throw Error('Result is too large.');const capEl=$('#target');const cap=Number(capEl?.value);if(capEl?.value&&(!Number.isFinite(cap)||cap<1||cap>10000))throw Error('Enter a maximum from 1 to 10000 KB.');out=capEl?.value?(await fit(img,limitFor(cap),{width:w,height:h,fixed:true})).blob:await encode(canvas(img,w,h),'image/jpeg',.94);name='toolnova-resized.jpg';detail=`${w} × ${h}`;}else{let t=$('#format').value;let s=Math.min(1,6000/Math.max(img.width,img.height));let w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s));out=await encode(canvas(img,w,h,t==='image/jpeg'),t,.92);if(out.type!==t)throw Error('Your browser does not support this output format.');name='toolnova-converted.'+({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[t]);detail=`${w} × ${h}`;}}finally{img.close();}}if(job!==jobId)return;if(outputUrl){URL.revokeObjectURL(outputUrl);urls=urls.filter(u=>u!==outputUrl);}let link=$('#download');outputUrl=blobUrl(out);link.href=outputUrl;link.download=name;$('#result').classList.remove('hidden');if(kind!=='pdf'){const rendered=$('#output-preview');if(rendered){rendered.src=link.href;$('#output-preview-box')?.classList.remove('hidden');}else{$('#preview').src=link.href;$('#preview').classList.remove('hidden');}}if($('#after-size'))$('#after-size').textContent=fmt(out.size)+' ('+out.size.toLocaleString('en-IN')+byteLabel;resultBytes=out.size;status((kind==='pdf'?`Ready · ${detail}`:`Ready · ${fmt(out.size)} · ${detail}`)+(presetMin&&resultBytes<presetMin*1000?` · Below the preset minimum of ${presetMin} KB; do not submit this file without checking your form.`:''),presetMin&&resultBytes<presetMin*1000?'':'ok');}catch(e){if(job===jobId){$('#result').classList.add('hidden');status(e.message,'error');}}finally{if(job===jobId)button.disabled=!selectionReady;}}
if(kind==='words'){const t=$('#words');const calc=()=>{let v=t.value;$('#wordcount').textContent=v.trim()?v.trim().split(/\s+/u).length:0;$('#chars').textContent=Array.from(v).length;$('#minutes').textContent=Math.ceil((v.trim()?v.trim().split(/\s+/u).length:0)/200);};t.addEventListener('input',calc);$('#clear').onclick=()=>{t.value='';calc();};calc();}else if(kind){let input=$('#file'),drop=$('#drop');input.addEventListener('change',()=>select(input.files));drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('drag');});drop.addEventListener('dragleave',()=>drop.classList.remove('drag'));drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('drag');select(e.dataTransfer.files);});$('#run').onclick=run;}else if($('#search')){
 let active='All';
 const normalized=t=>t.toLowerCase().replace(/(\d)\s*[×*x]\s*(?=\d)/gu,'$1x').replace(/(\d)\s+kb\b/gu,'$1kb').replace(/\s+/gu,' ').trim();
 const synonyms={'/resize-image-300x300/':'300x300 photo picture image pixel resize resizer converter free online 300px square', '/compress-image-to-300kb/':'300kb jpg jpeg photo picture image compress compressor converter reduce size upto up to 100 300kb free online'};
 const filter=()=>{
  const q=normalized($('#search').value.trim());let n=0;
  for(const e of document.querySelectorAll('#tools .tile,#tools .directory-link')){
   const matchingLinks=[...(e.matches('a[href]')?[e]:e.querySelectorAll('a[href]'))];
   const extraKeywords=matchingLinks.map(a=>synonyms[a.getAttribute('href')]||'').join(' ');
   const haystack=normalized(e.textContent+' '+(e.dataset.keywords||'')+' '+extraKeywords);
   const show=(active==='All'||e.dataset.category===active)&&(!q||haystack.replace(/ /g,'').includes(q.replace(/ /g,''))||q.split(' ').every(word=>haystack.includes(word)));
   e.classList.toggle('hidden',!show);
   if(show)n++;
  }
  const exactResults=$('#intent-results');if(exactResults){
   let count=0;
   for(const e of exactResults.querySelectorAll('.intent-result')){
    const haystack=normalized(e.textContent+' '+(e.dataset.keywords||''));
    const show=Boolean(q)&&(active==='All'||e.dataset.category===active)&&(haystack.replace(/ /g,'').includes(q.replace(/ /g,''))||q.split(' ').every(word=>haystack.includes(word)));
    e.hidden=!show;e.classList.toggle('hidden',!show);if(show)count++;
   }
   exactResults.hidden=!count;exactResults.classList.toggle('hidden',!count);
   $('#intent-results-heading').textContent='Matching tools and size presets ('+count+')';
   n+=count;
  }
  const filtering=Boolean(q)||active!=='All';
  for(const group of document.querySelectorAll('#core-tools [data-tool-group]')){
   const matches=group.querySelector('.tile:not(.hidden),.directory-link:not(.hidden)');
   group.hidden=!matches;group.classList.toggle('hidden',!matches);
   for(const links of group.querySelectorAll('.featured-tool-links')){
    links.classList.toggle('hidden',!links.querySelector('.directory-link:not(.hidden)'));
   }
   for(const details of group.querySelectorAll('[data-tool-directory]')){
    const hasMatches=Boolean(details.querySelector('.directory-link:not(.hidden)'));
    details.hidden=!hasMatches;details.classList.toggle('hidden',!hasMatches);
    if(filtering&&hasMatches&&!details.open){details.open=true;details.dataset.autoOpened='true';}
    else if(!filtering&&details.dataset.autoOpened){details.open=false;delete details.dataset.autoOpened;}
   }
  }
  const presets=$('#exam-presets');if(presets)presets.classList.toggle('hidden',Boolean(q));
  const noResults=$('#noresults');
  if(noResults){
   const showEmpty=Boolean(q)&&n===0;
   noResults.hidden=!showEmpty;
   noResults.classList.toggle('hidden',!showEmpty);
   noResults.textContent=showEmpty?'No tools found. Try another search.':'';
  }
 };
 $('#search').addEventListener('input',filter);
 $('#tool-search')?.addEventListener('submit',event=>{event.preventDefault();filter();});
 for(const b of document.querySelectorAll('#tools .chip'))b.onclick=()=>{
  active=b.dataset.category;
  document.querySelectorAll('#tools .chip').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});
  filter();
 };
}

const examPicker=$('#exam-preset');
if(examPicker){
 const note=$('#exam-note'),target=$('#target'),width=$('#width'),height=$('#height');
 const invalidate=()=>{++jobId;$('#run').disabled=!selectionReady;$('#result')?.classList.add('hidden');$('#output-preview-box')?.classList.add('hidden');$('#after-size')?.replaceChildren(localized('Not processed'));};
 examPicker.addEventListener('change',()=>{
  const preset=examPresets[examPicker.value];
  presetMin=preset?.min||0;presetUnit=!!preset;
  target.value=preset?.max||(kind==='compress'?50:'');
  $('#exam-dimensions')?.classList.toggle('hidden',!preset?.w);
  if(width&&height&&preset?.w){width.value=preset.w;height.value=preset.h;if($('#ratio'))$('#ratio').checked=false;}
  note.textContent=preset?localized(preset.note)+(hindiUI?' इस प्रीसेट में 1 KB = 1,000 बाइट; डाउनलोड की न्यूनतम सीमा भी जाँचें।':' Preset limit uses 1 KB = 1,000 bytes. Downloaded files must also meet the minimum.'):localized('Examples are tied to the notice edition below. Always check the notice for your application.');
  invalidate();
 });
 for(const e of [target,width,height,$('#ratio')])e?.addEventListener('input',invalidate);
}

if(['compress','resize','convert','pdf'].includes(kind)){
  for(const setting of document.querySelectorAll('.workspace input:not([type=file]), .workspace select')){
    setting.addEventListener('input',()=>{
      ++jobId;$('#run').disabled=!selectionReady;
      $('#pdf-limit-summary')?.replaceChildren();
      $('#result')?.classList.add('hidden');
      $('#output-preview-box')?.classList.add('hidden');
      $('#after-size')?.replaceChildren(localized('Not processed'));
    });
  }
}
