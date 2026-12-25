import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SPEC,indiaToday,validateCaptureDate,validateName,validateFile,placement,fitName,encodeJpeg} from '../assets/tnpsc-photo.mjs';

test('TNPSC date fixed notice date and exact IST calendar, no impossible or future dates',()=>{
  assert.equal(indiaToday(new Date('2026-12-24T20:00:00Z')),'2026-12-25');
  assert.equal(validateCaptureDate('2026-12-04','2026-12-25'),'04-12-2026');
  for(const date of ['', '2026-12-03','2026-12-26','2026-12-32','2026-13-01','2027-02-29','2026-2-4'])
    assert.throws(()=>validateCaptureDate(date,'2026-12-25'));
});
test('name retained, no markup/control injection, no overlong text',()=>{
  assert.equal(validateName(' Test  Candidate A. '),'Test Candidate A.');
  assert.equal(validateName('அருண் குமார்'),'அருண் குமார்');
  for(const name of ['', '<script>', 'Only\nNewline','Hidden\u202eText','123456','a'.repeat(81)])
    assert.throws(()=>validateName(name));
});
test('input constraints and aspect-preserving contain/crop',()=>{
  validateFile({type:'image/jpeg',size:100});
  assert.throws(()=>validateFile({type:'image/svg+xml',size:100}));
  assert.throws(()=>validateFile({type:'image/png',size:SPEC.maxInputBytes+1}));
  assert.throws(()=>placement(129,200));
  assert.throws(()=>placement(6000,6000));
  assert.deepEqual(placement(260,230),{x:0,y:0,width:130,height:115});
  const whole=placement(260,400,'contain'),crop=placement(260,400,'crop');
  assert(Math.abs(whole.height-115)<1e-8);assert(whole.width<130&&whole.x>0);
  assert.equal(crop.width,130);assert(crop.height>115&&crop.y<0);
});
test('complete name can wrap but never truncate or scale below 10 px',()=>{
  const ctx={font:'',measureText(text){return {width:text.length*Number(this.font.match(/(\d+)px/)[1])*.6}}};
  assert.deepEqual(fitName(ctx,'Name'),{size:13,lines:['Name']});
  const name='First Candidate Longname',fitted=fitName(ctx,name);
  assert.equal(fitted.lines.join(' '),name);assert(fitted.lines.length<=2);assert(fitted.size>=10);
  assert.throws(()=>fitName(ctx,'a'.repeat(80)));
});
test('JPEG encoding accepts genuine bytes or fails without padding',async()=>{
  const fakeCanvas=calc=>({toBlob(callback,type,q){callback(new Blob([new Uint8Array(calc(q))],{type}));}});
  const pass=await encodeJpeg(fakeCanvas(()=>21000));assert.equal(pass.blob.size,21000);
  const low=await encodeJpeg(fakeCanvas(()=>19999));assert.equal(low.blob,null);assert.equal(low.highest,19999);
  const high=await encodeJpeg(fakeCanvas(q=>q>.8?55000:45000));assert.equal(high.blob.size,45000);
  const invalid=await encodeJpeg(fakeCanvas(()=>52000));assert.equal(invalid.blob,null);
});
