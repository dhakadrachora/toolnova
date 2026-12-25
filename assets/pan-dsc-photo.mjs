// Local rendering of a genuine scan for Protean's DSC-based new PAN route.
// Physical dimensions are from section (k); integer pixel dimensions are derived at 200 DPI.
export const DPI=200;
export const LIMIT=Object.freeze({maxFile:15*1024*1024,maxPixels:20_000_000});
const toPx=cm=>Math.round(cm/2.54*DPI);
export const MODES=Object.freeze({
 photo:Object.freeze({width:toPx(2.5),height:toPx(3.5),maxBytes:20000,filename:'PAN-photo.jpg'}),
 signature:Object.freeze({width:toPx(4.5),height:toPx(2),maxBytes:10000,filename:'PAN-signature.jpg'})
});
export function modeSpec(mode){if(!Object.hasOwn(MODES,mode))throw Error('Choose photo or signature.');return MODES[mode];}
export function validateScan(file){if(!file||!['image/jpeg','image/png'].includes(file.type)||!file.size||file.size>LIMIT.maxFile)throw Error('Choose a genuine scanned JPG or PNG up to 15 MiB.');}
export function placement(w,h,target,frame='contain'){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<target.width||h<target.height||w*h>LIMIT.maxPixels)throw Error('Use a genuine scan at least as large as the target in both dimensions, and no more than 20 megapixels. Upscaling does not recover missing detail.');
 if(!['contain','crop'].includes(frame))throw Error('Choose a framing option.');
 const scale=frame==='crop'?Math.max(target.width/w,target.height/h):Math.min(target.width/w,target.height/h);
 const width=w*scale,height=h*scale;return {x:(target.width-width)/2,y:(target.height-height)/2,width,height};
}
export function renderScan(canvas,image,target,frame){
 const pos=placement(image.width||image.naturalWidth,image.height||image.naturalHeight,target,frame);
 canvas.width=target.width;canvas.height=target.height;
 const ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas is unavailable in this browser.');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,target.width,target.height);ctx.drawImage(image,pos.x,pos.y,pos.width,pos.height);
 return canvas;
}
const starts=(bytes,offset,signature)=>signature.every((n,i)=>bytes[offset+i]===n);
const JFIF=[74,70,73,70,0],EXIF=[69,120,105,102,0,0];
/** Walk only header segments, never interpret compressed scan data. */
function headers(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<4||bytes[0]!==255||bytes[1]!==216)throw Error('Invalid JPEG output.');
 let p=2;const list=[];
 while(p<bytes.length){
  const start=p;
  if(bytes[p++]!==255)throw Error('Malformed JPEG header.');
  while(bytes[p]===255)p++;
  const marker=bytes[p++];
  if(marker===218||marker===217)return list;
  if(!marker||marker===216||marker===1||(marker>=208&&marker<=215))throw Error('Unexpected JPEG header marker.');
  if(p+1>=bytes.length)throw Error('Truncated JPEG header.');
  const len=(bytes[p]<<8)|bytes[p+1],data=p+2,end=p+len;
  if(len<2||end>bytes.length)throw Error('Invalid JPEG segment.');
  list.push({marker,start,end,data,len});p=end;
 }
 throw Error('Incomplete JPEG header.');
}
export function readJfifDensity(bytes){
 const parts=headers(bytes).filter(s=>s.marker===224&&s.len>=16&&starts(bytes,s.data,JFIF));
 if(parts.length!==1)return null;
 const p=parts[0].data;
 return {unit:bytes[p+7],x:(bytes[p+8]<<8)|bytes[p+9],y:(bytes[p+10]<<8)|bytes[p+11]};
}
export function readJpegDimensions(bytes){
 const part=headers(bytes).find(s=>[192,193,194,195,197,198,199,201,202,203,205,206,207].includes(s.marker));
 if(!part||part.len<8)throw Error('JPEG dimensions are unavailable.');
 const p=part.data;return {height:(bytes[p+1]<<8)|bytes[p+2],width:(bytes[p+3]<<8)|bytes[p+4],components:bytes[p+5]};
}
/** Set the actual JFIF physical resolution; not an assertion of original scanning DPI. */
export function setJfifDpi(bytes,dpi=DPI){
 if(!Number.isInteger(dpi)||dpi<1||dpi>65535)throw Error('Invalid JPEG density.');
 const parts=headers(bytes),existing=parts.filter(s=>s.marker===224&&starts(bytes,s.data,JFIF));
 if(existing.some(s=>s.len<16))throw Error('Malformed existing JFIF segment.');
 // Canvas exports newly encoded JPEG; remove any EXIF segments to avoid conflicting density tags.
 const discard=parts.filter(s=>(s.marker===224&&starts(bytes,s.data,JFIF))||(s.marker===225&&starts(bytes,s.data,EXIF)));
 const app0=Uint8Array.from([255,224,0,16,74,70,73,70,0,1,1,1,dpi>>8,dpi&255,dpi>>8,dpi&255,0,0]);
 const kept=bytes.length-discard.reduce((n,s)=>n+s.end-s.start,0),result=new Uint8Array(kept+app0.length);
 result.set(bytes.subarray(0,2),0);result.set(app0,2);
 let from=2,to=2+app0.length;
 for(const s of discard){const chunk=bytes.subarray(from,s.start);result.set(chunk,to);to+=chunk.length;from=s.end;}
 result.set(bytes.subarray(from),to);
 const parsed=readJfifDensity(result);
 if(!parsed||parsed.unit!==1||parsed.x!==dpi||parsed.y!==dpi)throw Error('Could not verify JPEG density.');
 return result;
}
function canvasJpeg(canvas,quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type==='image/jpeg'?resolve(blob):reject(Error('This browser cannot encode JPEG.')),'image/jpeg',quality));}
export async function encodeScan(canvas,target){
 let smallest=Infinity;
 // Hold actual pixels constant; never invent missing detail or alter strokes to reach the cap.
 for(let quality=100;quality>=15;quality--){
  const raw=await canvasJpeg(canvas,quality/100);
  const bytes=setJfifDpi(new Uint8Array(await raw.arrayBuffer()));
  const dims=readJpegDimensions(bytes);
  if(dims.width!==target.width||dims.height!==target.height||dims.components!==3)throw Error('JPEG dimensions or colour components could not be verified.');
  smallest=Math.min(smallest,bytes.length);
  if(bytes.length<=target.maxBytes)return {blob:new Blob([bytes],{type:'image/jpeg'}),smallest,density:readJfifDensity(bytes)};
 }
 return {blob:null,smallest};
}
export function bindPan(root=document){
 const $=id=>root.getElementById(id),kind=$('pan-kind'),file=$('pan-file'),frame=$('pan-frame'),attest=$('pan-attest'),go=$('pan-go'),
 status=$('pan-status'),summary=$('pan-summary'),result=$('pan-result'),preview=$('pan-preview'),review=$('pan-review'),download=$('pan-download'),form=$('pan-form');
 let generation=0,url=null,ready=false;
 const showTarget=()=>{const spec=modeSpec(kind.value);summary.textContent=spec.width+' × '+spec.height+' px (derived), 200 DPI JFIF, JPEG ≤ '+spec.maxBytes.toLocaleString('en-IN')+' bytes.';};
 function clear(message='Settings changed. Prepare a new preview.'){
  generation++;ready=false;go.disabled=false;result.hidden=true;review.checked=false;download.hidden=true;download.removeAttribute('href');preview.removeAttribute('src');
  if(url){URL.revokeObjectURL(url);url=null;}status.textContent=message;
 }
 function downloadState(){download.hidden=!(ready&&review.checked);if(!download.hidden)download.href=url;else download.removeAttribute('href');}
 showTarget();kind.addEventListener('input',()=>{file.value='';attest.checked=false;showTarget();clear('Select the corresponding genuine scan for this mode.');});
 file.addEventListener('change',()=>{attest.checked=false;clear();});[frame,attest].forEach(e=>e.addEventListener('input',()=>clear()));
 review.addEventListener('change',downloadState);
 root.defaultView?.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);});
 form.addEventListener('submit',async e=>{
  e.preventDefault();clear('Preparing locally…');const ticket=generation;go.disabled=true;
  let img;
  try{
   const input=file.files[0],target=modeSpec(kind.value),framing=frame.value;
   validateScan(input);
   if(!attest.checked)throw Error('Confirm you are using a genuine colour scan of your own photo or handwritten signature, scanned as instructed.');
   img=await createImageBitmap(input,{imageOrientation:'from-image'});
   if(ticket!==generation)return;
   const canvas=root.createElement('canvas');renderScan(canvas,img,target,framing);
   const output=await encodeScan(canvas,target);
   if(ticket!==generation)return;
   if(!output.blob){status.textContent='Could not reach the byte cap without further quality reduction. Smallest JPEG from the attempted settings: '+output.smallest.toLocaleString('en-IN')+' bytes. No download available. Return to the original scan or ask your scanner operator for a clearer compatible image.';return;}
   url=URL.createObjectURL(output.blob);preview.src=url;download.download=target.filename;ready=true;result.hidden=false;
   status.textContent='JPEG ready: '+target.width+' × '+target.height+' px, '+output.blob.size.toLocaleString('en-IN')+' bytes; verified JFIF 200 × 200 DPI metadata. Inspect the genuine image before enabling download.';
  }catch(err){if(ticket===generation)status.textContent=err instanceof Error?err.message:'Unable to process this scan.';}
  finally{img?.close?.();if(ticket===generation)go.disabled=false;}
 });
}
if(typeof document!=='undefined'&&document.getElementById('pan-form'))bindPan();
