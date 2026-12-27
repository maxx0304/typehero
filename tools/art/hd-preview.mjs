/* HD-2D 圖出 PNG，不用開瀏覽器：node tools/art/hd-preview.mjs <模組路徑> <匯出表名> <輸出.png> [倍率=4] [只看哪幾個,逗號分隔] [每列幾張]
   匯出表的格式：{ 名字: () => sprite } 或 { 名字: () => {w,h,data} }。 */
import { deflateSync } from 'node:zlib'; import { writeFileSync } from 'node:fs'; import { resolve } from 'node:path'; import { pathToFileURL } from 'node:url';
import { light } from '../../art/hd/core.js';
const [mod, table, out, sc = '4', only = '', per = '4'] = process.argv.slice(2);
if (!out) { console.error('用法：node tools/art/hd-preview.mjs <模組> <匯出表> <輸出.png> [倍率] [名字,名字] [每列幾張]'); process.exit(1); }
const T = (await import(pathToFileURL(resolve(mod)).href))[table], keys = only ? only.split(',') : Object.keys(T), k = +sc;
const im = keys.map(n => { const s = T[n](); return s.data ? s : light(s); });
const cols = Math.min(+per, im.length), cw = Math.max(...im.map(i => i.w)) + 4, ch = Math.max(...im.map(i => i.h)) + 4, W = cols * cw * k, H = Math.ceil(im.length / cols) * ch * k, raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const X = Math.floor(x / k), Y = Math.floor(y / k), i = im[Math.floor(Y / ch) * cols + Math.floor(X / cw)], a = X % cw - 2, b = Y % ch - 2; let c = (Math.floor(X / 8) + Math.floor(Y / 8)) % 2 ? [92, 104, 122] : [84, 96, 114];
  if (i && a >= 0 && b >= 0 && a < i.w && b < i.h) { const q = (b * i.w + a) * 4, al = i.data[q + 3] / 255; c = c.map((v, j) => v + (i.data[q + j] - v) * al); }
  const o = y * (W * 3 + 1) + 1 + x * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2];
}
const crcT = Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]); let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); const r = Buffer.alloc(b.length + 8); r.writeUInt32BE(d.length); b.copy(r, 4); r.writeUInt32BE(~c >>> 0, b.length + 4); return r; };
const hd = Buffer.alloc(13); hd.writeUInt32BE(W); hd.writeUInt32BE(H, 4); hd[8] = 8; hd[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hd), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}：${keys.join('、')}（${W}×${H}）`);
