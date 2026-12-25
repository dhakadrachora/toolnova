import test from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument} from 'pdf-lib';
import {parsePdfSizeRange, scannedPdfAttempts, IMAGE_PDF_ATTEMPTS, fitPdfByteRange, withinPdfRange} from '../assets/pdf-target-size.mjs';
const b=n=>new Blob([new Uint8Array(n)],{type:'application/pdf'});
test('decimal range exact, blank optional and invalid entries rejected',()=>{
  assert.deepEqual(parsePdfSizeRange('100','300'),{minBytes:100000,maxBytes:300000});
  assert.deepEqual(parsePdfSizeRange('',''),{minBytes:0,maxBytes:null});
  assert.deepEqual(parsePdfSizeRange('','200'),{minBytes:0,maxBytes:200000});
  for(const [min,max] of [['101','100'],['100',''],['0','100'],['','NaN'],['','10001'],['','1.5'],['','1e2']])assert.throws(()=>parsePdfSizeRange(min,max));
});
test('exact byte bounds, inclusive, never returns above/below requested range',async()=>{
  assert.equal(withinPdfRange(b(100000),parsePdfSizeRange('100','300')),true);
  assert.equal(withinPdfRange(b(300000),parsePdfSizeRange('100','300')),true);
  assert.equal(withinPdfRange(b(99999),parsePdfSizeRange('100','300')),false);
  const sizes=[340000,210000];let n=0;
  const r=await fitPdfByteRange(async()=>b(sizes[n++]),parsePdfSizeRange('100','300'),{attempts:IMAGE_PDF_ATTEMPTS});
  assert.equal(r.blob.size,210000);assert.equal(n,2);
});
test('preserve an already valid PDF unchanged and do not call rasterizer',async()=>{
  const doc=await PDFDocument.create();doc.addPage([420,595]).drawText('Synthetic test document only');
  const pdf=new Blob([await doc.save()],{type:'application/pdf'});
  const result=await fitPdfByteRange(async()=>{throw Error('unexpected rasterization');},parsePdfSizeRange('','200'),{attempts:scannedPdfAttempts(.85),original:pdf});
  assert.equal(result.unchanged,true);assert.equal(result.blob,pdf);
  assert.equal((await PDFDocument.load(await result.blob.arrayBuffer())).getPageCount(),1);
});
test('below minimum, impossible max, in-between range and cancellation fail honestly',async()=>{
  const opts={attempts:IMAGE_PDF_ATTEMPTS};
  await assert.rejects(fitPdfByteRange(async()=>b(99000),parsePdfSizeRange('100','300'),opts),/below/);
  await assert.rejects(fitPdfByteRange(async()=>b(300001),parsePdfSizeRange('100','300'),opts),/Could not meet/);
  let calls=0;await assert.rejects(fitPdfByteRange(async()=>b(calls++===0?310000:99000),parsePdfSizeRange('100','300'),opts),/No generated PDF met both/);
  await assert.rejects(fitPdfByteRange(async()=>b(200000),parsePdfSizeRange('100','300'),{...opts,check:()=>{throw Error('cancelled')}}),/cancelled/);
});
test('quality and resolution attempts are bounded',()=>{
  assert.ok(IMAGE_PDF_ATTEMPTS.every(a=>a.resolution>=1000&&a.resolution<=2400&&a.quality>=.42));
  for(const scale of [.85,1.2,1.6]){const a=scannedPdfAttempts(scale);assert.ok(a.length<=6);assert.ok(a.every(x=>x.resolution>=.85&&x.resolution<=scale&&x.quality>=.42));}
});
