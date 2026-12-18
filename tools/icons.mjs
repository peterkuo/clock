// A wooden clock at 10:09. Sample four times per pixel to smooth the hands and rim.
function color(x,y) {
  const r = Math.hypot(x,y);
  if (r > 46) return 0xeeeae0;
  if (r > 41) return y>0 ? 0xaa6f3d : 0xd9a671;
  const ink = 0x282622;
  if (r < 2.9) return 0xcf4825;
  if (r > 32 && r < 38 && Math.abs(Math.sin(Math.atan2(x,y)*6)) < .26) return ink;
  function hand(angle,length,halfWidth,tail=0) {
    const a=angle*Math.PI/180;
    const d=x*Math.sin(a)-y*Math.cos(a);
    return d < length && d > -tail && Math.abs(x*Math.cos(a)+y*Math.sin(a)) < halfWidth;
  }
  if (hand(194,35,.85,8)) return 0xcf4825;
  if (r < 4 || hand(304,22,2.4) || hand(54,31,1.75)) return ink;
  return 0xfffbef;
}
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const rgb = [0,0,0];
    for (const u of [.25,.75]) for (const v of [.25,.75]) {
      const shade = color((x+u)*100/n-50,(y+v)*100/n-50);
      rgb[0] += shade >> 16;
      rgb[1] += (shade >> 8) & 255;
      rgb[2] += shade & 255;
    }
    data.set(rgb.map(value => Math.round(value/4)),y*(n*3+1)+1+x*3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
