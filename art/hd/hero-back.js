// 主角戰鬥背面圖 80×80：3/4 背側、看向左上的魔物（要朝右上就用 hero-kit 的 flip）。腳底 y≈76，約 2.6 頭身。
// pose 全是整數格位移與手的位置，靜止圖與所有動作格走同一支。
import { sprite } from './core.js';
import { colors, shift, elbow } from './hero-kit.js';
import { PAD_X, PAD_T, PAD_B } from './rig.js';
import { headBack } from './hero-head.js';
import { weapon, shield } from './hero-weapon.js';
import { skinOf } from './hero-weapon-skin.js';
import { mantle, armorOver, armorPads, bracer, glove, bigBoot, strapBuckle } from './hero-armor.js';

/* far＝離鏡頭遠的左手（畫在身體後面），near＝右手。fa/na＝該手武器朝向（度） */
export const STANCE = {
  staff: { far: [19, 49], near: [55, 52], fa: -97 },
  bow: { far: [18, 40], near: [33, 39], fa: 188, pull: true, arrow: true },
  /* 連弩雙手端：只給扳機手，前手的位置照弩身算 */
  crossbow: { near: [35, 50], fa: -170, arrow: true },
  dagger: { far: [22, 49], near: [57, 50], fa: -132, na: -52 },
  sword: { far: [22, 47], near: [56, 50], na: -58 },
  testblade: { far: [22, 49], near: [57, 50], fa: -132, na: -52 }
};
/* 手往肩膀收一成，手臂才不會長；特效要對到手上的東西，所以一起匯出 */
export const SHOULDER = { far: [34.5, 42], near: [47.5, 42] };
export const pull = (side, h) => h.map((v, i) => Math.round(SHOULDER[side][i] + (v - SHOULDER[side][i]) * .9));

export function heroBack(look, pose = {}) {
  const C = colors(look), { L, skin, armor, pants, trim, boots, hands } = C, f = L.body === 'f';
  const w = STANCE[L.weapon] ? L.weapon : 'staff', P = { ...STANCE[w], ...pose }, dual = w === 'dagger' || w === 'testblade';
  /* pose.pad：動作格要留邊（武器、特效會伸出 80×80），邊距跟魔物骨架一樣，明暗分界才不會跳 */
  const R = sprite(80 + (P.pad ? PAD_X * 2 : 0), 80 + (P.pad ? PAD_T + PAD_B : 0)), S0 = P.pad ? shift(R, PAD_X, PAD_T) : R, s = shift(S0, P.bx || 0, P.by || 0), head = shift(S0, (P.bx || 0) + (P.hx || 0), (P.by || 0) + (P.hy || 0));
  const aw = f ? 2.7 : 3;
  const SL = [f ? 35 : 34, 42], SR = [f ? 47 : 48, 42];
  if (w === 'crossbow') {
    const u = [Math.cos(P.fa * Math.PI / 180), Math.sin(P.fa * Math.PI / 180)];
    P.grip = [Math.round(P.near[0] + u[0] * 8), Math.round(P.near[1] + u[1] * 8)];
    P.far = [Math.round(P.grip[0] + u[0] * 4), Math.round(P.grip[1] + u[1] * 4)];
  } else { P.far = pull('far', P.far); P.near = pull('near', P.near); }
  const hand = (p, id) => glove(s, C, p, id);
  const arm = (a, h, bend, id, bias = 0, len = 8) => {
    const e = elbow(a, h, len, bend);
    s.tube([[...a, aw + .6], [...e, aw - .2]], { m: armor, id, bias, straight: true });
    s.tube([[...e, aw - .3], [...h, aw - 1.1]], { m: armor, id, bias, straight: true });
    bracer(s, C, e, h, aw - .2, id, bias);
    hand(h, id + 'h');
  };

  // ── 遠側：左手與左手的武器被身體擋住
  if (w === 'bow') weapon(s, C, 'bow', ...P.far, P.fa, { pull: P.pull ? P.near : null, arrow: false });
  arm(SL, P.far, P.fb ?? (w === 'bow' ? .25 : 1), 'la', -.08);
  if (w === 'staff') { weapon(s, C, 'staff', ...P.far, P.fa); hand(P.far, 'lah'); }
  if (dual) { weapon(s, C, w, ...P.far, P.fa, { id: 'bl' }); hand(P.far, 'lah'); }
  if (w === 'sword') shield(s, C, P.far[0], P.far[1]);
  if (w === 'crossbow') { weapon(s, C, 'crossbow', ...P.grip, P.fa, { arrow: P.arrow }); hand(P.far, 'lah'); }

  // ── 腿：短而穩，左腳在前（往左上跨）。腳不跟著上半身動
  const g = P.legs || {}, lift = g.lift || 0, hipY = 57 + (g.crouch || 0) + lift, st = w === 'staff' ? 0 : 1;
  const leg = (hip, ank, lw, id, bias) => {
    const knee = [(hip[0] + ank[0]) / 2 + (id === 'll' ? -1 : 1) * (g.crouch || 0) * .6, (hip[1] + ank[1]) / 2];
    S0.tube([[...hip, lw + .5], [...knee, lw - .2], [...ank, lw - .8]], { m: pants, id, bias });
    S0.tube([[knee[0] * .4 + ank[0] * .6, knee[1] * .4 + ank[1] * .6, lw + .1], [ank[0], ank[1] + 2, lw - .2]], { m: boots, id: id + 'b', bias, straight: true });
    bigBoot(S0, C, ank[0] - 2, ank[1] + 2.2, -1, id + 'b', bias);
    strapBuckle(S0, C, knee[0] * .2 + ank[0] * .8, knee[1] * .2 + ank[1] * .8, 3.6, id + 'sb', bias);
  };
  const step = g.step || 0;
  leg([37 + (P.bx || 0), hipY - 1], [33.5 - st * 2 - step, 70.5 + lift - Math.max(0, step) * .15], f ? 3.9 : 4.3, 'll', -.14);
  leg([45 + (P.bx || 0), hipY], [48 + st * 2, 72 + lift], f ? 4.1 : 4.6, 'rl', 0);

  // ── 脖子要在軀幹之前畫，領子蓋住下緣才看得出是背面
  s.tube([[39, 34, 3.4], [40, 39, 3.6]], { m: skin, id: 'neck', bias: -.14 });
  // ── 軀幹
  s.poly(f ? [[34, 40], [38, 37], [45, 37], [49, 40], [47, 48], [48, 55], [35, 55], [36, 48]]
    : [[32, 40], [37, 36], [46, 36], [51, 40], [49, 49], [49, 55], [34, 55], [34, 49]], { m: armor, bevel: 5, id: 'torso' });
  s.poly(f ? [[35, 52], [48, 52], [54, 63], [47, 62], [42, 65], [36, 62], [29, 62]] : [[34, 52], [49, 52], [52, 61], [46, 62], [42, 58], [38, 61], [31, 60]], { m: armor, bevel: 3, id: 'hem', bias: -.06 });
  s.tube(f ? [[30, 61, .8], [36, 61, .9], [42, 64, .9], [47, 61, .9], [53, 62, .8]] : [[32, 59, .8], [38, 60, .9], [42, 57, .9], [46, 61, .9], [51, 60, .8]], { m: trim, id: 'hemt' });
  s.tube([[35, 52, 1.6], [41.5, 53.5, 1.9], [48, 52, 1.6]], { m: 'leather', id: 'belt' });
  if (C.cape) {
    s.poly([[35, 39], [48, 39], [52, 48], [57, 66], [49, 63], [42, 68], [35, 64], [27, 66], [31, 48]], { m: C.cape, bevel: 5, id: 'cape' });
    [[38, 44, 34, 63], [45, 44, 49, 62]].forEach(([a, b, c, d]) => s.tube([[a, b, .5], [(a + c) / 2, (b + d) / 2, 1], [c, d, .5]], { m: C.cape, id: 'cape', bias: -.26 }));
  }
  mantle(s, C, 41.5, 40, 8, true);
  s.ell(47.5, 56.5, 3.6, 3.4, { m: 'leather', id: 'pouch' }); s.tube([[45, 55, .7], [50, 55, .7]], { m: 'leather', id: 'pouch', bias: .25 }); s.dot(47, 57, '#ffe07a', 0);
  armorOver(s, C, 41.5, 40, 9.5, true);
  s.tube([[35, 38.5, 1.2], [40.5, 40, 1.5], [46, 38.5, 1.2]], { m: C.L.armorKind ? armor : C.mantle, id: 'collar', bias: .16 });
  if (w === 'bow' || w === 'crossbow') {
    s.tube([[41, 53, 3.4], [51, 42, 3.8]], { m: 'leather', id: 'quiver' });
    [[55, 36], [58, 40], [53, 33]].forEach(([x, y], i) => { s.tube([[50, 43, .6], [x, y, .6]], { m: 'bone', id: 'ar' }); s.tube([[x - .5, y + .5, 1.6], [x + 2, y - 3, .5]], { m: i % 2 ? 'white' : 'red', id: 'fl' + i }); });
  }

  if (w !== 'bow' && w !== 'crossbow') {
    arm(SR, P.near, P.nb ?? -1, 'ra');
    if (P.na !== undefined && w !== 'staff') { weapon(s, C, w, ...P.near, P.na, { id: 'br' }); hand(P.near, 'rah'); }
  }
  if (w === 'crossbow') { arm(SR, P.near, P.nb ?? -.8, 'ra', 0, 10); hand(P.near, 'rah'); }
  armorPads(s, C, 41.5, 40, 8, true);
  headBack(head, C, { eyes: P.eyes });
  /* 拉弓：箭和拉弦手在臉前面（下巴高度，不擋眼睛） */
  if (w === 'bow') {
    arm(SR, P.near, P.nb ?? -.7, 'ra');
    if (P.arrow) { s.tube([[...P.near, .6], [P.far[0] - 10, P.far[1] + (P.far[1] - P.near[1]) * .6, .6]], { m: 'bone', id: 'arrow', straight: true }); s.poly([[P.far[0] - 15, P.far[1]], [P.far[0] - 9, P.far[1] - 3], [P.far[0] - 9, P.far[1] + 3]], { m: skinOf(L, 'bow').tip, flat: 1, bias: .14, id: 'ahead' }); }
    hand(P.near, 'draw'); hand(P.far, 'lah');
  }
  if (P.fx) P.fx(S0, C);
  return R;
}
