// 主角戰鬥背面圖 80×80：斜後視角、看向左上的魔物（要朝右上就用 hero-kit 的 flip）。腳底 y≈76，約 3.2 頭身。
import { sprite } from './core.js';
import { colors, hat } from './hero-kit.js';

/* 每種武器兩隻手的位置：肩固定，只換肘和手。far＝離鏡頭遠的左手（畫在身體後面） */
const POSE = {
  bow: { far: [[22, 36], [13, 30]], near: [[57, 40], [32, 33]], stance: 1 },
  staff: { far: [[24, 43], [18, 40]], near: [[57, 46], [59, 54]], stance: 0 },
  dagger: { far: [[23, 42], [17, 46]], near: [[58, 45], [60, 53]], stance: 2 }
};

export function heroBack(look) {
  const C = colors(look), { L, skin, hair, armor, pants, trim, boots, hands } = C, f = L.body === 'f';
  const weapon = POSE[L.weapon] ? L.weapon : 'staff', P = POSE[weapon], s = sprite(80, 80);
  const SL = f ? [33, 38] : [31, 37], SR = f ? [49, 38] : [51, 37], aw = f ? 3.3 : 3.9;
  const hand = (p, id) => s.ell(p[0], p[1], 2.9, 2.8, { m: hands, id });
  const fore = (e, h, id, bias = 0) => { s.tube([[e[0], e[1], aw - .5], [h[0], h[1], aw - 1.2]], { m: armor, id, bias, straight: true }); const k = .74; s.tube([[e[0] + (h[0] - e[0]) * k, e[1] + (h[1] - e[1]) * k, aw - .9], [h[0], h[1], aw - 1.3]], { m: trim, id: id + 'c', bias, straight: true }); hand(h, id + 'h'); };
  const upper = (a, e, id, bias = 0) => s.tube([[a[0], a[1], aw + .5], [e[0], e[1], aw - .4]], { m: armor, id, bias, straight: true });

  // ── 遠側：左手與左手的武器被身體擋住
  if (weapon === 'bow') {
    /* 弓自己畫：圖示是 45 度斜放的，拉弓要直立才看得出瞄準方向。配色跟 gear-weapons 的獵人短弓一樣 */
    const orb = L.wfx === 'fire' ? 'orange' : 'gold';
    s.tube([[19, 9, .5], [30, 33, .5]], { m: ['#fffbe6', '#f6ecc0', '#eadfa6', '#c4b680', '#8c8058', '#585040'], glow: .6, id: 'str', straight: true });
    s.tube([[30, 33, .5], [21, 55, .5]], { m: ['#fffbe6', '#f6ecc0', '#eadfa6', '#c4b680', '#8c8058', '#585040'], glow: .6, id: 'str', straight: true });
    s.tube([[21, 8, .7], [17, 10, 1.3], [11, 18, 1.8], [11, 30, 2.3], [12, 42, 1.8], [17, 52, 1.3], [22, 56, .7]], { m: 'wood', id: 'bow' });
    [[11, 21], [12, 41]].forEach(([x, y]) => s.tube([[x - 2, y, 1], [x + 2, y, 1]], { m: orb, id: 'bw' + y, spec: .8 }));
  }
  upper(SL, P.far[0], 'la', -.1); fore(P.far[0], P.far[1], 'la', -.06);
  if (weapon === 'staff') {
    const orb = L.wfx === 'fire' ? 'orange' : L.wfx === 'water' ? 'blue' : L.wfx === 'wood' ? 'green' : 'purple';
    s.tube([[21, 72, 1.5], [19, 46, 1.7], [15, 20, 1.9]], { m: 'wood', id: 'st' });
    s.tube([[15, 21, 1.6], [8, 16, 1.6], [8, 9, 1], [11, 6, .5]], { m: 'wood', id: 'st' }); s.tube([[16, 21, 1.6], [22, 16, 1.5], [22, 10, 1], [19, 6, .5]], { m: 'wood', id: 'st' });
    s.ell(15, 12, 5.6, 5.8, { m: orb, spec: 1, glow: .45, id: 'orb' }); s.dots([[13, 10], [14, 9], [13, 9]], '#ffffff');
    s.tube([[14, 21, 2.2], [17, 21, 2.2]], { m: 'gold', spec: .8, id: 'col' });
    hand(P.far[1], 'lah2');
  }
  const blade = (h, dx, dy, id, z) => {
    const l = Math.hypot(dx, dy), u = [dx / l, dy / l], n = [-u[1], u[0]], P2 = (a, b) => [h[0] + u[0] * a + n[0] * b, h[1] + u[1] * a + n[1] * b];
    if (L.wfx === 'fire') [[8, -3], [13, 2.5]].forEach(([a, b]) => s.tube([[...P2(a, b), 1.8], [...P2(a + 4, b * 1.9), .4]], { m: ['#ff9626', '#ff9626', '#ff9626', '#ff9626', '#ff9626', '#7a1c22'], glow: 1, id: 'bf' + id }));
    s.poly([P2(3, -2.6), P2(14, -2.2), P2(18, 0), P2(3, 0)], { m: 'steel', flat: 1, bias: .14, id, z });
    s.poly([P2(3, 0), P2(18, 0), P2(14, 2.2), P2(3, 2.6)], { m: L.wfx === 'fire' ? 'orange' : 'steel', flat: 1, bias: -.18, id, z, glow: L.wfx === 'fire' ? .5 : 0 });
    s.tube([[...P2(2.5, -4), 1.3], [...P2(2.5, 4), 1.3]], { m: 'gold', id: id + 'g', z });
    s.tube([[...P2(-4.5, 0), 1.5], [...P2(1, 0), 1.5]], { m: 'leather', id: id + 'k', z });
  };
  if (weapon === 'dagger') { blade(P.far[1], -8, -9, 'bl'); hand(P.far[1], 'lah3'); }
  if (weapon === 'bow') {
    s.tube([[31, 33.3, .6], [6, 28.5, .6]], { m: 'bone', id: 'arrow', straight: true });
    s.poly([[2, 27.8], [8, 25.8], [7, 31.6]], { m: L.wfx === 'fire' ? 'orange' : 'steel', flat: 1, bias: .14, id: 'ahead', glow: L.wfx === 'fire' ? .8 : 0 });
    hand(P.far[1], 'lah4');
  }

  // ── 腿：左腳在前（往左上跨），右腳在後、離鏡頭近
  const st = P.stance, hx = f ? 37 : 36.5, hX = f ? 46 : 46.5;
  const leg = (hip, knee, ank, toe, w, id, bias) => {
    s.tube([[...hip, w + .5], [...knee, w - .5], [...ank, w - 1.2]], { m: pants, id, bias });
    s.tube([[knee[0] + (ank[0] - knee[0]) * .35, knee[1] + (ank[1] - knee[1]) * .35, w - .2], [ank[0], ank[1] + 1.5, w - .7]], { m: boots, id: id + 'b', bias, straight: true });
    s.ell(toe[0], toe[1] - (f ? .5 : 0), 4.6, 2.5, { m: boots, id: id + 'b', bias });
  };
  leg([hx, 55], [33 - st, 63], [31 - st * 2, 69], [29 - st * 2, 72], f ? 3.9 : 4.3, 'll', -.14);
  leg([hX, 56], [48 + st, 65], [49 + st * 2, 71.5], [47.5 + st * 2, 74], f ? 4.1 : 4.6, 'rl', 0);

  // ── 軀幹
  s.poly(f ? [[32, 36], [37, 33], [45, 33], [50, 36], [49, 43], [46, 48], [50, 56], [33, 56], [36, 48], [32, 43]]
    : [[29, 36], [35, 32], [46, 32], [53, 36], [52, 44], [49, 50], [50, 56], [33, 56], [33, 50], [30, 44]], { m: armor, bevel: 6, id: 'torso' });
  const hem = f ? [[34, 52], [49, 52], [55, 62], [48, 64], [41, 62], [34, 63], [28, 60]] : [[33, 52], [50, 52], [52, 59], [46, 60], [42, 57], [38, 59], [31, 58]];
  s.poly(hem, { m: armor, bevel: 3, id: 'hem', bias: -.06 });
  s.tube(f ? [[29, 59, .8], [35, 62, .9], [41, 60.5, .9], [48, 62.5, .9], [54, 61, .8]] : [[32, 57, .8], [38, 58, .9], [42, 56, .9], [46, 59, .9], [51, 58, .8]], { m: trim, id: 'hemt' });
  s.tube([[33.5, 50.5, 1.6], [41, 52, 1.9], [49, 50.5, 1.6]], { m: 'leather', id: 'belt' });
  s.ell(48.5, 55, 3.6, 3.4, { m: 'leather', id: 'pouch' }); s.dot(48, 54, '#ffe07a', 0);
  if (C.cape) {
    s.poly([[33, 34], [49, 34], [53, 46], [57, 66], [49, 63], [42, 68], [35, 64], [27, 66], [30, 46]], { m: C.cape, bevel: 5, id: 'cape' });
    [[37, 40, 34, 63], [45, 40, 48, 62]].forEach(([a, b, c, d]) => s.tube([[a, b, .5], [(a + c) / 2, (b + d) / 2, 1], [c, d, .5]], { m: C.cape, id: 'cape', bias: -.26 }));
  }
  if (weapon === 'bow') {
    s.tube([[41, 50, 3.4], [51, 36, 3.8]], { m: 'leather', id: 'quiver' });
    [[54, 29], [58, 32], [51, 26]].forEach(([x, y], i) => { s.tube([[50, 36, .6], [x, y, .6]], { m: 'bone', id: 'ar' }); s.tube([[x - .5, y + .5, 1.6], [x + 2, y - 3, .5]], { m: i % 2 ? 'white' : 'red', id: 'fl' + i }); });
  }
  s.tube([[39, 29, 3.6], [40, 35, 3.8]], { m: skin, id: 'neck', bias: -.1 });
  s.tube([[35.5, 34, 1.4], [40.5, 36.6, 1.7], [45.5, 34, 1.4]], { m: trim, id: 'collar' });
  upper(SR, P.near[0], 'ra'); fore(P.near[0], P.near[1], 'ra');
  if (weapon === 'dagger') { blade(P.near[1], 8, -13, 'br'); hand(P.near[1], 'rah2'); }

  // ── 頭：臉只露出左邊一道弧，其餘是後腦
  s.ell(32.5, 22.5, 9, 9.2, { m: skin, id: 'face', flat: .35, glow: .12 });
  if (L.style === 'long') s.poly([[29, 16], [46, 15], [50, 30], [52, 44], [46, 41], [42, 46], [37, 41], [31, 42], [33, 28]], { m: hair, bevel: 5, id: 'hair' });
  s.ell(38, 19.5, 11, 10.8, { m: hair, id: 'hair' });
  s.poly([[24, 19], [27, 12], [33, 9], [41, 10], [36, 14], [32, 16], [30, 20], [28, 17]], { m: hair, bevel: 3, id: 'hair' });
  s.poly([[31, 24], [40, 26], [47, 24], [46, 31], [42, 29], [39, 33], [36, 29], [32, 31]], { m: hair, bevel: 3, id: 'hair', bias: -.04 });
  if (f && L.style === 'short') s.poly([[34, 22], [49, 21], [50, 32], [45, 31], [40, 34], [33, 30]], { m: hair, bevel: 4, id: 'hair' });
  s.tube([[31, 14.5, .4], [37, 12, 1.1], [44, 14, .9], [47, 19, .4]], { m: hair, id: 'hair', bias: .24 });
  if (L.style === 'long') s.ell(33, 30, 3, 3, { m: hair, id: 'hair', bias: -.1 });
  if (L.style === 'spiky' && L.helm === 'none') [[[31, 14], [25, 6]], [[36, 11], [34, 2]], [[42, 11], [46, 3]], [[46, 15], [55, 10]], [[47, 22], [56, 22]]].forEach(([a, b]) => s.tube([[...a, 3.6], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .5, 2.2], [...b, .4]], { m: hair, id: 'hair' }));
  if (L.style === 'bun' && L.helm === 'none') { s.ell(42, 8, 6, 5.4, { m: hair, id: 'bun' }); s.tube([[37, 12.5, 1], [42, 13.5, 1.2], [47, 12.5, 1]], { m: trim, id: 'tie' }); }
  if (L.style === 'pony') { s.tube([[45, 17, 4.4], [53, 23, 4.8], [55, 33, 3.6], [52, 42, .8]], { m: hair, id: 'pony' }); s.ell(46, 17.5, 2.4, 3, { m: trim, id: 'tie' }); }
  if (L.helm !== 'hood') {
    s.ell(32.5, 25, 1.8, 2.4, { m: skin, id: 'ear', flat: .3, bias: -.08 }); s.dot(32, 25, skin[4], 0);
  }
  // 側臉：眼、眉、鼻尖、一格腮紅
  s.dots([[25, 22], [25, 23], [25, 24], [26, 23], [26, 24]], '#2a1626', 0); s.dot(26, 22, '#ffffff');
  // 眼睛後面墊一行膚色，深色頭髮才不會跟眼睛黏成墨鏡
  s.dots([[27, 22], [27, 23], [27, 24], [27, 25]], skin[2], 0);
  s.dots([[24, 20], [25, 20], [26, 19]], hair[4], 0);
  s.ell(23.6, 25.6, 1.4, 1.5, { m: skin, id: 'face', glow: .5 });
  s.dots([[27, 27], [28, 27]], '#f0908c', 0); if (f) s.dot(24, 22, '#2a1626', 0);
  hat(s, C, 37, 20, 10.5, true);
  if (weapon === 'bow') hand(P.near[1], 'draw');
  return s;
}
