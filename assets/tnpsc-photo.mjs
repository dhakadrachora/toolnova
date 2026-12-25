// Browser-only studio photo layout. No face enhancement, fabricated data or upload.
export const SPEC = Object.freeze({width:130,height:170,photoHeight:115,stripHeight:55,minBytes:20480,maxBytes:50000,noticeDate:'2026-12-04',fileName:'Photograph.jpg',maxInputBytes:15*1024*1024,maxInputPixels:20_000_000});
export function indiaToday(now=new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get = key => parts.find(p=>p.type===key)?.value;
  return get('year')+'-'+get('month')+'-'+get('day');
}
export function validateCaptureDate(value,today=indiaToday()) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw Error('Enter the actual photo capture date.');
  const [y,m,d]=value.split('-').map(Number);
  const date=new Date(Date.UTC(y,m-1,d));
  if(date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d) throw Error('Enter a valid calendar date.');
  if(value<SPEC.noticeDate) throw Error('The photo must actually have been taken on or after 04 December 2026.');
  if(value>today) throw Error('The capture date cannot be in the future.');
  return [String(d).padStart(2,'0'),String(m).padStart(2,'0'),String(y)].join('-');
}
export function validateName(value) {
  const name=value.trim().replace(/ +/g,' ');
  if(!name||[...name].length>80||!/^[\p{L}\p{M}\p{N} .,'’\-]+$/u.test(name)||!/\p{L}/u.test(name)) throw Error('Enter your exact application name, up to 80 characters, using letters, accents, spaces, dots, apostrophes, hyphens or digits.');
  return name;
}
export function validateFile(file) {
  if(!file||!['image/jpeg','image/png'].includes(file.type)||file.size<=0||file.size>SPEC.maxInputBytes) throw Error('Select a genuine studio JPG or PNG photo, no larger than 15 MiB.');
}
export function placement(w,h,mode='contain') {
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<130||h<115||w*h>SPEC.maxInputPixels) throw Error('Use a studio source at least 130 × 115 pixels and no more than 20 megapixels.');
  if(!['contain','crop'].includes(mode)) throw Error('Select a supported framing option.');
  const scale=mode==='crop'?Math.max(SPEC.width/w,SPEC.photoHeight/h):Math.min(SPEC.width/w,SPEC.photoHeight/h);
  const width=w*scale,height=h*scale;
  return {x:(SPEC.width-width)/2,y:(SPEC.photoHeight-height)/2,width,height};
}
function setFont(ctx,size) {ctx.font='600 '+size+'px system-ui, sans-serif';}
export function fitName(ctx,name) {
  const maxWidth=SPEC.width-10;
  for(let size=13;size>=10;size--) {
    setFont(ctx,size);
    if(ctx.measureText(name).width<=maxWidth) return {size,lines:[name]};
    const words=name.split(' ');
    let best=null;
    for(let i=1;i<words.length;i++) {
      const lines=[words.slice(0,i).join(' '),words.slice(i).join(' ')];
      const widths=lines.map(line=>ctx.measureText(line).width);
      if(widths.every(w=>w<=maxWidth) && (!best||Math.abs(widths[0]-widths[1])<best.balance)) best={lines,balance:Math.abs(widths[0]-widths[1])};
    }
    if(best) return {size,lines:best.lines};
  }
  throw Error('Your complete name will not fit legibly in this small strip. Do not shorten it without official guidance; ask your photo studio.');
}
export function renderLayout(canvas,image,name,captureDate,mode='contain') {
  const photo=placement(image.width||image.naturalWidth,image.height||image.naturalHeight,mode);
  canvas.width=SPEC.width; canvas.height=SPEC.height;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw Error('Canvas is unavailable in this browser.');
  ctx.fillStyle='#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.save(); ctx.beginPath(); ctx.rect(0,0,SPEC.width,SPEC.photoHeight); ctx.clip();
  ctx.drawImage(image,photo.x,photo.y,photo.width,photo.height); ctx.restore();
  // A separate opaque strip guarantees no text overlaps the photo portion.
  ctx.fillStyle='#fff'; ctx.fillRect(0,SPEC.photoHeight,SPEC.width,SPEC.stripHeight);
  ctx.fillStyle='#111'; ctx.textAlign='center'; ctx.textBaseline='middle';
  const fitted=fitName(ctx,name);setFont(ctx,fitted.size);
  const lineHeight=16;
  const firstY=fitted.lines.length===2?126:134;
  fitted.lines.forEach((line,index)=>ctx.fillText(line,65,firstY+index*lineHeight));
  setFont(ctx,13); ctx.fillText(captureDate,65,159);
  return canvas;
}
function canvasJpeg(canvas,quality) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
    if(!blob||blob.type!=='image/jpeg') reject(Error('This browser cannot create a JPEG image.'));else resolve(blob);
  },'image/jpeg',quality));
}
export async function encodeJpeg(canvas) {
  // No metadata padding, noise, resizing or format tricks to meet the minimum.
  let highest=0;
  for(let step=100;step>=10;step--) {
    const blob=await canvasJpeg(canvas,step/100);
    highest=Math.max(highest,blob.size);
    if(blob.size>=SPEC.minBytes&&blob.size<=SPEC.maxBytes) return {blob,highest};
    // Do not assume strict monotonically decreasing encoder sizes.
  }
  return {blob:null,highest};
}

export function bindPhotoTool(root=document) {
  const $=id=>root.getElementById(id);
  const file=$('photo-file'),name=$('photo-name'),date=$('photo-date'),mode=$('photo-framing'),
    attest=$('photo-attest'),review=$('photo-review'),form=$('photo-form'),button=$('photo-make'),
    preview=$('photo-preview'),status=$('photo-status'),result=$('photo-result'),download=$('photo-download');
  let revision=0,url=null,ready=false;
  date.min=SPEC.noticeDate;date.max=indiaToday();
  function reset(message='Inputs changed. Create a new preview.') {
    revision++; ready=false;review.checked=false; result.hidden=true; preview.removeAttribute('src');
    download.hidden=true;download.removeAttribute('href'); if(url){URL.revokeObjectURL(url);url=null;}
    button.disabled=false;status.textContent=message;
  }
  function enableDownload(){download.hidden=!(ready&&review.checked);if(!download.hidden)download.href=url;else download.removeAttribute('href');}
  [file,name,date].forEach(item=>item.addEventListener(item===file?'change':'input',()=>{attest.checked=false;reset();}));
  [mode,attest].forEach(item=>item.addEventListener('input',()=>reset()));
  review.addEventListener('change',enableDownload);
  root.defaultView?.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);});
  form.addEventListener('submit',async event=>{
    event.preventDefault();reset('Preparing the local photo preview…'); const ticket=revision;button.disabled=true;
    let image;
    try {
      const chosen=file.files[0];validateFile(chosen);
      const actualName=validateName(name.value),actualDate=validateCaptureDate(date.value),framing=mode.value;
      if(!attest.checked)throw Error('Confirm the studio photo, exact name and actual date before creating a preview.');
      image=await createImageBitmap(chosen,{imageOrientation:'from-image'});
      if(ticket!==revision)return;
      const canvas=root.createElement('canvas');renderLayout(canvas,image,actualName,actualDate,framing);
      const output=await encodeJpeg(canvas);
      if(ticket!==revision)return;
      if(!output.blob) {
        status.textContent='No JPEG met the conservative 20–50 KB range. Largest genuine encoded file: '+output.highest.toLocaleString('en-IN')+' bytes. No compliant-size download is available. Ask your photo studio for a suitable file; do not pad or alter the photograph.';
        return;
      }
      url=URL.createObjectURL(output.blob);preview.src=url;ready=true;result.hidden=false;
      status.textContent='JPEG preview ready: 130 × 170 px, '+output.blob.size.toLocaleString('en-IN')+' bytes. Inspect the complete face and every character before enabling download.';
    }catch(error){if(ticket===revision)status.textContent=error instanceof Error?error.message:'Could not process the photo in this browser.';}
    finally{image?.close?.();if(ticket===revision)button.disabled=false;}
  });
}
if(typeof document!=='undefined'&&document.getElementById('photo-form'))bindPhotoTool();
