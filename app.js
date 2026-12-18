'use strict';

const el = id => document.getElementById(id);
const main = document.querySelector('main');
const clock = el('clock');
const language = el('language');
const faces = el('faces');
const options = el('options');
const instructions = el('instructions');

function readPref(key) {
  try { return localStorage.getItem('webClock.' + key); } catch { return null; }
}
function save(key,value) {
  try {
    if (value == null) localStorage.removeItem('webClock.' + key);
    else localStorage.setItem('webClock.' + key, value);
  } catch { /* Storage can be disabled for local files. */ }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || matchLanguage(readPref('language'));
let t, currentDay, active, live, timer;
const savedFace = readPref('face');
const buttons = [];
const prefs = {seconds:true, calendar:true, format:true, awake:false, night:false};
for (const key of Object.keys(prefs)) {
  const pref = readPref(key);
  if (pref !== null) prefs[key] = pref === 'true';
}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

for (const [index,name] of styles.entries()) {
  const button = document.createElement('button');
  const sample = document.createElement('span');
  const canvas = document.createElement('canvas');
  sample.className = 'sample' + (wideFace(name) ? ' wide' : '');
  const c = prepare(canvas,name,180);
  drawCase(c,name);
  drawTime(c,name,clockTime(new Date(2000,0,1,10,9,33),true),!wideFace(name));
  sample.append(canvas);
  button.append(sample,document.createElement('span'));
  button.onclick = () => selectFace(index);
  faces.append(button);
  buttons.push(button);
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['night','expand','help','settings','faces']) {
    el(id).setAttribute('aria-label',t[id]);
    if (id !== 'faces') el(id).title = t[id];
  }
  for (const node of document.querySelectorAll('.close')) node.setAttribute('aria-label',t.close);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  buttons.forEach((button,i) => {
    button.setAttribute('aria-label',t[styles[i]]);
    button.lastChild.textContent = t[styles[i]];
    button.lastChild.dir = 'auto';
  });
  currentDay = null;
  if (active) tick();
}
language.onchange = () => {
  choice = matchLanguage(language.value);
  save('language',choice);
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  if (location.protocol !== 'file:') history.replaceState(null,'',url);
  translate();
};
window.addEventListener('languagechange',()=>{ if (!choice) translate(); });

let frame, lastMinute, previousDigits;
function render(now) {
  const time = clockTime(now,prefs.format);
  const minute = Math.floor(now.getTime()/60000);
  const digits = time.hours + time.minutes;
  const flip = active === 'flip' && lastMinute === minute-1 && previousDigits !== digits
    && now.getSeconds() === 0 && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = previousDigits;
  const start = performance.now();
  cancelAnimationFrame(frame);
  function paint() {
    const progress = flip ? Math.min(1,(performance.now()-start)/340) : 1;
    live.clearRect(0,0,1000,1000);
    drawTime(live,active,time,prefs.seconds,old,progress);
    if (progress < 1) frame = requestAnimationFrame(paint);
  }
  paint();
  lastMinute = minute;
  previousDigits = digits;
  const readout = time.hours + ':' + time.minutes + (time.period ? ' ' + time.period : '');
  if (el('digital').textContent !== readout) el('digital').textContent = readout;
  if (currentDay !== now.toDateString()) {
    currentDay = now.toDateString();
    const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'short',month:'short',day:'numeric'});
    const date = dateFormat.format(now);
    el('date').textContent = date.replace(/日(?=週|周|星)/,'日 ');
  }
  const label = readout + ' · ' + (main.classList.contains('focus') ? t.exit : t.expand);
  if (clock.getAttribute('aria-label') !== label) clock.setAttribute('aria-label',label);
}

function tick() {
  clearTimeout(timer);
  const now = new Date();
  render(now);
  const step = prefs.seconds ? 1000 : 60000;
  if (!document.hidden) timer = setTimeout(tick,step - now.getTime() % step + 8);
}
let caseName;
function resize() {
  const pixels = Math.min(2400, Math.max(500,Math.round(clock.clientWidth * Math.max(devicePixelRatio,1.7))));
  if (caseName === active && el('dial').width === pixels) return tick();
  caseName = active;
  lastMinute = null;
  drawCase(prepare(el('dial'),active,pixels),active);
  live = prepare(el('hands'),active,pixels);
  tick();
}
function selectFace(index) {
  active = styles[(index+styles.length)%styles.length];
  const wide = wideFace(active);
  clock.classList.toggle('wide',wide);
  el('display').classList.toggle('landscape',wide);
  el('digital').hidden = wide;
  buttons.forEach((button,i) => button.setAttribute('aria-pressed',styles[i] === active));
  save('face',active);
  resize();
}
function switchBy(direction) {
  const fromPicker = buttons.includes(document.activeElement);
  selectFace(styles.indexOf(active)+direction);
  if (fromPicker) buttons[styles.indexOf(active)].focus();
}

let start;
clock.onpointerdown = e => {
  if (e.isPrimary) {
    swiped = false;
    clock.setPointerCapture(e.pointerId);
    start = [e.clientX,e.clientY];
  }
};
clock.onpointercancel = () => { start = null; };
let swiped = false;
clock.onpointerup = e => {
  if (!start || !e.isPrimary) return;
  const dx = e.clientX - start[0];
  swiped = Math.abs(dx)>40 && Math.abs(dx)>Math.abs(e.clientY-start[1]);
  if (swiped) switchBy(dx<0 ? 1 : -1);
  start = null;
};

function focusMode(on) {
  main.classList.toggle('focus',on);
  clock.focus({preventScroll:true});
  resize();
}
clock.onclick = e => {
  if (swiped && e.detail) { swiped=false; return; }
  const on = !main.classList.contains('focus');
  focusMode(on);
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
};
el('expand').onclick = () => {
  focusMode(true);
  if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>{});
};
document.addEventListener('fullscreenchange',()=>{ if (!document.fullscreenElement) focusMode(false); });
document.addEventListener('keydown',e => {
  if (options.open || instructions.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === 'Escape' && main.classList.contains('focus')) clock.click();
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    switchBy(e.key==='ArrowLeft' ? -1 : 1);
  }
});

let lock, requesting = false;
const wantsLock = () => prefs.awake && !document.hidden;
async function keepAwake() {
  el('warning').hidden = true;
  if (!wantsLock()) {
    if (lock) await lock.release().catch(()=>{});
    return;
  }
  if (requesting || lock) return;
  requesting = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release',()=>{
      lock = null;
      if (wantsLock()) el('warning').hidden = false;
    });
    if (!wantsLock()) await lock.release();
  } catch { el('warning').hidden = !wantsLock(); }
  finally { requesting = false; }
}

function nightMode() {
  document.documentElement.classList.toggle('dark',prefs.night);
  el('night').setAttribute('aria-pressed',prefs.night);
  document.querySelector('meta[name="theme-color"]').content = prefs.night ? '#1b1b1a' : '#f3f1eb';
}
el('night').onclick = () => {
  prefs.night = !prefs.night;
  save('night',prefs.night);
  nightMode();
};
for (const key of ['seconds','calendar','format','awake']) {
  el(key).checked = prefs[key];
  el(key).onchange = () => {
    prefs[key] = el(key).checked;
    save(key,prefs[key]);
    el('date').hidden = !prefs.calendar;
    if (key==='awake') keepAwake();
    tick();
  };
}
el('settings').onclick = () => options.showModal();
el('help').onclick = () => instructions.showModal();
for (const dialog of [options,instructions]) {
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  };
}
translate();
nightMode();
el('date').hidden = !prefs.calendar;
selectFace(Math.max(0,styles.indexOf(savedFace)));
new ResizeObserver(resize).observe(clock);
function resume() { currentDay=null; lastMinute=null; tick(); keepAwake(); }
window.addEventListener('pageshow',resume);
document.addEventListener('visibilitychange',resume);
window.addEventListener('focus',resume);
