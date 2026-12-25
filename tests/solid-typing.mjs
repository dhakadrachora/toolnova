import test from 'node:test';
import assert from 'node:assert/strict';
import {removeSolidBackground} from '../assets/solid-background.mjs';
import {typingMetrics,graphemes,passageFor} from '../assets/typing-speed.mjs';
test('boundary connected background preserves isolated matching center',()=>{
 const white=[255,255,255,255],blue=[0,0,255,255];const pixels=new Uint8ClampedArray(Array.from({length:25},(_,i)=>{let x=i%5,y=Math.floor(i/5);return x===0||x===4||y===0||y===4||i===12?white:blue;}).flat());
 assert.equal(removeSolidBackground(pixels,5,5,[255,255,255],0),16);
 assert.equal(pixels[12*4+3],255);assert.equal(pixels[0*4+3],0);assert.equal(pixels[6*4+3],255);
});
test('tolerance and existing transparent pixels',()=>{
 const a=new Uint8ClampedArray([240,241,242,255,10,10,10,255,255,255,255,0]);
 assert.equal(removeSolidBackground(a,3,1,[255,255,255],15),1);assert.equal(a[3],0);assert.equal(a[7],255);assert.equal(a[11],0);
 assert.throws(()=>removeSolidBackground(a,3,1,[255,255,255],101),/Invalid/);
});
test('typing exact and inaccurate metrics use actual elapsed time',()=>{
 assert.deepEqual(typingMetrics('abcdef','abXdef',60000),{typed:6,correct:5,accuracy:5/6*100,grossWpm:1.2,correctWpm:1});
 assert.equal(typingMetrics('abcde','abcde',30000).correctWpm,2);
 assert.equal(typingMetrics('five!','',0).accuracy,0);
 assert.equal(typingMetrics('abc','abcX',1000).accuracy,75);
});
test('Hindi graphemes and Unicode normalization',()=>{
 assert.equal(graphemes('कि','hi').length,1);
 assert.equal(typingMetrics('किताब','किताब',60000,'hi').accuracy,100);
 assert.equal(typingMetrics('café','cafe\u0301',60000).accuracy,100);
 assert.ok(passageFor('hi').includes('पुस्तकालय'));
 assert.ok(passageFor('en').includes('library'));
});
