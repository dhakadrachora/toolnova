// Use decimal KB for application-upload limits. No synthetic padding.
export function parsePdfSizeRange(minRaw='', maxRaw='') {
  const parse=(value,label)=>{
    const raw=String(value??'').trim();
    if(raw==='')return null;
    if(!/^\d+$/.test(raw))throw Error(label+' must be a whole KB number from 1 to 10000.');
    const kb=Number(raw);
    if(!Number.isSafeInteger(kb)||kb<1||kb>10000)throw Error(label+' must be a whole KB number from 1 to 10000.');
    return kb*1000;
  };
  const min=parse(minRaw,'Minimum'),max=parse(maxRaw,'Maximum');
  if(min!==null&&max===null)throw Error('Set a maximum PDF size as well as the minimum.');
  if(min!==null&&min>max)throw Error('Minimum cannot exceed maximum.');
  return {minBytes:min??0,maxBytes:max};
}

export const IMAGE_PDF_ATTEMPTS=Object.freeze([
  [2400,.90],[2400,.70],[2400,.50],[1800,.68],[1400,.58],[1000,.48]
].map(([resolution,quality])=>Object.freeze({resolution,quality})));

export function scannedPdfAttempts(startScale){
  const scale=Number(startScale);
  if(!Number.isFinite(scale)||scale<.85||scale>1.6)throw Error('Choose a valid PDF resolution.');
  // Do not lower the requested scale below the existing Small preset (.85).
  // Actual PDF canvas sampling also respects the existing 4,000 px side cap.
  const candidates=[[scale,.90],[scale,.72],[scale,.52],
    [Math.max(.85,scale*.8),.65],[.85,.52],[.85,.42]];
  return candidates.filter(([r,q],i)=>candidates.findIndex(([a,b])=>a===r&&b===q)===i)
    .map(([resolution,quality])=>({resolution,quality}));
}

export function withinPdfRange(blob,{minBytes=0,maxBytes=null}){
  return Number.isSafeInteger(blob?.size)&&blob.size>0&&blob.size>=minBytes&&(maxBytes===null||blob.size<=maxBytes);
}

export function pdfByteLabel(bytes){return (bytes/1000).toFixed(1)+' KB ('+bytes.toLocaleString('en-IN')+' bytes)';}

export async function fitPdfByteRange(makePdf,range,{attempts,original=null,check=()=>{},onAttempt=()=>{}}){
  if(!Array.isArray(attempts)||!attempts.length||attempts.length>8)throw Error('Invalid PDF compression plan.');
  if(range.minBytes<0||!Number.isSafeInteger(range.minBytes)||(
    range.maxBytes!==null&&(!Number.isSafeInteger(range.maxBytes)||range.maxBytes<1||range.maxBytes<range.minBytes)
  ))throw Error('Invalid PDF size range.');
  check();
  if(original&&withinPdfRange(original,range))return {blob:original,unchanged:true};
  let smallestOver=null,largestUnder=null;
  for(const options of attempts){
    check();
    const candidate=await makePdf(options);
    check();
    if(!(candidate instanceof Blob)||candidate.type!=='application/pdf'||candidate.size<1)throw Error('The PDF could not be generated.');
    onAttempt(candidate.size);
    if(withinPdfRange(candidate,range))return {blob:candidate,unchanged:false,...options};
    if(candidate.size<range.minBytes)largestUnder=Math.max(largestUnder??0,candidate.size);
    else if(range.maxBytes!==null&&candidate.size>range.maxBytes)smallestOver=Math.min(smallestOver??Infinity,candidate.size);
  }
  if(largestUnder!==null&&smallestOver!==null){
    throw Error('No generated PDF met both limits. Try a clearer original or adjust the permitted range; no file was padded or downloaded.');
  }
  if(largestUnder!==null)throw Error('The largest attempted PDF was '+pdfByteLabel(largestUnder)+', below the '+pdfByteLabel(range.minBytes)+' minimum. Use a higher-resolution original; do not submit an undersized file.');
  throw Error('Could not meet the maximum without exceeding the tool’s compression limits. Smallest attempted PDF: '+pdfByteLabel(smallestOver??0)+'. Try a higher allowed limit or fewer pages, only if the destination allows it.');
}
