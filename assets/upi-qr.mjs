const LIMITS={id:120,name:80,note:100,amount:12};
const controlChars=/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

// A UPI URI builder, not a payment service or a VPA lookup.
export function createUpiUri({id='',name='',amount='',note=''}={}) {
  for (const [key,value] of Object.entries({id,name,amount,note})) {
    if(typeof value!=='string'||value.length>LIMITS[key]||controlChars.test(value))
      throw Error('Use plain text within the field limits; control characters are not allowed.');
  }
  id=id.trim();name=name.trim();amount=amount.trim();note=note.trim();
  // A deliberately conservative address-shape check; it cannot identify a live recipient.
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}@[A-Za-z0-9][A-Za-z0-9.-]{0,39}$/.test(id))
    throw Error('Enter your intended recipient’s UPI ID in the form name@provider.');
  if(!name)throw Error('Enter a recipient label. The payment app must independently verify the bank name.');
  if(amount){
    if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(amount))throw Error('Enter a positive rupee amount with up to two decimal places, or leave it blank.');
    const [whole,fraction='']=amount.split('.');
    const rupees=whole.replace(/^0+(?=\d)/,'');
    const paise=fraction.padEnd(2,'0');
    if(rupees==='0'&&paise==='00')throw Error('An amount must be greater than zero, or leave it blank.');
    amount=rupees+'.'+paise;
  }
  const fields=[['pa',id],['pn',name]];
  if(amount)fields.push(['am',amount]);
  fields.push(['cu','INR']);
  if(note)fields.push(['tn',note]);
  return 'upi://pay?'+fields.map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}

export function setupUpi(doc,{render,createURL=blob=>URL.createObjectURL(blob),revokeURL=url=>URL.revokeObjectURL(url),encodeCanvas=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not encode the PNG.')),'image/png'))}={}){
  const el=id=>doc.getElementById(id);
  const inputs=['upi-id','upi-name','upi-amount','upi-note'].map(el);
  const form=el('upi-form'),go=el('upi-generate'),clear=el('upi-clear'),status=el('upi-status');
  const result=el('upi-result'),uriField=el('upi-uri'),download=el('upi-download'),canvas=el('upi-canvas');
  let currentURL=null,revision=0,busy=false;
  function invalidate(message=''){
    revision++;
    if(currentURL){revokeURL(currentURL);currentURL=null}
    download.removeAttribute('href');
    uriField.value='';
    result.hidden=true;
    status.textContent=message;
    status.className='status';
  }
  for(const input of inputs)input.addEventListener('input',()=>invalidate('Details changed. Create a new QR code.'));
  clear.addEventListener('click',()=>{if(busy)return;for(const input of inputs)input.value='';invalidate('Cleared.');inputs[0].focus()});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy)return;
    invalidate();
    const token=revision;
    busy=true;go.disabled=clear.disabled=true;inputs.forEach(i=>i.disabled=true);
    try{
      const uri=createUpiUri(Object.fromEntries(['id','name','amount','note'].map((k,i)=>[k,inputs[i].value])));
      await render(canvas,uri);
      const blob=await encodeCanvas(canvas);
      if(token!==revision)return;
      currentURL=createURL(blob);
      uriField.value=uri;
      download.href=currentURL;
      result.hidden=false;
      status.className='status ok';
      status.textContent='QR image ready. No payment made. Verify the recipient in a trusted UPI app before paying.';
    }catch(error){
      if(token===revision){status.textContent=error.message||'Could not create QR code.';status.className='status error'}
    }finally{
      busy=false;go.disabled=clear.disabled=false;inputs.forEach(i=>i.disabled=false);
    }
  });
  return {dispose:()=>invalidate()};
}

if(typeof document!=='undefined'){
  const controller=setupUpi(document,{render:async(canvas,uri)=>{
    const {default:QRCode}=await import('/assets/vendor/qr.mjs');
    await QRCode.toCanvas(canvas,uri,{width:512,margin:4,errorCorrectionLevel:'M',color:{dark:'#000000ff',light:'#ffffffff'}});
  }});
  window.addEventListener('pagehide',controller.dispose);
}
