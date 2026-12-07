import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const source = await readFile(new URL('../assets/extra.mjs', import.meta.url), 'utf8');
function element() {
  return {
    value: '', textContent: '', classList: new Set(['hidden']), attributes: new Map(),
    children: [], hidden: true,
    replaceChildren() { this.children = []; },
    append(e) { this.children.push(e); },
    removeAttribute(p) { delete this[p]; }
  };
}
function fixture(mode, ids = [], imports = {}) {
  const els = Object.fromEntries(['go','download','status','print',...ids].map(id => {
    const e = element();
    e.classList.remove = e.classList.delete;
    return [id,e];
  }));
  const document = {
    getElementById: id => els[id],
    querySelector: () => ({ dataset: { mode } }),
    createElement: () => element(),
  };
  const context = { document, Intl, TextEncoder, TextDecoder, atob, btoa, URL, Blob };
  const js = source.replace(/import\(('\/assets\/vendor\/[^']+')\)/g,'__import($1)');
  vm.runInNewContext(js, {...context, __import:key=>imports[key]});
  return els;
}
for (const [mode,input,expected] of [
  ['upper','Test 42','TEST 42'], ['lower','Test 42','test 42'],
  ['title','the red fox','The Red Fox'], ['spaces','\n  red\t fox ','red fox'],
  ['dedupe','red\nblue\nred','red\nblue'], ['sort','z\nc\na','a\nc\nz'],
  ['reverse','नमस्ते👩‍💻!','!👩‍💻स्तेमन'], ['json','{"a":1}','{\n  "a": 1\n}'],
  ['urlenc','x y&z','x%20y%26z'], ['urldec','x%20y%26z','x y&z'],
  ['b64enc','नमस्ते',Buffer.from('नमस्ते').toString('base64')],
  ['b64dec',Buffer.from('नमस्ते').toString('base64'),'नमस्ते']
]) test(mode, async () => {
  const e = fixture(mode,['input','output']);
  e.input.value = input;
  await e.go.onclick();
  assert.equal(e.status.textContent,'Ready.');
  assert.equal(e.output.value,expected);
});
test('new invalid JSON cannot leave a previous result visible', async () => {
  const e = fixture('json',['input','output']);
  e.input.value = '{"a":1}';
  await e.go.onclick();
  assert.notEqual(e.output.value,'');
  e.input.value = '{';
  await e.go.onclick();
  assert.equal(e.output.value,'');
  assert.equal(e.status.className,'status error');
});
test('new invalid resume hides previous preview and Print', async () => {
  const e = fixture('resume',['name','role','contact','summary','skills','experience','education','resume']);
  e.name.value = 'Synthetic Name';
  await e.go.onclick();
  assert.equal(e.resume.children[0].textContent,'Synthetic Name');
  assert.equal(e.print.classList.has('hidden'),false);
  e.name.value = ' ';
  await e.go.onclick();
  assert.equal(e.resume.children.length,0);
  assert.equal(e.print.classList.has('hidden'),true);
});
