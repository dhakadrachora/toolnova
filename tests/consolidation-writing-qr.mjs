import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import QRCode from 'qrcode';
import pngjs from 'pngjs';
import {createUpiUri,setupUpi} from '../assets/upi-qr.mjs';
import {captionTemplates,hinglishHints,plainRewrite,splitSentences,extractSummary,makeWriterResult,setupWriter} from '../assets/writer-helper.mjs';

const dummy={id:'demo-only@invalid',name:'Synthetic & Name',amount:'00125.5',note:'test & review'};
test('structured UPI payload percent-encodes exact entered components; never includes an execution link',()=>{
  const uri=createUpiUri(dummy),u=new URL(uri);
  assert.equal(uri,'upi://pay?pa=demo-only%40invalid&pn=Synthetic%20%26%20Name&am=125.50&cu=INR&tn=test%20%26%20review');
  assert.equal(u.protocol,'upi:');assert.equal(u.hostname,'pay');
  assert.deepEqual(Object.fromEntries(u.searchParams),{pa:dummy.id,pn:dummy.name,am:'125.50',cu:'INR',tn:dummy.note});
  assert.equal(new URL(createUpiUri({...dummy,amount:'',note:''})).searchParams.has('am'),false);
});
test('UPI rejects malformed addresses, empty labels, unsafe characters and invalid amount values',()=>{
  for(const id of ['a@b@c','ab @bank','https://test','a@','a&pa=b@bank','a\u200eb@provider'])assert.throws(()=>createUpiUri({...dummy,id}));
  for(const amount of ['0','0.00','-1','1.001','1e3','1000000000','1,25'])assert.throws(()=>createUpiUri({...dummy,amount}));
  assert.throws(()=>createUpiUri({...dummy,name:' '}));assert.throws(()=>createUpiUri({...dummy,note:'a\nb'}));
});
test('actual bundled QR dependency renders a PNG matching the synthetic UPI payload matrix',async()=>{
  const uri=createUpiUri(dummy);
  const opts={width:512,margin:4,errorCorrectionLevel:'M',color:{dark:'#000000ff',light:'#ffffffff'}};
  const png=await QRCode.toBuffer(uri,opts);
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const image=pngjs.PNG.sync.read(png),matrix=QRCode.create(uri,{errorCorrectionLevel:'M'}).modules;
  assert.equal(image.width,image.height);assert.ok(image.width>=500&&image.width<=512);
  const scale=image.width/(matrix.size+8);
  for(let row=0;row<matrix.size;row++)for(let col=0;col<matrix.size;col++){
    const x=Math.floor((col+4.5)*scale),y=Math.floor((row+4.5)*scale);
    assert.equal(image.data[(y*image.width+x)*4]<128,Boolean(matrix.get(row,col)));
  }
  assert.equal(image.data[0],255);
});
function fixture(){
  const nodes=new Map(),doc={getElementById(id){
    if(!nodes.has(id))nodes.set(id,{value:'',hidden:false,disabled:false,handlers:{},textContent:'',className:'',addEventListener(type,fn){this.handlers[type]=fn},removeAttribute(a){delete this[a]},focus(){},select(){}});
    return nodes.get(id);
  }};
  return {doc,el:id=>doc.getElementById(id)};
}
test('UPI UI clears stale download on edits, rejects invalid input and ignores stale async result',async()=>{
  const {doc,el}=fixture(),revoked=[],generated=[];
  let resolveRender,hold=false;
  setupUpi(doc,{render:async(canvas,uri)=>{generated.push(uri);canvas.bytes=await QRCode.toBuffer(uri);if(hold)await new Promise(resolve=>resolveRender=resolve)},
    encodeCanvas:async canvas=>new Blob([canvas.bytes],{type:'image/png'}),createURL:blob=>{assert.equal(blob.type,'image/png');return 'blob:synthetic'},revokeURL:url=>revoked.push(url)});
  for(const [key,value] of Object.entries(dummy))el('upi-'+key).value=value;
  const submit=()=>el('upi-form').handlers.submit({preventDefault(){}});
  await submit();assert.equal(el('upi-result').hidden,false);assert.equal(el('upi-download').href,'blob:synthetic');assert.equal(el('upi-uri').value,generated[0]);
  el('upi-id').value='invalid';el('upi-id').handlers.input();assert.equal(el('upi-result').hidden,true);assert.equal(el('upi-uri').value,'');assert.equal(el('upi-download').href,undefined);assert.deepEqual(revoked,['blob:synthetic']);
  await submit();assert.equal(el('upi-status').className,'status error');
  el('upi-id').value=dummy.id;hold=true;const pending=submit();
  // Test-only change while controls are disabled.
  while(!resolveRender)await new Promise(r=>setTimeout(r,1));el('upi-note').handlers.input();resolveRender();await pending;assert.equal(el('upi-result').hidden,true);assert.equal(el('upi-download').href,undefined);
});
test('caption templates and dictionary hints are deterministic, bounded and honestly limited',()=>{
  assert.equal(captionTemplates('Kota sunset','friendly').length,3);
  assert.ok(captionTemplates('Kota sunset','professional').every(t=>t.includes('Kota sunset')));
  assert.throws(()=>captionTemplates('x'.repeat(201)));
  assert.deepEqual(hinglishHints('aaj ghar gaya kal'),['aaj → today','ghar → home','gaya → went','kal → yesterday or tomorrow (check context)']);
  assert.deepEqual(hinglishHints('xyzzy'),[]);
});
test('phrase rewrite matches the eight local rules without changing unrelated words',()=>{
  assert.deepEqual(plainRewrite('In order to submit, utilize the checklist prior to uploading.'),{text:'To submit, use the checklist before uploading.',changes:3});
  assert.deepEqual(plainRewrite('No change.\n\nKeep café notes.'),{text:'No change.\n\nKeep café notes.',changes:0});
});
test('extractive summaries preserve whole source sentences and original order, including Dr. initials',()=>{
  const source='Dr. Rao reviewed data. Solar energy data improved. The team reviewed solar data. A final observation followed.';
  const parts=splitSentences(source);
  assert.equal(parts[0],'Dr. Rao reviewed data.');assert.equal(parts.length,4);
  const result=extractSummary(source,2),selected=result.text.split('\n\n');
  assert.equal(result.selected,2);assert.ok(selected.every(s=>parts.includes(s)));assert.ok(parts.indexOf(selected[0])<parts.indexOf(selected[1]));
  assert.equal(extractSummary('Only one sentence.',6).selected,1);
});
test('writer UI changes modes and clears stale outputs with no fake results on blank input',()=>{
  const {doc,el}=fixture();el('writer-mode').value='caption';el('writer-tone').value='friendly';el('writer-count').value='2';
  setupWriter(doc,{});const submit=()=>el('writer-form').handlers.submit({preventDefault(){}});
  el('writer-input').value='Kota sunset';submit();assert.equal(el('writer-result').hidden,false);assert.match(el('writer-output').value,/Kota sunset/);
  el('writer-mode').value='rewrite';el('writer-mode').handlers.change();assert.equal(el('writer-result').hidden,true);assert.equal(el('writer-output').value,'');assert.equal(el('writer-tone-field').hidden,true);
  el('writer-input').value='';submit();assert.equal(el('writer-status').className,'status error');
  el('writer-input').value='Utilize local rules.';submit();assert.equal(el('writer-output').value,'Use local rules.');
  assert.match(makeWriterResult({mode:'hinglish',input:'xyzzy'}).status,/No listed words/);
});
test('new tool pages have unique guides, no external executable assets and no payment action',async()=>{
  for(const route of ['upi-qr-generator','writer-helper']){
    const html=await readFile(new URL('../'+route+'/index.html',import.meta.url),'utf8');
    assert.equal((html.match(/<h1\b/g)||[]).length,1);
    assert.doesNotMatch(html,/<script[^>]+src=["']https?:/i);
    assert.doesNotMatch(html,/<form[^>]+action=/i);
    const guide=html.match(/<section class="panel application-guide">([\s\S]*?)<\/section>/)[1].replace(/<[^>]*>/g,' ');
    const n=guide.trim().split(/\s+/).length;assert.ok(n>=300&&n<=500,route+': '+n);
  }
  const upi=await readFile(new URL('../assets/upi-qr.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(upi,/PaymentRequest|window\.location|navigator\.share|fetch\(/);
});
