// 村莊裡的主角與村民：都用 hero-walk.js 的 32×44 小人，村民再加鬍子、法杖、鐵鎚。
// 那組是給「一格 32 像素」的世界畫的；這張地圖一格 48 像素，所以在打光之前把零件圖放大 1.5 倍（描邊在最後的尺寸才算，維持 1 像素）。
import { sprite, light, rampOf } from './core.js';
import { heroWalk, WALK_W, WALK_H } from './hero-walk.js';
import { LOOK } from './village-walk-build.js';

/* Scale3x 再隔點取樣＝1.5 倍，斜邊比直接放大平順 */
function up15(s) {
  const { w, h, px } = s, W = w * 3 / 2, H = h * 3 / 2, out = sprite(W, H);
  const at = (x, y) => px[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const same = (a, b) => a === b || (!!a && !!b && a.m === b.m && a.id === b.id);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const bx = X * 2 + 1, by = Y * 2 + 1, x = bx / 3 | 0, y = by / 3 | 0, i = bx % 3, j = by % 3;
    const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), G = at(x - 1, y + 1), I = at(x + 1, y + 1), K = at(x, y + 1);
    let p = E;
    if (!same(B, K) && !same(D, F)) {
      const DB = same(D, B), BF = same(B, F), DK = same(D, K), KF = same(K, F);
      if (i === 0 && j === 0) p = DB ? D : E;
      else if (i === 2 && j === 0) p = BF ? F : E;
      else if (i === 0 && j === 2) p = DK ? D : E;
      else if (i === 2 && j === 2) p = KF ? F : E;
      else if (i === 1 && j === 0) p = (DB && !same(E, C)) || (BF && !same(E, A)) ? B : E;
      else if (i === 0 && j === 1) p = (DB && !same(E, G)) || (DK && !same(E, A)) ? D : E;
      else if (i === 2 && j === 1) p = (BF && !same(E, I)) || (KF && !same(E, C)) ? F : E;
      else if (i === 1 && j === 2) p = (DK && !same(E, I)) || (KF && !same(E, G)) ? K : E;
    }
    out.px[Y * W + X] = p;
  }
  return out;
}

/* 走路小人整個人往下放了 4 格畫，加零件時要跟著加 */
const Y = 4;
const poly = (s, pts, m, id, bias = 0) => s.poly(pts.map(([x, y]) => [x, y + Y]), { m, id, bias, flat: 1 });
const rod = (s, pts, m, id) => s.tube(pts.map(([x, y, r]) => [x, y + Y, r]), { m, id, straight: true });

const EXTRA = {
  elder(s) {
    const beard = rampOf('#e8e8f0');
    rod(s, [[25.5, 12, .9], [26, 37, .9]], 'wood', 'staff');
    s.ell(25.5, 11 + Y, 2.6, 2.6, { m: 'gold', id: 'knob', glow: .5 });
    poly(s, [[10, 17], [13, 18.5], [19, 18.5], [22, 17], [21, 23], [16, 28], [11, 23]], beard, 'beard');
    poly(s, [[12, 17], [16, 18], [20, 17], [18, 19.5], [14, 19.5]], beard, 'stache', .2);
  },
  smith(s) {
    const beard = rampOf('#5a3a22');
    poly(s, [[9, 16.5], [13, 18.5], [19, 18.5], [23, 16.5], [22, 22], [16, 25], [10, 22]], beard, 'beard', -.1);
    poly(s, [[12, 23], [20, 23], [21, 31], [11, 31]], rampOf('#8a5a34'), 'apron', .1);
    rod(s, [[25, 26, 1], [28, 16, 1]], 'wood', 'haft');
    poly(s, [[24.5, 12], [31, 14], [30, 19], [23.5, 17]], rampOf('#9aa4b4'), 'hammer', .1);
  }
};
const LOOKS = { elder: { style: 'short' }, kid: { body: 'f' }, smith: {} };

/* 小朋友矮一截：抽掉幾排身體和腿的像素，頭不動（大頭小身體才像小孩） */
function shorter(img, rows) {
  const { w, h, data } = img, out = new Uint8ClampedArray(data.length);
  let to = h - 1;
  for (let y = h - 1; y >= 0 && to >= 0; y--) { if (rows.includes(y)) continue; out.set(data.subarray(y * w * 4, (y + 1) * w * 4), to-- * w * 4); }
  return { w, h, data: out };
}

export function npcWalk(id, look, mode = 'idle', f = 0) {
  const s = heroWalk({ ...look, ...LOOKS[id] }, 'down', 0, true), talk = mode === 'talk' && f === 0;
  EXTRA[id]?.(s);
  /* 說話只開一條小小的深色嘴縫；畫大了像吐舌頭 */
  if (talk) s.dots([[15, 19 + Y], [16, 19 + Y]], '#2a1626', 0);
  const img = light(up15(s), LOOK);
  return id === 'kid' ? shorter(img, [39, 40, 44, 50, 53, 56, 57]) : img;
}
/** 主角一格；step 是 null＝站著 */
export const heroCell = (look, dir, step) => light(up15(heroWalk(look, dir, step || 0, step === null)), LOOK);
/* 放大後的格子大小與腳底位置，畫面照這個擺 */
export const CELL = { w: WALK_W * 1.5, h: WALK_H * 1.5, ox: 24, oy: 63 };
