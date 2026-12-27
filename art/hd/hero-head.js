// 主角的頭（正面與 3/4 背側）。約 2.6 頭身：頭頂 y≈10、下巴 y≈37、腳底 y≈76。
// 頭髮的形狀在 hero-hair.js。
import { eye, hat } from './hero-kit.js';
import { base, dark, light, hairBack, hairFront, spikes } from './hero-hair.js';

export const BACK = { x: 40, y: 24, r: 13.5 }, FRONT = { x: 32, y: 24, r: 13.5 };

export function headBack(s, C, { eyes = 'open' } = {}) {
  const { L, skin, trim } = C, f = L.body === 'f', st = L.style, bare = L.helm === 'none';

  // ── 臉：一列一列給左緣，鼻子只凸 1 格、臉頰是圓的
  const edge = f ? [27, 27, 27, 27, 27, 26, 27, 27, 29, 30, 32, 34] : [27, 27, 27, 27, 27, 26, 27, 27, 28, 29, 31, 33];
  const y0 = 25;
  s.part(24, 19, 44, y0 + edge.length, (x, y) => {
    const r = Math.floor(y), l = r < y0 ? 27 : edge[r - y0]; if (l === undefined || x < l || x > 43 - Math.max(0, r - 32) * 1.2) return null;
    const u = Math.max(-1, Math.min(1, (x - 34) / 11)), v = (y - 28) / 12;
    return { n: [u * .7, v * .7, .75], u, v };
  }, { m: skin, id: 'face', glow: .25 });

  hairBack(s, C);
  if (bare) {
    if (st === 'spiky') spikes(s, C, [[[30, 15], [22, 7], [37, 11]], [[36, 11], [34, 2], [44, 11]], [[43, 11], [52, 3], [50, 14]], [[49, 13], [62, 13], [54, 22]], [[54, 20], [62, 29], [53, 29]]]);
    else if (st !== 'bun') base(s, C, [[39, 11], [35, 8.8], [44, 10.5]]);
    if (st === 'bun') { s.ell(45, 9, 6.6, 5.8, { m: C.hair, id: 'bun', flat: .5 }); s.tube([[40, 12.5, 1.1], [45, 14.6, 1.3], [50, 13, 1.1]], { m: trim, id: 'tie' }); }
  }
  if (st === 'pony') {
    base(s, C, [[49, 15], [58, 18], [63, 27], [63, 37], [58, 49], [57, 40], [52, 45], [54, 33], [52, 24], [48, 20]], 'pony');
    dark(s, C, [[[55, 20], [60, 30], [58, 49], [57, 34]]], 'pony'); light(s, C, [[[51, 17], [58, 20], [61, 27], [56, 23]]], 'pony');
    s.ell(50.5, 18, 2.6, 3.4, { m: trim, id: 'tie' });
  }

  // ── 五官（耳朵蓋在鬢髮後緣上）
  if (L.helm !== 'hood' && L.helm !== 'cat' && st !== 'long' && !(f && st === 'short')) { s.ell(40.5, 30, 2.2, 3, { m: skin, id: 'ear', flat: .3 }); s.dots([[40, 29], [40, 30], [41, 31]], skin[4], 0); }
  eye(s, 29, 25, -1, f, eyes);
  s.dots([[29, 23], [30, 23], [31, 23]], C.hair[4], 0);
  s.dots([[31, 31], [32, 31], [33, 31]], '#f4948c', 0);
  s.dots(eyes === 'happy' ? [[28, 33], [29, 33], [29, 34]] : [[28, 33], [29, 33]], skin[4], 0);
  hat(s, C, BACK.x, BACK.y, BACK.r, true);
}

/* 正面分兩段：身後的髮要畫在身體之前 */
export function hairBehind(s, C) {
  const { L, trim } = C, f = L.body === 'f', st = L.style, x = FRONT.x;
  if (st === 'long') {
    base(s, C, [[x - 13, 18], [x + 13, 18], [x + 17, 36], [x + 19, 54], [x + 13, 50], [x + 10, 56], [x + 6, 46], [x - 6, 46], [x - 10, 56], [x - 13, 50], [x - 19, 54], [x - 17, 36]], 'back');
    dark(s, C, [-1, 1].map(k => [[x + k * 12, 26], [x + k * 15, 40], [x + k * 10, 56], [x + k * 9, 40]]), 'back');
  }
  if (st === 'pony') { base(s, C, [[x + 9, 12], [x + 18, 16], [x + 23, 27], [x + 22, 38], [x + 17, 47], [x + 17, 39], [x + 13, 43], [x + 15, 30], [x + 11, 20]], 'pony'); dark(s, C, [[[x + 15, 19], [x + 20, 30], [x + 17, 47], [x + 17, 32]]], 'pony'); s.ell(x + 12, 15, 2.8, 3, { m: trim, id: 'tie' }); }
  if (st === 'bun' && L.helm === 'none') [-1, 1].slice(f ? 0 : 1).forEach(k => s.ell(x + k * (f ? 11 : 8), 11, 5.6, 5.2, { m: C.hair, id: 'bun' + k, flat: .5 }));
  if (f && st === 'short') { base(s, C, [[x - 13, 18], [x + 13, 18], [x + 17, 32], [x + 15, 42], [x + 8, 38], [x - 8, 38], [x - 15, 42], [x - 17, 32]], 'back'); dark(s, C, [-1, 1].map(k => [[x + k * 12, 24], [x + k * 16, 33], [x + k * 15, 42], [x + k * 11, 36]]), 'back'); }
}

export function headFront(s, C, { eyes = 'open' } = {}) {
  const { L, skin, trim } = C, f = L.body === 'f', st = L.style, x = FRONT.x;
  [-1, 1].forEach(k => s.ell(x + k * 12.5, 29, 2.4, 3, { m: skin, id: 'ear', flat: .3 }));
  /* 男生下顎寬一點、下巴平；女生圓臉收尖 */
  s.ell(x, 25.2, 12.5, 10.6, { m: skin, id: 'face', flat: .55, glow: .22 });
  s.poly(f ? [[x - 10.5, 29], [x + 10.5, 29], [x + 3, 36.4], [x - 3, 36.4]] : [[x - 12, 27], [x + 12, 27], [x + 10, 32.5], [x + 4, 36.4], [x - 4, 36.4], [x - 10, 32.5]], { m: skin, id: 'face', flat: .7, glow: .22, bevel: 3 });
  /* 兜帽帽簷壓在額頭上的影子；臉是自發光的平塗，shade() 壓不暗，所以直接點 */
  if (L.helm === 'hood' || L.helm === 'cat') for (const [y, c, w] of [[23, 4, 9], [24, 3, 10], [25, 3, 10]]) s.dots(Array.from({ length: w * 2 + 1 }, (_, i) => [x - w + i, y]), skin[c], 0);
  eye(s, x - 7, 25, -1, f, eyes); eye(s, x + 4, 25, 1, f, eyes);
  [-1, 1].forEach(k => { const a = k < 0 ? x - 7 : x + 4; s.dots(f ? [[a, 22], [a + 1, 22], [a + 2, 22]] : [[a, 22], [a + 1, 22], [a + 2, 22], [k < 0 ? a - 1 : a + 3, 23]], C.hair[f ? 3 : 4], 0); });
  s.dots(f ? [[x - 1, 33], [x, 33], [x - 2, 32], [x + 1, 32]] : [[x - 2, 33], [x - 1, 33], [x, 33], [x + 1, 33], [x + 2, 32]], skin[4], 0);
  s.dots([[x - 10, 31], [x - 9, 31], [x - 8, 31], [x + 7, 31], [x + 8, 31], [x + 9, 31]], '#f4948c', 0);
  hairFront(s, C);
  if (L.helm === 'none') {
    if (st === 'spiky') spikes(s, C, [[[x - 14, 20], [x - 20, 10], [x - 9, 13]], [[x - 11, 15], [x - 12, 3], [x - 3, 11]], [[x - 5, 11], [x + 2, 2], [x + 5, 11]], [[x + 4, 11], [x + 15, 4], [x + 12, 16]], [[x + 11, 14], [x + 20, 17], [x + 14, 22]]]);
    else if (st !== 'bun') base(s, C, [[x - 1, 10.5], [x - 6, 8.6], [x + 4, 10.5]]);
    else if (!f) s.tube([[x + 5, 11.5, 1.1], [x + 9, 13, 1.3], [x + 12, 14.5, 1]], { m: trim, id: 'tie' });
  }
  hat(s, C, FRONT.x, FRONT.y, FRONT.r, false);
}
