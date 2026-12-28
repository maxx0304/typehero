// 主角正面立繪 64×80（村莊與角色頁）：參數跟背面圖同一套（hero-kit 的 DEF）。腳底 y≈76。
// 重心在右腳（畫面右側），左腳放鬆外跨；右側的手叉腰，左側的手扶武器。
import { sprite } from './core.js';
import { colors, elbow } from './hero-kit.js';
import { headFront, hairBehind } from './hero-head.js';
import { weapon, shield } from './hero-weapon.js';
import { mantle, armorOver, armorPads, bracer, glove, bigBoot, strapBuckle } from './hero-armor.js';

/* 左側手的位置與武器角度 */
const HOLD = {
  staff: { hand: [12, 52], a: -91 }, bow: { hand: [12.5, 51], a: 180 }, crossbow: { hand: [19, 47], a: -133 },
  dagger: { hand: [14, 52], a: -112 }, sword: { hand: [15, 52], a: 97 }, testblade: { hand: [15, 52], a: 99 }
};

export function heroFront(look) {
  const C = colors(look), { L, skin, armor, pants, trim, boots, hands } = C, f = L.body === 'f', s = sprite(64, 80), cx = 32;
  const aw = f ? 2.5 : 2.9, sw = f ? 8 : 10, hx = cx + 1, w = HOLD[L.weapon] ? L.weapon : 'staff', H = HOLD[w];
  const limb = (pts, m, id, o = {}) => s.tube(pts, { m, id, straight: true, ...o });
  const hand = (p, id) => glove(s, C, p, id);

  // ── 身後
  if (C.cape) s.poly([[cx - sw, 41], [cx + sw, 41], [cx + sw + 8, 68], [cx + 8, 65], [cx, 69], [cx - 8, 65], [cx - sw - 6, 66]], { m: C.cape, bevel: 6, id: 'cape', bias: -.2 });
  hairBehind(s, C);

  // ── 腿：左腳放鬆（膝微彎、腳尖外開），右腳直直撐著
  const leg = (hip, knee, ank, toe, id) => {
    limb([[...hip, f ? 3.7 : 4.3], [...knee, f ? 3.2 : 3.7], [...ank, 3]], pants, id);
    limb([[(knee[0] + ank[0]) / 2, (knee[1] + ank[1]) / 2, f ? 3.6 : 4.1], [ank[0], ank[1] + 2, 3.5]], boots, id + 'b');
    bigBoot(s, C, ank[0] + toe, 74, toe < 0 ? -1 : 1, id + 'b');
    const cy = Math.round((knee[1] + ank[1]) / 2), mx = (knee[0] + ank[0]) / 2; limb([[mx - 3.9, cy, 1.1], [mx + 3.9, cy, 1.1]], boots, id + 'c', { bias: .24 }); strapBuckle(s, C, (mx + ank[0]) / 2, cy + 4, 3.4, id + 'sb');
  };
  leg([hx - 5, 57], [cx - 7.5, 65], [cx - 9, 71], -1.6, 'll');
  leg([hx + 4, 57], [hx + 4.5, 65], [hx + 4.5, 72], .6, 'rl');

  // ── 軀幹（胸往左、胯往右，身體才有弧度）
  s.poly(f ? [[cx - sw, 41], [cx - 4, 37], [cx + 4, 37], [cx + sw, 40], [hx + 5.5, 47], [hx + 4.5, 51], [hx + 8, 58], [hx - 8, 58], [hx - 4.5, 51], [cx - 6, 47]]
    : [[cx - sw, 41], [cx - 5, 37], [cx + 5, 37], [cx + sw, 40], [hx + 8, 48], [hx + 7.5, 58], [hx - 7.5, 58], [cx - 8, 48]], { m: armor, bevel: 5, id: 'torso' });
  s.poly(f ? [[hx - 6, 52], [hx + 6, 52], [hx + 13, 64], [hx + 4, 66], [hx, 63], [hx - 6, 66], [hx - 13, 64]]
    : [[hx - 8, 52], [hx + 8, 52], [hx + 10, 62], [hx + 2, 63], [hx, 59], [hx - 3, 63], [hx - 10, 61]], { m: armor, bevel: 3, id: 'hem', bias: -.05 });
  (f ? [[[hx - 12, 63], [hx - 6, 65], [hx, 62], [hx + 4, 65], [hx + 12, 63]]] : [[[hx - 9, 60], [hx - 3, 62]], [[hx + 2, 62], [hx + 9, 61]]]).forEach(p => limb(p.map(q => [...q, .9]), trim, 'hemt'));
  // 縫線
  [44, 46, 48].forEach(y => s.dot(cx, y, armor[0], 0));
  for (let x = -6; x <= 6; x += 3) s.dot(hx + x, f ? 60 : 58, armor[0], 0);
  // 斜背皮帶＋腰帶＋小袋
  limb([[cx - sw + 2, 42, 1.3], [hx + (f ? 4 : 6), 52, 1.3]], 'leather', 'strap');
  limb([[hx - (f ? 5.5 : 8), 52, 1.8], [hx + (f ? 5.5 : 8), 53, 1.8]], 'leather', 'belt');
  s.ell(hx, 52.5, 2.6, 2.4, { m: 'gold', spec: .8, id: 'buckle' });
  s.ell(hx - (f ? 6.5 : 7.5), 56, 3.4, 3.6, { m: 'leather', id: 'pouch' }); limb([[hx - (f ? 9 : 10), 54.5, .8], [hx - (f ? 4 : 5), 54.5, .8]], 'leather', 'pouch', { bias: .25 }); s.dot(hx - (f ? 7 : 8), 56, '#ffe07a', 0);
  limb([[cx, 34, 3.2], [cx, 39, 3.4]], skin, 'neck', { bias: -.16 });
  mantle(s, C, cx, 39, sw, false);
  armorOver(s, C, cx, 40, sw, false);

  // ── 手臂與武器
  const arm = (a, h, e, id) => {
    limb([[...a, aw + .6], [...e, aw - .2]], armor, id); limb([[...e, aw - .3], [...h, aw - 1]], armor, id);
    bracer(s, C, e, h, aw, id);
  };
  const A = [cx - sw + .5, 42], h = [H.hand[0] + (f ? 1 : 0), H.hand[1]];
  if (w === 'bow') weapon(s, C, 'bow', ...h, H.a);
  if (w === 'staff') weapon(s, C, 'staff', ...h, H.a);
  arm(A, h, elbow(A, h, 8, -.6), 'al');
  if (w === 'crossbow') weapon(s, C, w, h[0] + 2, h[1] + 2, H.a, { wide: 1.15, butt: 7 });
  else if (w !== 'bow' && w !== 'staff') weapon(s, C, w, ...h, H.a, { id: 'bl' });
  hand(h, 'hl');
  /* 叉腰：手肘往外頂，手停在腰帶上。端連弩時這隻手改去扣扳機 */
  const B = [cx + sw - .5, 41], hip = w === 'crossbow' ? [h[0] + 5, h[1] + 5] : [hx + (f ? 7 : 9), 52];
  arm(B, hip, w === 'crossbow' ? [cx + 9, 52] : [cx + sw + (f ? 6 : 7), 47], 'ar');
  /* 雙刀的第二把反握在叉腰那隻手上 */
  if (w === 'dagger' || w === 'testblade') weapon(s, C, w, ...hip, 62, { id: 'br' });
  hand(hip, 'hr');
  if (w === 'sword') shield(s, C, hx + 13, 63);
  armorPads(s, C, cx, 40, sw - 1);

  headFront(s, C);
  return s;
}
