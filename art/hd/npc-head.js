// HD-2D 村民半身像的頭（k≈2.3）。站姿與走路圖在 hero-villager.js，配色同用 NPC_LOOK。
// 表情是成年人的冷靜與專注（不要童話感、不畫腮紅）；嘴巴閉著是預設，只有說話格張開。
import { skinRamp, hairRamp, mix } from './hero-kit.js';
import { rampOf } from './core.js';

export const NPC_IDS = ['elder', 'kid', 'smith', 'shop', 'teacher'];
/* 村裡的人都是走過江湖的：土色系、皮革與金屬，不用糖果色 */
export const NPC_LOOK = {
  elder: { name: '村長', hair: '#b9b6ae', armor: '#5a5468', trim: '#b89a5a', skin: '#dca884', cape: '#7a2e2a' },
  kid: { name: '小朋友', hair: '#7a3e24', armor: '#6a6a46', trim: '#c8a878', skin: '#efbd94' },
  smith: { name: '鐵匠', hair: '#33241e', armor: '#4a3a36', trim: '#9aa0a8', skin: '#c88c64' },
  shop: { name: '商店老闆', hair: '#2e2a30', armor: '#2c5a50', trim: '#d0a040', skin: '#e6b48e' },
  teacher: { name: '老師', hair: '#3a2a30', armor: '#34507a', trim: '#e4ded0', skin: '#eab896' }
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

/* 身後的髮：要在身體之前畫 */
export function headBack(s, C, cx, cy, k) {
  const h = frame(s, cx, cy, k), hair = C.hair;
  if (C.id === 'elder') h.poly([[-11, -6], [11, -6], [13, 4], [11, 11], [7, 8], [-7, 8], [-11, 11], [-13, 4]], hair, { bevel: 3 * k, id: 'back', bias: -.18 });
  if (C.id === 'teacher') { h.tube([[7, 0, 3], [12, 9, 3.6], [11, 19, .6]], hair, { id: 'pony', bias: -.1 }); h.tube([[11, 6, .8], [13, 11, 1], [12, 15, .3]], hair, { id: 'pony', bias: .25 }); }
  if (C.id === 'shop') h.poly([[-12, -4], [12, -4], [12.5, 6], [8, 8], [-8, 8], [-12.5, 6]], hair, { bevel: 4 * k, id: 'back', bias: -.14 });
}

/* 半身像的臉（k≈2.3）：上眼線粗而平、虹膜被眼皮蓋住上緣、眉毛壓低，嘴是一條短線 */
export function head(s, C, cx, cy, k, { talk = false, blink = false, look = 0 } = {}) {
  const h = frame(s, cx, cy, k), { skin, hair, trim, id } = C, at = (x, y) => [cx + x * k, cy + y * k];
  const dot = (x, y, c) => s.dot(Math.round(x), Math.round(y), c, 0);
  const line = (p, c, lid) => s.tube(p.map(([x, y, r]) => [cx + x * k, cy + y * k, r * k]), { m: flat(c), flat: 1, glow: 1, id: lid, straight: true });
  /* 耳朵、臉、下顎 */
  [-1, 1].forEach(d => h.ell(d * 10, 2.5, 1.9, 2.6, skin, { id: 'ear' + d, flat: .3 }));
  h.ell(0, -1, 10.2, 8.8, skin, { id: 'face', flat: .55, glow: .22 });
  const jaw = { smith: [[-10, 1], [10, 1], [9.4, 7], [5, 11], [-5, 11], [-9.4, 7]], elder: [[-10, 1], [10, 1], [8, 7], [3, 11], [-3, 11], [-8, 7]], kid: [[-9.6, 1], [9.6, 1], [6.4, 7], [2.4, 10], [-2.4, 10], [-6.4, 7]] }[id] || [[-9.8, 1], [9.8, 1], [6.8, 7], [2.6, 10.6], [-2.6, 10.6], [-6.8, 7]];
  h.poly(jaw, skin, { id: 'face', flat: .72, glow: .22, bevel: 2 * k });

  const narrow = id === 'elder' || id === 'shop' || id === 'smith', old = id === 'elder';
  [-1, 1].forEach(d => {
    const lid = narrow ? .5 : -.4;
    if (blink) line([[d * 2.4, 2.2, .35], [d * 4.6, 2.6, .5], [d * 7, 1.8, .35]], INK, 'eye' + d);
    else {
      h.poly([[d * 2.4, lid], [d * 6.8, lid - .3], [d * 6.2, 3.2], [d * 3.2, 3.2]], flat('#e8e0da'), { id: 'eye' + d, flat: 1, glow: 1, bevel: .4 });
      h.ell(d * 4.3 + look / k, lid + 1.5, 1.45, 1.6, flat(id === 'kid' || id === 'teacher' ? '#5a6a3a' : '#4a5a82'), { id: 'iris' + d, flat: 1, glow: 1 });
      h.ell(d * 4.3 + look / k, lid + 1.3, .7, .95, flat(INK), { id: 'iris' + d, flat: 1, glow: 1 });
      dot(cx + (d * 4.3 - .9) * k + look, cy + (lid + 1) * k, '#ffffff');
      line([[d * 2.2, lid + .1, .4], [d * 4.6, lid - .4, .75], [d * 7.4, lid - .1, .5]], INK, 'lid' + d);
      line([[d * 3.4, 3.4, .22], [d * 6, 3.2, .22]], skin[4], 'low' + d);
    }
    /* 眉：內低外高＝專注；老人、老闆放平，老闆右眉挑高 */
    const flatBrow = old || id === 'shop' || id === 'teacher', up = id === 'shop' && d > 0 ? -1.6 : 0;
    h.tube([[d * 1.9, (flatBrow ? -2.5 : -1.7) + up, old ? .8 : .7], [d * 4.6, -3 + up, old ? 1.3 : id === 'smith' ? 1.15 : .75], [d * 8, (flatBrow ? -2 : -3.2) + up, .35]], old ? hair : flat(hair[5]), { id: 'brow' + d, flat: old ? 0 : 1, bias: old ? .15 : 0 });
  });
  /* 鼻：側邊一道影，不畫鼻孔 */
  line([[1.1, 2.6, .25], [1.5, 4.6, .4], [.3, 5.1, .3]], skin[3], 'nose');

  const my = id === 'smith' || old ? 7.2 : 7.4;
  if (talk) {
    h.poly([[-2.6, my - .5], [2.6, my - .5], [1.7, my + 1.5], [-1.7, my + 1.5]], flat('#5a1c24'), { id: 'mouth', flat: 1, glow: 1, bevel: .4 });
    line([[-1.6, my - .2, .3], [1.6, my - .2, .3]], '#e8e0da', 'teeth');
  } else line(id === 'shop' ? [[-2.2, my + .2, .25], [.6, my + .2, .3], [2.8, my - .7, .25]] : [[-2.3, my, .28], [0, my - .1, .32], [2.3, my, .28]], skin[5], 'mouth');

  /* 鬍子、疤 */
  if (old) {
    h.poly([[-9.6, 4], [-6, 7], [-2.6, 5.8], [2.6, 5.8], [6, 7], [9.6, 4], [8, 11], [3, 14.5], [0, 17], [-3, 14.5], [-8, 11]], hair, { bevel: 3 * k, id: 'beard' });
    [-1, 1].forEach(d => h.tube([[0, 5.6, 1], [d * 3.6, 6.2, 1.3], [d * 7, 8.6, .3]], hair, { id: 'mus' + d, bias: .22 }));
    if (talk) h.ell(0, 8, 1.8, 1, flat('#5a1c24'), { id: 'mouth', flat: 1, glow: 1 }); else line([[-1.8, 7.6, .3], [1.8, 7.6, .3]], INK, 'mouth');
    [[-4, 10, -3, 14], [0, 11, 0, 15.5], [4, 10, 3, 14]].forEach(([a, b, c, d]) => h.tube([[a, b, .4], [c, d, .2]], hair, { id: 'beard', bias: -.3 }));
    line([[7.4, -5.4, .3], [5.8, -2.4, .4]], '#a8584c', 'scar'); line([[5.2, 3.6, .4], [6.6, 6, .25]], '#a8584c', 'scar2');
  }
  if (id === 'smith') {
    h.poly([[-10, 0], [-8, 6], [-3.6, 5.6], [3.6, 5.6], [8, 6], [10, 0], [10.4, 9], [5, 13.5], [-5, 13.5], [-10.4, 9]], hair, { bevel: 2.5 * k, id: 'beard' });
    [-1, 1].forEach(d => h.tube([[0, 5.9, .9], [d * 3.2, 6.4, 1.2], [d * 6, 7.6, .4]], hair, { id: 'mus', bias: .16 }));
    if (talk) h.ell(0, 8.2, 2, 1.1, flat('#5a1c24'), { id: 'mouth', flat: 1, glow: 1 }); else line([[-2.2, 7.9, .3], [2.2, 7.9, .3]], INK, 'mouth');
  }
  if (id === 'shop') {
    [-1, 1].forEach(d => h.tube([[0, 6, .5], [d * 2.6, 6, .55], [d * 5, 7.4, .2]], flat(hair[4]), { id: 'mus' + d, flat: 1 }));
    h.poly([[-1.8, 9.2], [1.8, 9.2], [0, 13]], hair, { id: 'goatee', bevel: 1.5 * k });
  }

  /* 頭髮、頭巾、帽子、眼鏡 */
  const lock = (p, b = 0, lid = 'hair') => h.tube(p, hair, { id: lid, bias: b });
  const cap = (top, side, m = hair, lid = 'hair') => h.poly([[-11, side], [-11.4, -4], [-8, top + 2], [-3, top], [3, top], [8, top + 2], [11.4, -4], [11, side], [8.6, -4.8], [0, -6.2], [-8.6, -4.8]], m, { bevel: 3.5 * k, id: lid });
  if (old) {
    cap(-12, 3);
    [[[2, -11, 3], [-5, -9, 3.2], [-10.5, -3, 2], [-12, 5, .4]], [[3, -11, 3], [8, -9, 3], [11, -3, 2], [12, 5, .4]], [[1, -11.5, 2], [-3, -9, 1.6], [-7, -5.6, .3]], [[2, -11.5, 2], [5, -9, 1.6], [8, -5.8, .3]]].forEach((p, i) => lock(p, i % 2 ? .1 : -.08));
    lock([[-6, -9, .5], [-1, -11.4, .9]], .35); lock([[4, -10.6, .5], [8, -8.6, .7]], .3);
  }
  if (id === 'kid') {
    cap(-12, 2);
    [[[-2, -11, 3], [-7, -7, 3.2], [-10, -1, .4]], [[0, -11, 3], [-3, -7, 2.8], [-5, -3.4, .4]], [[1, -11, 3], [3, -7, 3], [1.4, -3.4, .4]], [[2, -11, 3], [8, -8, 3], [10, -1, .4]]].forEach((p, i) => lock(p, i % 2 ? .1 : -.08));
    [[[-5, -10, 2.8], [-8, -12.6, 2], [-10, -12.6, .6]], [[0, -11, 3.2], [2, -13.6, 2.2], [5, -14, .6]], [[5, -10, 2.8], [9, -11, 2], [11.5, -9, .6]]].forEach((p, i) => lock(p, i % 2 ? .12 : -.04));
    const band = rampOf('#8a2e2a');
    h.tube([[-11, -5, 1.2], [0, -7, 1.3], [11, -5, 1.2]], band, { id: 'band' });
    [[[11, -5, 1.2], [14, -1, 1.1], [15, 5, .3]], [[11, -4, 1], [12, 1, .9], [12.5, 6, .3]]].forEach((p, i) => h.tube(p, band, { id: 'bandT' + i, bias: -i * .2 }));
  }
  if (id === 'smith') {
    const cloth = rampOf('#6a3a2a');
    [-1, 1].forEach(d => lock([[d * 10, -5, 1.6], [d * 10.6, 0, 1.2], [d * 9.8, 3, .4]], -.1));
    h.poly([[-11.6, -4], [-10.6, -10], [-4, -13.4], [5, -13.4], [10.6, -10], [11.6, -4], [0, -6.4]], cloth, { bevel: 4 * k, id: 'wrap' });
    h.tube([[-11.4, -4.6, 1.1], [0, -6.6, 1.2], [11.4, -4.6, 1.1]], cloth, { id: 'wrapB', bias: -.22 });
    h.tube([[-11, -4, 2], [-14, 0, 1.5], [-14.5, 5, .3]], cloth, { id: 'knot' });
    line([[-4, -11, .25], [3, -12, .25]], cloth[4], 'fold');
  }
  if (id === 'shop') {
    [-1, 1].forEach(d => lock([[d * 8, -6, 2.4], [d * 10.8, 0, 2], [d * 10.4, 6, .4]], -.04));
    h.poly([[-12.6, -5], [-11.4, -10], [-6, -13.6], [6, -14], [12.4, -10.6], [12.6, -5], [0, -7]], C.armor, { bevel: 3 * k, id: 'hat' });
    h.tube([[-12.4, -5.2, 1.2], [0, -7.2, 1.3], [12.4, -5.2, 1.2]], trim, { id: 'brim' });
    h.ell(-3.6, -9.6, 1.7, 1.7, 'gold', { id: 'badge', spec: 1 });
    /* 單片眼鏡加鍊子，掛在挑眉那一邊 */
    const [x, y] = at(4.6, 1.4), r = 3.6 * k; for (let a = 0; a < 6.283; a += .4 / r) dot(x + Math.cos(a) * r, y + Math.sin(a) * r, '#e0b850');
    dot(x - r * .45, y - r * .55, '#ffffff'); dot(x - r * .55, y - r * .45, '#ffffff');
    line([[8, 2.6, .18], [10.4, 8, .18], [8.6, 12, .18]], '#c99a3c', 'chain');
  }
  if (id === 'teacher') {
    cap(-12, 3);
    [[[-3, -11, 3.4], [-8, -7, 3.6], [-10.5, 0, 2], [-10.8, 8, .4]], [[0, -11, 3.6], [4, -8, 4], [7, -4.4, 2.4], [10, -2.6, .4]], [[-2, -11, 3], [-4, -7.6, 2.6], [-7.6, -4.6, .4]], [[4, -11, 3], [10, -7, 3], [11, 0, 2], [10.8, 5, .4]]].forEach((p, i) => lock(p, i % 2 ? .08 : -.08));
    lock([[-7, -9, .5], [-2, -11, 1]], .35); lock([[3, -10, .6], [8, -8.5, .9]], .35);
    /* 窄框眼鏡：只畫下緣和兩側，眼神才不被框住 */
    [-1, 1].forEach(d => { line([[d * 2, 1, .18], [d * 2.4, 3.8, .18], [d * 7.4, 3.8, .18], [d * 8, .6, .18]], '#c8d4e4', 'gl' + d); dot(cx + d * 6.4 * k, cy + 3.2 * k, '#ffffff'); });
    line([[-2, 1.2, .18], [2, 1.2, .18]], '#8a94a8', 'bridge');
  }
}
