// 可走路村莊的地面底圖（village-walk）：照 data/village.js 的格子座標由上往下畫，跟碰撞資料一格對一格。不碰 DOM。
import { rng } from './core.js';
import { noise, hex, mix, clamp, pick } from './scene.js';
import { VILLAGE as V } from '../../data/village.js';

export const T = 48;
/* 地圖外圈補樹林：1920×1080 比地圖（1536×1056）大，邊緣不能露黑 */
export const MX = 4 * T, MY = 5 * T;   // 上下多留 5 格：手機直式才鋪得滿
export const BASE_W = V.cols * T + MX * 2, BASE_H = V.rows * T + MY * 2;

const P = l => l.map(hex);
/* 降彩度、拉明暗：枯草、夯土、暗水 */
const GRASS = P(['#161e24', '#232e2a', '#354030', '#4c5638', '#6c6a42', '#8e8452']), STONE = P(['#2a2634', '#403a46', '#5c5456', '#7c726a', '#9e8e76', '#beac8a']);
const SAND = P(['#2e2228', '#4a3636', '#665040', '#846a50', '#a48a66']), WATER = P(['#101828', '#1a2a3e', '#284050', '#426462', '#a08878']);
const PLANK = P(['#241820', '#42302c', '#604636', '#806042', '#a48458']), PLATEAU = P(['#24222e', '#343040', '#48424c', '#60585a', '#7a7068']);
const DARK = hex('#181438');

/* 到最近小路的距離（格）。先在粗格點算好再內插，逐像素算會慢十幾倍 */
function roadField() {
  const step = 8, cw = Math.ceil(BASE_W / step) + 2, ch = Math.ceil(BASE_H / step) + 2, f = new Float32Array(cw * ch);
  const seg = V.roads.flatMap(p => p.slice(1).map((b, i) => [p[i][0] + .5, p[i][1] + .5, b[0] + .5, b[1] + .5]));
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
    const tx = (i * step - MX) / T, ty = (j * step - MY) / T; let m = 9;
    for (const [ax, ay, bx, by] of seg) { const vx = bx - ax, vy = by - ay, t = clamp(((tx - ax) * vx + (ty - ay) * vy) / (vx * vx + vy * vy || 1)), d = Math.hypot(tx - ax - vx * t, ty - ay - vy * t); if (d < m) m = d; }
    f[j * cw + i] = m;
  }
  return (x, y) => { const u = x / step, v = y / step, i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * cw + i; return (f[q] * (1 - a) + f[q + 1] * a) * (1 - b) + (f[q + cw] * (1 - a) + f[q + cw + 1] * a) * b; };
}

let roads;

/* 圓石：一塊一塊錯位排，縫壓暗、左上緣提亮，才看得出是立體的 */
function cobble(tx, ty, sun, x, y, pal = STONE, k = 3) {
  const row = Math.floor(ty * k), u = tx * k * .85 + (row % 2) * .5 + noise(tx * 3, ty * 3) * .22, id = noise(Math.floor(u) * 5.3, row * 7.7), fx = u % 1, fy = (ty * k) % 1;
  const gap = fx < .09 || fy < .12, lip = !gap && (fy < .26 || fx < .2), low = fy > .86;
  return pick(pal, .44 + sun * .32 + (id - .5) * .46 - (gap ? .3 : 0) + (lip ? .1 : 0) - (low ? .07 : 0), x, y);
}

/** 只畫 [x0,y0,w,h] 這一塊（分塊畫出來跟整張畫逐像素相同）。回傳 {x,y,w,h,data}；shadows＝[x,y,rx,ry]（底圖座標），先烤進地面 */
export function paintGround(shadows, rect) { const it = groundSteps(shadows, rect); let r; do r = it.next(); while (!r.done); return r.value; }
/** 同一件事，每畫幾列停一下，讓沒有 Worker 的主畫面不會卡住 */
export function* groundSteps(shadows = [], [x0, y0, W, H] = [0, 0, BASE_W, BASE_H]) {
  const data = new Uint8ClampedArray(W * H * 4), road = roads || (roads = roadField()), x1 = x0 + W, y1 = y0 + H;
  const cl = V.cliff, ck = V.creek, pd = V.pond, pl = V.plaza, R = pl.r / 16;
  const pcx = (pd.x0 + pd.x1 + 1) / 2, pcy = (pd.y0 + pd.y1 + 1) / 2, prx = (pd.x1 - pd.x0 + 1) / 2, pry = (pd.y1 - pd.y0 + 1) / 2;
  yield;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (x === x0 && y > y0 && (y - y0) % 40 === 0) yield;
    const tx = (x - MX) / T, ty = (y - MY) / T, sun = clamp(1.05 - Math.hypot((tx + 2) / 34, (ty + 1) / 27));
    const n = noise(tx * 1.3, ty * 1.3) - .5, fine = noise(x * .22, y * .26) - .5;
    const stairs = tx >= cl.stairs.x0 && tx < cl.stairs.x1 + 1;
    let c;
    if (ty >= cl.y && ty < cl.y + 1) {
      const d = ty - cl.y;
      if (stairs) { const step = (d * 4) % 1; c = pick(STONE, step < .18 ? .95 : step > .82 ? .22 : .62 - step * .16 + fine * .1, x, y); }
      else if (d < .2) c = pick(STONE, d < .06 ? 1 : .8 + fine * .2, x, y);
      else { const row = Math.floor((d - .2) * 4), u = tx * 1.6 + (row % 2) * .5, gap = u % 1 < .05 || ((d - .2) * 4) % 1 < .12; c = pick(STONE, .3 + sun * .2 + (noise(Math.floor(u) * 3.1, row * 9.7) - .5) * .3 - d * .14 - (gap ? .22 : 0) + fine * .12, x, y); }
    } else {
      const bridge = ty >= ck.bridge.y0 && ty < ck.bridge.y1 + 1 && tx >= ck.x0 - .3 && tx < ck.x1 + 1.3;
      const creek = ty >= ck.y0 && tx >= ck.x0 + .08 + Math.sin(ty * 2.1) * .06 && tx < ck.x1 + .92 + Math.sin(ty * 2.1 + 1) * .06;
      const e = (((tx - pcx) / prx) ** 4 + ((ty - pcy) / pry) ** 4) + n * .12, pond = e < 1;
      const pdist = Math.hypot(tx - pl.x, ty - pl.y);
      if (bridge) {
        const edge = ty - ck.bridge.y0 < .22 || ck.bridge.y1 + 1 - ty < .22, board = (x % 12) < 2;
        c = pick(PLANK, (edge ? .86 : .56 + (noise(Math.floor(x / 12) * 4.3, 1) - .5) * .3) - (board ? .4 : 0) + fine * .16, x, y);
      } else if (creek || pond) {
        if (pond && !creek && e > .78) c = pick(STONE, .66 + fine * .7, x, y);
        else { const flow = noise(x * .045 + (creek ? y * .012 : 0), y * .13); c = flow > .82 ? hex('#426462') : pick(WATER, .34 + (flow - .5) * .38 + sun * .14, x, y); }
        /* 上緣（靠北的岸）壓一道暗影，水面才有深度 */
        if (pond && !creek && (((tx - pcx) / prx) ** 4 + ((ty - .22 - pcy) / pry) ** 4) + n * .12 >= 1) c = mix(c, DARK, .34);
      } else if (ty >= ck.y0 && tx >= ck.x0 - .18 && tx < ck.x1 + 1.18) c = pick(STONE, .52 + fine * .7 + sun * .1, x, y);
      else if (ty >= cl.y + 1 && pdist < R) {
        const ring = Math.floor(pdist * 2.6), ang = Math.atan2(ty - pl.y, tx - pl.x) * (3 + ring * 1.9), seam = (pdist * 2.6) % 1 < .11 || ((ang % 1) + 1) % 1 < .09 || pdist > R - .22;
        c = pick(STONE, .57 + sun * .22 + (noise(ring * 4.1, Math.floor(ang) * 2.3) - .5) * .38 - (seam ? .24 : 0) + fine * .08, x, y);
      } else if (ty < cl.y) {
        const out = Math.max(3.2 - tx, tx - 28.8, 1.4 - ty);
        if (road(x, y) < .55) c = cobble(tx, ty, sun + .16, x, y, STONE, 2.6);
        else if (out > .12) c = pick(GRASS, .4 + sun * .3 + n * .3 + fine * .22, x, y);
        else if (out > -.14) c = pick(STONE, .86 + fine * .2, x, y);
        else { const row = Math.floor(ty * 1.5), u = tx * .9 + (row % 2) * .5, seam = u % 1 < .035 || (ty * 1.5) % 1 < .06; c = pick(PLATEAU, .55 + sun * .3 + (noise(Math.floor(u) * 4.1, row * 6.3) - .5) * .16 - (seam ? .26 : 0) + fine * .08, x, y); }
      } else if (road(x, y) < .52 + n * .2) c = cobble(tx, ty, sun, x, y);
      else if (road(x, y) < .66 + n * .2) c = pick(SAND, .34 + sun * .26 + fine * .4, x, y);
      else if (tx >= 24) c = pick(SAND, .52 + sun * .26 + n * .34 + fine * .22, x, y);
      else c = pick(GRASS, .36 + sun * .34 + n * .46 + fine * .22, x, y);
      if (ty < cl.y + 1.45 && ty >= cl.y + 1 && !stairs) c = mix(c, DARK, .42 * clamp((cl.y + 1.45 - ty) * 3));
    }
    /* 地圖邊緣到外圈樹林：用雜訊把交界咬成不規則的，不然地圖看起來像一張貼上去的長方形（只改顏色，能不能走照舊） */
    const inside = Math.min(tx, V.cols - tx, ty + .5, V.rows - ty);
    if (inside < 1.6) {
      const w = (.9 - inside) * .6 + (noise(tx * 1.9 + 7, ty * 1.9) - .5) * 1.1 + fine * .25;
      if (w > .12) { const forest = pick(GRASS, .18 + sun * .2 + n * .4 + fine * .3, x, y); c = w > .42 ? forest : mix(c, forest, .55); }
    }
    const i = ((y - y0) * W + x - x0) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  yield;
  decorate(data, road, [x0, y0, W, H]);
  const dk = [20, 16, 60];
  for (const [cx, cy, rx, ry] of shadows) for (let y = Math.max(y0, cy - ry | 0); y < Math.min(y1, cy + ry); y++) for (let x = Math.max(x0, cx - rx | 0); x < Math.min(x1, cx + rx); x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d >= 1) continue; const a = d < .7 ? .46 : .26, i = ((y - y0) * W + x - x0) * 4; for (let j = 0; j < 3; j++) data[i + j] += (dk[j] - data[i + j]) * a;
  }
  return { x: x0, y: y0, w: W, h: H, data };
}

/* 草叢、小花、碎石、蓮葉、花圃：用幾格的圖樣蓋上去，地面才不會是一片雜訊 */
function decorate(data, road, [x0, y0, W, H]) {
  const R = rng(44), pcx = (V.pond.x0 + V.pond.x1 + 1) / 2, pcy = (V.pond.y0 + V.pond.y1 + 1) / 2;
  const px = (x, y, c) => { x = (x | 0) - x0; y = (y | 0) - y0; if (x >= 0 && y >= 0 && x < W && y < H) { const i = (y * W + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; } };
  const stamp = (x, y, rows, cols) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') px(x + i * 2, y + j * 2, cols[ch]); if (ch !== '.') { px(x + i * 2 + 1, y + j * 2, cols[ch]); px(x + i * 2, y + j * 2 + 1, cols[ch]); px(x + i * 2 + 1, y + j * 2 + 1, cols[ch]); } }));
  const TUFT = ['a...a', '.a.a.', 'babab', '.bbb.'], BONE = ['aa...', '.abb.', '...aa', '..c..'], PEBBLE = ['.aa.', 'abbb', '.cc.'];
  const tuftC = { a: hex('#948a52'), b: hex('#232e2a') }, dryC = { a: hex('#a48a66'), b: hex('#4a3636') }, pebC = { a: hex('#9e8e76'), b: hex('#7c726a'), c: hex('#2a2634') }, boneC = { a: hex('#d6c19c'), b: hex('#a98f78'), c: hex('#473a42') };
  const grassAt = (tx, ty) => ty > V.cliff.y + 1.4 && tx < V.creek.x0 - .4 && Math.hypot(tx - V.plaza.x, ty - V.plaza.y) > V.plaza.r / 16 + .3 && Math.hypot((tx - pcx) / 2.8, (ty - pcy) / 2.3) > 1;
  for (let k = 0; k < 2600; k++) {
    const tx = R() * V.cols, ty = R() * V.rows, x = MX + tx * T, y = MY + ty * T, kind = R();
    if (road(x, y) < .75) continue;
    if (grassAt(tx, ty)) { if (kind < .7) stamp(x, y, TUFT, tuftC); else if (kind < .84) stamp(x, y, TUFT, dryC); else if (kind < .86) stamp(x, y, BONE, boneC); else stamp(x, y, PEBBLE, pebC); }
    else if (tx >= V.creek.x1 + 1.4 && ty > V.cliff.y + 1.4 && kind < .18) stamp(x, y, PEBBLE, pebC);
  }
  /* 水池蓮葉與蘆葦 */
  [[1.2, 18.6], [3.3, 19.8], [3.6, 18.2]].forEach(([tx, ty], i) => stamp(MX + tx * T, MY + ty * T, i ? ['.aaaa.', 'aaabaa', 'aabaaa', '.aaaa.'] : ['.aaaa.', 'aaabaa', 'aaaaaa', '.aaaa.'], { a: hex('#354030'), b: hex('#1a2a3e') }));
  [[.2, 17.3], [.8, 20.6], [4.4, 20.5], [4.5, 17.4], [.1, 19]].forEach(([tx, ty]) => { for (let i = 0; i < 6; i++) { const x = MX + tx * T + i * 5, y = MY + ty * T + (i % 3) * 4; for (let j = 0; j < 16; j++) { px(x, y - j, hex('#6c6a42')); px(x + 1, y - j, hex('#354030')); } for (let j = 14; j < 20; j++) { px(x, y - j, hex('#8c5450')); px(x + 1, y - j, hex('#64384c')); } } });
  /* data 的花圃位置：改成一叢枯草和碎骨 */
  for (const d of V.decor) if (d.k === 'flowers') for (let i = 0; i < 9; i++) stamp(MX + (d.x + R() * .85) * T, MY + (d.y + .15 + R() * .7) * T, i % 3 ? TUFT : PEBBLE, i % 3 ? tuftC : pebC);
}
