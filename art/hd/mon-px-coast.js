// 珊瑚海岸三隻魔物（B 案畫法：深色有色外框 1 格、左上光、少而大的塊面）。樣品，還沒進遊戲。
// 用幾何大形＋五階色塊畫，再補手擺的細節；輸出跟 mon-px-b.js 的 pxImageB 一樣是 { w, h, data }。
// 一律畫正面、左右對稱（老師 2026-12-29：側面看不清楚，魔物基本上是正面）；一隻只留兩三個大特徵。
const hex = c => parseInt(c.slice(1), 16);
/* 色階由亮到暗，最後一格是外框色 */
const RP = {
  steel: ['#e4f0ee', '#b4ccd2', '#8aa6b4', '#647e94', '#485a76', '#262c46'],
  rust: ['#ffd09a', '#f59a5c', '#dc6a40', '#ac4434', '#7a2c34', '#401a2c'],
  brass: ['#fff0b4', '#f4cc66', '#d29c40', '#9e6c34', '#6c4430', '#3c2428'],
  plum: ['#f0c0dc', '#cc8cbc', '#a4629e', '#7c4684', '#583266', '#2e1c40'],
  pale: ['#fff0dc', '#f0d0c0', '#d4a4a4', '#a87888', '#7a5270', '#3c2844'],
  cloth: ['#ffb08a', '#ee6a52', '#cc4040', '#982c3c', '#6a2038', '#38142a'],
  teal: ['#e0fff0', '#a0ecd8', '#62ccc4', '#3a9cac', '#2c6e90', '#1a3658'],
  bone: ['#fffae0', '#f4e2b4', '#d8bc90', '#ac8a74', '#7c5e60', '#3c2c3c']
};
function canvas(W, H) {
  const px = new Array(W * H).fill(null);   // {m, k, id}
  const set = (x, y, m, k, id) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = { m, k: Math.max(0, Math.min(4, k)), id }; };
  const tone = (nx, ny, b) => { const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = -nx * .5 - ny * .68 + nz * .5 + b; return l > .88 ? 0 : l > .62 ? 1 : l > .28 ? 2 : l > -.08 ? 3 : 4; };
  const S = {
    /** 橢圓球；cut(x,y) 回 false 就不畫 */
    ball(cx, cy, rx, ry, m, id, { b = 0, cut } = {}) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny <= 1 && (!cut || cut(x, y))) set(x, y, m, tone(nx * .92, ny * .92, b), id); } },
    /** 粗細會變的管子（觸手、手臂）：點 [x,y,r] */
    tube(pts, m, id, { b = 0 } = {}) {
      const best = new Map();
      for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2) || 1;
        for (let t = 0; t <= n; t++) { const f = t / n, cx = ax + (bx - ax) * f, cy = ay + (by - ay) * f, r = ar + (br - ar) * f;
          for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const nx = (x - cx) / r, ny = (y - cy) / r, d = nx * nx + ny * ny; if (d <= 1.02) { const k = y * W + x, o = best.get(k); if (!o || d < o[0]) best.set(k, [d, x, y, tone(nx * .9, ny * .9, b)]); } } } }
      best.forEach(([, x, y, k]) => set(x, y, m, k, id));
    },
    /** 平塊（甲片、布）：整塊一個色階 */
    poly(pts, m, k, id) {
      const ys = pts.map(p => p[1]);
      for (let y = Math.ceil(Math.min(...ys)); y <= Math.max(...ys); y++) { const xs = []; pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)); }); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) set(x, y, m, k, id); }
    },
    dot(list, m, k, id) { list.forEach(([x, y, w = 1, h = 1]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, m, k, id); }); },
    /** 直接指定顏色（眼睛、光點） */
    raw(list, c) { list.forEach(([x, y, w = 1, h = 1]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) px[(y + j) * W + x + i] = { c, id: 'raw' }; }); },
    /** 收尾：不同零件交界畫內線、外圈 1 格有色外框 → RGBA */
    done() {
      const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? px[y * W + x] : null), out = new Uint8ClampedArray(W * H * 4);
      const put = (x, y, c) => { const v = hex(c), i = (y * W + x) * 4; out[i] = v >> 16; out[i + 1] = v >> 8 & 255; out[i + 2] = v & 255; out[i + 3] = 255; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const p = at(x, y);
        if (p) { if (p.c) { put(x, y, p.c); continue; } const u = at(x, y - 1), l = at(x - 1, y), seam = [u, l].some(q => q && q.id !== p.id && q.id !== 'raw' && !(q.id + '').startsWith('~') && !(p.id + '').startsWith('~')); put(x, y, RP[p.m][seam ? 5 : p.k]); continue; }
        const lit = at(x, y + 1) || at(x + 1, y), dark = at(x, y - 1) || at(x - 1, y), n = lit || dark; if (!n || n.c) continue;
        put(x, y, RP[n.m][lit && !dark && n.k < 2 ? 4 : 5]);
      }
      return { w: W, h: H, data: out };
    }
  };
  return S;
}

/** 左右各畫一次：fn(f, 側)，f 把左半邊的 x 換到該側（光源照樣從左上打，所以不能直接翻圖） */
const both = (cx, fn) => { fn(x => x, 'L'); fn(x => 2 * cx - x, 'R'); };
const pts = (f, list) => list.map(([x, ...r]) => [f(x), ...r]);

/* 機械蟹：寬扁鐵殼、壓低的發光眼、兩隻舉高的大鉗 */
function crab() {
  const s = canvas(77, 50), C = 38;
  both(C, (f, k) => {
    [[[22, 33, 2.6], [12, 32, 2.4], [6, 40, 1.2]], [[24, 36, 2.6], [15, 38, 2.4], [11, 46, 1.2]], [[28, 38, 2.6], [22, 42, 2.4], [20, 48, 1.2]]].forEach((t, i) => s.tube(pts(f, t), 'steel', 'leg' + k + i, { b: -.15 }));
    s.tube(pts(f, [[22, 28, 3.4], [13, 27, 3.2], [11, 20, 3]]), 'steel', 'arm' + k);
    const x0 = f(11); s.ball(x0, 11, 10, 10.5, 'rust', 'claw' + k, { b: .05, cut: (x, y) => { const d = (x - x0) * (k === 'L' ? 1 : -1); return !(y < 12 && Math.abs(d - 1.5) < (13 - y) * .36); } });
  });
  s.ball(C, 29, 20, 13, 'steel', 'shell', { b: .06 });
  s.poly([[20, 33], [56, 33], [51, 40], [25, 40]], 'rust', 2, 'jaw'); s.dot([[23, 34, 31, 1]], 'rust', 1, '~jaw'); s.dot([[26, 39, 25, 1]], 'rust', 3, '~jaw2');
  for (const x of [27, 32, 37, 42, 47]) s.dot([[x, 36, 3, 2]], 'bone', x < 40 ? 0 : 1, 'tooth' + x);
  s.dot([[28, 19, 3, 2], [C - 1, 18, 3, 2], [46, 19, 3, 2]], 'brass', 1, 'rivet');
  both(C, f => { const e = [[24, 24], [36, 28], [36, 31], [25, 30]]; s.poly(pts(f, e), 'steel', 4, 'eye'); const x = (a, w) => Math.min(f(a), f(a + w - 1)); s.raw([[x(26, 9), 28, 9, 2], [x(26, 5), 27, 5, 1]], '#ffb63c'); s.raw([[x(30, 3), 28, 3, 2]], '#fff4c0'); });
  return s.done();
}

/* 海盜章魚：大圓頭、紅頭巾、一眼罩一眼兇，觸手往兩邊攤開，一隻舉彎刀 */
function octo() {
  const s = canvas(73, 58), C = 36;
  s.poly([[4, 25], [1, 15], [3, 6], [9, 1], [8, 9], [9, 17], [10, 25]], 'steel', 1, 'blade'); s.poly([[7, 8], [9, 2], [8, 9], [9, 17], [10, 25], [8, 25], [6, 16]], 'steel', 0, '~edge'); s.dot([[2, 25, 12, 2]], 'brass', 1, 'guard');
  both(C, (f, k) => {
    s.tube(pts(f, k === 'L' ? [[24, 37, 5], [14, 40, 4], [7, 36, 3.2], [7, 29, 2.4]] : [[24, 37, 5], [13, 39, 4], [6, 33, 3], [6, 26, 2.2], [11, 24, 1.4]]), 'plum', 'ta' + k, { b: -.05 });
    s.tube(pts(f, [[26, 41, 5], [16, 48, 4], [8, 51, 2.8], [4, 48, 1.4]]), 'plum', 'tb' + k, { b: .02 });
    s.tube(pts(f, [[31, 42, 5], [26, 51, 4], [19, 55, 2.4]]), 'plum', 'tc' + k, { b: .08 });
  });
  s.ball(C, 26, 19, 21, 'plum', 'head', { b: .05 });
  s.ball(C, 20, 20, 18, 'cloth', 'band', { b: .05, cut: (x, y) => y < 19 - Math.abs(x - C) * -.08 }); s.dot([[17, 19, 39, 2]], 'cloth', 3, 'hem');
  s.poly([[54, 17], [63, 12], [65, 17], [58, 20], [64, 24], [60, 27], [54, 21]], 'cloth', 2, 'knot');
  s.poly([[31, 8], [41, 8], [42, 13], [39, 16], [33, 16], [30, 13]], 'bone', 0, 'skull'); s.raw([[33, 11, 2, 2], [38, 11, 2, 2], [36, 14, 1, 2]], '#6a2038');
  s.poly([[21, 23], [34, 27], [33, 33], [23, 33]], 'plum', 4, 'eye'); s.raw([[23, 28, 10, 4], [23, 26, 5, 2]], '#ffd05a'); s.raw([[28, 28, 3, 4]], '#2e1c40'); s.raw([[24, 28, 2, 1]], '#fffbe0');
  s.poly([[51, 23], [38, 27], [39, 33], [44, 35], [50, 32]], 'steel', 4, 'patch'); s.dot([[42, 27, 6, 1]], 'steel', 3, '~patch');
  s.poly([[28, 38], [44, 38], [41, 43], [31, 43]], 'plum', 4, 'mouth'); for (const x of [30, 34, 38, 41]) s.dot([[x, 39, 2, 2]], 'bone', 0, '~tooth');
  return s.done();
}

/* 浮光水母：大傘、兩隻斜斜的發光眼、左右對稱的長觸手 */
function jelly() {
  const s = canvas(57, 60), C = 28;
  both(C, (f, k) => {
    s.tube(pts(f, [[10, 27, 2.4], [6, 35, 2.2], [9, 43, 1.8], [4, 51, 1]]), 'teal', 'ta' + k, { b: -.12 });
    s.tube(pts(f, [[17, 28, 2.8], [14, 38, 2.4], [18, 47, 2], [13, 57, 1]]), 'teal', 'tb' + k);
    s.tube(pts(f, [[24, 28, 3.6], [22, 37, 3.2], [25, 45, 2.4], [22, 52, 1.2]]), 'pale', 'tc' + k, { b: .1 });
  });
  s.ball(C, 22, 25, 20, 'teal', 'bell', { b: .06, cut: (x, y) => y < 28 });
  for (let i = 0; i < 7; i++) s.ball(5 + i * 7.7, 28, 4, 3.4, 'bone', 'rim' + i, { b: i > 4 ? -.15 : .1 });
  s.dot([[13, 9, 7, 2], [11, 11, 4, 3]], 'teal', 0, '~hl'); for (const [x, y, r] of [[28, 7, 2.4], [38, 10, 2], [45, 16, 1.8]]) s.ball(x, y, r, r, 'teal', '~sp' + x, { b: -.55 });
  both(C, f => { s.poly(pts(f, [[11, 14], [25, 19], [24, 24], [14, 23]]), 'teal', 4, 'eye'); const x = (a, w) => Math.min(f(a), f(a + w - 1)); s.raw([[x(14, 5), 18, 5, 2], [x(15, 9), 20, 9, 2]], '#fff3a0'); s.raw([[x(19, 3), 20, 3, 2]], '#ffffff'); });
  return s.done();
}
export const MONPX_COAST = { crab, octo, jelly };
export const pxImageCoast = name => MONPX_COAST[name]();
