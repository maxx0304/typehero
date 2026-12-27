// HD-2D 村民的頭：站姿（k=1，頭半寬 10.5）和半身像（k=2.3）用同一套座標，兩張圖才是同一個人。
// 比例照主角的 2.6 頭身；嘴巴閉著是預設，只有說話格張開（docs/research/art/PIXEL-REFS.md）。
import { skinRamp, hairRamp, mix } from './hero-kit.js';
import { rampOf } from './core.js';

export const NPC_IDS = ['elder', 'kid', 'smith', 'shop', 'teacher'];
/* 顏色沿用 data/village.js 的 look；shop、teacher 村裡還沒有，是提案 */
export const NPC_LOOK = {
  elder: { name: '村長', hair: '#e8e8e8', armor: '#8a4ad8', trim: '#e0c8ff', skin: '#efc29c' },
  kid: { name: '小朋友', hair: '#ff7aa8', armor: '#e0802a', trim: '#ffe2a8', skin: '#f6cba6' },
  smith: { name: '鐵匠', hair: '#5a3a22', armor: '#6a4a3a', trim: '#b8b8b8', skin: '#dca078' },
  shop: { name: '商店老闆', hair: '#8a4a2a', armor: '#2f8f6a', trim: '#f2c14e', skin: '#f4c6a0' },
  teacher: { name: '老師', hair: '#2e2438', armor: '#3f6fb0', trim: '#f1ece0', skin: '#f2c7a0' }
};
export function npcColors(id) {
  const L = NPC_LOOK[id];
  return { id, L, skin: skinRamp(L.skin), hair: hairRamp(L.hair), armor: rampOf(L.armor), trim: rampOf(L.trim), pants: rampOf(mix(L.armor, '#241c3c', .5)) };
}

const INK = '#2a1626';
const flat = c => [c, c, c, c, c, c];

/* (cx,cy)＝臉中心；P 把「站姿座標」換成實際座標 */
const frame = (s, cx, cy, k) => {
  const P = l => l.map(([x, y, r]) => (r === undefined ? [cx + x * k, cy + y * k] : [cx + x * k, cy + y * k, r * k]));
  return {
    ell: (x, y, rx, ry, m, o) => s.ell(cx + x * k, cy + y * k, rx * k, ry * k, { m, ...o }),
    tube: (p, m, o) => s.tube(P(p), { m, ...o }),
    poly: (p, m, o) => s.poly(P(p), { m, ...o })
  };
};

/* 身後的髮、帽後緣：要在身體之前畫 */
export function headBack(s, C, cx, cy, k) {
  const h = frame(s, cx, cy, k), hair = C.hair;
  if (C.id === 'kid') [-1, 1].forEach(d => { h.tube([[d * 9, -5, 3.6], [d * 16, -2, 5], [d * 16, 5, 3], [d * 13, 9, .5]], hair, { id: 'tail' + d, bias: -.06 }); h.tube([[d * 12, -3, 1.2], [d * 17, 1, 1.4], [d * 16, 6, .4]], hair, { id: 'tail' + d, bias: .28 }); h.ell(d * 10.5, -4.5, 2.2, 2.4, C.trim, { id: 'tie' + d }); });
  if (C.id === 'teacher') { h.ell(0, -13, 6.5, 5.5, hair, { id: 'bun', bias: -.05 }); h.tube([[-4, -15, .6], [0, -17, 1.2], [4, -15, .6]], hair, { id: 'bun', bias: .3 }); h.tube([[-9, -12, .7], [9, -15, .7]], 'gold', { id: 'pin', straight: true }); h.ell(10, -15, 1.8, 1.8, 'red', { id: 'pinb' }); }
  if (C.id === 'shop') h.poly([[-12, -4], [12, -4], [14, 8], [8, 10], [-8, 10], [-14, 8]], hair, { bevel: 4 * k, id: 'back', bias: -.14 });
}

export function head(s, C, cx, cy, k, { talk = false, blink = false, look = 0 } = {}) {
  const h = frame(s, cx, cy, k), { skin, hair, trim, id } = C, big = k > 1.5;
  const dot = (x, y, c) => s.dot(Math.round(x), Math.round(y), c, 0);
  const at = (x, y) => [cx + x * k, cy + y * k];
  /* 耳朵、臉 */
  [-1, 1].forEach(d => h.ell(d * 10, 2.5, 2, 2.6, skin, { id: 'ear' + d, flat: .3 }));
  h.ell(0, 0, 10.2, 9.4, skin, { id: 'face', flat: .55, glow: .22 });
  if (id === 'smith') h.poly([[-9.6, 2.5], [9.6, 2.5], [9, 7], [5, 10.5], [-5, 10.5], [-9, 7]], skin, { id: 'face', flat: .65, glow: .22, bevel: 2 * k });
  else if (id === 'shop') h.ell(0, 2.5, 11, 8, skin, { id: 'face', flat: .6, glow: .22 });
  else h.poly([[-9, 2], [9, 2], [4, 10], [-4, 10]], skin, { id: 'face', flat: .7, glow: .22, bevel: 2 * k });

  /* 眼睛：村長永遠笑瞇瞇，老闆也是彎眼，其他人睜開 */
  const happy = id === 'elder' || id === 'shop';
  [-1, 1].forEach(d => {
    const [x, y] = at(d * 4.4, .8);
    if (happy || blink) {
      const w = big ? 4 : 1.6;
      s.tube([[x - w, y + (big ? 1.5 : .6), big ? .8 : .5], [x, y - (happy ? (big ? 1.6 : .7) : 0), big ? 1 : .6], [x + w, y + (big ? 1.5 : .6), big ? .8 : .5]], { m: flat(INK), flat: 1, glow: 1, id: 'eye' + d });
    } else if (big) {
      s.ell(x, y + .5, 3, 4.2, { m: flat(INK), flat: 1, glow: 1, id: 'eye' + d });
      s.ell(x + look, y + 2.6, 1.8, 1.6, { m: flat(mix(NPC_LOOK[id].hair, '#6a4a8a', .6)), flat: 1, glow: 1, id: 'eye' + d });
      [[-1, -2], [0, -2], [-1, -1], [0, -1]].forEach(([a, b]) => dot(x + a + look, y + b, '#ffffff'));
      dot(x + 1 + look, y + 3, '#ffffff');
    } else {
      const X = Math.round(x - 1), Y = Math.round(y - 1);
      [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]].forEach(([a, b]) => dot(X + a, Y + b, INK));
      dot(X, Y, '#ffffff');
    }
    /* 眉毛：鐵匠粗、村長白長眉、其他細 */
    const by = id === 'elder' || id === 'shop' ? -3 : -3.8;
    if (id === 'elder') h.tube([[d * 1.8, by - .6, .7], [d * 5, by - 1.2, 1.4], [d * 8.6, by + 1.2, .4]], hair, { id: 'brow' + d, bias: .15 });
    else h.tube([[d * 2.4, by + (id === 'smith' ? .6 : 0), id === 'smith' ? 1 : .45], [d * 4.6, by - .4, id === 'smith' ? 1.1 : .5], [d * 6.8, by, id === 'smith' ? .7 : .4]], flat(hair[id === 'kid' ? 4 : 5]), { id: 'brow' + d, flat: 1 });
  });
  /* 鼻子與腮紅 */
  if (id === 'smith' || id === 'elder') h.ell(0, 3.8, 1.7, 1.4, skin, { id: 'nose', bias: -.06 });
  else if (big) { const [x, y] = at(0, 3.8); dot(x, y, skin[4]); dot(x + 1, y, skin[4]); }
  [-1, 1].forEach(d => { const [x, y] = at(d * 7, 4.2), w = big ? 3 : 1; for (let i = -w; i <= w; i++) { dot(x + i, y, '#f4948c'); if (big && Math.abs(i) < w) dot(x + i, y + 1, '#f4948c'); } });

  /* 嘴：閉著是一條短弧，說話是上平下圓的小口（帶舌頭），不畫整排牙 */
  const my = id === 'smith' || id === 'elder' ? 7 : 6.4, [mx, Y] = at(0, my);
  if (talk && (id === 'smith' || id === 'elder')) {
    h.poly([[-2.6, my - .8], [2.6, my - .8], [2.2, my + 2], [0, my + 3.2], [-2.2, my + 2]], flat('#5a1424'), { id: 'mouth', flat: 1, bevel: .4 });
    h.ell(0, my + 2.4, 1, .5, flat('#c8566c'), { id: 'mouth', flat: 1 });
  } else if (talk) {
    h.poly([[-2.4, my - .8], [2.4, my - .8], [1.6, my + 1.4], [0, my + 2], [-1.6, my + 1.4]], flat('#7a1f30'), { id: 'mouth', flat: 1, bevel: .4 });
    h.ell(0, my + 1.1, 1.3, .7, flat('#f0788a'), { id: 'mouth', flat: 1 });
  } else {
    const w = big ? 4 : 1;
    for (let i = -w; i <= (big ? w : 0); i++) dot(mx + i, Y + (Math.abs(i) >= w - 1 && big ? -1 : 0), skin[5]);
  }

  /* 鬍子蓋在嘴上面，嘴巴從鬍子中間露出來 */
  if (id === 'elder') {
    h.poly([[-9.4, 4], [-6, 8], [-3, 9.4 + (talk ? 1.4 : 0)], [3, 9.4 + (talk ? 1.4 : 0)], [6, 8], [9.4, 4], [8, 12], [4, 17], [0, 20], [-4, 17], [-8, 12]], hair, { bevel: 3 * k, id: 'beard' });
    [-1, 1].forEach(d => h.tube([[0, 5.2, 1.5], [d * 3.6, 6, 1.9], [d * 8, 8.6, .4]], hair, { id: 'mus' + d, bias: .2 }));
    [[-4, 11, -3, 16], [0, 12, 0, 18], [4, 11, 3, 16]].forEach(([a, b, c, d]) => h.tube([[a, b, .5], [c, d, .3]], hair, { id: 'beard', bias: -.3 }));
  }
  if (id === 'smith') {
    h.poly([[-10, 1], [-7.5, 6], [-4, 8.6 + (talk ? 2.6 : 0)], [4, 8.6 + (talk ? 2.6 : 0)], [7.5, 6], [10, 1], [10, 8], [5, 12.5], [-5, 12.5], [-10, 8]], hair, { bevel: 2 * k, id: 'beard' });
    [-1, 1].forEach(d => h.tube([[0, 5.8, .8], [d * 3, 6.2, 1.1], [d * 5.6, 4.8, .4]], hair, { id: 'mus', bias: .14 }));
  }

  /* 頭髮與帽子 */
  const lock = (p, b = 0, lid = 'hair') => h.tube(p, hair, { id: lid, bias: b });
  const cap = (top, side, m = hair, lid = 'hair') => h.poly([[-11, side], [-11.4, -4], [-8, top + 2], [-3, top], [3, top], [8, top + 2], [11.4, -4], [11, side], [8.6, -4.4], [0, -5.6], [-8.6, -4.4]], m, { bevel: 3.5 * k, id: lid });
  if (id === 'elder') {
    /* 頭頂光光、兩側白髮：和年輕人的剪影一眼分開 */
    [-1, 1].forEach(d => { lock([[d * 8, -6, 2.6], [d * 12, -1, 3.6], [d * 11.5, 5, 2], [d * 13, 9, .4]]); lock([[d * 9, -4, 1], [d * 12.5, 1, 1.2], [d * 11, 6, .3]], .3); });
    lock([[-2, -8.5, 1], [1, -11.5, .8], [4, -10.5, .3]], .2);
    h.ell(-3.5, -6.6, 2.4, 1.2, flat(skin[0]), { id: 'face', flat: 1 });
  }
  if (id === 'kid') {
    cap(-12, 2);
    [[[-2, -11, 3], [-7, -7, 3.2], [-9.5, -1, .4]], [[0, -11, 3], [-2, -7, 2.8], [-4, -3.4, .4]], [[1, -11, 3], [3, -7, 3], [2, -3, .4]], [[2, -11, 3], [8, -8, 3], [9.5, -1, .4]]].forEach((p, i) => lock(p, i % 2 ? .1 : -.08));
    lock([[0, -11, 1.4], [2, -15, 1], [6, -15, .3]], .2);
    lock([[-7, -8.5, .6], [-3, -10.5, .9]], .35); lock([[2, -10.6, .6], [7, -9, .8]], .35);
  }
  if (id === 'smith') {
    cap(-11, 1);
    [[[-8, -7, 3], [-12, -10, 1.6], [-13.5, -13, .3]], [[-4, -9, 3.6], [-6, -13, 2], [-5, -16.5, .3]], [[1, -9, 3.6], [2, -14, 2], [6, -16.5, .3]], [[6, -8, 3.2], [10, -11, 1.8], [13.5, -12, .3]]].forEach((p, i) => lock(p, i % 2 ? .08 : -.06));
    /* 護目鏡推在額頭上 */
    h.tube([[-10.5, -5.4, 1], [0, -6.6, 1], [10.5, -5.4, 1]], 'leather', { id: 'strap' });
    [-1, 1].forEach(d => { h.ell(d * 4, -6.8, 3.2, 2.8, 'gold', { id: 'gog' + d, spec: .8 }); h.ell(d * 4, -6.8, 1.9, 1.6, 'blue', { id: 'lens' + d, spec: 1, glow: .3 }); });
  }
  if (id === 'shop') {
    cap(-11, 3);
    [-1, 1].forEach(d => { lock([[d * 2, -8, 2.8], [d * 8, -6, 3], [d * 11.5, 1, 2], [d * 11, 8, .4]], -.04); });
    /* 扁扁的大帽子加羽毛 */
    h.poly([[-13, -6], [-12, -11], [-6, -15], [5, -15.5], [12, -12], [13.5, -7], [0, -8.6]], trim, { bevel: 3 * k, id: 'hat' });
    h.tube([[-13.5, -6, 1.4], [0, -8.4, 1.8], [13.5, -6.4, 1.4]], C.armor, { id: 'brim' });
    h.tube([[7, -13, 1], [12, -17, 2.2], [17, -17, 1.4], [19, -14, .3]], 'red', { id: 'feather' });
  }
  if (id === 'teacher') {
    cap(-12, 4);
    [[[-3, -11, 3.4], [-8, -7, 3.6], [-10.5, 0, 2], [-11.5, 7, .4]], [[0, -11, 3.6], [4, -7, 4.2], [7, -4, 2.4], [10, -3, .4]], [[-2, -11, 3], [-3, -7, 2.6], [-6, -4.6, .4]], [[4, -11, 3], [10, -7, 3], [11, 0, 2], [11.5, 6, .4]]].forEach((p, i) => lock(p, i % 2 ? .08 : -.08));
    lock([[-7, -9, .5], [-2, -11, 1]], .35); lock([[3, -10, .6], [8, -8.5, .9]], .35);
    /* 圓眼鏡：框只描一圈，鏡片不填色，眼睛才看得到 */
    const r = big ? 6 : 2.6;
    [-1, 1].forEach(d => { const [x, y] = at(d * 4.4, .9); for (let a = 0; a < 6.283; a += .5 / r) dot(x + Math.cos(a) * r, y + Math.sin(a) * r * .9, '#c99a3c'); if (big) { dot(x - 3, y - 3, '#ffffff'); dot(x - 4, y - 2, '#ffffff'); } });
    const [x, y] = at(0, .4); for (let i = -(big ? 4 : 1); i <= (big ? 4 : 1); i++) dot(x + i, y - (big ? 1 : 0), '#c99a3c');
  }
}
