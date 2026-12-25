const $=id=>document.getElementById(id), mode=document.querySelector('script[data-mode]').dataset.mode, val=id=>$(id)?.value, num=id=>Number(val(id));let url;const resizeCap=mode==="resize"?$("resize-cap"):null, decimalCap=(mode==="cap"&&$("cap")?.dataset?.unit==="decimal")||Boolean(resizeCap),sizeUnit=decimalCap?1000:1024;
const nabardPresets=new Map([
 ['nabard-thumb',{w:240,h:240,min:20000,max:50000,label:'NABARD Grade A • own thumb impression'}],
 ['nabard-declaration',{w:800,h:400,min:50000,max:100000,label:'NABARD Grade A • own handwritten declaration'}],
]);
const presetPicker=resizeCap?$('nabard-preset'):null;
let activeNabardPreset=null;
const textModes=new Set('upper lower title spaces dedupe sort reverse json urlenc urldec b64enc b64dec'.split(' '));
const pdfModes=new Set(['merge','split','pdfrotate','pdfcompress','pdfjpg']);
const pdfInputIds=['file','pages','angle','scale','page','all-pages','pdf-min-kb','pdf-max-kb','pdf-raster-confirm'];
const hindiMerge=mode==='merge'&&document.documentElement?.lang==='hi';
const mergeHindi={
 'Choose PDF files.':'PDF फ़ाइलें चुनें।','Choose PDF files only.':'केवल PDF फ़ाइलें चुनें।','Choose a non-empty PDF file.':'खाली PDF के बजाय वैध PDF चुनें।','Limit: 20 files, 30 MiB each.':'अधिकतम 20 फ़ाइलें, हर फ़ाइल 30 MiB तक।','File or settings changed. Select Process for a new result.':'फ़ाइल या क्रम बदला है। नई PDF के लिए PDF जोड़ें दबाएँ।','Files ready. Arrange their order, then select Merge PDFs.':'फ़ाइलें तैयार हैं। उनका क्रम बदलें और PDF जोड़ें दबाएँ।'
};
function status(t,err=false){$('status').textContent=hindiMerge?(mergeHindi[t]|| (t.startsWith('Ready · ')?t.replace('Ready · ','तैयार · '):err?'PDF प्रोसेस नहीं हो सकी। जाँचें कि फ़ाइल पढ़ने योग्य और बिना सुरक्षा अवरोध के है।':t)):t;$('status').className='status '+(err?'error':'ok');}
const fileSize=n=>n<sizeUnit?n+' B':(n/sizeUnit).toFixed(1)+' KB ('+n.toLocaleString('en-IN')+' bytes)';
function resetResult(){const count=$('after-size');if(count)count.textContent='Not processed';if(url){URL.revokeObjectURL(url);url=undefined;}const a=$('download');a.removeAttribute('href');a.classList.add('hidden');const img=$('outimg');if(img){img.removeAttribute('src');img.classList.add('hidden');}const qrCanvas=$('qr');if(qrCanvas)qrCanvas.hidden=true;const result=$('output');if(result)result.value='';const resumePreview=$('resume');if(resumePreview){resumePreview.replaceChildren();resumePreview.classList.add('hidden');$('print').classList.add('hidden');}}
function output(blob,name){const count=$('after-size');if(count)count.textContent=fileSize(blob.size);url=URL.createObjectURL(blob);let a=$('download');a.href=url;a.download=name;a.classList.remove('hidden');if($('outimg')&&blob.type.startsWith('image/')){$('outimg').src=url;$('outimg').classList.remove('hidden');}status(decimalCap?`Ready · ${fileSize(blob.size)}`:`Ready · ${(blob.size/1024).toFixed(1)} KiB`);}

// Validate JSON, then reindent the original tokens without rounding numbers or dropping keys.
function formatJson(v){
  JSON.parse(v);
  const tokens=v.match(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+/gu)||[];
  let depth=0,out='';
  const line=()=>'\n'+'  '.repeat(depth);
  for(let i=0;i<tokens.length;i++){
    const t=tokens[i];
    if(t==='{'||t==='['){out+=t;depth++;if(tokens[i+1]!==(t==='{'?'}':']'))out+=line();}
    else if(t==='}'||t===']'){depth--;if(tokens[i-1]!==(t==='}'?'{':'['))out+=line();out+=t;}
    else if(t===',')out+=t+line();
    else if(t===':')out+=': ';
    else out+=t;
  }
  return out;
}
function text(v){switch(mode){case'upper':return v.toUpperCase();case'lower':return v.toLowerCase();case'title':return v.toLowerCase().replace(/(^|\s)\p{L}/gu,x=>x.toUpperCase());case'spaces':return v.trim().replace(/\s+/gu,' ');case'dedupe':return [...new Set(v.split(/\r?\n/))].join('\n');case'sort':return v.split(/\r?\n/).sort((a,b)=>a.localeCompare(b)).join('\n');case'reverse':return (typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(v),x=>x.segment):Array.from(v)).reverse().join('');case'json':return formatJson(v);case'urlenc':return encodeURIComponent(v);case'urldec':return decodeURIComponent(v);case'b64enc':return btoa(Array.from(new TextEncoder().encode(v),b=>String.fromCharCode(b)).join(''));case'b64dec':return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(atob(v.trim()),c=>c.charCodeAt(0)));}}
function canvas(w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>6000||h>6000||w*h>24000000)throw Error('Invalid dimensions; maximum 6000 px per side and 24 MP.');const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
const blob=(c,type='image/jpeg',q=.92)=>new Promise((r,j)=>c.toBlob(b=>b?r(b):j(Error('Encoding failed')),type,q));
function fit(c,i,type='contain'){const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);if(type==='stretch')return x.drawImage(i,0,0,c.width,c.height);const s=(type==='crop'?Math.max:Math.min)(c.width/i.width,c.height/i.height);x.drawImage(i,(c.width-i.width*s)/2,(c.height-i.height*s)/2,i.width*s,i.height*s);}
async function image(f){if(!f||!f.type.startsWith('image/'))throw Error('Choose an image.');if(f.size>30*1024*1024)throw Error('Maximum 30 MiB.');const i=await createImageBitmap(f);try{let scale=Math.min(1,4000/Math.max(i.width,i.height)),w=Math.max(1,Math.round(i.width*scale)),h=Math.max(1,Math.round(i.height*scale)),c;
if(mode==='cap'){let cap=Math.floor(num('cap')*sizeUnit);if(!Number.isFinite(cap)||cap<sizeUnit||cap>10000*sizeUnit)throw Error('Invalid size.');const minRaw=val('min-cap')||'';const min=minRaw?Number(minRaw)*sizeUnit:0;if(minRaw&&(!/^[0-9]+$/.test(minRaw)||!Number.isSafeInteger(min)||min<sizeUnit||min>cap))throw Error('Minimum must be a whole KB number no larger than the maximum.');for(let n=0;n<24;n++){c=canvas(w,h);fit(c,i);let lo=.02,hi=.98,b=await blob(c,'image/jpeg',lo);if(b.size<=cap){for(let k=0;k<10;k++){let q=(lo+hi)/2,t=await blob(c,'image/jpeg',q);if(t.size<=cap){lo=q;b=t;}else hi=q;}output(b,'toolnova-compressed.jpg');status('Ready · '+w+' × '+h+' pixels · '+fileSize(b.size)+(min&&b.size<min?' — Below your minimum. Use a higher-resolution original; do not submit this file if the minimum is required.':min?' — Within your requested size range.':''),Boolean(min&&b.size<min));return;}w=Math.max(1,Math.floor(w*.76));h=Math.max(1,Math.floor(h*.76));}throw Error('Could not reach size.');}
if(mode==='resize'||mode==='passport'){c=canvas(mode==='passport'?413:num('w'),mode==='passport'?531:num('h'));fit(c,i,mode==='passport'?'crop':val('fit'));}
else if(mode==='crop'){let r=num('ratio');c=canvas(Math.max(1,Math.round(Math.min(w,h*r))),Math.max(1,Math.round(Math.min(h,w/r))));fit(c,i,'crop');}
else if(mode==='rotate'){let a=num('angle');c=canvas(a===180?w:h,a===180?h:w);let x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,c.width,c.height);x.translate(c.width/2,c.height/2);x.rotate(a*Math.PI/180);x.drawImage(i,-w/2,-h/2,w,h);}
else {c=canvas(w,h);let x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);if(mode==='flip'){x.translate(val('direction')==='horizontal'?w:0,val('direction')==='vertical'?h:0);x.scale(val('direction')==='horizontal'?-1:1,val('direction')==='vertical'?-1:1);}let filters={gray:'grayscale(1)',invert:'invert(1)',sepia:'sepia(1)',blur:`blur(${num('amount')}px)`,bright:`brightness(${num('amount')}%)`,contrast:`contrast(${num('amount')}%)`};if(filters[mode])x.filter=filters[mode];x.drawImage(i,0,0,w,h);}
if(resizeCap){
  const raw=resizeCap.value;
  if(resizeCap.validity.badInput||(raw!==''&&!/^[0-9]+$/.test(raw)))throw Error('Enter a whole KB limit from 1 to 10000.');
  const cap=raw===''?null:Number(raw)*1000;
  if(cap!==null&&(!Number.isSafeInteger(cap)||cap<1000||cap>10000000))throw Error('Enter a whole KB limit from 1 to 10000.');
  const preset=activeNabardPreset;
  if(preset&&(c.width!==preset.w||c.height!==preset.h||cap!==preset.max||val('fit')!=='contain'))throw Error('Preset settings changed. Reselect the preset to continue.');
  let result=await blob(c,'image/jpeg',preset?1:.92);
  if(cap!==null&&result.size>cap){
    let lo=.02,hi=preset?1:.92;
    result=await blob(c,'image/jpeg',lo);
    if(result.size>cap)throw Error('Cannot meet this KB limit at the selected dimensions. Try a higher limit or, if allowed, smaller dimensions.');
    for(let k=0;k<11;k++){
      const q=(lo+hi)/2, candidate=await blob(c,'image/jpeg',q);
      if(candidate.size<=cap){result=candidate;lo=q;}else hi=q;
    }
  }
  if(preset&&result.size<preset.min)throw Error('Below the required '+(preset.min/1000)+' KB minimum. At the chosen dimensions the result is '+fileSize(result.size)+'. Use a sharper, higher-resolution scan and retry. No file was produced; do not add fake padding.');
  output(result,'toolnova-'+c.width+'x'+c.height+'.jpg');
  status('Ready · '+c.width+' × '+c.height+' pixels · '+fileSize(result.size)+(preset?' · Within preset byte range. Check readability and source scan DPI separately.':''));
}else output(await blob(c),'toolnova-'+mode+'.jpg');}finally{i.close();}}
function pageList(v,n){let set=new Set();for(let part of v.split(',')){let m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use page numbers like 1,3-5.');let a=+m[1],b=+(m[2]||a);if(a<1||b<a||b>n)throw Error('Page range outside document.');for(let x=a;x<=b;x++)set.add(x-1);}return [...set];}
let mergeFiles=[];
function moveFile(from,to){if($('go').disabled||to<0||to>=mergeFiles.length||from===to)return; const [f]=mergeFiles.splice(from,1);mergeFiles.splice(to,0,f);invalidatePdfResult();renderOrder();$('pdf-order').children[to]?.querySelector('button:not(:disabled)')?.focus();}
function renderOrder(){const list=$('pdf-order');if(!list)return;list.replaceChildren();mergeFiles.forEach((f,i)=>{const li=document.createElement('li');li.draggable=true;li.append(document.createTextNode(f.name+' '));for(const [delta,label,arrow] of [[-1,'Move up','↑'],[1,'Move down','↓']]){const b=document.createElement('button');b.type='button';b.textContent=arrow;b.setAttribute('aria-label',(hindiMerge?(delta<0?'ऊपर ले जाएँ':'नीचे ले जाएँ'):label)+' '+f.name);b.disabled=i+delta<0||i+delta>=mergeFiles.length;b.onclick=()=>moveFile(i,i+delta);li.append(b);}li.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';});li.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';});li.addEventListener('drop',e=>{e.preventDefault();let v=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(v)&&Number(v)<mergeFiles.length)moveFile(Number(v),i);});list.append(li);});}
function invalidatePdfResult(){resetResult();status('File or settings changed. Select Process for a new result.');}
function setMergeFiles(fs){
  if($('go').disabled)return;
  resetResult();
  let error='';
  if(fs.length>20||fs.some(f=>f.size>30*1024*1024))error='Limit: 20 files, 30 MiB each.';
  else if(fs.some(f=>f.type!=='application/pdf'&&!/\.pdf$/i.test(f.name)))error='Choose PDF files only.';
  else if(fs.some(f=>!f.size))error='Choose a non-empty PDF file.';
  mergeFiles=error?[]:fs;
  if(error)$('file').value='';
  renderOrder();
  const summary=$('merge-selection');
  if(summary){const total=mergeFiles.reduce((n,f)=>n+f.size,0);summary.textContent=hindiMerge?(mergeFiles.length?mergeFiles.length+' PDF चुनी गईं। कुल '+total.toLocaleString('en-IN')+' बाइट।':'कोई PDF नहीं चुनी गई।'):(mergeFiles.length?mergeFiles.length+' PDF'+(mergeFiles.length===1?'':'s')+' selected. '+fileSize(total)+' total.':'No PDFs selected.');}
  status(error|| (mergeFiles.length?'Files ready. Arrange their order, then select Merge PDFs.':'Choose PDF files.'),Boolean(error));
}
const pdfDrop=mode==='merge'?$('pdf-drop'):null;
if(pdfDrop){
 const file=$('file');
 pdfDrop.addEventListener('dragover',e=>{if(!e.dataTransfer?.types.includes('Files'))return;e.preventDefault();e.dataTransfer.dropEffect=$('go').disabled?'none':'copy';if(!$('go').disabled)pdfDrop.classList.add('drag');});
 pdfDrop.addEventListener('dragleave',e=>{if(!e.relatedTarget||!pdfDrop.contains(e.relatedTarget))pdfDrop.classList.remove('drag');});
 pdfDrop.addEventListener('drop',e=>{
   e.preventDefault();pdfDrop.classList.remove('drag');
   if($('go').disabled||!e.dataTransfer?.files.length)return;
   const dropped=[...e.dataTransfer.files];file.value='';setMergeFiles(dropped);
 });
}
if(pdfModes.has(mode))for(const id of pdfInputIds){
  $(id)?.addEventListener(['pages','page','pdf-min-kb','pdf-max-kb'].includes(id)?'input':'change',()=>{
    if(id==='all-pages')$('page').disabled=$('all-pages').checked;
    if(id==='file'&&mode==='merge'){setMergeFiles([...$('file').files]);return;}
    invalidatePdfResult();
  });
}
let sampleResizeFile=null;
const resizeSampleButton=resizeCap?$('resize-sample'):null;
const resizeControlIds=['file','w','h','fit','resize-cap'];
const imageControlIds=['file','w','h','fit','cap','min-cap','ratio','angle','direction','amount'];
const otherControlIds=mode==='qr'?['input']:mode==='resume'?['name','role','contact','summary','skills','experience','education']:textModes.has(mode)?['input']:imageControlIds;
const otherControls=(!pdfModes.has(mode)&&!resizeCap)?otherControlIds.map($).filter(Boolean):[];
for(const control of otherControls)control.addEventListener?.(control.type==='file'||control.tagName==='SELECT'?'change':'input',()=>{resetResult();status('Input or settings changed. Select Process for a new result.');});
if(resizeSampleButton)resizeSampleButton.addEventListener('click',async()=>{
  const go=$('go');
  if(go.disabled)return;
  go.disabled=true;
  const unlock=lockToolInputs();
  let generated;
  try{
    const demo=canvas(640,480),ctx=demo.getContext('2d');
    const sky=ctx.createLinearGradient(0,0,0,480);
    sky.addColorStop(0,'#599ce1');sky.addColorStop(1,'#ffdfac');
    ctx.fillStyle=sky;ctx.fillRect(0,0,640,480);
    ctx.fillStyle='#fff4c6';ctx.beginPath();ctx.arc(455,112,44,0,Math.PI*2);ctx.fill();
    const shape=(color,points)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...points[0]);
      for(const point of points.slice(1))ctx.lineTo(...point);
      ctx.closePath();ctx.fill();
    };
    shape('#427a7f',[[0,343],[142,145],[260,303],[387,173],[640,342],[640,480],[0,480]]);
    shape('#20595b',[[0,369],[158,294],[294,388],[477,268],[640,352],[640,480],[0,480]]);
    shape('#123e49',[[0,436],[201,383],[326,425],[522,366],[640,410],[640,480],[0,480]]);
    generated=await blob(demo,'image/jpeg',.95);
  }catch{
    status('Could not load the sample. You can still choose your own image.',true);
  }finally{unlock();go.disabled=false;}
  if(!generated)return;
  $('file').value='';
  sampleResizeFile=new File([generated],'toolnova-sample.jpg',{type:'image/jpeg'});
  $('resize-sample-help').textContent='Sample illustration selected. Choose your own image to replace it.';
  const before=$('before-size');if(before)before.textContent=fileSize(sampleResizeFile.size);
  go.click();
});
const resizeButtons=resizeCap?[...$('resize-presets').querySelectorAll('button[data-width][data-height]')]:[];
if(resizeCap){
  const lockedPresetControls=['w','h','fit','resize-cap'].map($);
  const setNabardPreset=()=>{
    const preset=nabardPresets.get(presetPicker.value);
    activeNabardPreset=preset||null;
    const note=$('nabard-preset-note');
    for(const control of lockedPresetControls)control.disabled=Boolean(preset);
    resizeButtons.forEach(button=>button.disabled=Boolean(preset));
    if(preset){
      $('w').value=preset.w;$('h').value=preset.h;$('fit').value='contain';resizeCap.value=preset.max/1000;
      note.textContent=preset.label+' · '+preset.w+' × '+preset.h+' px, '+preset.min/1000+'–'+preset.max/1000+' KB. Output is blocked outside this range. Use your own real scan; scan DPI and visual requirements must be checked independently.';
      if(resizeSampleButton){resizeSampleButton.disabled=true;sampleResizeFile=null;$('resize-sample-help').textContent='For this document preset, choose your own actual scanned image.';}
    }else{
      $('w').value=300;$('h').value=300;$('fit').value='crop';resizeCap.value='';
      note.textContent='Choose a preset to lock preferred dimensions and the actual JPG byte range, or leave this on Custom for manual resizing.';
      if(resizeSampleButton){resizeSampleButton.disabled=false;$('resize-sample-help').textContent='No photo needed. This uses a built-in illustration and applies your current settings.';}
    }
    resetResult();
    status('Settings changed. Select Process to create a new image.');
  };
  if(presetPicker){
    presetPicker.addEventListener('change',setNabardPreset);
    const keys=new URLSearchParams(location.search).getAll('preset');
    if(keys.length===1&&nabardPresets.has(keys[0])){presetPicker.value=keys[0];setNabardPreset();}
  }
  for(const id of resizeControlIds)$(id).addEventListener(id==='file'||id==='fit'?'change':'input',()=>{
    if(id==='file'&&resizeSampleButton){
      sampleResizeFile=null;
      $('resize-sample-help').textContent=activeNabardPreset?'For this document preset, use only your own genuine scanned image.':'No photo needed. This uses a built-in illustration and applies your current settings.';
    }
    resetResult();status('Settings changed. Select Process to create a new image.');
  });
  for(const btn of resizeButtons)btn.addEventListener('click',()=>{
    $('w').value=btn.dataset.width;$('h').value=btn.dataset.height;
    resetResult();status('Size set to '+btn.dataset.width+' × '+btn.dataset.height+' pixels. Select Process to create the image.');
  });
}
function lockToolInputs(){
  const controls=pdfModes.has(mode)?pdfInputIds.map($).filter(Boolean):resizeCap?[...resizeControlIds.map($),...resizeButtons,resizeSampleButton,presetPicker].filter(Boolean):otherControls;
  const prior=controls.map(control=>control.disabled);
  for(const control of controls)control.disabled=true;
  return ()=>controls.forEach((control,i)=>{control.disabled=prior[i];});
}
async function pdf(){let fs=mode==='merge'?mergeFiles.slice():[...$('file').files];if(!fs.length)throw Error('Choose PDF files.');if(fs.length>20||fs.some(f=>f.size>30*1024*1024))throw Error('Limit: 20 files, 30 MiB each.');const {PDFDocument,degrees}=await import('/assets/vendor/pdf-lib.mjs');const out=await PDFDocument.create();if(mode==='merge'||mode==='split'||mode==='pdfrotate'){for(let f of fs){let doc=await PDFDocument.load(await f.arrayBuffer());let ids=mode==='split'?pageList(val('pages'),doc.getPageCount()):doc.getPageIndices();for(let p of await out.copyPages(doc,ids)){if(mode==='pdfrotate')p.setRotation(degrees((p.getRotation().angle+num('angle'))%360));out.addPage(p);}}return output(new Blob([await out.save()],{type:'application/pdf'}),'toolnova-'+mode+'.pdf');}
const pdfjs=await import('/assets/vendor/pdf.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/assets/vendor/pdf.worker.mjs';
const task=pdfjs.getDocument({data:await fs[0].arrayBuffer(),isEvalSupported:false,cMapUrl:'/assets/vendor/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/vendor/standard_fonts/'});
let doc;
try{doc=await task.promise;}catch(e){await task.destroy();if(e?.name==='PasswordException')throw Error('Password-protected PDF is not supported. Keep the original signed or encrypted file.');throw e;}
try{
if(mode==='pdfcompress'){
 const {parsePdfSizeRange, scannedPdfAttempts, withinPdfRange, fitPdfByteRange, pdfByteLabel}=await import('/assets/pdf-target-size.mjs');
 const minEl=$('pdf-min-kb'),maxEl=$('pdf-max-kb');
 if(minEl?.validity.badInput||maxEl?.validity.badInput)throw Error('Enter valid whole KB limits.');
 const range=parsePdfSizeRange(minEl?.value,maxEl?.value);
 if(range.maxBytes!==null){
   const original=new Blob([fs[0]],{type:'application/pdf'});
   if(withinPdfRange(original,range)){
     output(original,'toolnova-original.pdf');
     status('Ready · '+doc.numPages+' page(s) · '+pdfByteLabel(original.size)+' · Original returned unchanged.');
     return;
   }
   if(!$('pdf-raster-confirm').checked)throw Error('To rebuild an unsigned scan, acknowledge the warning about text, forms and digital signatures first.');
   if(doc.numPages>20)throw Error('Target-size mode accepts at most 20 pages. Clear the limits to use the original 60-page resolution tool.');
   const fields=await doc.getFieldObjects();
   if(fields&&Object.values(fields).flat().some(field=>String(field?.type||'').toLowerCase()==='signature'))throw Error('A signature field was detected. Keep the original PDF; this tool does not preserve digital signatures.');
   const make=async({resolution,quality})=>{
     const rebuilt=await PDFDocument.create();
     for(let n=1;n<=doc.numPages;n++){
       const p=await doc.getPage(n),original=p.getViewport({scale:1});
       const scale=Math.min(resolution,4000/Math.max(original.width,original.height));
       const vp=p.getViewport({scale}),c=canvas(Math.ceil(vp.width),Math.ceil(vp.height));
       try{
         await p.render({canvasContext:c.getContext('2d'),viewport:vp,background:'white'}).promise;
         const img=await blob(c,'image/jpeg',quality),jpg=await rebuilt.embedJpg(await img.arrayBuffer());
         const page=rebuilt.addPage([original.width,original.height]);page.drawImage(jpg,{x:0,y:0,width:original.width,height:original.height});
       }finally{p.cleanup();c.width=c.height=0;}
     }
     return new Blob([await rebuilt.save()],{type:'application/pdf'});
   };
   const result=await fitPdfByteRange(make,range,{attempts:scannedPdfAttempts(num('scale'))});
   output(result.blob,'toolnova-compressed-scan.pdf');
   status('Ready · '+doc.numPages+' page(s) · '+pdfByteLabel(result.blob.size)+' · Rebuilt unsigned scan. Open the PDF and check every page.');
   return;
 }
}
const all=mode==='pdfjpg'&&$('all-pages')?.checked;let zip=null;if(all){const {default:JSZip}=await import('/assets/vendor/zip.mjs');zip=new JSZip();}let ids=mode==='pdfjpg'&&!all?[num('page')]:Array.from({length:doc.numPages},(_,i)=>i+1);if(ids.length>60)throw Error('Maximum 60 pages.');for(let n of ids){if(!Number.isInteger(n)||n<1||n>doc.numPages)throw Error('Invalid page number.');let p=await doc.getPage(n),original=p.getViewport({scale:1}),scale=mode==='pdfjpg'?1.7:num('scale');scale=Math.min(scale,4000/Math.max(original.width,original.height));let vp=p.getViewport({scale}),c=canvas(Math.ceil(vp.width),Math.ceil(vp.height));await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;let b=await blob(c,'image/jpeg',mode==='pdfjpg'?.92:.72);if(mode==='pdfjpg'){if(!zip)return output(b,'toolnova-page-'+n+'.jpg');zip.file('page-'+String(n).padStart(3,'0')+'.jpg',await b.arrayBuffer());p.cleanup();c.width=0;continue;}let jpg=await out.embedJpg(await b.arrayBuffer()),page=out.addPage([original.width,original.height]);page.drawImage(jpg,{x:0,y:0,width:original.width,height:original.height});p.cleanup();}if(zip)return output(await zip.generateAsync({type:'blob',compression:'STORE'}),'toolnova-pdf-images.zip');let b=new Blob([await out.save()],{type:'application/pdf'});output(b,'toolnova-compressed.pdf');if(b.size>=fs[0].size)status('Ready, but output is not smaller than the original. Try Small resolution or keep the original.');}finally{await doc.destroy();}}
function resume(){if(!val('name').trim())throw Error('Enter a name.');let r=$('resume');r.replaceChildren();function add(tag,v){if(!v?.trim())return;let e=document.createElement(tag);e.textContent=v;r.append(e);}add('h1',val('name'));add('h2',val('role'));add('p',val('contact'));for(let k of ['summary','skills','experience','education'])if(val(k).trim()){add('h3',k[0].toUpperCase()+k.slice(1));add('p',val(k));}r.classList.remove('hidden');$('print').classList.remove('hidden');status('Resume ready. Print or save as PDF.');}
async function qr(){let v=val('input');if(!v.trim())throw Error('Enter text or a URL.');const {default: QRCode}=await import('/assets/vendor/qr.mjs');let c=$('qr');await QRCode.toCanvas(c,v,{width:320,margin:4,errorCorrectionLevel:'M'});output(await blob(c,'image/png'),'toolnova-qr.png');c.hidden=false;}
$('go').onclick=async()=>{let b=$('go');b.disabled=true;const unlock=lockToolInputs();try{resetResult();if(textModes.has(mode)){$('output').value=text(val('input'));status('Ready.');}else if(pdfModes.has(mode))await pdf();else if(mode==='qr')await qr();else if(mode==='resume')resume();else await image($('file').files[0]||(resizeCap?sampleResizeFile:null));}catch(e){status(e.message||'Processing failed.',true);}finally{unlock();b.disabled=false;}};
if($('copy'))$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(val('output'));status('Copied.');}catch{$('output').select();status('Select and copy the result manually.');}};
$('print').onclick=()=>window.print();

if($('before-size'))$('file')?.addEventListener('change',()=>{resetResult();const file=$('file').files[0];$('before-size').textContent=file?fileSize(file.size):'No file selected';});
