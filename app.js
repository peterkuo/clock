'use strict';

const el = id => document.getElementById(id);
const main = document.querySelector('main');
const clock = el('clock');
const language = el('language');
const faces = el('faces');
const options = el('options');
const instructions = el('instructions');

const SCHEMA_VERSION = '1';
const PREF_KEYS = ['schemaVersion','language','face','seconds','format','awake','night'];
const lightFace = name => ['oak','station','sunburst','lcd'].includes(name);

function readPref(key) {
  try { return localStorage.getItem('webClock.' + key); } catch { return null; }
}
function save(key,value) {
  try {
    if (value == null) localStorage.removeItem('webClock.' + key);
    else localStorage.setItem('webClock.' + key, value);
  } catch { /* Storage can be disabled for local files. */ }
}
function readJsonPref(key, fallback = null) {
  const raw = readPref(key);
  if (raw == null) return fallback;
  try { return JSON.parse(raw); } catch { return fallback; }
}
function initStorage() {
  const current = readPref('schemaVersion');
  if (current !== SCHEMA_VERSION) save('schemaVersion', SCHEMA_VERSION);
}
function resetSettings() {
  for (const key of PREF_KEYS) save(key, null);
  location.replace(location.href);
}

let toastTimer, toastHideTimer;
function showToast(text) {
  const toast = el('toast');
  if (!toast) return;
  clearTimeout(toastTimer);
  clearTimeout(toastHideTimer);
  toast.textContent = text;
  toast.hidden = false;
  if (typeof toast.showPopover === 'function') {
    try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch { /* Fallback to fixed positioning. */ }
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    toastHideTimer = setTimeout(() => {
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
      toast.hidden = true;
    }, 240);
  }, 1800);
}

let errorShown = false;
function showErrorBanner(detail) {
  const text = typeof detail === 'string' ? detail : String(detail?.message || detail || '');
  if (/ResizeObserver loop/i.test(text)) return;
  if (errorShown) return;
  errorShown = true;
  const banner = el('errorBanner');
  if (!banner) return;
  banner.hidden = false;
  if (typeof banner.showPopover === 'function') {
    try { if (!banner.matches(':popover-open')) banner.showPopover(); } catch {}
  }
}
window.addEventListener('error', e => showErrorBanner(e.error || e.message));
window.addEventListener('unhandledrejection', e => showErrorBanner(e.reason));

initStorage();
let choice = matchLanguage(new URLSearchParams(location.search).get('lang')) || matchLanguage(readPref('language'));
let t, active, live, timer;
const requestedFace = new URLSearchParams(location.search).get('face');
const savedFace = styles.includes(requestedFace) ? requestedFace : readPref('face');
const buttons = [];
const prefs = {seconds:true, format:true, awake:false, night:false};
for (const key of Object.keys(prefs)) {
  const pref = readPref(key);
  if (pref === 'true' || pref === 'false') prefs[key] = pref === 'true';
}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name,code));

const portrait = matchMedia('(orientation: portrait)');
const thumbnailTime = clockTime(new Date(2000,0,1,10,9,33),true);
for (const [index,name] of styles.entries()) {
  const button = document.createElement('button');
  const sample = document.createElement('span');
  if (name==='minimal') {
    const preview = makeMinimal();
    sample.className = 'sample minimal';
    const updatePreview = () => {
      sample.classList.toggle('wide', !portrait.matches);
      preview.update(thumbnailTime,portrait.matches);
    };
    updatePreview();
    portrait.addEventListener('change',updatePreview);
    sample.append(preview.svg);
  } else {
    const canvas = document.createElement('canvas');
    sample.className = 'sample' + (wideFace(name) ? ' wide' : '');
    const c = prepare(canvas,name,180);
    drawCase(c,name);
    drawTime(c,name,thumbnailTime,!wideFace(name));
    sample.append(canvas);
  }
  button.append(sample);
  button.onclick = () => selectFace(index);
  faces.append(button);
  buttons.push(button);
}

function renderUsage(text) {
  const box = el('usage');
  if (!box) return;
  box.replaceChildren(...text.split('\n\n').map(block => {
    const p = document.createElement('p');
    for (const part of block.split(/(\*\*[^*]+\*\*)/)) {
      if (!part) continue;
      if (part.startsWith('**') && part.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        p.append(strong);
      } else {
        p.append(part);
      }
    }
    return p;
  }));
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  t = messages[code];
  document.documentElement.lang = code;
  updateInstallName(code);
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['night','expand','help','settings','faces']) {
    el(id).setAttribute('aria-label',t[id]);
    if (id !== 'faces') el(id).title = id === 'help' ? t[id] + ' (?)' : t[id];
  }
  for (const node of document.querySelectorAll('.close')) node.setAttribute('aria-label',t.close);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  renderUsage(t.usage);
  el('shareStatus').textContent = '';
  el('moreApps').setAttribute('aria-label',t.moreAppsLabel);
  buttons.forEach((button,i) => {
    button.setAttribute('aria-label',t[styles[i]]);
    button.title = t[styles[i]];
  });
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

const minimal = makeMinimal();
clock.append(minimal.svg);
portrait.addEventListener('change',()=>{ if (active==='minimal') tick(); });
const board = makeFlipBoard(el('flaps'));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
reducedMotion.addEventListener('change',()=>{ board.reset(); tick(); });
function render(now) {
  const time = clockTime(now,prefs.format);
  if (active==='minimal') {
    minimal.update(time,portrait.matches);
  } else if (active==='flip') {
    if (document.hidden) board.reset();
    else board.update(now,prefs.format,prefs.seconds,reducedMotion.matches);
  } else {
    live.clearRect(0,0,1000,1000);
    drawTime(live,active,time,prefs.seconds);
  }
  const readout = time.hours + ':' + time.minutes + (time.period ? ' ' + time.period : '');
  const label = readout + ' · ' + (main.classList.contains('focus') ? t.exit : t.expand);
  if (clock.getAttribute('aria-label') !== label) clock.setAttribute('aria-label',label);
}

function tick() {
  clearTimeout(timer);
  const now = new Date();
  render(now);
  const step = active!=='minimal' && prefs.seconds ? 1000 : 60000;
  if (!document.hidden) timer = setTimeout(tick,step - now.getTime() % step + 8);
}
let caseName;
function resize() {
  if (active==='minimal') return tick();
  const pixels = Math.min(2400, Math.max(500,Math.round(clock.clientWidth * Math.max(devicePixelRatio,1.7))));
  const name = active==='nixie' ? active + prefs.seconds : active;
  if (caseName === name && el('dial').width === pixels) return tick();
  caseName = name;
  drawCase(prepare(el('dial'),active,pixels),active,prefs.seconds);
  live = prepare(el('hands'),active,pixels);
  tick();
}
function selectFace(index,remember=true) {
  active = styles[(index+styles.length)%styles.length];
  board.reset();
  el('flaps').hidden = active!=='flip';
  const plain = active==='minimal';
  minimal.svg.toggleAttribute('hidden',!plain);
  el('dial').hidden = plain;
  el('hands').hidden = plain || active==='flip';
  const secondsInput = el('seconds');
  secondsInput.disabled = plain;
  secondsInput.checked = plain ? false : prefs.seconds;
  secondsInput.closest('label').classList.toggle('disabled', plain);
  clock.classList.toggle('minimal',plain);
  clock.classList.toggle('light-face',lightFace(active));
  const wide = wideFace(active);
  clock.classList.toggle('wide',wide);
  buttons.forEach((button,i) => button.setAttribute('aria-pressed',styles[i] === active));
  if (remember) {
    save('face',active);
    const url = new URL(location.href);
    if (url.searchParams.has('face') && location.protocol !== 'file:') {
      url.searchParams.delete('face');
      history.replaceState(null,'',url);
    }
  }
  revealFace();
  resize();
}
function revealFace() {
  const button = buttons[styles.indexOf(active)];
  if (button && !main.classList.contains('focus')) {
    button.scrollIntoView({block:'nearest',inline:'nearest'});
  }
}
function switchBy(direction) {
  const fromPicker = buttons.includes(document.activeElement);
  selectFace(styles.indexOf(active)+direction);
  if (fromPicker) buttons[styles.indexOf(active)].focus();
}

// Include the space beside round faces and the vertical landscape picker.
// Keep native scrolling on the thumbnail strip along its own axis.
let swipeStart, suppressTap = false;
main.onpointerdown = e => {
  if (!e.isPrimary) {
    suppressTap = true;
    swipeStart = null;
    return;
  }
  suppressTap = false;
  const picker = faces.contains(e.target);
  if (e.button !== 0 || e.target.closest('header') ||
      (picker && getComputedStyle(faces).flexDirection !== 'column')) return;
  const button = e.target.closest('button');
  swipeStart = {id:e.pointerId, x:e.clientX, y:e.clientY, picker, button, time:e.timeStamp};
  (button || e.target).setPointerCapture(e.pointerId);
};
main.onpointermove = e => {
  const s = swipeStart;
  if (s?.id === e.pointerId && Math.hypot(e.clientX-s.x,e.clientY-s.y) > 10) suppressTap = true;
};
main.onpointercancel = main.onlostpointercapture = e => {
  if (swipeStart?.id === e.pointerId) swipeStart = null;
};
main.onpointerup = e => {
  if (swipeStart?.id !== e.pointerId) return;
  const {x,y,picker,button,time} = swipeStart;
  swipeStart = null;
  const dx = e.clientX - x, dy = e.clientY - y;
  suppressTap ||= Math.hypot(dx,dy) > 10;
  // Allow a thumb arc over the clock. On the picker, favor vertical scrolling.
  if (Math.abs(dx) >= 24 && Math.abs(dx) > Math.abs(dy) * (picker ? 1 : .8)) {
    switchBy(dx < 0 ? 1 : -1);
  } else if (button && !suppressTap && e.pointerType === 'touch' && e.timeStamp-time < 500) {
    // A quick tap after a fling may have no native click. Activate once on release.
    suppressTap = true;
    button.click();
  }
};
main.addEventListener('click',e => {
  if (!suppressTap || !e.detail) return;
  suppressTap = false;
  e.preventDefault();
  e.stopPropagation();
},true);

function focusMode(on) {
  main.classList.toggle('focus',on);
  clock.focus({preventScroll:true});
  revealFace();
  resize();
}
clock.onclick = () => {
  const on = !main.classList.contains('focus');
  focusMode(on);
  if (!on && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
};
el('expand').onclick = () => {
  focusMode(true);
  if (document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>{});
};
if (!document.fullscreenEnabled) el('expand').hidden = true;
document.addEventListener('fullscreenchange',()=>{ if (!document.fullscreenElement) focusMode(false); });
document.addEventListener('keydown',e => {
  const target = e.target;
  const typing = target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  if (e.key === '?' && !e.altKey && !e.ctrlKey && !e.metaKey && !typing) {
    e.preventDefault();
    if (instructions.open) instructions.close();
    else {
      if (options.open) options.close();
      el('help').click();
    }
    return;
  }
  if (options.open || instructions.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || typing) return;
  if (e.key === 'Escape' && main.classList.contains('focus')) clock.click();
  if (e.key === 'n') {
    e.preventDefault();
    el('night').click();
  } else if (e.key === 'f') {
    e.preventDefault();
    if (!main.classList.contains('focus') && document.fullscreenEnabled) el('expand').click();
    else clock.click();
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    switchBy(e.key==='ArrowLeft' ? -1 : 1);
  }
});

let lock, requesting = false, wakeWarned = false;
const wantsLock = () => prefs.awake && !document.hidden;
function notifyWakeFailed() {
  el('warning').hidden = false;
  if (!wakeWarned) {
    wakeWarned = true;
    showToast(t.warning);
  }
}
async function keepAwake() {
  el('warning').hidden = true;
  if (!wantsLock()) {
    wakeWarned = false;
    if (lock) await lock.release().catch(()=>{});
    return;
  }
  if (requesting || lock) return;
  requesting = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    wakeWarned = false;
    lock.addEventListener('release',()=>{
      lock = null;
      if (wantsLock()) notifyWakeFailed();
    });
    if (!wantsLock()) await lock.release();
  } catch { if (wantsLock()) notifyWakeFailed(); }
  finally { requesting = false; }
}

function applyTheme() {
  document.documentElement.classList.toggle('dark',prefs.night);
  el('night').setAttribute('aria-pressed',prefs.night);
}
el('night').onclick = () => {
  prefs.night = !prefs.night;
  save('night',prefs.night);
  applyTheme();
};
for (const key of ['seconds','format','awake']) {
  el(key).checked = prefs[key];
  el(key).onchange = () => {
    prefs[key] = el(key).checked;
    save(key,prefs[key]);
    if (key==='awake') { wakeWarned = false; keepAwake(); }
    resize();
  };
}
el('settings').onclick = () => options.showModal();
el('help').onclick = () => { el('shareStatus').textContent = ''; instructions.showModal(); };
el('share').onclick = async () => {
  const shareUrl = active && active !== 'minimal'
    ? 'https://peterkuo.github.io/clock/?face=' + encodeURIComponent(active)
    : 'https://peterkuo.github.io/clock/';
  const title = homeNames[document.documentElement.lang] || 'Clock';
  const status = el('shareStatus');
  status.textContent = '';
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, url: shareUrl });
      return;
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t.shareCopied);
      return;
    } catch { /* Fall back to selectable URL below. */ }
  }
  status.textContent = t.shareFailed + ' ' + shareUrl;
};
el('errorReset').onclick = resetSettings;
el('errorReload').onclick = () => location.replace(location.href);
for (const dialog of [options,instructions]) {
  dialog.onclick = e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  };
}
translate();
applyTheme();
selectFace(Math.max(0,styles.indexOf(savedFace)),false);
new ResizeObserver(revealFace).observe(faces);
new ResizeObserver(resize).observe(clock);
function resume() { board.reset(); tick(); keepAwake(); }
window.addEventListener('pageshow',resume);
document.addEventListener('visibilitychange',resume);
window.addEventListener('focus',resume);
