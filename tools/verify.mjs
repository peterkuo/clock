import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  assert.doesNotMatch(html, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

const { clockTime, styles, wideFace, segments, tubeLayout, wireDigits, flipReading, canTurn } = createRequire(import.meta.url)('../faces.js');

test('midnight, noon and 24-hour rollover use the local device time', () => {
  function readAt(h,m,s,fullDay=false) {
    const {hours,minutes,seconds,period} = clockTime(new Date(2026,11,31,h,m,s),fullDay);
    return [hours,minutes,seconds,period];
  }
  assert.deepEqual(readAt(0,0,0),['12','00','00','AM']);
  assert.deepEqual(readAt(12,1,2),['12','01','02','PM']);
  assert.deepEqual(readAt(23,59,59),['11','59','59','PM']);
  assert.deepEqual(readAt(23,59,60,true),['00','00','00','']);
  for (let h=0;h<24;h++) assert.equal(Number(readAt(h,0,0,true)[0]),h);
});

test('hands move by the correct fractions even after a large time jump', () => {
  const at = (h,m,s) => clockTime(new Date(2026,0,1,h,m,s),true).angles;
  assert.deepEqual(at(12,0,0),[0,0,0]);
  assert.deepEqual(at(3,30,0),[3.5/12,.5,0]);
  assert.deepEqual(at(18,0,30),[(6+1/120)/12,.5/60,.5]);
  assert.deepEqual(at(23,59,60),[0,0,0]);
});

test('all eight faces have distinct names and translated actions', () => {
  assert.deepEqual(styles.filter(wideFace),['led','nixie','flip','lcd']);
  assert.equal(styles.length,8);
  for (const t of Object.values(messages)) {
    assert.equal(new Set(styles.map(key=>t[key])).size,styles.length);
    for (const key of [...styles,'faces','night','expand','exit','help','settings','close']) assert.ok(t[key].trim());
  }
});

test('single time display with no date preference or duplicate readout', () => {
  assert.doesNotMatch(read('index.html'), /id="(?:date|calendar|digital|reading)"/);
  assert.doesNotMatch(read('app.js'), /calendar|DateTimeFormat/);
  for (const t of Object.values(messages)) assert.equal(t.date,undefined);
});

test('segment and wire displays cover all digits and both tube layouts', () => {
  assert.deepEqual(segments.map(s=>s.length),[6,2,5,5,4,5,6,3,7,6]);
  assert.equal(segments[8],'abcdefg');
  assert.equal(new Set(segments).size,10);
  assert.equal(new Set(wireDigits).size,10);
  for (const seconds of [false,true]) {
    const layout = tubeLayout(seconds);
    assert.equal(layout.length,seconds ? 6 : 4);
    assert.deepEqual(layout,layout.map(x=>1000-x).reverse());
    assert.ok(layout.every((x,i)=>!i || x-layout[i-1] > (seconds ? 136 : 172)));
  }
});

test('the split-flap clock turns seconds and rolls six cards at midnight', () => {
  const at = (s, fullDay=true, seconds=true) =>
    flipReading(new Date(2026,11,31,23,59,s),fullDay,seconds);
  assert.equal(canTurn(null,at(58)),false);
  assert.equal(canTurn(at(58),at(59)),true);
  assert.equal(at(59).digits,'235959');
  assert.equal(at(60).digits,'000000');
  assert.equal(canTurn(at(59),at(60)),true);
  assert.equal(canTurn(at(0,true,false),at(60,true,false)),true);
  assert.equal(at(60,false,false).digits,'1200');
  assert.equal(at(60,false,false).period,'AM');
});

test('do not replay flaps on jumps, repeat renders or setting changes', () => {
  const now = new Date(2026,11,18,11,59,59);
  const next = new Date(now.getTime()+1000);
  const start = flipReading(now,false,true);
  const end = flipReading(next,false,true);
  assert.equal(canTurn(start,end),true);
  assert.equal(canTurn(start,start),false);
  assert.equal(canTurn(end,start),false);
  assert.equal(canTurn(start,{...end,tick:end.tick+10}),false);
  assert.equal(canTurn(start,flipReading(next,true,true)),false);
  assert.equal(canTurn(start,flipReading(next,false,false)),false);
});

test('a new release removes only older caches in its own scope', async () => {
  const removed = [], listeners = {};
  const scope = 'https://example.org/webClock/';
  const prefix = 'webapp:' + scope + ':';
  const self = {registration:{scope}, addEventListener(type,handler){listeners[type]=handler;}};
  const caches = {
    keys:async()=>[prefix+'v001',prefix+'v002','webapp:https://example.org/other/:v001'],
    delete:async key=>removed.push(key)
  };
  runInNewContext(read('sw.js'),{self,caches,importScripts(){},RELEASE:'v002'});
  let done;
  listeners.activate({waitUntil(promise){done=promise;}});
  await done;
  assert.deepEqual(removed,[prefix+'v001']);
});
