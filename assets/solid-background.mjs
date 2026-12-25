// A deterministic boundary-connected colour key, not a segmentation or AI model.
export function removeSolidBackground(data, width, height, rgb, tolerance) {
  if (!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||width*height>8_000_000||data.length!==width*height*4) throw Error('Unsupported image dimensions.');
  if (!Array.isArray(rgb)||rgb.length!==3||rgb.some(n=>!Number.isInteger(n)||n<0||n>255)||!Number.isInteger(tolerance)||tolerance<0||tolerance>100) throw Error('Invalid colour or tolerance.');
  const pixels=width*height, seen=new Uint8Array(pixels), queue=new Uint32Array(pixels);
  let head=0,tail=0,removed=0;
  function visit(p){
    if(seen[p])return;seen[p]=1;
    const i=p*4;
    if(data[i+3]===0||Math.max(Math.abs(data[i]-rgb[0]),Math.abs(data[i+1]-rgb[1]),Math.abs(data[i+2]-rgb[2]))<=tolerance)queue[tail++]=p;
  }
  for(let x=0;x<width;x++){visit(x);visit((height-1)*width+x);}
  for(let y=0;y<height;y++){visit(y*width);visit(y*width+width-1);}
  while(head<tail){const p=queue[head++], i=p*4; if(data[i+3]!==0){data[i+3]=0;removed++;}
    if(p%width!==0)visit(p-1);if(p%width!==width-1)visit(p+1);
    if(p>=width)visit(p-width);if(p<pixels-width)visit(p+width);
  }
  return removed;
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id), file=$('bg-file'), color=$('bg-color'), tol=$('bg-tolerance'), source=$('bg-source'), result=$('bg-result'), download=$('bg-download'), go=$('bg-run'), status=$('bg-status');
  let version=0,loadGeneration=0,bitmap=null,url;
  function clearResult(){if(url){URL.revokeObjectURL(url);url=null;}download.hidden=true;download.removeAttribute('href');result.hidden=true;}
  function invalidate(){version++;clearResult();go.disabled=!bitmap;status.textContent=bitmap?'Settings changed. Select Remove background to make a new PNG.':'Choose an image.';}
  file.addEventListener('change',async()=>{
    invalidate();const token=++loadGeneration;go.disabled=true;source.hidden=true;if(bitmap){bitmap.close();bitmap=null;}
    const f=file.files[0];if(!f)return;
    if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>20*1024*1024){status.textContent='Choose a JPG, PNG or WebP up to 20 MiB.';return;}
    let decoded;
    try{
      decoded=await createImageBitmap(f);
      if(loadGeneration!==token){decoded.close();return;}
      if(decoded.width>4096||decoded.height>4096||decoded.width*decoded.height>8_000_000)throw Error('Use an image up to 4096 px per side and 8 megapixels.');
      bitmap=decoded;decoded=null;
      source.width=bitmap.width;source.height=bitmap.height;source.getContext('2d',{willReadFrequently:true}).drawImage(bitmap,0,0);
      source.hidden=false;go.disabled=false;status.textContent='Pick a background colour or use the colour control, then process.';
    }catch(e){if(decoded)decoded.close();if(loadGeneration===token)status.textContent=e.message||'Could not read this image.';}
  });
  source.addEventListener('click',e=>{
    if(!bitmap)return;const r=source.getBoundingClientRect();
    const x=Math.min(source.width-1,Math.max(0,Math.floor((e.clientX-r.left)*source.width/r.width))),y=Math.min(source.height-1,Math.max(0,Math.floor((e.clientY-r.top)*source.height/r.height)));
    const d=source.getContext('2d').getImageData(x,y,1,1).data;
    color.value='#'+[...d.slice(0,3)].map(n=>n.toString(16).padStart(2,'0')).join('');invalidate();
  });
  color.addEventListener('input',invalidate);tol.addEventListener('input',()=>{$('bg-tolerance-value').textContent=tol.value;invalidate();});
  go.addEventListener('click',async()=>{
    if(!bitmap)return;clearResult();const token=++version;go.disabled=true;status.textContent='Processing locally…';
    try{
      const rgb=color.value.slice(1).match(/../g).map(s=>parseInt(s,16));result.width=source.width;result.height=source.height;
      const ctx=result.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);const image=ctx.getImageData(0,0,result.width,result.height);
      const count=removeSolidBackground(image.data,result.width,result.height,rgb,Number(tol.value));ctx.putImageData(image,0,0);
      const b=await new Promise((resolve,reject)=>result.toBlob(blob=>blob?resolve(blob):reject(Error('PNG encoding failed.')),'image/png'));
      if(token!==version)return;url=URL.createObjectURL(b);download.href=url;download.hidden=false;result.hidden=false;
      status.textContent=count.toLocaleString()+' pixels made transparent · '+result.width+' × '+result.height+' px · '+b.size.toLocaleString()+' bytes. '+(count===0?'No matching edge-connected background was found.':'Inspect the edges before downloading.');
    }catch(e){if(token===version)status.textContent=e.message||'Processing failed.';}finally{if(token===version)go.disabled=!bitmap;}
  });
  window.addEventListener('pagehide',()=>{if(url)URL.revokeObjectURL(url);if(bitmap)bitmap.close();});
}
