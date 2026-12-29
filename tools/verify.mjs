import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';

test('a history script miss fills only the requesting cache and never stores an error page', async () => {
  const scope='https://example.test/clock/', events={}, writes=[], requests=[];
  const self={registration:{scope},addEventListener:(type,handler)=>{events[type]=handler}};
  let type='text/html';
  const caches={match:async()=>undefined,open:async name=>({
    match:async()=>undefined,
    put:async(path,response)=>writes.push([name,path,await response.text()])
  })};
  runInNewContext(read('sw.js'), {self,caches,URL,Response,fetch:async url=>{
    requests.push(url);
    return new Response('script',{headers:{'Content-Type':type}});
  }});
  async function requestMenu(mode) {
    let work;
    const request=new Request(scope+'versions.js'+'?__assets='+mode);
    events.fetch({request,respondWith:p=>{work=p}});
    assert.equal(await (await work).text(),'script');
  }
  await requestMenu('installed');
  assert.deepEqual(writes,[]);
  type='application/javascript; charset=utf-8';
  await requestMenu('installed');
  await requestMenu('browser');
  assert.deepEqual(writes,[
    ['webapp:'+scope+':manual','./versions.js','script'],
    ['webapp:'+scope+':browser','./versions.js','script']
  ]);
  assert.deepEqual(requests,Array(3).fill('./versions.js'));
});

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('all settings switches have a fixed track separate from the native input', () => {
  const html = read('index.html');
  const switches = [...html.matchAll(/<input type="checkbox" role="switch" id="(\w+)">\s*<span class="switch" aria-hidden="true"><\/span>/g)];
  assert.deepEqual(switches.map(m=>m[1]),['seconds','format','awake']);
  const css = read('style.css');
  assert.match(css,/\.switch\s*\{[^}]*width:46px; height:28px; padding:3px;[^}]*align-items:center/);
  assert.match(css,/\.switch::before\s*\{[^}]*width:22px; height:22px;/);
  assert.match(css,/input:checked \+ \.switch\s*\{[^}]*justify-content:flex-end/);
  assert.match(css,/input:focus-visible \+ \.switch/);
});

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

test('canonical, alternate links and sitemap cover all language entries', () => {
  const home = 'https://peterkuo.github.io/clock/';
  const html = read('index.html');
  assert.ok(html.includes('<link rel="canonical" href="' + home + '">'));
  const entries = ['x-default', ...Object.keys(messages)].map(lang =>
    [lang, lang === 'x-default' ? home : home + '?lang=' + lang]);
  assert.deepEqual([...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
    .map(m => m.slice(1)), entries);
  assert.deepEqual([...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map(m => m[1]), entries.map(([,url]) => url));
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const moreApps = /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g;
  assert.equal((html.match(moreApps) || []).length,1);
  assert.doesNotMatch(html.replace(moreApps,''), /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('R042 shows plain-text author credit beside version and More apps link in Help', () => {
  const page = read('index.html'), css = read('style.css');
  assert.match(page, /<span class="version-meta" dir="ltr"><small id="version"><\/small> <span class="author-credit">by TaiOne<\/span><\/span>/);
  assert.doesNotMatch(page, /class="version-meta"[^>]*tabindex/i);
  assert.match(css, /\.version-meta\s*\{[^}]*user-select:text/);
  assert.match(page, /<footer>[\s\S]*?<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[\s\S]*?<\/footer>/);
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne'), lang+' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne') && t.moreAppsLabel !== t.moreApps, lang+' moreAppsLabel');
  }
  assert.match(read('app.js'), /el\('moreApps'\)\.setAttribute\('aria-label',t\.moreAppsLabel\)/);
});

test('R053 places Share button at the top of Help and R034 formats usage with bold paragraphs', () => {
  const page = read('index.html');
  assert.match(page, /<dialog id="instructions"[\s\S]*?<form method="dialog">[\s\S]*?<\/form>\s*<div class="share-bar">\s*<button id="share" type="button" data-text="share">/);
  assert.doesNotMatch(page, /<header>[\s\S]*?id="share"[\s\S]*?<\/header>/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['share','shareCopied','shareFailed']) assert.ok(t[key]?.trim(), lang+' '+key);
    assert.ok(t.usage.split('\n\n').length >= 3, lang+' usage paragraphs');
    assert.match(t.usage, /\*\*[^*]+\*\*/, lang+' usage bold');
  }
});

test('R037 from=webApps routes to browser cache without altering installed cache', async () => {
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>version(online)});
  let result;
  events.fetch({request:{url:scope+'?from=webApps&lang=zh-TW',mode:'navigate',method:'GET'},respondWith(p){result=p;}});
  const html = await (await result).text();
  assert.match(html, /__assets=browser.*2$/);
  assert.match(html, /__fromWebApps=true/);
  assert.deepEqual(state, {manual:1,browser:2});

  const hint = {dataset:{text:'browserUpdates'}};
  const elements = {update:{hidden:false}, updateStatus:{dataset:{}}, language:{addEventListener(){}}, instructions:{open:true}};
  const document = {documentElement:{lang:'en'}, visibilityState:'visible',
    getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
  const active = {postMessage(){}};
  const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
  let replaced = '';
  runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v019',
    window:{__fromWebApps:false}, history:{state:null, replaceState(_,__,u){replaced=u;}},
    matchLanguage:() => null, URL, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
    location:{protocol:'https:', href:'https://example.org/clock/?from=webApps&lang=zh-TW', search:'?from=webApps&lang=zh-TW', reload(){}}});
  assert.equal(elements.update.hidden, true);
  assert.equal(hint.dataset.text, 'browserUpdates');
  assert.equal(replaced, 'https://example.org/clock/?lang=zh-TW');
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

test('all nine faces have distinct names and translated actions', () => {
  assert.deepEqual(styles.filter(wideFace),['led','nixie','flip','lcd']);
  assert.equal(styles.length,9);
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

test('clock, blank space and landscape thumbnails accept one swipe per gesture', () => {
  const events = {}, steps = [];
  const main = {addEventListener(name,fn) { events[name] = fn; }};
  const faces = {contains:target=>target.picker, flexDirection:'column'};
  const code = read('app.js').split('let swipeStart')[1].split('function focusMode')[0];
  runInNewContext('let swipeStart'+code,{main,faces,getComputedStyle:x=>x,switchBy:n=>steps.push(n)});
  function drag(dx,dy,picker=false,cancel=false) {
    const target = {picker,closest:()=>null,setPointerCapture(){}};
    main.onpointerdown({target,pointerId:1,button:0,isPrimary:true,clientX:300,clientY:100});
    if (cancel) main.onpointercancel({pointerId:1});
    const end = {pointerId:1,clientX:300+dx,clientY:100+dy};
    main.onpointerup(end);
    main.onpointerup(end);
    let blocked = false;
    events.click({detail:1,preventDefault(){blocked=true;},stopPropagation(){}});
    return blocked;
  }
  assert.ok(drag(-24,26));
  assert.ok(drag(24,-26));
  assert.ok(drag(-48,14,true));
  assert.ok(drag(48,14,true));
  assert.ok(drag(-23,0));
  assert.ok(drag(25,65));
  assert.ok(drag(25,28,true));
  assert.equal(drag(3,4,true),false);
  drag(85,0,false,true);
  faces.flexDirection = 'row';
  assert.equal(drag(-80,0,true),false);
  assert.deepEqual(steps,[1,-1,1,-1]);

  let taps = 0;
  const button = {closest:s=>s==='button' ? button : null, setPointerCapture(){}, click(){taps++;}};
  const tap = {target:button,pointerType:'touch',pointerId:2,isPrimary:true,button:0,clientX:50,clientY:60};
  main.onpointerdown({...tap,timeStamp:100});
  main.onpointerup({...tap,timeStamp:190});
  assert.equal(taps,1);
  let blocked = false;
  events.click({detail:1,preventDefault(){blocked=true;},stopPropagation(){}});
  assert.ok(blocked);
  main.onpointerdown({...tap,timeStamp:300});
  main.onpointermove({...tap,clientX:82});
  main.onpointerup({...tap,timeStamp:410});
  assert.equal(taps,1);
});

test('all faces share a black launch surface and muted Minimal digits', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.background_color,'#000000');
  assert.equal(manifest.theme_color,'#000000');
  assert.match(read('index.html'),/name="theme-color" content="#000000"/);
  assert.match(read('style.css'),/--wall:#000000/);
  assert.match(read('style.css'),/svg\.digits\s*\{[^}]*color:#b8b8b8/);
});

test('the picker alternates analog and digital faces in swipe order', () => {
  assert.deepEqual(styles,['minimal','oak','led','sunburst','nixie','station','flip','roman','lcd']);
  assert.ok(styles.every((name,i)=>(name==='minimal' || wideFace(name)) === (i%2===0)));
});

test('minimal renders native numerals and changes rows without moving the digit slots', () => {
  const node = () => ({
    children:[], setAttribute(k,v) { this[k]=String(v); },
    appendChild(child) { this.children.push(child); return child; }
  });
  const face = runInNewContext(read('faces.js')+'\nmakeMinimal()', {
    document:{createElementNS:node}
  });
  const [a,b,c,d,colon,period] = face.svg.children;
  const digits = [a,b,c,d];
  const positions = () => digits.map(n=>[n.x,n.y]);
  for (const stacked of [false,true]) {
    const update = (hour,minute,fullDay=true) =>
      face.update(clockTime(new Date(2026,0,1,hour,minute),fullDay),stacked);
    update(10,9);
    assert.equal(digits.map(n=>n.textContent).join(''),'1009');
    assert.equal(Boolean(colon.d),!stacked);
    assert.equal(period.textContent,'');
    const slots = positions();
    assert.equal(a.x===c.x,stacked);
    assert.equal(a.y===c.y,!stacked);
    assert.equal(a.y,b.y);
    assert.equal(c.y,d.y);
    for (const [h,m] of [[11,11],[23,59],[0,0]]) {
      update(h,m);
      assert.deepEqual(positions(),slots);
    }
    update(0,0,false);
    assert.equal(period.textContent,'AM');
    const box = face.svg.viewBox;
    update(12,0,false);
    assert.equal(period.textContent,'PM');
    assert.equal(face.svg.viewBox,box);
    assert.deepEqual(positions(),slots);
    assert.ok(Number(period.y)>Number(d.y));
  }
});

test('both motion settings turn a single leaf through the hinge and clean up', () => {
  const element = () => ({
    dataset:{}, style:{setProperty(){}}, children:[], classList:{toggle(){}},
    append(...nodes) { this.children.push(...nodes); for (const n of nodes) n.parent = this; },
    remove() { this.parent.children = this.parent.children.filter(n=>n!==this); }
  });
  let draw;
  const create = runInNewContext(read('faces.js')+'\nmakeFlipBoard', {
    document:{createElement:element}, performance:{now:()=>0},
    requestAnimationFrame(fn) { draw=fn; }, cancelAnimationFrame() { draw=null; }
  });
  for (const reduced of [false,true]) {
    const root = element();
    const board = create(root);
    const tick = s=>board.update(new Date(2026,0,1,12,34,s),true,true,reduced);
    tick(1);
    tick(2);
    const tile = root.children.at(-1);
    const leaf = tile.children[3].children[1];
    const duration = reduced ? 400 : 800;
    draw(duration*.3);
    assert.equal(leaf.dataset.digit,'1');
    assert.equal(leaf.className,'half top falling');
    assert.match(leaf.style.transform,reduced ? /^scaleY\(0\.4\)$/ : /rotateX\(-/);
    if (!reduced) {
      // At least 220 ms around the hinge should visibly show the edge.
      for (const ms of [305,415,525]) {
        draw(ms);
        const tilt = parseFloat(leaf.style.transform.split('rotateX(')[1]);
        assert.ok(Math.abs(tilt)>60, 'visible edge at '+ms+' ms');
      }
    }
    tick(2); // A resize in the same second must not interrupt the turn.
    draw(duration*.8);
    assert.equal(leaf.dataset.digit,'2');
    assert.equal(leaf.className,'half bottom falling');
    draw(duration-1);
    assert.equal(tile.children.length,4);
    draw(duration);
    assert.equal(tile.children.length,3);
    tick(59);
    tick(60);
    const minute = root.children[5];
    draw(duration);
    assert.equal(tile.children.length,3);
    assert.equal(minute.children.length,reduced ? 3 : 4);
    if (!reduced) {
      draw(899);
      assert.equal(minute.children.length,4);
      draw(900);
      assert.equal(minute.children.length,3);
    }
    tick(61);
    board.reset();
    assert.equal(draw,null);
    assert.equal(tile.children.length,3);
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

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking','latest','updated','updateFailed','checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(messages['zh-TW'].fixedVersion, /即使連網也不會自動更新/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true,false]) {
    const link = {href:'./offline.html'};
    const urls = [];
    runInNewContext(read('version.js')+'\n'+read('download.js'), {
      document:{getElementById:()=>link,addEventListener(){}},
      installedMode:true, window:{caches:{}}, navigator:{serviceWorker:{ready:Promise.resolve({scope:'https://example.org/app/'})}},
      caches:{match:async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      }},
      URL:{createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; }}
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('only a click checks for updates and leaving Help prevents a reload', async () => {
  for (const busy of [false,true]) {
    let checks = 0, reloads = 0;
    const hint = {dataset:{text:"browserUpdates"}};
    const elements = {update:{}, updateStatus:{dataset:{}}, language:{addEventListener(){}},
      instructions:{open:!busy}};
    const document = {documentElement:{lang:'en'}, visibilityState:'visible',
      getElementById:id => elements[id], querySelector:q => q==='[data-text="browserUpdates"]' ? hint : {open:true}};
    const active = {postMessage(message,[port]) {
      assert.equal(message,'check-and-update');
      checks++;
      port.postMessage(10);
    }};
    const navigator = {standalone:true,serviceWorker:{controller:active,register:async () => ({}), ready:Promise.resolve({active})}};
    runInNewContext(read('site.js'), {document, navigator, messages, RELEASE:'v009',
      matchLanguage:() => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location:{protocol:'https:', search:'', reload:() => reloads++}});
    assert.equal(hint.dataset.text,'updates');
    assert.equal(hint.textContent,messages.en.updates);
    assert.equal(checks,0);
    await elements.update.onclick();
    assert.equal(checks,1);
    assert.equal(reloads,busy ? 0 : 1);
    assert.equal(elements.updateStatus.textContent,messages.en.updated);
  }
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/clock/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/clock/');
    assert.equal(u.searchParams.get('t'),'clock');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///clock/index.html','http://localhost/clock/',
    'https://example.org/clock/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page,/src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker,/\.\/history\//);
  assert.doesNotMatch(read('offline.html'),/id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle','pastCurrent','pastHint','openPast','savePast','pastAll',
        'pastLoading','pastEmpty','pastUnavailable']) assert.ok(t[key]?.trim(),key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version,/^v\d{3,}$/);
  for (const {version,date,commit} of rows) {
    assert.match(version,/^v\d{3,}$/);
    assert.ok(!blocked.includes(version),version+' is blocked');
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit,/^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number>0 && number<previous);
    previous = number;
    const file = version+'.html';
    files.push(file);
    const html = read('history/'+file);
    assert.ok(html.includes("const RELEASE = '"+version+"';"));
    assert.match(html,/Content-Security-Policy.*default-src 'none'/);
    assert.match(html,/MIT License/);
    assert.doesNotMatch(html,/serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:webClock:"+version+":' + "),file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(),files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html,version,license),/Content-Security-Policy/);
  assert.throws(()=>fixedHTML(html+'fetch(url)',version,license));
  assert.throws(()=>fixedHTML(html+'<a href="https://example.org/">bad</a>',version,license));
  assert.throws(()=>fixedHTML(html.replace('peterkuo.github.io/webApps/','example.org/'),version,license));
  assert.throws(()=>fixedHTML(html,version,''));
  assert.throws(()=>fixedHTML(html+'localStorage.clear()',version,license));
});

test('R2 baseline: design tokens, reduced-motion, Open Graph, defensive storage, error escape hatch and ? shortcut', () => {
  const html = read('index.html'), css = read('style.css'), app = read('app.js');
  for (const prop of ['og:type','og:title','og:description','og:url','og:image']) {
    assert.match(html, new RegExp('<meta property="' + prop + '" content="[^"]+">'), prop);
  }
  for (const token of ['--bg:','--surface:','--ink:','--accent:','--line:','--radius:','--tap-min:44px']) {
    assert.ok(css.includes(token), token);
  }
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.toast\s*\{[^}]*position:fixed/);
  assert.match(html, /id="toast"[^>]*popover="manual"/);
  assert.match(html, /id="errorBanner"[^>]*role="alert"/);
  assert.match(app, /SCHEMA_VERSION\s*=\s*'1'/);
  assert.match(app, /window\.addEventListener\('error'/);
  assert.match(app, /window\.addEventListener\('unhandledrejection'/);
  assert.match(app, /e\.key === '\?'/);
  assert.match(app, /showToast\(t\.shareCopied\)/);
  assert.doesNotMatch(app, /localStorage\.clear\(/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const key of ['errorNotice','resetSettings','reloadPage']) assert.ok(t[key]?.trim(), lang+' '+key);
  }
});

test('v021 review fixes: full night dimming, face-aware share URL, fullscreen guard, wake lock toast and disabled minimal seconds', () => {
  const css = read('style.css'), app = read('app.js');
  assert.match(css, /\.dark header,\s*\.dark #faces\s*\{[^}]*opacity:\s*\.35/);
  assert.match(css, /\.dark #clock\.light-face\s*\{[^}]*sepia\(/);
  assert.match(css, /label\.disabled\s*\{[^}]*cursor:not-allowed/);
  assert.match(app, /\?face='\s*\+\s*encodeURIComponent\(active\)/);
  assert.match(app, /if\s*\(!document\.fullscreenEnabled\)\s*el\('expand'\)\.hidden\s*=\s*true/);
  assert.match(app, /showToast\(t\.warning\)/);
  assert.match(app, /secondsInput\.disabled\s*=\s*plain/);
});

import '../tests/constitution.test.mjs';
