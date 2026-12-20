'use strict';

const styles = ['minimal', 'oak', 'led', 'sunburst', 'nixie', 'station', 'flip', 'roman', 'lcd'];
const wideFace = name => ['flip','lcd','led','nixie'].includes(name);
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

// Original monoline numerals. All digits share a 68 × 106 cell so a
// minute change never changes the scale, center, or spacing of the clock.
const numerals = [
  'M34 6 C15 6 6 21 6 50 V56 C6 85 15 100 34 100 S62 85 62 56 V50 C62 21 53 6 34 6 Z',
  'M12 26 L39 7 H41 V100',
  'M7 29 C10 14 20 6 35 6 C51 6 61 16 61 30 C61 42 55 50 44 61 L7 98 V100 H62',
  'M8 25 C12 12 22 6 35 6 C51 6 60 16 60 29 C60 42 50 51 35 51 H28 H35 C52 51 62 60 62 75 C62 90 50 100 34 100 C19 100 9 93 6 80',
  'M51 100 V7 H48 L6 70 V72 H64',
  'M60 7 H14 L10 51 C16 44 25 40 34 40 C51 40 62 52 62 70 C62 88 50 100 33 100 C19 100 10 93 6 82',
  'M59 21 C54 11 46 6 35 6 C16 6 6 24 6 55 C6 84 15 100 35 100 C51 100 62 88 62 71 C62 54 51 42 35 42 C19 42 7 54 7 71',
  'M6 7 H62 V9 L22 100',
  'M34 50 C18 50 9 41 9 28 C9 15 20 6 34 6 S59 15 59 28 C59 41 50 50 34 50 C17 50 6 60 6 75 C6 90 18 100 34 100 S62 90 62 75 C62 60 51 50 34 50 Z',
  'M9 85 C14 95 22 100 33 100 C52 100 62 82 62 51 C62 22 53 6 33 6 C17 6 6 18 6 35 C6 52 17 64 33 64 C49 64 61 52 61 35'
];

function minimalLayout(stacked, period) {
  const width = stacked ? 150 : 338;
  const height = stacked ? 232 : 106;
  return {
    viewBox: '-2 -2 '+(width+4)+' '+(height+4+(period ? 23 : 0)),
    cells: [[0,0],[82,0],...(stacked ? [[0,126],[82,126]] : [[188,0],[270,0]])],
    center: width/2, baseline: height+21
  };
}

function makeMinimal() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','digits');
  svg.setAttribute('aria-hidden','true');
  const add = tag => svg.appendChild(document.createElementNS(svg.namespaceURI,tag));
  const digits = Array.from({length:4},()=>add('path'));
  const dots = add('path');
  const period = add('text');
  function update(time,stacked) {
    const layout = minimalLayout(stacked,time.period);
    svg.setAttribute('viewBox',layout.viewBox);
    const value = time.hours + time.minutes;
    digits.forEach((path,i)=>{
      path.setAttribute('d',numerals[value[i]]);
      path.setAttribute('transform','translate('+layout.cells[i].join(' ')+')');
    });
    dots.setAttribute('d',stacked ? '' : 'M169 31 h.01 M169 75 h.01');
    period.setAttribute('x',layout.center);
    period.setAttribute('y',layout.baseline);
    period.textContent = time.period;
  }
  return {svg,update};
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
    const length = (name==='sunburst' ? [165,227,240] : [247,366,401])[i];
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
function segmentDigit(c,n,x,y,scale,ledInset=null) {
  c.save();
  c.translate(x,y);
  c.scale(scale,scale);
  c.transform(1,0,-.04,1,0,0);
  function bar(letter,x,y,turn) {
    const lit = segments[n].includes(letter);
    const led = ledInset !== null;
    if (led && !lit) return;
    c.save();
    c.translate(x,y);
    if (turn) c.rotate(tau/4);
    if (!led) {
      c.fillStyle = lit ? '#202922' : '#40504610';
      c.beginPath();
    }
    const tip=57-ledInset*1.35, w=13-ledInset, side=tip-w;
    c.moveTo(-tip,0); c.lineTo(-side,-w); c.lineTo(side,-w); c.lineTo(tip,0);
    c.lineTo(side,w); c.lineTo(-side,w); c.closePath();
    if (!led) c.fill();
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

// Only consecutive ticks turn the cards. Resume, clock corrections and setting
// changes go straight to the current time, without replaying missed digits.
function flipReading(now, fullDay, seconds) {
  const time = clockTime(now,fullDay);
  const step = seconds ? 1000 : 60000;
  return {
    tick: Math.floor(now.getTime()/step),
    digits: time.hours + time.minutes + (seconds ? time.seconds : ''),
    period: time.period
  };
}
function canTurn(previous,next) {
  return !!previous && previous.tick+1 === next.tick &&
    previous.digits.length === next.digits.length && !!previous.period === !!next.period;
}

// Both halves follow the same axle. The old face rotates toward the viewer;
// after the edge passes the axle the new face falls into the bottom slot.
function flapPose(progress, reduced) {
  if (reduced) {
    // A short, flat fold with no perspective, light flash or rebound.
    return {back:progress >= .5, scale:Math.abs(1 - progress*2), shade:0};
  }
  // Ease out of the latch, keep the middle of the turn readable, then
  // accelerate into the stop. The last 9% is a single small rebound.
  const fall = Math.min(1, progress / .91);
  const angle = 180 * (fall + .07 * (fall**8 + (1-fall)**8 - 1));
  const back = angle >= 90;
  const rebound = 5 * Math.sin(Math.PI * Math.max(0, progress - .91) / .09);
  const tilt = back ? 180 - angle + rebound : -angle;
  return {back, tilt, shade:Math.sin(Math.abs(tilt) * Math.PI / 180)};
}

function makeFlipBoard(board) {
  const part = (name,digit='') => {
    const node = document.createElement('span');
    node.className = name;
    node.dataset.digit = digit;
    return node;
  };
  const tiles = [];
  const period = part('meridiem');
  board.append(period);
  for (let i=0;i<6;i++) {
    if (i===2 || i===4) board.append(part('separator'));
    const tile = part('tile');
    tile.append(part('half top'),part('half bottom'),part('hinge'));
    board.append(tile);
    tiles.push(tile);
  }
  let previous, frame;
  const moving = [];
  function stop() {
    cancelAnimationFrame(frame);
    for (const {turn} of moving) turn.remove();
    moving.length = 0;
  }
  function reset() {
    stop();
    previous = null;
  }
  function draw(timestamp) {
    for (let i=moving.length-1;i>=0;i--) {
      const card = moving[i];
      const {turn, leaf, shade, start, duration, digit, reduced} = card;
      const progress = Math.max(0, (timestamp - start) / duration);
      if (progress >= 1) {
        turn.remove();
        moving.splice(i,1);
        continue;
      }
      const pose = flapPose(progress,reduced);
      if (pose.back && !card.flipped) {
        leaf.className = 'half bottom falling';
        leaf.dataset.digit = digit;
        card.flipped = true;
      }
      // Explicit transforms avoid relying on interpolated visibility and
      // simultaneous CSS animation start/end events in the compositor.
      leaf.style.transform = reduced
        ? 'scaleY(' + pose.scale + ')'
        : 'perspective(var(--depth)) rotateX(' + pose.tilt + 'deg)';
      if (!reduced) {
        turn.style.setProperty('--rotation', (pose.back ? pose.tilt - 180 : pose.tilt) + 'deg');
        leaf.style.setProperty('--dim', pose.shade * (pose.back ? .08 : .42));
        shade.style.setProperty('--dim', pose.shade * .58);
      }
    }
    if (moving.length) frame = requestAnimationFrame(draw);
  }
  function update(now,fullDay,seconds,reduced) {
    const next = flipReading(now,fullDay,seconds);
    if (previous && previous.tick===next.tick && previous.digits===next.digits &&
        previous.period===next.period) return;
    stop();
    const animate = canTurn(previous,next);
    const start = performance.now();
    board.classList.toggle('with-seconds',seconds);
    board.classList.toggle('with-period',!fullDay);
    period.textContent = next.period;
    for (const [i,tile] of tiles.entries()) {
      const digit = next.digits[i] || '';
      const old = previous?.digits[i] || '';
      if (previous && digit===old) continue;
      tile.children[0].dataset.digit = tile.children[1].dataset.digit = digit;
      if (!digit || !animate) continue;

      const turn = part(reduced ? 'turn flat' : 'turn');
      const shade = part('half bottom shade',old);
      const leaf = part('half top falling',old);
      turn.append(shade,leaf);
      tile.append(turn);
      const duration = reduced ? 400 : i<4 ? 900 : 800;
      moving.push({turn,leaf,shade,start,duration,digit,reduced});
    }
    previous = next;
    if (moving.length) draw(start);
  }
  return {reset,update};
}

// The small selector image stays still. The large case uses the hinged board.
function flipThumbnail(c,time) {
  const digits = time.hours + time.minutes;
  for (let i=0;i<4;i++) {
    const x=149+225*i+(i>1 ? 27 : 0);
    rect(c,x-108,37,216,336,18,gradient(c,37,373,['#535450','#292a29','#3d3d3b','#2e2e2c']));
    c.fillStyle='#fbf8f0';
    c.font='bold 315px Arial, sans-serif';
    c.fillText(digits[i],x,220,193);
    rect(c,x-108,203,216,7,0,'#0b0b0a');
  }
  for (const y of [150,260]) disc(c,9,'#fbf8f0',500,y);
}
function lcdTime(c,time,seconds) {
  const digits = time.hours + time.minutes;
  c.save();
  c.translate(100,205);
  c.scale(seconds || time.period ? .84 : 1,1);
  for (let i=0; i<4; i++) {
    segmentDigit(c,digits[i],120+172*i+(i>1?44:0),0,.9);
  }
  for (const y of [-55,55]) disc(c,13,'#202922',400,y);
  c.restore();
  if (time.period) {
    c.font = 'bold 48px Arial, sans-serif';
    c.fillStyle='#202922';
    c.fillText(time.period,838,seconds ? 120 : 208);
  }
  if (seconds) {
    for (const i of [0,1]) segmentDigit(c,time.seconds[i],801+74*i,259,.4);
  }
}

// Twelve folded walnut rays, alternating with shorter brass pins.
function sunburst(c) {
  c.save();
  c.translate(500,500);
  for (let i=0; i<12; i++) {
    c.rotate(tau/12);
    c.save();
    c.rotate(tau/24);
    rect(c,-5,-403,10,245,5,gradient(c,0,0,['#936434','#ffdda1','#a06f37'],-5,5));
    disc(c,14,gradient(c,-422,-396,['#ffe0a2','#a36d36']),0,-405);
    c.restore();
    for (const sign of [-1,1]) {
      c.beginPath();
      c.moveTo(0,-499); c.lineTo(sign*54,-322); c.lineTo(sign*19,-175); c.lineTo(0,-175);
      c.closePath();
      c.fillStyle = gradient(c,-499,-195,sign<0
        ? ['#d59a5f','#bc7442','#774029']
        : ['#955031','#733a22','#522c22']);
      c.fill();
    }
  }
  c.scale(1.18,1.18);
  shadow(c,16,2,10);
  disc(c,235,gradient(c,-230,225,['#fce9b3','#ad783b','#e6b461','#7d4c26'],-140,140));
  shadow(c);
  disc(c,221,'#6c451f');
  disc(c,217,gradient(c,-210,210,['#fffbeb','#efdfbf']));
  for (let i=0; i<60; i++) {
    c.rotate(tau/60);
    if (i%5===0) rect(c,-6,-202,12,32,2,'#463227');
    else disc(c,2.7,'#735138',0,-194);
  }
  c.restore();
}

function ledCase(c) {
  rect(c,0,0,1000,424,59,gradient(c,0,424,['#686564','#201f1f','#0e0d0d']));
  rect(c,3,3,994,405,57,gradient(c,0,403,['#a3a09d','#474443','#252424','#333131']));
  rect(c,7,8,986,396,53,gradient(c,0,396,['#474548','#1a1a1b','#242324']));
  rect(c,25,26,950,360,39,gradient(c,26,382,['#060405','#141212','#666262']));
  rect(c,29,30,942,352,36,gradient(c,30,382,['#14080b','#090204','#140407']));
  rect(c,30,31,940,349,35,gradient(c,20,355,['#ffffff16','#ffffff02','#ffffff00'],0,150));
}

// Diffusion in the tinted acrylic lens spreads much farther than the bright
// core. Draw the whole set together to avoid clipping light at digit edges.
function ledTime(c,time,seconds) {
  const digits = time.hours + time.minutes;
  const left = time.period ? 48 : 0;
  const right = seconds ? 164 : 0;
  const center = 500 + (left-right)/2;
  const span = (860-left-right)/4.42;
  const scale = span/176;
  c.beginPath();
  c.roundRect(30,31,940,349,35);
  c.clip();
  function emit(inset) {
    c.beginPath();
    for (let i=0; i<4; i++) {
      const x = center + span * (i-1.5 + (i<2 ? -.21 : .21));
      segmentDigit(c,digits[i],x,205,scale,inset);
    }
    for (const y of [-53,53]) {
      const r = (14-inset)*scale;
      c.moveTo(center+r,205+y*scale);
      c.arc(center,205+y*scale,r,0,tau);
    }
    if (seconds) {
      for (const i of [0,1]) segmentDigit(c,time.seconds[i],814+81*i,205+scale*133-60,.45,inset);
    }
    c.fill();
    if (time.period && inset===0) {
      c.font = 'bold 34px Arial, sans-serif';
      c.fillText(time.period,86,99);
    }
  }
  c.fillStyle='#ff1308';
  for (const [blur,glow] of [[94,'#ff0204d6'],[44,'#ff0000ef'],[17,'#ff0401'],[7,'#ff0905']]) {
    shadow(c,blur*scale,0,0,glow);
    emit(0);
  }
  shadow(c,7*scale,0,0,'#ff4428');
  c.fillStyle='#ff5a45';
  emit(2);
  shadow(c,9*scale,0,0,'#ff7963');
  c.fillStyle='#ff806a';
  emit(4);
  shadow(c);
  for (const [inset,ink] of [[5,'#ff927a'],[6,'#ff9e88'],[8,'#ffae9a'],[10,'#ffb6a3']]) {
    c.fillStyle=ink;
    emit(inset);
  }
  shadow(c);
  // A faint, soft reflection at the upper and lower bevels of the lens.
  for (const y of [32,380]) {
    rect(c,55,y,890,2,1,gradient(c,0,0,['#ff391700','#ff301465','#ff391700'],55,945));
  }
}

// Front view of glass discharge tubes on a dark walnut plinth.
function tubeLayout(seconds) {
  return seconds ? [106,251,428,572,749,894] : [179,375,625,821];
}
function tubeCase(c,seconds) {
  const positions = tubeLayout(seconds);
  const r = seconds ? 68 : 86;
  const metal = (x,w) => gradient(c,0,0,
    ['#37271a','#976636','#ffe5a5','#af7134','#64381f','#a46a39','#422517'],x-w,x+w);
  // Solid wooden plinth, with long grain running under the sockets.
  rect(c,18,391,964,32,10,'#211811');
  rect(c,2,329,996,87,13,gradient(c,329,416,['#a36c43','#4f2c19','#78411f','#492515']));
  c.save();
  c.clip();
  for (let i=0; i<124; i++) {
    const y=337+i*.66;
    c.strokeStyle=i%4===0?'#ffc27e26':'#20080130';
    c.lineWidth=.5+Math.sin(i*3.2)*.35;
    c.beginPath();
    c.moveTo(0,y);
    c.bezierCurveTo(420,y+6*Math.sin(i*.1),560,y-7*Math.cos(i*.08),1000,y+2*Math.sin(i));
    c.stroke();
  }
  c.restore();
  rect(c,2,325,996,28,9,gradient(c,325,353,['#422615','#8a5130','#a36d47','#da9560','#382114']));
  for (let i=2; i<positions.length; i+=2) {
    const center = (positions[i-1]+positions[i])/2;
    rect(c,center-10,119,20,211,10,gradient(c,0,0,['#2e2421','#94795e','#191414','#51483e'],center-10,center+10));
    rect(c,center-15,309,30,27,4,metal(center,15));
    for (const y of [153,211]) {
      shadow(c,12,0,0,'#ff5b00');
      disc(c,7,'#ff5700',center,y);
      disc(c,4,'#ffcc7f',center,y);
      shadow(c);
    }
  }
  for (const x of positions) {
    c.save();
    c.translate(x,0);
    c.scale(r/68,1);
    // The clear dome and the pinched tip are separate from the metal cage.
    const glass = new Path2D('M-68 310 V91 Q-68 33 -23 24 Q-7 21 -5 9 Q0 -1 5 9 Q8 21 24 24 Q68 34 68 91 V310 Z');
    c.fillStyle = gradient(c,0,0,['#342e2b','#ccc9c3bb','#655f57b0','#2a2929a1','#8b847caf','#e3dcd7bf','#373332'],-68,68);
    c.fill(glass);
    c.lineWidth=1.8;
    c.strokeStyle='#352d29a6'; c.stroke(glass);
    c.save(); c.clip(glass);
    const crown=c.createRadialGradient(-19,30,1,0,48,65);
    crown.addColorStop(0,'#fffbeab8');
    crown.addColorStop(.43,'#e9d4b936');
    crown.addColorStop(.81,'#403a32a0');
    crown.addColorStop(1,'#140e0c16');
    rect(c,-68,0,136,102,0,crown);
    rect(c,-68,22,136,285,0,gradient(c,20,99,['#fffcec18','#51463867','#1e1412dc']));
    for (const x of [-34,-30,18,23,34]) {
      rect(c,x,38+Math.abs(x)/3,1.7,24,1,'#504535');
    }
    rect(c,-31,38,59,6,3,gradient(c,38,44,['#2f2520','#b09b79','#312720']));
    for(const side of [-1,1]) {
      rect(c,side*39-2,39,4,274,2,metal(side*39,2));
      rect(c,side*21-4,47,8,19,3,'#252525');
    }
    rect(c,-47,48,94,14,6,gradient(c,48,62,['#131414','#b6aea2','#262324']));
    for(let i=-4;i<=4;i++) rect(c,i*10-1.25,279,2.5,37,1,'#b79364');
    rect(c,-56,63,112,227,12,gradient(c,0,0,['#161515','#2c2321','#141214','#251e1b','#131212'],-56,56));
    // Unlit wire numerals sit at slightly different depths in the stack.
    c.save();
    c.translate(0,175); c.scale(.94,.96);
    if (c.canvas.width>200) for (const [index,path] of wireDigits.entries()) {
      const wire = new Path2D(path);
      c.translate(.17,.1);
      c.lineWidth=3.2; c.strokeStyle='#080505b0'; c.stroke(wire);
      c.lineWidth=1.25; c.strokeStyle=index%2 ? '#7c726957' : '#94887c47'; c.stroke(wire);
    }
    c.restore();
    for (const y of [58,285]) {
      rect(c,-58,y,116,9,3,gradient(c,y,y+9,['#141213','#bdb4a4','#615347','#211917']));
      for (const x of [-44,44]) disc(c,3,'#120d0a',x,y+4);
    }
    for (const sign of [-1,1]) {
      rect(c,sign*54-2,63,4,222,2,metal(sign*54,2));
      rect(c,sign*62-3,55,6,256,3,gradient(c,55,311,['#ffffff22','#fffdf385','#ffffff17','#fff6ee4d']));
    }
    c.strokeStyle='#fffdf6a8'; c.lineWidth=3.5; c.lineCap='round';
    c.stroke(new Path2D('M-60 79 Q-56 37 -18 31 M-2 12 L-6 22 M54 56 Q59 61 60 75'));
    c.restore();
    rect(c,-68,305,136,33,9,gradient(c,305,338,['#30231b','#121110','#31241e','#0d0806']));
    rect(c,-67,307,134,19,3,metal(0,67));
    for(const y of [309,322,325]) rect(c,-66,y,132,1,0,'#261609ad');
    rect(c,-59,332,118,1,0,'#e2a06785');
    c.restore();
  }
}

const wireDigits = [
  'M0 -99 C66 -99 66 99 0 99 C-66 99 -66 -99 0 -99Z',
  'M-32 -59 Q-8 -72 4 -96 V96 M-25 96 H33',
  'M-45 -55 C-43 -114 43 -113 43 -55 C43 -8 -42 48 -44 95 H46',
  'M-42 -94 H42 L-16 -12 C58 -26 64 98 0 98 Q-32 98 -45 68',
  'M25 98 V-98 L-50 38 H48',
  'M38 -94 H-34 L-42 -5 C-2 -38 44 -9 44 40 C44 107 -22 114 -44 72',
  'M32 -96 C-37 -55 -50 13 -43 54 C-30 120 44 107 44 39 C44 -23 -28 -37 -43 24',
  'M-45 -95 H46 Q-19 20 -19 97',
  'M0 0 C-64 -33 -45 -99 0 -99 C45 -99 64 -33 0 0 C-67 32 -51 99 0 99 C51 99 67 32 0 0Z',
  'M-32 96 C37 55 50 -13 43 -54 C30 -120 -44 -107 -44 -39 C-44 23 28 37 43 -24'
];
// Reuse the fine anode grid in front of each lit cathode.
let anode;
function tubeMesh() {
  if (anode) return anode;
  anode=new Path2D();
  const r=6.5, h=Math.sqrt(3)*r;
  for (let col=-6;col<=6;col++) {
    for(let row=-11;row<=11;row++) {
      const x=1.5*r*col, y=h*(row+(col%2)*.5);
      anode.moveTo(x-r,y);
      anode.lineTo(x-r/2,y-h/2);
      anode.lineTo(x+r/2,y-h/2);
      anode.lineTo(x+r,y);
    }
  }
  return anode;
}
function tubeTime(c,time,seconds) {
  const digits=time.hours + time.minutes + time.seconds;
  const small=c.canvas.width<700;
  for (const [i,x] of tubeLayout(seconds).entries()) {
    c.save();
    c.translate(x,175);
    if (!seconds) c.scale(86/68,1);
    const wire = new Path2D(wireDigits[digits[i]]);
    c.save();
    c.scale(.94,.96);
    c.lineCap='round'; c.lineJoin='round';
    // Orange discharge around a thin, darker wire. Keep more luminous area
    // per stroke on phones, where the individual wires are subpixel.
    for (const [width,blur,ink] of [[18,42,'#ff39003b'],[12,23,'#ff4600ab'],[8,9,'#ff760c'],[4,4,'#ffde86']]) {
      c.lineWidth = width + (small ? 2 : 0);
      c.strokeStyle = ink;
      shadow(c,blur,0,0,'#ff4800');
      c.stroke(wire);
    }
    shadow(c);
    if (!small) {
      c.strokeStyle='#a6350f88'; c.lineWidth=1.1;
      c.stroke(wire);
    }
    c.restore();
    if (!small) {
      c.save();
      c.beginPath(); c.rect(-52,-108,104,218); c.clip();
      const mesh=tubeMesh();
      c.lineWidth=1.2; c.strokeStyle='#0806084d'; c.stroke(mesh);
      c.translate(0,-.6); c.lineWidth=.65; c.strokeStyle='#ffeece42'; c.stroke(mesh);
      c.restore();
    }
    // Window reflections run across the glass in front of the grid.
    rect(c,-60,-112,14,222,7,gradient(c,-112,103,['#fff9de42','#fff9de15','#ffffff03']));
    rect(c,-50,-120,7,163,4,gradient(c,-120,43,['#fff9de6c','#fff9de21','#ffffff00']));
    rect(c,-40,-107,2,150,1,gradient(c,-107,43,['#ffffff5f','#ffffff04']));
    rect(c,47,-99,7,204,3,gradient(c,-92,95,['#ffcf9b0f','#ffcc9761','#ffffff04']));
    c.translate(0,123); c.scale(1,.32);
    const pool = c.createRadialGradient(0,0,0,0,0,54);
    pool.addColorStop(0,'#ff730358'); pool.addColorStop(1,'#ff520000');
    rect(c,-55,-55,110,110,0,pool);
    c.restore();
  }
  if (time.period) {
    c.font = 'bold 38px Arial, sans-serif';
    c.fillStyle = '#f9cd87';
    c.fillText(time.period,500,385);
  }
}

function drawCase(ctx,name,seconds) {
  if (name==='sunburst') sunburst(ctx);
  else if (name==='led') ledCase(ctx);
  else if (name==='nixie') tubeCase(ctx,seconds);
  else if (wideFace(name)) digitalCase(ctx,name);
  else analogCase(ctx,name);
}
function drawTime(ctx,name,time,seconds) {
  ctx.save();
  if (name==='led') ledTime(ctx,time,seconds);
  else if (name==='nixie') tubeTime(ctx,time,seconds);
  else if (name==='flip') flipThumbnail(ctx,time);
  else if (name==='lcd') lcdTime(ctx,time,seconds);
  else analogHands(ctx,name,time,seconds);
  ctx.restore();
}
if (typeof module !== 'undefined') module.exports = { clockTime, numerals, minimalLayout, styles, wideFace, segments, tubeLayout, wireDigits, flipReading, canTurn };
