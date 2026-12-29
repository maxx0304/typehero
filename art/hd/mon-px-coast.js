// 珊瑚海岸三隻魔物（B 案畫法：深色有色外框 1 格、左上光、少而大的塊面）。樣品，還沒進遊戲。
// 用幾何大形＋五階色塊畫，再補手擺的細節；輸出跟 mon-px-b.js 的 pxImageB 一樣是 { w, h, data }，朝左。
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

/* 機械蟹：沉船鐵甲拼成的重蟹。左邊一隻破城大鉗，右邊小鉗；甲殼像頭盔壓住一條發光的眼縫 */
function crab() {
  const s = canvas(76, 52);
  for (const [i, x] of [0, 1, 2].entries()) s.tube([[50 + x * 4, 36, 2.6], [60 + x * 5, 31 + x * 3, 2.4], [63 + x * 4, 41 + x, 1.8], [62 + x * 5, 47, 1]], 'steel', 'lr' + i, { b: -.28 });
  s.tube([[56, 27, 3], [64, 22, 2.6], [66, 17, 2.4]], 'steel', 'armR', { b: -.15 });
  s.poly([[61, 17], [62, 8], [66, 4], [67, 11], [70, 5], [74, 9], [72, 17], [67, 20]], 'rust', 2, 'clR'); s.poly([[70, 7], [73, 9], [71, 16], [68, 18]], 'rust', 3, '~clR2'); s.dot([[63, 9, 1, 6], [64, 7, 1, 3]], 'rust', 1, '~clR3');
  s.tube([[52, 14, 2.6], [53, 6, 2.6]], 'steel', 'pipe', { b: -.05 }); s.dot([[50, 4, 7, 2]], 'brass', 2, 'pipeTop'); s.dot([[50, 4, 3, 1]], 'brass', 0, '~pt');
  s.tube([[45, 13, 2], [45, 8, 2]], 'steel', 'pipe2', { b: -.05 }); s.dot([[43, 7, 5, 2]], 'brass', 2, 'pipeTop2');
  s.ball(44, 34, 18, 9, 'steel', 'belly', { b: -.35 });
  s.ball(43, 27, 22, 15, 'steel', 'shell', { b: .04, cut: (x, y) => y < 32 });
  s.poly([[21, 30], [65, 30], [62, 35], [25, 35]], 'rust', 2, 'rim'); s.dot([[23, 31, 40, 1]], 'rust', 1, '~rim1'); s.dot([[27, 34, 35, 1]], 'rust', 3, '~rim2');
  s.dot([[44, 12, 1, 18], [34, 14, 1, 7]], 'steel', 4, '~seam'); s.dot([[45, 13, 1, 16]], 'steel', 1, '~seam2');
  for (const x of [27, 33, 39, 46, 52, 58]) { s.dot([[x, 32, 2, 1]], 'brass', 0, '~rv'); s.dot([[x, 33, 2, 1]], 'brass', 3, '~rv'); }
  s.poly([[47, 17], [56, 19], [59, 26], [48, 26]], 'rust', 3, 'patch'); s.dot([[48, 18, 7, 1], [48, 19, 1, 6]], 'rust', 2, '~patch'); s.dot([[49, 20], [55, 21], [50, 24], [56, 24]], 'brass', 1, '~pr');
  s.poly([[20, 21], [41, 19], [41, 24], [23, 26]], 'steel', 1, 'brow'); s.dot([[23, 25, 17, 1]], 'steel', 3, '~brow'); s.dot([[24, 21, 8, 1]], 'steel', 0, '~brow2');
  s.poly([[24, 26], [40, 25], [39, 29], [26, 29]], 'steel', 4, 'slot'); s.raw([[25, 26, 14, 3]], '#241c34'); s.raw([[26, 27, 5, 1], [34, 27, 4, 1]], '#ffc24a'); s.raw([[27, 27, 2, 1], [35, 27, 2, 1]], '#fff2b8');
  for (const [i, x] of [0, 1, 2].entries()) s.tube([[31 + x * 7, 37, 2.6], [24 + x * 8, 41, 2.6], [23 + x * 8, 47, 1.4]], 'steel', 'll' + i, { b: -.02 });
  s.tube([[27, 33, 4], [18, 35, 4], [14, 31, 4]], 'steel', 'armL', { b: .04 }); s.ball(18, 35, 3.4, 3.4, 'brass', 'joint');
  s.poly([[25, 26], [27, 14], [22, 5], [13, 1], [5, 4], [1, 13], [7, 10], [12, 11], [15, 16], [14, 22]], 'rust', 2, 'claw');
  s.poly([[24, 9], [21, 5], [13, 2], [6, 5], [3, 9], [9, 6], [16, 8], [20, 14]], 'rust', 1, '~cl1'); s.dot([[9, 3, 8, 1], [6, 5, 3, 1], [17, 4, 3, 1]], 'rust', 0, '~cl2'); s.poly([[26, 15], [25, 26], [19, 25], [22, 18]], 'rust', 3, '~cl3');
  s.poly([[24, 25], [15, 22], [8, 22], [2, 17], [2, 24], [7, 30], [15, 33], [23, 31]], 'rust', 3, 'thumb'); s.poly([[3, 19], [8, 23], [15, 23], [22, 26], [14, 26], [6, 25]], 'rust', 1, '~th'); s.dot([[8, 30, 13, 1]], 'rust', 4, '~th2');
  s.dot([[8, 11, 2, 2], [12, 13, 2, 2], [6, 20, 2, 2], [11, 20, 2, 2]], 'bone', 1, 'tooth');
  s.dot([[20, 10, 2, 1], [22, 17, 2, 1], [18, 28, 2, 1]], 'brass', 0, '~cr'); s.dot([[20, 11, 2, 1], [22, 18, 2, 1], [18, 29, 2, 1]], 'brass', 3, '~cr');
  return s.done();
}

/* 海盜章魚：斷錨當武器的老船長。頭巾壓眉、獨眼半閉、臉上有疤 */
function octo() {
  const s = canvas(74, 60);
  const T = [[[46, 42, 5], [57, 44, 4.4], [66, 49, 3], [71, 45, 1.6]], [[42, 44, 5], [52, 51, 4], [62, 55, 2.6], [68, 54, 1.4]]];
  T.forEach((t, i) => s.tube(t, 'plum', 'tb' + i, { b: -.25 }));
  s.tube([[51, 34, 4.6], [61, 31, 3.8], [65, 22, 3], [60, 17, 2], [57, 20, 1.3]], 'plum', 'tu', { b: -.12 });
  s.ball(42, 22, 18, 18, 'plum', 'head', { b: .02 }); s.ball(36, 36, 15, 10, 'plum', 'face', { b: -.02 }); s.dot([[23, 32, 26, 1]], 'plum', 2, '~join');
  for (const [x, y, r] of [[52, 16, 2.4], [55, 25, 1.8], [47, 28, 1.6]]) s.ball(x, y, r, r, 'pale', '~sp' + x, { b: -.3 });
  s.poly([[24, 18], [28, 8], [38, 3], [50, 4], [58, 11], [60, 19], [48, 15], [34, 17], [24, 23]], 'cloth', 2, 'band'); s.poly([[28, 9], [38, 4], [46, 4], [38, 9], [29, 15], [25, 19]], 'cloth', 1, '~bd1'); s.dot([[33, 6, 5, 1], [30, 8, 3, 1]], 'cloth', 0, '~bd2'); s.poly([[52, 8], [58, 12], [59, 18], [50, 15]], 'cloth', 3, '~bd3');
  s.dot([[24, 20, 10, 2], [34, 18, 14, 2], [48, 17, 6, 2]], 'cloth', 3, '~hem');
  s.poly([[57, 13], [66, 8], [71, 11], [63, 15]], 'cloth', 2, 'kn1'); s.poly([[58, 16], [68, 17], [70, 22], [61, 19]], 'cloth', 3, 'kn2');
  s.poly([[37, 8], [42, 7], [43, 11], [38, 12]], 'bone', 1, 'skull'); s.raw([[38, 9, 1, 1], [41, 9, 1, 1]], '#6a2038');
  s.poly([[22, 23], [33, 24], [34, 28], [23, 26]], 'plum', 1, 'browL'); s.raw([[23, 27, 10, 4]], '#1e1430'); s.raw([[24, 28, 7, 2]], '#f6cc58'); s.raw([[24, 28, 7, 1]], '#c88a3c'); s.raw([[26, 28, 1, 2]], '#1e1430'); s.raw([[25, 29, 1, 1]], '#fff6cc');
  s.poly([[37, 24], [47, 23], [47, 30], [41, 32], [37, 29]], 'steel', 4, 'patch'); s.dot([[38, 24, 8, 1]], 'steel', 3, '~pt'); s.dot([[34, 24, 4, 1], [47, 26, 8, 1]], 'steel', 4, 'strap');
  s.dot([[33, 33, 1, 2], [34, 35, 1, 2], [35, 37, 1, 2]], 'pale', 1, '~scar'); s.poly([[21, 35], [31, 36], [30, 39], [22, 38]], 'plum', 4, 'mouth'); s.dot([[23, 36, 2, 2], [28, 37, 2, 2]], 'bone', 0, '~tooth');
  // 斷錨：直桿、橫桿、鉤
  s.tube([[8, 6, 1.6], [13, 47, 1.6]], 'steel', 'anchor'); s.dot([[3, 13, 14, 3]], 'brass', 2, 'bar'); s.dot([[3, 13, 14, 1]], 'brass', 0, '~bar');
  s.tube([[2, 40, 1], [4, 47, 2.2], [13, 51, 2.6], [21, 46, 2.2], [23, 39, 1]], 'steel', 'hook', { b: .05 }); s.ball(8, 4, 3, 3, 'brass', 'ringa', { cut: (x, y) => Math.hypot(x - 8, y - 4) > 1.2 });
  s.tube([[27, 42, 5], [18, 40, 4.4], [9, 34, 3.8], [5, 28, 3], [10, 24, 2.6], [15, 27, 1.8]], 'plum', 'tf', { b: .06 }); for (const [x, y] of [[20, 42], [15, 40], [10, 36]]) s.dot([[x, y, 2, 2]], 'pale', 1, '~su');
  s.tube([[32, 44, 5], [27, 51, 4], [19, 56, 2.8], [12, 56, 1.5]], 'plum', 'tl', { b: .04 }); for (const [x, y] of [[28, 53], [23, 56], [18, 57]]) s.dot([[x, y, 2, 1]], 'pale', 1, '~sv');
  s.tube([[40, 45, 5], [40, 53, 4], [34, 57, 2.4]], 'plum', 'tm', { b: 0 }); s.dot([[40, 56, 2, 1], [36, 58, 2, 1]], 'pale', 1, '~sw');
  return s.done();
}

/* 浮光水母：鐘形像騎士盔，盔緣有刺，裡面一道冷光；長觸手拖在下面 */
function jelly() {
  const s = canvas(56, 62);
  const w = (x, y0, y1, a, p) => { const o = []; for (let i = 0; i <= 8; i++) o.push([x + Math.sin(i * .9 + p) * a * i / 8 + i * .7, y0 + (y1 - y0) * i / 8, 2 - i * .17]); return o; };
  [[15, 29, 50, 3, 0], [38, 29, 53, 3, 2]].forEach((t, i) => s.tube(w(...t), 'teal', 'tb' + i, { b: -.3 }));
  [[20, 30, 59, 4, 1], [32, 30, 58, 4, 3]].forEach((t, i) => s.tube(w(...t), 'teal', 'tm' + i, { b: -.05 }));
  s.tube([[26, 28, 4], [27, 38, 3.4], [25, 46, 2.6], [29, 53, 1.4]], 'pale', 'core', { b: .1 }); s.tube([[31, 28, 3], [33, 38, 2.6], [31, 45, 1.4]], 'pale', 'core2', { b: -.1 });
  s.ball(27, 21, 23, 19, 'teal', 'bell', { b: .03, cut: (x, y) => y < 28 });
  s.poly([[24, 3], [30, 3], [32, 14], [31, 21], [23, 21], [22, 13]], 'teal', 1, 'ridge'); s.dot([[24, 4, 2, 13]], 'teal', 0, '~ri'); s.poly([[27, 1], [30, 4], [24, 4]], 'bone', 1, 'spike');
  s.dot([[13, 11, 5, 2], [11, 13, 3, 2], [10, 15, 2, 2]], 'teal', 0, '~hl'); s.ball(40, 14, 3, 2.4, 'teal', '~spot', { b: -.25 }); s.ball(43, 20, 2, 1.8, 'teal', '~spot2', { b: -.3 });
  s.poly([[6, 20], [48, 20], [47, 26], [40, 28], [14, 28], [7, 26]], 'teal', 4, 'visor'); s.raw([[9, 22, 32, 3]], '#14284a'); s.raw([[11, 23, 9, 1], [25, 23, 9, 1]], '#7affe4'); s.raw([[13, 23, 4, 1], [27, 23, 4, 1]], '#f4fff4'); s.raw([[13, 22, 5, 1], [27, 22, 5, 1]], '#3a9cac');
  for (const x of [4, 12, 20, 28, 36, 44]) { s.poly([[x, 27], [x + 7, 27], [x + 2, 33]], 'bone', x < 24 ? 1 : 2, 'sp' + x); }
  s.dot([[5, 26, 46, 2]], 'bone', 2, 'rim'); s.dot([[5, 26, 30, 1]], 'bone', 0, '~rim');
  return s.done();
}
export const MONPX_COAST = { crab, octo, jelly };
export const pxImageCoast = name => MONPX_COAST[name]();
