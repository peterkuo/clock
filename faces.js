'use strict';

const styles = ['oak', 'station', 'roman', 'flip', 'lcd'];
const wideFace = name => name === 'flip' || name === 'lcd';
const tau = 2 * Math.PI;

function clockTime(now, fullDay) {
  const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
  const two = n => String(n).padStart(2, '0');
  return {
    hours: two(fullDay ? h : h % 12 || 12), minutes: two(m), seconds: two(s),
    period: fullDay ? '' : h < 12 ? 'AM' : 'PM',
    angles: [(h % 12 + m / 60 + s / 3600) / 12, (m + s / 60) / 60, s / 60]
  };
}

// All coordinates are relative to a 1000-unit case. Draw the case only on resize or face change.
function prepare(canvas, name, pixels) {
  canvas.width = pixels;
  canvas.height = wideFace(name) ? Math.round(pixels / 2.36) : pixels;
  const ctx = canvas.getContext('2d');
  ctx.scale(pixels / 1000, pixels / 1000);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return ctx;
}

function gradient(c, y1, y2, colors, x1=0, x2=0) {
  const g = c.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((color,i) => g.addColorStop(i / (colors.length-1),color));
  return g;
}
function disc(c, radius, fill, x=0, y=0) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x,y,radius,0,tau);
  c.fill();
}
function rect(c,x,y,w,h,r,fill) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}
function shadow(c,blur=0,x=0,y=0,color='#28170470') {
  const scale = c.canvas.width / 1000;
  c.shadowColor = color;
  c.shadowBlur = scale * blur;
  c.shadowOffsetX = scale * x;
  c.shadowOffsetY = scale * y;
}

// Follow the circumference with slightly wandering, broken bands of bent wood.
function veneer(c) {
  const n = c.canvas.width;
  if (n < 200) return;
  const image = c.getImageData(0,0,n,n);
  const data = image.data;
  let seed = 123;
  function noise() {
    seed = Math.imul(seed,1664525) + 1013904223 | 0;
    return seed / 2147483648;
  }
  for (let y=0; y<n; y++) {
    const dy = (y+.5)*1000/n - 500;
    for (let x=0; x<n; x++) {
      const dx = (x+.5)*1000/n - 500;
      const r2 = dx*dx + dy*dy;
      if (r2 > 250000 || r2 < 438*438) continue;
      const a = Math.atan2(dy,dx);
      const r = Math.sqrt(r2) + 2.4*Math.sin(6*a) + Math.sin(13*a) + 0.23*Math.sin(40*a);
      const streak = Math.sin(1.35*r + 2*Math.sin(.51*r+4*a) + .9*Math.sin(8*a));
      const pore = Math.sin(4.9*r+3*Math.sin(11*a)+Math.sin(1.9*r));
      const v = 7*noise() + 5*Math.sin(.46*r+2*a) + 5*streak + 5*pore -
        (streak > .9 ? 11 : 0) - (pore > .84 ? 9 : 0);
      const i = (y*n+x)*4;
      data[i] += v;
      data[i+1] += v;
      data[i+2] += .82*v;
    }
  }
  c.putImageData(image,0,0);
}

function analogCase(c,name) {
  const oak = name === 'oak', roman = name === 'roman';
  c.save();
  c.translate(500,500);
  const slant = (...colors) => gradient(c,-390,390,colors,-314,314);
  const rim = oak
    ? slant('#c38a53','#a86838','#e2ae76','#cd9254','#aa6939','#d39960','#a4602f')
    : roman
    ? slant('#ffe6a4','#9a6428','#efcf93','#a87632','#ffedae','#956127','#dba960')
    : slant('#626363','#1d1e1e','#3a3a39','#141615','#494a49','#191a19');
  disc(c,500,slant('#fff8de','#594538','#291a13'));
  disc(c,498,rim);
  if (oak) veneer(c);
  disc(c,497,slant('#fff9d99c','#ffffff00','#3614006e'));
  disc(c,493,slant('#fff4c932','#ffffff00','#46190039'));
  disc(c,455,slant('#4a2712ad','#fff7dc99'));
  disc(c,452,slant('#0000008a','#ffffff00','#fff5c653'));
  disc(c,444,slant('#24170c','#4c3924','#fff9dc'));
  const paper = roman ? ['#25323b','#121b22'] : oak ? ['#fffdf3','#f6f2e6'] : ['#fff','#efefeb'];
  disc(c,442,slant(...paper));
  const shade = c.createRadialGradient(8,16,382,8,16,466);
  for (const [p,col] of [[0,'#3e240c00'],[.5,'#41220e08'],[.75,'#2c15072b'],[1,'#150c02be']]) shade.addColorStop(p,col);
  disc(c,442,shade);

  const ink = roman ? '#e9c886' : '#252523';
  if (roman) {
    c.strokeStyle = ink;
    c.lineWidth = 2;
    for (const r of [416,378,287]) {
      c.beginPath(); c.arc(0,0,r,0,tau); c.stroke();
    }
  }
  const mini = c.canvas.width < 200;
  for (let i=0; i<60; i++) {
    const hour = i % 5 === 0;
    if (mini && !hour) continue;
    c.save();
    c.rotate(i*tau/60);
    const w = name === 'station' ? (hour ? 34 : 10) : (hour ? 11 : 4);
    const h = name === 'station' ? (hour ? 110 : 38) : roman ? 38 : (hour ? 32 : 15);
    const width = mini ? 30 : roman ? (hour ? 6 : 2.5) : w;
    rect(c,-width/2,roman ? -416 : -410,width,mini ? 63 : h,roman ? 0 : 1.5,ink);
    c.restore();
  }
  if (!mini && name !== 'station') {
    const numerals = ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
    c.fillStyle = ink;
    c.font = roman ? '67px Georgia, serif' : '600 85px "Segoe UI", Arial, sans-serif';
    for (let i=0; i<12; i++) {
      const a = i*tau/12;
      const label = roman ? numerals[i] : String(i || 12);
      const box = c.measureText(label);
      c.save();
      c.translate(322*Math.sin(a),-322*Math.cos(a));
      if (roman) c.rotate(a);
      c.fillText(label,0,(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2,roman ? 132 : 112);
      c.restore();
    }
  }
  c.restore();
}

function analogHands(c,name,time,seconds) {
  const mini = c.canvas.width < 200, roman = name === 'roman';
  c.translate(500,500);
  for (const i of [0,1,2]) {
    if (!seconds && i===2) continue;
    c.save();
    c.rotate(time.angles[i]*tau);
    const length = [247,366,401][i];
    const accent = roman ? '#ffe4a6' : '#d74420';
    const w = (mini ? [52,39,16] : name === 'station' ? [52,34,9] : [31,20,5])[i];
    shadow(c,7,3,6);
    if (i === 2) {
      rect(c,-w/2,-length,w,length+91,w/2,accent);
      if (name==='station') disc(c,43,accent,0,-289);
    } else if (roman) {
      c.fillStyle = gradient(c,0,0,['#fff0bf','#b98137'],-18,18);
      const width = mini ? w : i ? 14 : 21;
      c.beginPath(); c.moveTo(0,-length);
      c.lineTo(width,-length*.71); c.lineTo(width*.35,36);
      c.lineTo(-width*.35,36); c.lineTo(-width,-length*.71);
      c.closePath(); c.fill();
    } else {
      const tail = name === 'station' ? 85 : 24;
      rect(c,-w/2,-length,w,length+tail,name==='station' ? 1 : w*.32,
        gradient(c,0,0,['#474642','#242422','#171715'],-w/2,w/2));
    }
    c.restore();
  }
  shadow(c,5,1,3);
  disc(c,mini ? 39 : 24,roman ? '#c7a362' : '#282723');
  shadow(c);
  disc(c,16,seconds && !roman ? '#d74420' : '#b28d59');
  disc(c,7,gradient(c,-7,7,['#f9e4b9','#a67a49']));
}

// Each string names the lit segments from the top bar clockwise, then the center bar.
const segments = ['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function lcdDigit(c,n,x,y,scale) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.transform(1,0,-.04,1,0,0);
  function bar(letter,x,y,turn) {
    c.save();
    c.translate(x,y);
    if (turn) c.rotate(tau/4);
    c.fillStyle = segments[n].includes(letter) ? '#202922' : '#40504610';
    c.beginPath();
    c.moveTo(-57,0); c.lineTo(-44,-13); c.lineTo(44,-13); c.lineTo(57,0);
    c.lineTo(44,13); c.lineTo(-44,13); c.closePath(); c.fill();
    c.restore();
  }
  bar('a',0,-120); bar('b',60,-60,true); bar('c',60,60,true);
  bar('d',0,120); bar('e',-60,60,true); bar('f',-60,-60,true); bar('g',0,0);
  c.restore();
}

function digitalCase(c,name) {
  const flip = name==='flip';
  const frame = flip ? ['#62615f','#252626','#121212'] : ['#fffef7','#e3dfd6','#b9b3a5'];
  rect(c,0,0,1000,424,70,gradient(c,0,424,frame));
  rect(c,3,3,994,402,67,gradient(c,0,402,flip ? ['#757571','#383837','#252524'] : ['#fffef9','#e2ded6']));
  rect(c,9,10,982,389,63,gradient(c,0,395,flip ? ['#393a39','#242423'] : ['#f8f6ed','#e4dfd4']));
  const inset = flip ? 28 : 48;
  const width = 1000-2*inset, height = 410-2*inset;
  rect(c,inset-5,inset-5,width+10,height+10,35,gradient(c,0,420,['#141411','#b7b4a7']));
  rect(c,inset,inset,width,height,30,flip ? '#111' : '#505749');
  if (!flip) {
    rect(c,60,60,880,290,20,gradient(c,60,350,['#717867','#b8c2a9','#cbd2be']));
  }
}

function card(c,x,digit) {
  rect(c,x-108,-168,216,336,18,gradient(c,-168,168,['#535450','#292a29','#3d3d3b','#2e2e2c']));
  c.fillStyle = '#fbf8f0';
  c.font = 'bold 315px Arial, sans-serif';
  c.fillText(digit,x,15,193);
}

// Keep the hinges still. The old upper half folds down before the new lower half opens.
function splitFlap(c,x,digit,old,progress) {
  card(c,x,digit);
  if (old && old !== digit && progress < 1) {
    c.save();
    c.beginPath();
    c.rect(x-108,0,216,168);
    c.clip();
    card(c,x,old);
    c.restore();
    const angle = Math.PI * progress;
    const upper = progress < .5;
    c.save();
    c.scale(1,Math.abs(Math.cos(angle)));
    c.beginPath();
    c.rect(x-108,upper ? -168 : 0,216,168);
    c.clip();
    card(c,x,upper ? old : digit);
    c.globalAlpha = .55 * Math.sin(angle);
    rect(c,x-108,-168,216,336,18,'#000');
    c.restore();
  }
  rect(c,x-108,0,216,5,0,'#0b0b0a');
  rect(c,x-108,5,216,2,0,'#ffffff42');
  for (const pos of [-96,84]) rect(c,x+pos,-15,12,32,3,gradient(c,-15,17,['#111','#888','#111']));
}
function digitalDigits(c,name,time,seconds,previous,progress) {
  const flip = name==='flip';
  const digits = time.hours + time.minutes;
  const ink = flip ? '#fbf8f0' : '#202922';
  const extra = seconds || time.period;
  const scale = extra ? .84 : 1;
  c.save();
  c.translate(flip ? 37 : 100,205);
  c.scale(scale,1);
  for (let i=0; i<4; i++) {
    const x = flip ? 112+225*i+(i>1?27:0) : 120+172*i+(i>1?44:0);
    if (flip) splitFlap(c,x,digits[i],previous?.[i],progress);
    else lcdDigit(c,digits[i],x,0,.9);
  }
  for (const y of [-55,55]) disc(c,flip ? 8 : 13,ink,flip ? 463 : 400,y);
  c.restore();
  c.fillStyle=ink;
  const x = flip ? 888 : 838;
  if (time.period) {
    c.font = 'bold 48px Arial, sans-serif';
    c.fillText(time.period,x,seconds ? 120 : 208);
  }
  if (!seconds) return;
  if (flip) {
    c.font='bold 119px Arial, sans-serif';
    c.fillText(time.seconds,x,time.period ? 280 : 212);
  } else {
    for (const i of [0,1]) lcdDigit(c,time.seconds[i],x-37+74*i,259,.4);
  }
}

function drawCase(ctx,name) {
  if (wideFace(name)) digitalCase(ctx,name);
  else analogCase(ctx,name);
}
function drawTime(ctx,name,time,seconds,previous,progress=1) {
  ctx.save();
  if (wideFace(name)) digitalDigits(ctx,name,time,seconds,previous,progress);
  else analogHands(ctx,name,time,seconds);
  ctx.restore();
}
if (typeof module !== 'undefined') module.exports = { clockTime, styles, wideFace };
