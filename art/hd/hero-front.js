// 主角正面立繪 64×80（村莊與角色頁）：參數跟背面圖同一套（hero-kit 的 DEF）。腳底 y≈76。
import { sprite } from './core.js';
import { colors, hat } from './hero-kit.js';

const solid = c => [c, c, c, c, c, c];

export function heroFront(look) {
  const C = colors(look), { L, skin, hair, armor, pants, trim, boots, hands } = C, f = L.body === 'f', s = sprite(64, 80), cx = 32;
  const aw = f ? 3 : 3.6, sw = f ? 9 : 11.5;
  const limb = (pts, m, id, o = {}) => s.tube(pts, { m, id, straight: true, ...o });
  const hand = (x, y, id) => s.ell(x, y, 2.8, 3, { m: hands, id, flat: .3 });

  // ── 身後：長髮、馬尾、披風
  if (L.style === 'long') s.poly([[cx - 13, 18], [cx + 13, 18], [cx + 17, 40], [cx + 18, 49], [cx + 9, 45], [cx + 6, 49], [cx, 42], [cx - 6, 49], [cx - 9, 45], [cx - 18, 49], [cx - 17, 40]], { m: hair, bevel: 6, id: 'back', bias: -.12 });
  if (L.style === 'pony') { s.tube([[cx + 8, 14, 4], [cx + 16, 21, 5], [cx + 18, 32, 4], [cx + 15, 43, .8]], { m: hair, id: 'pony', bias: -.06 }); s.ell(cx + 11, 16, 2.6, 2.6, { m: trim, id: 'tie' }); }
  if (L.style === 'bun' && L.helm === 'none') { s.ell(cx, 8, 6.5, 5.5, { m: hair, id: 'bun' }); }
  if (C.cape) s.poly([[cx - sw, 37], [cx + sw, 37], [cx + sw + 7, 66], [cx + 8, 63], [cx, 67], [cx - 8, 63], [cx - sw - 7, 66]], { m: C.cape, bevel: 6, id: 'cape', bias: -.2 });

  // ── 腿
  [-1, 1].forEach(k => {
    limb([[cx + k * 4.5, 56, f ? 3.6 : 4.2], [cx + k * 5.5, 65, f ? 3 : 3.6], [cx + k * 6, 71, 2.8]], pants, 'leg' + k);
    limb([[cx + k * 5.6, 67, f ? 3.6 : 4.1], [cx + k * 6, 73, 3.4]], boots, 'boot' + k);
    s.ell(cx + k * 6.8, 74.2, 4.6, 2.6, { m: boots, id: 'boot' + k });
    limb([[cx + k * 5.6 - 3.4, 67, .8], [cx + k * 5.6 + 3.4, 67, .8]], boots, 'cuff' + k, { bias: .22 });
  });

  // ── 軀幹
  s.poly(f ? [[cx - sw, 39], [cx - 4, 35], [cx + 4, 35], [cx + sw, 39], [cx + 7, 45], [cx + 5, 50], [cx + 9, 57], [cx - 9, 57], [cx - 5, 50], [cx - 7, 45]]
    : [[cx - sw, 38], [cx - 5, 35], [cx + 5, 35], [cx + sw, 38], [cx + 9, 46], [cx + 8.5, 57], [cx - 8.5, 57], [cx - 9, 46]], { m: armor, bevel: 6, id: 'torso' });
  s.poly(f ? [[cx - 6, 51], [cx + 6, 51], [cx + 14, 64], [cx + 5, 65.5], [cx, 63], [cx - 5, 65.5], [cx - 14, 64]]
    : [[cx - 9, 51], [cx + 9, 51], [cx + 11, 61], [cx + 2, 62], [cx, 57], [cx - 2, 62], [cx - 11, 61]], { m: armor, bevel: 3, id: 'hem', bias: -.05 });
  (f ? [[[cx - 13, 63], [cx - 5, 64.5], [cx, 62], [cx + 5, 64.5], [cx + 13, 63]]] : [[[cx - 10, 60], [cx - 2, 61]], [[cx + 2, 61], [cx + 10, 60]]]).forEach(p => s.tube(p.map(q => [...q, .9]), { m: trim, id: 'hemt', straight: true }));
  limb([[cx - 4.5, 36, 1.4], [cx, 41, 1.6], [cx + 4.5, 36, 1.4]], trim, 'collar');
  limb([[cx - (f ? 5.5 : 8), 51, 1.8], [cx + (f ? 5.5 : 8), 51, 1.8]], 'leather', 'belt');
  s.ell(cx, 51, 2.6, 2.4, { m: 'gold', spec: .8, id: 'buckle' });

  // ── 手臂：袖子、袖口、手
  const w = L.weapon;
  const arm = (k, e, h) => { limb([[cx + k * (sw - 1), 39, aw + .6], [...e, aw - .2]], armor, 'arm' + k); limb([[...e, aw - .2], [...h, aw - 1]], armor, 'arm' + k); const t = .78; limb([[e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t, aw - .5], [...h, aw - .9]], trim, 'cf' + k); hand(h[0], h[1] + 1, 'hand' + k); };
  const holdL = w === 'staff' ? [[cx - 16, 46], [cx - 19.5, 48]] : w === 'dagger' ? [[cx - 15, 46], [cx - 17, 53]] : [[cx - 13, 47], [cx - 13.5, 55]];
  const holdR = w === 'dagger' ? [[cx + 15, 46], [cx + 17, 53]] : w === 'bow' ? [[cx + 15, 46], [cx + 17, 51]] : [[cx + 13, 47], [cx + 13.5, 55]];

  if (w === 'staff') {
    const orb = L.wfx === 'fire' ? 'orange' : L.wfx === 'water' ? 'blue' : L.wfx === 'wood' ? 'green' : 'purple';
    limb([[cx - 19.5, 74, 1.4], [cx - 20, 20, 1.8]], 'wood', 'st');
    [-1, 1].forEach(k => s.tube([[cx - 20, 21, 1.6], [cx - 20 + k * 7, 16, 1.6], [cx - 20 + k * 6, 9, 1], [cx - 20 + k * 3, 6, .5]], { m: 'wood', id: 'st' }));
    s.ell(cx - 20, 12, 5.4, 5.6, { m: orb, spec: 1, glow: .45, id: 'orb' }); s.dots([[cx - 22, 10], [cx - 21, 9], [cx - 22, 9]], '#ffffff');
    limb([[cx - 22, 21, 2.2], [cx - 18, 21, 2.2]], 'gold', 'col', { spec: .8 });
  }
  if (w === 'bow') {
    limb([[cx + 18, 30, .3], [cx + 18, 72, .3]], solid('#b8a878'), 'str', { glow: 1 });
    s.tube([[cx + 18, 30, .7], [cx + 22, 33, 1.3], [cx + 25, 42, 1.8], [cx + 20, 51, 2.3], [cx + 25, 60, 1.8], [cx + 22, 69, 1.3], [cx + 18, 72, .7]], { m: 'wood', id: 'bow' });
    [42, 60].forEach(y => limb([[cx + 23, y, 1], [cx + 27, y, 1]], 'gold', 'bw' + y));
  }
  if (w === 'dagger') [-1, 1].forEach(k => {
    const x = cx + k * 17, m = L.wfx === 'fire' ? 'orange' : 'steel';
    s.poly([[x + k * 1, 50], [x - k * .5, 48], [x + k * 9, 36], [x + k * 5.5, 49]], { m, flat: 1, bias: .06, id: 'bl' + k, glow: L.wfx === 'fire' ? .5 : 0 });
    s.tube([[x + k * 1.5, 49.5, .5], [x + k * 8, 38.5, .4]], { m: 'steel', id: 'bl' + k, bias: .35 });
    limb([[x - k * 3, 49, 1.3], [x + k * 5, 51.5, 1.3]], 'gold', 'gd' + k);
    limb([[x, 52, 1.5], [x - k * 1.6, 60, 1.5]], 'leather', 'gr' + k);
  });
  arm(-1, ...holdL); arm(1, ...holdR);

  // ── 頭
  s.ell(cx - 11.5, 26, 2.4, 3, { m: skin, id: 'ear', flat: .3 }); s.ell(cx + 11.5, 26, 2.4, 3, { m: skin, id: 'ear', flat: .3 });
  limb([[cx, 31, 3.4], [cx, 36, 3.4]], skin, 'neck', { bias: -.14 });
  s.ell(cx, 23.5, 11.5, 11, { m: skin, id: 'face', flat: .55, glow: .2 });
  // 眼 3×4、一格高光；嘴兩格
  [cx - 6, cx + 4].forEach((x, i) => {
    s.dots([[x, 24], [x + 1, 24], [x + 2, 24], [x, 25], [x + 1, 25], [x + 2, 25], [x, 26], [x + 1, 26], [x + 2, 26], [x + 1, 27]], '#2a1626', 0);
    s.dots([[x + 1, 27], [x + 2, 26]], '#7a4a6a', 0); s.dot(x, 24, '#ffffff');
    if (f) s.dot(i ? x + 3 : x - 1, 24, '#2a1626', 0);
    s.dots([[x, 21], [x + 1, 21], [x + 2, 21]], hair[4], 0);
  });
  s.dots([[cx - 2, 30], [cx - 1, 31], [cx, 31], [cx + 1, 30]], skin[4], 0);
  s.dots([[cx - 8, 28], [cx - 7, 28], [cx + 7, 28], [cx + 8, 28]], '#f4948c', 0);
  // 髮：頭頂一整塊＋瀏海
  s.part(cx - 16, 8, cx + 16, 24, (x, y) => {
    const u = (x - cx) / 13.2, v = (y - 21) / 11.6, fr = 18 + (x < cx - 3 ? (cx - 3 - x) * .5 : x > cx - 3 ? (x - cx + 3) * .22 : 0);
    if (u * u + v * v > 1 || (y > fr && Math.abs(x - cx) < 10.5)) return null;
    return { n: [u * .9, v * .9, Math.sqrt(Math.max(0, 1 - u * u - v * v)) + .15], u, v };
  }, { m: hair, id: 'hair' });
  [-1, 1].forEach(k => s.tube([[cx + k * 10.5, 18, 2.2], [cx + k * 11.6, f ? 30 : 25, f ? 2.4 : 1.6], [cx + k * 10.5, f ? 36 : 28, .4]], { m: hair, id: 'hair' }));
  s.poly([[cx - 10, 15], [cx - 4, 13], [cx - 5, 21], [cx - 7, 18], [cx - 10, 21]], { m: hair, bevel: 2, id: 'hair' });
  s.poly([[cx - 2, 13], [cx + 8, 14], [cx + 10, 21], [cx + 6, 18], [cx + 2, 20], [cx + 1, 17]], { m: hair, bevel: 2, id: 'hair' });
  s.tube([[cx - 8, 14, .4], [cx - 2, 11.5, 1.1], [cx + 5, 12.5, .8], [cx + 9, 15, .4]], { m: hair, id: 'hair', bias: .24 });
  if (L.style === 'spiky' && L.helm === 'none') [[[-8, 14], [-15, 6]], [[-4, 12], [-6, 2]], [[2, 12], [5, 1]], [[7, 13], [15, 5]], [[10, 18], [18, 15]], [[-10, 18], [-18, 15]]].forEach(([a, b]) => s.tube([[cx + a[0], a[1], 3.6], [cx + (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .5, 2.2], [cx + b[0], b[1], .4]], { m: hair, id: 'hair' }));
  if (L.style === 'bun' && L.helm === 'none') limb([[cx - 4, 12, 1.2], [cx + 4, 12, 1.2]], trim, 'tie');
  hat(s, C, cx, 21, 11.5, false);
  return s;
}
