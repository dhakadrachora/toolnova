import assert from 'node:assert/strict';import {test} from 'node:test';
import {MODES,LIMIT,modeSpec,validateScan,placement,readJpegDimensions,readJfifDensity,setJfifDpi,encodeScan} from '../assets/pan-dsc-photo.mjs';
const header=(w=197,h=276,extra=[])=>Uint8Array.from([255,216,...extra,255,192,0,17,8,h>>8,h&255,w>>8,w&255,3,1,17,0,2,17,0,3,17,0,255,218,0,8,1,1,0,0,63,0,255,217]);
const jfif=Uint8Array.from([255,224,0,16,74,70,73,70,0,1,1,1,0,96,0,96,0,0]);
const exif=Uint8Array.from([255,225,0,8,69,120,105,102,0,0]);
test('exact derived dimensions and conservative byte settings',()=>{
 assert.deepEqual(MODES.photo,{width:197,height:276,maxBytes:20000,filename:'PAN-photo.jpg'});
 assert.deepEqual(MODES.signature,{width:354,height:157,maxBytes:10000,filename:'PAN-signature.jpg'});
 assert.throws(()=>modeSpec('other'));
});
test('scan validation and correct non-stretched positions',()=>{
 validateScan({type:'image/png',size:5000});
 for(const f of [null,{type:'image/svg+xml',size:50},{type:'image/jpeg',size:LIMIT.maxFile+1}])assert.throws(()=>validateScan(f));
 assert.throws(()=>placement(196,276,MODES.photo));
 assert.throws(()=>placement(6000,6000,MODES.photo));
 const fit=placement(400,300,MODES.photo,'contain');assert(fit.height<276&&Math.abs(fit.width-197)<1e-9);
 const crop=placement(400,300,MODES.photo,'crop');assert(crop.width>197&&Math.abs(crop.height-276)<1e-9);
});
test('JFIF insertion, update, density readback and EXIF conflict removal',()=>{
 const original=header();
 assert.equal(readJfifDensity(original),null);
 const inserted=setJfifDpi(original);
 assert.equal(inserted.length,original.length+18);
 assert.deepEqual(readJfifDensity(inserted),{unit:1,x:200,y:200});
 assert.deepEqual(readJpegDimensions(inserted),{width:197,height:276,components:3});
 const old=header(197,276,[...jfif,...exif]);
 const updated=setJfifDpi(old);
 assert.equal(updated.length,old.length-exif.length);
 assert.deepEqual(readJfifDensity(updated),{unit:1,x:200,y:200});
 assert.deepEqual(setJfifDpi(updated),updated);
 for(const invalid of [new Uint8Array([1,2,3]),Uint8Array.from([255,216,255,224,0,30,255,217])])assert.throws(()=>setJfifDpi(invalid));
});
test('cap includes density metadata; a too-large genuine encoder result stays blocked',async()=>{
 const encoded=header(354,157);
 const fakeCanvas=n=>({toBlob(cb,type){const bytes=new Uint8Array(n);bytes.set(encoded);cb(new Blob([bytes],{type}));}});
 const fit=await encodeScan(fakeCanvas(9982),MODES.signature);
 assert.equal(fit.blob.size,10000);
 const fail=await encodeScan(fakeCanvas(9983),MODES.signature);
 assert.equal(fail.blob,null);assert.equal(fail.smallest,10001);
 await assert.rejects(()=>encodeScan(fakeCanvas(100),MODES.photo),/dimensions or colour/);
});
