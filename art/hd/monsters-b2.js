// HD-2D 魔物 B 組下半（雪羽鶴、天空龍、墨鱗龍），由 monsters-b.js 合併匯出。
import { sprite } from './core.js';
import { path, flat, eye } from './monsters-b-util.js';

export const HM_B2 = {};

/* 雪羽鶴：S 形長頸、雙翅高舉、分層羽毛；紅冠、橘喙、黑色翼尖尾羽 */
HM_B2.crane = () => {
  const s = sprite(96, 80), snow = ['#ffffff', '#f2f7ff', '#cdddf2', '#98aed6', '#6678ac', '#414c7e'], blk = ['#aebce0', '#6876a6', '#404a78', '#2a3058', '#1b1e3e', '#101228'], leg = ['#ffe0a8', '#f7a850', '#d6732e', '#9c4a28', '#672c28', '#3c1822'];
  const feather = (x0, y0, x1, y1, w, o = {}) => {
    const mx = x0 + (x1 - x0) * .55, my = y0 + (y1 - y0) * .55, dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy), px = -dy / n * w, py = dx / n * w;
    s.poly([[x0 + px * .5, y0 + py * .5], [mx + px, my + py], [x1, y1], [mx - px, my - py], [x0 - px * .5, y0 - py * .5]], { m: snow, bevel: 2.2, ...o });
  };
  const ice = (x, y, a, b, id) => { s.poly([[x, y - b], [x + a, y], [x, y + b], [x - a, y]], { m: 'blue', glow: .65, bevel: a, id }); s.poly([[x, y - b], [x + .2, y], [x - a, y]], { m: 'white', glow: .9, id }); };
  [[34, 3], [41, 1], [48, 4], [55, 8], [60, 14]].forEach(([x, y], i) => feather(48, 40, x, y, 4.2, { bias: -.24, id: 'fw' + i }));
  [[94, 56], [91, 65], [84, 70]].forEach(([x, y], i) => feather(62, 47, x, y, 4.4, { m: blk, id: 't' + i }));
  s.tube([[58, 54, 2], [68, 62, 1.6], [60, 68, 1.2]], { m: leg, straight: true, bias: -.25 });
  [[55, 70], [56, 66], [63, 71]].forEach(([x, y]) => s.tube([[60, 68, 1], [x, y, .5]], { m: leg, straight: true, bias: -.25 }));
  s.tube([[48, 56, 2.6], [52, 64, 2], [46, 75, 1.6]], { m: leg, straight: true, spec: .6 }); s.ell(52, 64, 2.4, 2.4, { m: leg });
  [[37, 76], [41, 77], [52, 76]].forEach(([x, y]) => s.tube([[46, 74.5, 1.4], [x, y - .5, .6]], { m: leg, straight: true }));
  s.ell(52, 48, 17, 11, { m: snow, rot: 8, id: 'body' });
  for (let i = 0; i < 5; i++) feather(48 + i * 4, 52, 54 + i * 5, 62 - i, 3, { bias: -.12, id: 'belly' + (i % 2) });
  const tips = [[72, 3], [82, 6], [89, 12], [93, 21], [94, 31], [91, 40], [85, 46]];
  tips.forEach(([x, y], i) => { const bx = 57 + i * .8, by = 37 + i * 1.6; feather(bx, by, x, y, 4.4, { id: 'p' + i }); feather(bx + (x - bx) * .68, by + (y - by) * .68, x, y, 3, { m: blk, id: 'p' + i }); });
  [[66, 14], [75, 18], [80, 25], [83, 33], [80, 40], [74, 46]].forEach(([x, y], i) => feather(52 + i, 39 + i * 1.4, x, y, 4.2, { bias: .03, id: 's' + i }));
  [[60, 25], [66, 29], [70, 35], [69, 41], [65, 46]].forEach(([x, y], i) => feather(46 + i, 39 + i * 1.5, x, y, 3.8, { bias: .08, id: 'c' + i }));
  s.tube([[40, 44, 5], [50, 36, 5], [62, 25, 3], [72, 8, 1.4]], { m: snow, id: 'bone' });
  for (let i = 0; i < 4; i++) s.tube([[42 + i * 5, 43 + (i % 2), 3.6], [50 + i * 5, 45 + i, .8]], { m: snow, id: 'sc' + i, bias: .04 });
  s.tube([[43, 50, 7], [30, 45, 4.8], [25, 37, 3.8], [31, 29, 3.4], [35, 21, 3.4], [28, 16, 4.2]], { m: snow, id: 'neck' });
  s.tube([[31, 46, 1.2], [26, 38, 1.2], [31, 31, 1], [36, 23, .8]], { m: blk, bias: .05, id: 'throat' });
  [[40, 9, 1.8], [42, 14, 1.4]].forEach(([x, y, w]) => s.tube([[29, 13, w], [36, y + 1, w * .8], [x, y, .4]], { m: snow, id: 'crest' + y }));
  s.ell(26, 16, 8.5, 7.2, { m: snow, id: 'head' });
  s.poly([[19, 15], [1, 27], [4, 28], [21, 22]], { m: leg, bevel: 2.5, spec: 1 }); s.tube([[21, 18.5, .5], [6, 26, .4]], { m: leg, bias: -.4, straight: true });
  s.ell(26, 10, 6, 3.2, { m: 'red', rot: -8, spec: 1 });
  s.tube([[29, 16, 2], [33, 18, 2.4], [36, 25, 1.4]], { m: blk, id: 'mask' });
  eye(s, 22, 14, ['#e8fbff', '#6ad0ff', '#2c78d0'], '#0c0e22');
  ice(10, 46, 3, 6, 'i1'); ice(17, 58, 2.2, 4, 'i2'); ice(11, 7, 2, 4, 'i3'); ice(78, 72, 2, 3.5, 'i4');
  s.dots([[5, 37], [18, 38], [14, 67], [23, 6], [93, 50], [24, 66]], '#e2fbff');
  return s;
};

/* 天空龍：晨光飛龍。斜向左下滑翔、雙翅舉成 V（翅膜金到天藍）、胸口光珠、後掠金角 */
HM_B2.dragon = () => {
  const s = sprite(96, 80), pearl = ['#ffffff', '#e8ecff', '#b8bef0', '#7a78c0', '#4a3a80', '#2a2054'], sky = ['#e2fbff', '#a4e0ff', '#6ab4ff', '#3a7ad8', '#2a4c98', '#1a2860'], sun = ['#fffdf0', '#fff0b8', '#ffc86a', '#e8903c', '#a4542c', '#5c2a28'];
  const wing = (root, wrist, tips, far, tag) => {
    const b = far ? -.2 : 0, mid = (t, n, k) => [(t[0] + n[0]) / 2 + (wrist[0] - (t[0] + n[0]) / 2) * k, (t[1] + n[1]) / 2 + (wrist[1] - (t[1] + n[1]) / 2) * k];
    const toward = (p, k) => [wrist[0] + (p[0] - wrist[0]) * k, wrist[1] + (p[1] - wrist[1]) * k];
    tips.forEach((t, i) => { const n = tips[i + 1] || root; s.poly([wrist, t, mid(t, n, .3), n], { m: sky, bevel: 1.5, bias: b, tilt: [i % 2 ? .2 : -.2, -.3], id: tag + i }); });
    tips.forEach((t, i) => { const n = tips[i + 1] || root; s.poly([wrist, toward(t, .6), toward(mid(t, n, .3), .7), toward(n, .65)], { m: sun, bevel: 1, bias: b, tilt: [-.1, -.35], id: tag + 'in' }); });
    tips.forEach((t, i) => s.tube([[...wrist, 1.7], [...t, .5]], { m: pearl, straight: true, bias: b - .05, id: tag + 'b' + i }));
    s.tube([[...root, 5], [(root[0] + wrist[0]) / 2 - 3, (root[1] + wrist[1]) / 2 + 1, 3.4], [...wrist, 2.6]], { m: pearl, bias: b, id: tag + 'a' });
    s.poly([[wrist[0] - 2, wrist[1] + 1], [wrist[0] - 4, wrist[1] - 6], [wrist[0] + 2, wrist[1] - 1]], { m: 'gold', bevel: 1 });
  };
  const paw = (x, y, b) => { s.ell(x, y, 4, 2.8, { m: pearl, bias: b, id: 'paw' + x }); [-3, 0, 3].forEach(d => s.poly([[x + d - 1, y + 1], [x + d - 3, y + 5], [x + d + 1, y + 2]], { m: 'gold', bevel: 1, bias: b, id: 'cw' + x + d })); };
  wing([43, 40], [31, 11], [[4, 3], [6, 18], [16, 28], [32, 36]], true, 'wl');
  s.tube([[58, 46, 5], [69, 56, 3.4], [64, 64, 2.6]], { m: pearl, bias: -.3 }); paw(63, 65, -.3);
  s.tube([[38, 54, 4.4], [32, 60, 3], [23, 60, 2.4]], { m: pearl, bias: -.3 }); paw(22, 61, -.3);
  // 尾巴往後下甩，尾端金葉鰭
  s.tube([[62, 43, 8], [74, 53, 5.4], [85, 57, 3.6], [91, 51, 2.2], [90, 45, 1.4]], { m: pearl, id: 'tail' });
  s.poly([[90, 48], [84, 41], [88, 32], [90, 39], [94, 35], [94, 45]], { m: 'gold', bevel: 2.5 });
  wing([54, 37], [68, 11], [[93, 3], [94, 22], [85, 31], [68, 40]], false, 'wr');
  [[37, 30], [46, 32], [55, 32], [63, 36]].forEach(([x, y]) => s.poly([[x - 3, y + 4], [x + 6, y - 3], [x + 4, y + 6]], { m: 'gold', bevel: 1.5, id: 'sp' + x }));
  s.tube([[63, 43, 8], [54, 43, 9], [44, 47, 12]], { m: pearl, id: 'torso' });
  s.tube([[43, 47, 9], [34, 40, 6], [25, 40, 5.4]], { m: pearl, id: 'torso' });
  s.tube([[28, 45, 2], [36, 51, 3.6], [44, 56, 4], [55, 51, 2.4], [66, 51, 1.4]], { m: sun, id: 'bel' });
  [[34, 50], [40, 55], [48, 55]].forEach(([x, y]) => s.tube([[x - 2, y + 2, .5], [x + 2, y - 3, .5]], { m: sun, bias: -.4, straight: true, id: 'bel' }));
  // 胸口光珠
  s.ell(39, 46, 5.4, 5.4, { m: 'gold', spec: 1 }); s.ell(39, 46, 3.8, 3.8, { m: 'teal', glow: .75, id: 'gem' }); s.ell(38.4, 45.4, 1.8, 1.8, { m: 'white', glow: 1, id: 'gem' });
  // 近側腿：後腿收起、前爪往前探
  s.poly([[53, 41], [63, 39], [68, 47], [61, 58], [54, 60], [53, 51]], { m: pearl, bevel: 6, id: 'thigh' });
  s.tube([[57, 56, 4.4], [67, 63, 3.2], [57, 70, 2.8]], { m: pearl }); paw(55, 71, 0);
  s.ell(47, 50, 6, 7, { m: pearl, rot: 25, id: 'sh' }); s.tube([[47, 53, 4.6], [43, 64, 3.4], [33, 68, 2.8]], { m: pearl }); paw(31, 69, 0);
  // 頭（閉嘴：一道嘴線、一顆上犬齒）
  s.tube([[26, 32, 2.8], [35, 26, 2], [45, 27, .6]], { m: 'gold', bias: -.3 });
  s.poly([[7, 43], [16, 43], [28, 39], [28, 46], [19, 48], [9, 47]], { m: pearl, bevel: 2.5, tilt: [0, .4], id: 'jaw', bias: -.14 });
  s.poly([[3, 37], [7, 34], [16, 33], [21, 29], [29, 30], [33, 37], [30, 43], [23, 41], [16, 44], [6, 44], [3, 42]], { m: pearl, bevel: 6, id: 'head' });
  flat(s, [[5, 43], [15, 43], [22, 40], [23, 41], [16, 45], [5, 44]], '#3a2054');
  s.poly([[9, 44], [12, 44], [10.5, 48]], { m: 'bone', bevel: 1, bias: .3 });
  s.dots([[5, 37], [6, 37]], '#3a2054', 0);
  eye(s, 18, 34, ['#eaffff', '#3ad0f0', '#1870c0'], '#241444');
  s.poly([[13, 32], [22, 28], [32, 30], [30, 33], [23, 32], [15, 34]], { m: pearl, bevel: 2, tilt: [-.2, -.6], id: 'brow' });
  s.tube([[28, 31, 3.4], [39, 23, 2.4], [49, 21, .6]], { m: 'gold', spec: .8 });
  s.poly([[29, 38], [40, 35], [33, 40], [39, 44], [29, 43]], { m: sky, bevel: 2, id: 'frill' });
  s.dots([[8, 66], [13, 72], [78, 68], [86, 72], [46, 74]], '#fff0b8');
  return s;
};

/* 墨鱗龍：昂首的東方龍，身體一筆 S 形收在地上一圈，尾巴像毛筆甩出墨；青色鬃毛是整片 */
HM_B2.ink = () => {
  const s = sprite(96, 80), skin = ['#c4ccf0', '#7a80bc', '#474c86', '#2e3062', '#1c1c42', '#0e0e26'], belly = ['#eef6ff', '#cfe0fa', '#a9c4f2', '#6c84c0', '#46568c', '#2a3260'], mane = ['#f0ffff', '#a8fcff', '#4ae0e8', '#22a8c8', '#186890', '#0e3858'];
  const drop = (x, y, r) => { s.ell(x, y, r, r, { m: 'ink', spec: 1, id: 'd' + x }); s.poly([[x - r * .8, y - r * .5], [x + r * .5, y - r * 2.6], [x + r * .8, y - r * .5]], { m: 'ink', bevel: 1, id: 'd' + x }); };
  /* 一段身體：side 指背鰭在行進方向哪一側，腹甲放另一側 */
  const seg = (pts, side, tag, bias = 0) => {
    const P = path(pts, 1);
    for (let i = 3; i < P.length - 6; i += 7) {
      const a = P[i], b = P[i + 6], at = (p, k) => [p.x + p.ty * side * k, p.y - p.tx * side * k], m = P[i + 5];
      s.poly([at(a, a.r * .6), at(m, m.r + 6), at(b, b.r * .6)], { m: mane, glow: .55, bevel: 1.5, id: tag + 'f' + i });
    }
    s.tube(pts, { m: skin, id: tag, bias });
    for (let i = 1; i < P.length - 1; i++) {
      const p = P[i], x = p.x - p.ty * side * p.r * .58, y = p.y + p.tx * side * p.r * .58;
      if (p.r > 2) s.ell(x, y, p.r * .42, p.r * .42, { m: belly, id: tag + 'v', bias: i % 4 < 2 ? 0 : i % 4 === 2 ? -.08 : -.5 });
      if (i % 6 === 0 && p.r > 3.5) [-1, 0, 1].forEach(k => s.dot(Math.round(p.x + p.ty * side * p.r * .2 + p.ty * k + p.tx * (1 - Math.abs(k))), Math.round(p.y - p.tx * side * p.r * .2 - p.tx * k + p.ty * (1 - Math.abs(k))), '#7a80bc', 0));
    }
  };
  const claw = (a, b, c, far) => {
    const bi = far ? -.28 : 0;
    s.tube([[...a, 5], [...b, 3.4], [...c, 2.6]], { m: skin, bias: bi });
    [[-7, 0], [-5, 4.5], [0, 6]].forEach(([dx, dy]) => s.tube([[c[0], c[1], 1.8], [c[0] + dx * .75, c[1] + dy * .45 - 1.4, 1.3], [c[0] + dx, c[1] + dy, .4]], { m: 'gold', spec: 1, bias: bi }));
  };
  claw([50, 40], [42, 45], [36, 50], true);
  // 尾端毛筆
  s.poly([[81, 38], [75, 28], [78, 18], [83, 9], [85, 20], [92, 14], [90, 28], [87, 38]], { m: skin, bevel: 3 });
  s.poly([[82, 37], [80, 27], [83, 19], [85, 29], [88, 26], [86, 37]], { m: mane, glow: .95, bevel: 2 });
  // 後 → 前：尾、地上那圈、胸頸
  seg([[68, 70, 6.6], [82, 65, 5], [87, 54, 3.6], [85, 42, 2.4], [84, 36, 2]], -1, 's3');
  seg([[52, 50, 8], [68, 54, 7.6], [76, 65, 7], [64, 72, 6.6], [44, 72, 5.6], [28, 70, 3.6], [18, 64, 1.6], [20, 58, .8]], -1, 's2', -.04);
  seg([[29, 24, 6.4], [42, 23, 6.6], [51, 31, 7.6], [50, 42, 8.6], [56, 53, 8.2]], 1, 's1');
  // 墨珠（ink_pearl）先畫，爪子扣在上面
  s.ell(27, 58, 7, 7, { m: 'purple', spec: 1, id: 'pearl' }); s.ell(27, 58, 4.4, 4.4, { m: 'ink', spec: 1, id: 'pearl2' }); s.dots([[24, 55], [25, 55], [24, 56]], '#ffffff');
  claw([52, 48], [44, 57], [35, 57], false);
  // 鬃毛：三大片往後飄
  [[[27, 14], [40, 4], [57, 5], [46, 11], [62, 15], [44, 19], [32, 21]], [[30, 22], [46, 18], [61, 24], [48, 26], [55, 36], [39, 31], [30, 30]], [[25, 33], [35, 33], [40, 44], [31, 40], [29, 48], [23, 39]]].forEach((p, i) => s.poly(p, { m: mane, glow: .5, bevel: 3.5, id: 'm' + i }));
  [[[34, 17], [58, 12], [44, 17]], [[36, 27], [53, 33], [42, 29]], [[30, 35], [37, 42], [30, 39]]].forEach((p, i) => s.poly(p, { m: mane, glow: .15, bevel: 3, bias: -.25, id: 'md' + i }));
  s.tube([[29, 17, .8], [40, 9, 1.2], [53, 7, .5]], { m: mane, glow: 1 }); s.tube([[32, 26, .8], [44, 23, 1.2], [55, 25, .5]], { m: mane, glow: 1 });
  s.tube([[24, 14, 2.6], [31, 6, 1.8], [40, 2, .6]], { m: 'gold', bias: -.35 });
  // 下顎、頭（閉嘴）
  s.poly([[24, 29], [16, 35], [7, 35], [6, 32], [18, 29]], { m: belly, bevel: 2.5, tilt: [0, .3], id: 'jaw' });
  s.poly([[3, 27], [5, 22], [10, 22], [14, 23], [20, 14], [29, 15], [34, 22], [31, 31], [23, 30], [14, 31], [4, 31]], { m: skin, bevel: 6, id: 'head' });
  s.dots([[6, 24], [7, 24]], '#08081a', 0);
  flat(s, [[4, 30], [16, 30], [24, 27], [25, 28], [17, 32], [4, 31]], '#12082c');
  s.poly([[9, 31], [12, 31], [10.5, 36]], { m: 'bone', bevel: 1, bias: .3 });
  eye(s, 18, 21, ['#fffbe0', '#ffc830', '#e07818'], '#08081a');
  s.poly([[13, 19], [20, 14], [31, 16], [30, 20], [22, 19], [15, 21]], { m: skin, bevel: 2, tilt: [-.25, -.65], id: 'brow' });
  s.tube([[26, 16, 3], [36, 10, 2.2], [46, 12, .6]], { m: 'gold', spec: .8 }); s.tube([[35, 11, 1.4], [38, 4, .5]], { m: 'gold' });
  s.tube([[6, 28, 1], [3, 35, .9], [4, 45, .8], [10, 50, .5]], { m: mane, glow: .85 }); s.tube([[7, 22, 1], [2, 16, .8], [4, 8, .6], [10, 7, .4]], { m: mane, glow: .85 });
  drop(8, 71, 2.8); drop(90, 73, 2); drop(13, 57, 1.6);
  return s;
};
