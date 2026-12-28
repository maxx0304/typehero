// HD-2D 魔物動作引擎：照 anim-data 的設定一格一格「重新打點、打光」，裁成固定大小的格圖，播放時只貼圖。
// 不碰 DOM，node 也能出連格圖。關節靠 rig.js 的分組轉動。
import { light, noise } from './core.js';
import { PAD_X, PAD_T, PAD_B } from './rig.js';
import { ANIM, ACTIONS } from './anim-data.js';

const W = 96 + PAD_X * 2, H = 80 + PAD_T + PAD_B;
export const MONSTERS = Object.keys(ANIM);
export { ACTIONS };

const warm = p => p && p.glow >= .5 && !p.fix && /^#f|^#e/.test(p.r[1]) && parseInt(p.r[1].slice(5), 16) < 170;
/* 火舌一欄一欄長高、縮短 1～2 格 */
function flicker(s, f) {
  const out = s.px.slice(), { w, h } = s;
  for (let x = 0; x < w; x++) {
    const n = noise(x * .55, f * 3.7);
    for (let y = 2; y < h; y++) {
      const i = y * w + x, p = s.px[i]; if (!warm(p) || s.px[i - w]) continue;
      if (n > .55) { out[i - w] = p; if (n > .72) out[i - 2 * w] = p; } else if (n < .34) out[i] = null;
    }
  }
  return { w, h, px: out };
}

const MARKS = {
  anger: [['.##.##.', '#..#..#', '##...##', '.......', '##...##', '#..#..#', '.##.##.'], '#ff4a3a'],
  z: [['#####', '#####', '..##.', '.##..', '#####', '#####'], '#e8ecff']
};
function stamp(img, kind, x, y) {
  const [rows, color] = MARKS[kind], rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  const at = (dx, dy, c) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < img.w && Y < img.h) img.data.set([...c, 255], (Y * img.w + X) * 4); };
  const on = (c, r) => rows[r]?.[c] === '#';
  for (let r = -1; r <= rows.length; r++) for (let c = -1; c <= rows[0].length; c++) if (!on(c, r) && (on(c - 1, r) || on(c + 1, r) || on(c, r - 1) || on(c, r + 1))) at(c, r, [32, 14, 34]);
  rows.forEach((row, r) => [...row].forEach((ch, c) => ch === '#' && at(c, r, rgb)));
}

function renderFrame(fn, cfg, F, i) {
  let s = fn(F.pose);
  if (F.flick) s = flicker(s, F.flick);
  if (F.dim) s = { w: s.w, h: s.h, px: s.px.map(p => p && p.glow ? { ...p, glow: p.glow * F.dim, b: p.b - (1 - F.dim) * .25 } : p) };
  const img = light(s);
  if (F.flash || F.red) for (let q = 0; q < img.data.length; q += 4) {
    if (!img.data[q + 3]) continue;
    /* 受擊刷白照原色亮度打折：整隻一起刷會變成半透明的白影，深色輪廓要留著才看得出是哪一隻 */
    const lum = img.data[q] * .3 + img.data[q + 1] * .59 + img.data[q + 2] * .11;
    const to = F.flash ? [255, 248, 232] : [255, 60, 40], k = F.flash ? F.flash * .45 * Math.max(0, Math.min(1, (lum - 45) / 60)) : F.red;
    for (let j = 0; j < 3; j++) img.data[q + j] += (to[j] - img.data[q + j]) * k;
  }
  // 整隻的位移在這裡一次做掉，播放端只要固定位置貼圖
  const out = { w: img.w, h: img.h, data: new Uint8ClampedArray(img.data.length) };
  let clipped = false;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const q = (y * img.w + x) * 4; if (!img.data[q + 3]) continue;
    const X = x + (F.dx || 0), Y = y + (F.dy || 0);
    if (x === 0 || y === 0 || x === img.w - 1 || y === img.h - 1 || X < 0 || Y < 0 || X >= img.w || Y >= img.h) clipped = true;
    else out.data.set(img.data.subarray(q, q + 4), (Y * img.w + X) * 4);
  }
  if (F.mark) stamp(out, 'anger', PAD_X + cfg.mark[0] + (i % 2), PAD_T + cfg.mark[1]);
  if (F.z) stamp(out, 'z', PAD_X + cfg.zzz[0] + F.z * 3, PAD_T + cfg.zzz[1] - F.z * 4);
  return Object.assign(out, { ms: F.ms, clipped });
}

/** 一格算一次就讓出去（網頁用）；最後回傳 {w,h,ox,oy,bytes,clipped,frames:{動作:[{w,h,data,ms}]}}。
    ox、oy＝原本 96×80 畫布左上角在格圖裡的位置 */
export function* builder(name, fn) {
  const cfg = ANIM[name], all = {};
  for (const a of ACTIONS) {
    all[a] = [];
    const list = cfg.frames(a);
    for (let i = 0; i < list.length; i++) { all[a].push(renderFrame(fn, cfg, list[i], i)); yield; }
  }
  const flat = Object.values(all).flat();
  let x0 = PAD_X, x1 = PAD_X + 95, y0 = PAD_T, y1 = PAD_T + 79;
  for (const f of flat) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  for (const a of ACTIONS) all[a] = all[a].map(f => {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) data.set(f.data.subarray(((y + y0) * f.w + x0) * 4, ((y + y0) * f.w + x0 + w) * 4), y * w * 4);
    return { w, h, data, ms: f.ms };
  });
  return { w, h, ox: PAD_X - x0, oy: PAD_T - y0, bytes: w * h * 4 * flat.length, clipped: flat.filter(f => f.clipped).length, frames: all };
}
export function build(name, fn) { const g = builder(name, fn); for (;;) { const r = g.next(); if (r.done) return r.value; } }
