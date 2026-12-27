// HD-2D 魔物 B 組下半（雪羽鶴、天空龍、墨鱗龍），由 monsters-b.js 合併匯出。
import { rig } from './rig.js';
import { path, flat, eye, G, M, R, turn } from './monsters-b-util.js';

export const HM_B2 = {};

/* 雪羽鶴：S 形長頸前面留空、翅膀三層大羽（肩羽、次羽、黑飛羽）、頭最亮 */
HM_B2.crane = pose => {
  const s = rig(pose), snow = ['#ffffff', '#f2f7ff', '#cdddf2', '#98aed6', '#6678ac', '#414c7e'], blk = ['#aebce0', '#6876a6', '#404a78', '#2a3058', '#1b1e3e', '#101228'], leg = ['#ffe0a8', '#f7a850', '#d6732e', '#9c4a28', '#672c28', '#3c1822'];
  const blade = (x0, y0, x1, y1, w, m, o = {}) => {
    const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy), px = -dy / n * w, py = dx / n * w, at = (k, j) => [x0 + dx * k + px * j, y0 + dy * k + py * j];
    s.poly([at(0, .7), at(.5, 1), at(.85, .75), at(1, 0), at(.85, -.6), at(.5, -1), at(0, -.7)], { m, bevel: 3, ...o });
  };
  const ice = (x, y, a, b, id) => { s.poly([[x, y - b], [x + a, y], [x, y + b], [x - a, y]], { m: 'blue', glow: .65, bevel: a, id }); s.poly([[x, y - b], [x + .2, y], [x - a, y]], { m: 'white', glow: .9, id }); };
  // 遠側翅：兩層、壓暗
  G(s, 'body', () => { G(s, 'fwing', () => {
  [[50, 4], [61, 3], [71, 7]].forEach(([x, y], i) => blade(54, 42, x, y, 5, blk, { bias: -.05, id: 'fw' + i }));
  blade(52, 44, 50, 14, 6, snow, { bias: -.34, id: 'fc' });
  }); });
  // 尾羽與遠側腳
  G(s, 'body', () => G(s, 'tail', () => [[93, 60], [86, 68]].forEach(([x, y], i) => blade(66, 49, x, y, 4.6, blk, { id: 't' + i }))));
  s.tube([[60, 54, 2], [70, 62, 1.6], [62, 68, 1.3]], { m: leg, straight: true, bias: -.25, from: 'body' });
  [[56, 70], [58, 66], [64, 72]].forEach(([x, y]) => s.tube([[62, 68, 1.1], [x, y, .6]], { m: leg, straight: true, bias: -.25 }));
  s.tube([[52, 56, 2.6], [56, 65, 2], [50, 75, 1.6]], { m: leg, straight: true, spec: .6, from: 'body' }); G(s, 'body', () => s.ell(56, 65, 2.4, 2.4, { m: leg }), .5);
  [[41, 76], [45, 77], [56, 76]].forEach(([x, y]) => s.tube([[50, 74.5, 1.4], [x, y - .5, .6]], { m: leg, straight: true }));
  G(s, 'body', () => {
  s.ell(56, 49, 17, 10.5, { m: snow, rot: 10, id: 'body', bias: -.12 });
  G(s, 'wing', () => {
  // 第三層：黑色飛羽
  [[86, 5], [93, 14], [94, 26], [90, 37]].forEach(([x, y], i) => blade(66, 38 + i * 2.4, x, y, 5.2, blk, { id: 'p' + i, bias: i % 2 ? -.08 : .06 }));
  // 第二層：次羽
  [[77, 11], [84, 22], [83, 35], [78, 45]].forEach(([x, y], i) => blade(55 + i, 42 + i * 1.6, x, y, 5.6, snow, { id: 's' + i, bias: i % 2 ? -.27 : -.18 }));
  // 第一層：肩羽一整大片，下緣三個圓瓣
  s.poly([[45, 46], [52, 33], [63, 22], [73, 15], [70, 27], [75, 31], [68, 37], [72, 43], [63, 45], [62, 52], [52, 52]], { m: snow, bevel: 7, id: 'cov', bias: -.06 });
  s.tube([[47, 44, .7], [55, 33, 1.4], [70, 18, .6]], { m: snow, bias: .25, id: 'cov' });
  });
  // 頸：S 形，跟翅膀之間留背景
  s.tube([[46, 52, 7], [31, 47, 4.6], [22, 38, 3.6], [27, 29, 3.2], [31, 21, 3.2], [25, 15, 4]], { m: snow, id: 'neck', to: 'head' });
  s.tube([[32, 49, 1], [23, 41, 1.3], [27, 33, 1], [32, 25, .7]], { m: blk, bias: .05, id: 'throat', to: 'head' });
  G(s, 'head', () => {
  // 頭（全圖最亮）、冠羽、喙
  s.tube([[27, 12, 2], [34, 11, 1.4], [40, 6, .4]], { m: snow, id: 'crest', bias: .1 });
  s.ell(23, 16, 8.5, 7.4, { m: snow, id: 'head', bias: .16 });
  if (s.pose?.open) {
    // 張喙：上下兩片分開，中間看得到暗紅
    flat(s, [[18, 18], [6, 24], [8, 27], [19, 22]], '#7a1c30');
    s.poly([[19, 20], [4, 30], [7, 31], [21, 23]], { m: leg, bevel: 1.2, bias: -.15, id: 'mand' });
    s.poly([[17, 14], [1, 22], [3, 23.5], [19, 18]], { m: leg, bevel: 1.6, spec: 1, id: 'bill' });
  } else {
  s.poly([[16, 15], [1, 27], [4, 28], [19, 22]], { m: leg, bevel: 2.5, spec: 1 }); s.tube([[17, 19, .5], [6, 26, .4]], { m: leg, bias: -.4, straight: true });
  }
  s.ell(23, 10, 6, 3.2, { m: 'red', rot: -8, spec: 1 });
  s.tube([[26, 16, 1.8], [30, 18, 2.2], [32, 24, 1.2]], { m: blk, id: 'mask' });
  eye(s, 19, 14, ['#e8fbff', '#6ad0ff', '#2c78d0'], '#0c0e22');
  }); });
  G(s, 'ice', () => {
  ice(9, 45, 3, 6, 'i1'); ice(16, 59, 2.2, 4, 'i2'); ice(9, 8, 2, 4, 'i3'); ice(78, 72, 2, 3.5, 'i4');
  s.dots([[5, 37], [18, 67], [39, 36], [93, 50], [28, 63]], '#e2fbff');
  });
  return s;
};

/* 天空龍：大頭昂首、S 形長頸、一對佔滿上半的透光翼、分段腹甲、甩起的尾巴 */
HM_B2.dragon = pose => {
  const s = rig(pose), pearl = ['#ffffff', '#e8ecff', '#b8bef0', '#7a78c0', '#4a3a80', '#2a2054'], sky = ['#e2fbff', '#a4e0ff', '#6ab4ff', '#3a7ad8', '#2a4c98', '#1a2860'], sun = ['#fffdf0', '#fff0b8', '#ffc86a', '#e8903c', '#a4542c', '#5c2a28'];
  const wing = (root, elbow, wrist, tips, far, tag) => {
    const b = far ? -.3 : 0, mid = (t, n, k) => [(t[0] + n[0]) / 2 + (wrist[0] - (t[0] + n[0]) / 2) * k, (t[1] + n[1]) / 2 + (wrist[1] - (t[1] + n[1]) / 2) * k];
    const toward = (p, k) => [wrist[0] + (p[0] - wrist[0]) * k, wrist[1] + (p[1] - wrist[1]) * k];
    // 膜：外圈天藍、靠骨頭透出暖光（自己微亮才像光穿過去）
    s.poly([root, elbow, wrist, tips[tips.length - 1]], { m: sky, bevel: 3, bias: b - .08, tilt: [-.1, -.2], id: tag + 'm' });
    tips.slice(0, -1).forEach((t, i) => {
      const n = tips[i + 1], m = mid(t, n, .42);
      s.poly([wrist, t, m, n], { m: sky, glow: far ? 0 : .3, bevel: 2, bias: b, tilt: [i % 2 ? .25 : -.2, -.3], id: tag + i });
      if (!far) s.poly([toward(wrist, 1), toward(t, .62), toward(m, .74), toward(n, .62)], { m: sun, glow: .55, bevel: 1, id: tag + i });
    });
    tips.forEach((t, i) => s.tube([[...wrist, 1.8], [(wrist[0] + t[0]) / 2, (wrist[1] + t[1]) / 2 - 1.4, 1.3], [...t, .6]], { m: pearl, bias: b - .04, id: tag + 'b' + i }));
    s.tube([[...root, 4.4], [...elbow, 2.8], [...wrist, 2.4]], { m: pearl, bias: b, id: tag + 'a' });
    s.poly([[wrist[0] - 3, wrist[1] + 1], [wrist[0] - 6, wrist[1] - 5], [wrist[0] + 1, wrist[1] - 2]], { m: 'gold', bevel: 1, bias: b });
  };
  const paw = (x, y, b) => { s.poly([[x - 6, y + 3], [x - 4, y - 2], [x + 3, y - 2], [x + 5, y + 3]], { m: pearl, bevel: 3, bias: b, id: 'paw' + x }); [-5, -1, 3].forEach(d => s.poly([[x + d, y + 1], [x + d - 3, y + 4], [x + d + 2, y + 3]], { m: 'gold', bevel: 1, bias: b, id: 'cw' + x + d })); };
  G(s, 'body', () => G(s, 'wl', () => wing([60, 42], [57, 25], [55, 11], [[45, 14], [47, 24], [51, 32], [58, 40]], true, 'wl')));
  // 尾巴：壓低再往上甩
  s.tube([[64, 58, 8], [76, 68, 5.6], [86, 67, 4], [91, 58, 2.6], [87, 51, 1.6]], { m: pearl, id: 'tail', from: 'body', to: 'tail' });
  s.tube([[68, 65, 1.6], [77, 71, 2], [88, 70, 1]], { m: sun, id: 'tb', bias: -.1, from: 'body', to: 'tail' });
  G(s, 'tail', () =>
  s.poly([[89, 54], [81, 51], [78, 43], [84, 46], [89, 40], [92, 49]], { m: 'gold', bevel: 2.5, spec: 1 }));
  // 遠側腿
  s.tube([[68, 60, 6], [76, 66, 4], [70, 72, 3]], { m: pearl, bias: -.32, from: 'body' }); paw(68, 72, -.32);
  // 遠側前爪抬起來：整隻像要撲出去
  s.tube([[44, 55, 5], [31, 60, 3.6], [22, 54, 3]], { m: pearl, bias: -.3, from: 'body', to: 'hand' });
  G(s, 'hand', () => {
  s.ell(20, 53, 3.6, 3.2, { m: pearl, bias: -.24, id: 'hand' });
  [[15, 51], [14, 55], [17, 58]].forEach(([x, y]) => s.tube([[20, 54, 1.6], [x + 1, y - 1, 1.2], [x - 1, y + 2, .4]], { m: 'gold', bias: -.1, id: 'fc' + y }));
  });
  G(s, 'body', () => {
  G(s, 'wr', () => wing([56, 46], [56, 29], [68, 7], [[92, 3], [92, 24], [90, 43], [74, 49]], false, 'wr'));
  // 軀幹與脖子：脖子先往後弓再往前伸
  s.tube([[66, 57, 9.6], [56, 53, 9.4], [46, 54, 11.6]], { m: pearl, id: 'torso' });
  s.tube([[46, 55, 10], [46, 44, 6], [40, 35, 4.8], [31, 26, 5.2]], { m: pearl, id: 'torso', to: 'head' });
  [[36, 24], [43, 31], [49, 40], [53, 47], [62, 49]].forEach(([x, y], i) => G(s, 'head', () => s.poly([[x - 2, y - 1], [x + 7, y - 5], [x + 3, y + 5]], { m: 'gold', bevel: 1.5, id: 'sp' + x + y }), [.85, .6, .3, .1, 0][i]));
  // 分段腹甲：沿頸前到胸腹一片壓一片
  [[30, 32, 4], [34.5, 36, 4.2], [38, 40.5, 4.6], [39, 45.5, 5.4], [37, 50.5, 6.6], [36.5, 56, 7.4], [40, 61.5, 7.2], [47, 65, 6.4]].forEach(([x, y, w], i) => G(s, 'head', () => s.poly([[x - w * .4 + 1, y - 2], [x + w * .55 + 1, y - 3], [x + w * .65 + 1, y + 1], [x - w * .25 + 1, y + 2.6]], { m: sun, bevel: 2, tilt: [-.3, i > 5 ? .2 : -.1], id: 'pl' + i }), [.85, .65, .45, .25, .1, 0, 0, 0][i]));
  // 胸口光珠
  s.ell(43, 52, 4.8, 4.8, { m: 'gold', spec: 1 }); s.ell(43, 52, 3.4, 3.4, { m: 'teal', glow: .75, id: 'gem' }); s.ell(42.4, 51.4, 1.6, 1.6, { m: 'white', glow: 1, id: 'gem' });
  // 近側腿
  s.poly([[58, 51], [68, 50], [74, 58], [68, 68], [59, 67], [55, 60]], { m: pearl, bevel: 7, id: 'thigh' });
  });
  s.tube([[64, 64, 4.4], [72, 71, 3.2], [63, 73, 3]], { m: pearl, from: 'body' }); paw(60, 73, 0);
  G(s, 'body', () => s.ell(48, 58, 6, 7, { m: pearl, rot: 25, id: 'sh' })); s.tube([[48, 61, 4.8], [47, 69, 3.6], [41, 72, 3]], { m: pearl, from: 'body' }); paw(39, 73, 0);
  G(s, 'body', () => G(s, 'head', () => {
  // 頭：遠角 → 下顎 → 上頭 → 眉 → 近角
  s.tube([[25, 11, 3], [33, 4, 2], [44, 2, .6]], { m: 'gold', bias: -.3 });
  // 張嘴：嘴角固定、下顎往下轉 22 度，嘴腔平塗深紅
  if (s.pose?.open) flat(s, [[5, 27], [28, 24], [32, 27], ...[[24, 29], [10, 31]].map(p => turn(s, 'jaw', p))], '#8c1c3c');
  if (s.pose?.open) flat(s, [[12, 30], [22, 27], [24, 28], [15, 31]].map(p => turn(s, 'jaw', p)), '#e85868');
  G(s, 'jaw', () => {
  s.poly([[8, 29], [24, 27], [34, 23], [33, 31], [25, 35], [13, 34]], { m: pearl, bevel: 2.5, tilt: [-.1, .05], id: 'jaw', bias: -.06 });
  if (s.pose?.open) [[11, 30, 9], [18, 29, 16]].forEach(([a, b, c], i) => s.poly([[a - 1.5, b], [a + 1.5, b], [c + 1, b - 4.5]], { m: 'bone', bevel: 1, bias: .3, id: 'lf' + i }));
  });
  s.poly([[3, 24], [7, 18], [15, 17], [19, 10], [29, 9], [36, 15], [36, 24], [28, 28], [18, 29], [7, 30], [3, 28]], { m: pearl, bevel: 5, id: 'head' });
  s.tube([[6, 19.5, .8], [11, 19, 1.3], [16, 17, .8]], { m: pearl, bias: .25, id: 'head' });
  if (!s.pose?.open) flat(s, [[4, 28], [16, 27], [25, 25], [28, 22], [27, 26], [17, 30], [5, 29]], '#3a2054');
  s.poly([[8, 29], [11, 29], [9.5, 34]], { m: 'bone', bevel: 1, bias: .3 });
  if (s.pose?.open) s.poly([[15, 28], [18, 28], [16.5, 32]], { m: 'bone', bevel: 1, bias: .3 }); else s.poly([[13, 31], [15.5, 31], [14.5, 27.5]], { m: 'bone', bevel: 1, bias: .2 });
  s.dots([[6, 22], [7, 22], [7, 21]], '#3a2054', 0);
  s.tube([[24, 27, .6], [30, 24, .6], [34, 19, .6]], { m: pearl, bias: -.4, id: 'cheek' });
  eye(s, 18, 18, ['#eaffff', '#3ad0f0', '#1870c0'], '#241444');
  s.poly([[13, 17], [19, 10], [31, 11], [32, 15], [23, 16], [15, 18]], { m: pearl, bevel: 2, tilt: [-.25, -.7], id: 'brow' });
  s.tube([[14, 17.5, .6], [22, 16, .7], [30, 14.5, .5]], { m: ['#241444', '#241444', '#241444', '#241444', '#241444', '#241444'], flat: 1, glow: 1 });
  s.tube([[29, 13, 3.8], [40, 8, 2.8], [52, 10, .6]], { m: 'gold', spec: .8 }); [[35, 10], [41, 8]].forEach(([x, y]) => s.tube([[x, y - 2.5, .6], [x + 1.4, y + 2.4, .6]], { m: 'gold', bias: -.4, straight: true }));
  s.poly([[31, 21], [42, 18], [35, 23], [41, 28], [31, 27]], { m: sky, bevel: 2, id: 'frill' });
  }));
  s.dots([[8, 45], [10, 66], [82, 76], [15, 73]], '#fff0b8');
  return s;
};

/* 墨鱗龍：昂首的東方龍，身體一筆 S 形收在地上一圈，尾巴像毛筆甩出墨；青色鬃毛是整片 */
HM_B2.ink = pose => {
  const s = rig(pose), skin = ['#c4ccf0', '#7a80bc', '#474c86', '#2e3062', '#1c1c42', '#0e0e26'], belly = ['#eef6ff', '#cfe0fa', '#a9c4f2', '#6c84c0', '#46568c', '#2a3260'], mane = ['#f0ffff', '#a8fcff', '#4ae0e8', '#22a8c8', '#186890', '#0e3858'];
  const drop = (x, y, r) => { s.ell(x, y, r, r, { m: 'ink', spec: 1, id: 'd' + x }); s.poly([[x - r * .8, y - r * .5], [x + r * .5, y - r * 2.6], [x + r * .8, y - r * .5]], { m: 'ink', bevel: 1, id: 'd' + x }); };
  /* 一段身體：side 指背鰭在行進方向哪一側，腹甲放另一側 */
  const seg = (pts, side, tag, bias = 0, ends = {}) => { const q = M(s, pts, ends); R(s, () => body(q, side, tag, bias)); };
  const body = (pts, side, tag, bias) => {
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
    s.tube([[...a, 5], [...b, 3.4], [...c, 2.6]], { m: skin, bias: bi, from: 'chest', to: 'paw' });
    G(s, 'paw', () =>    [[-7, 0], [-5, 4.5], [0, 6]].forEach(([dx, dy]) => s.tube([[c[0], c[1], 1.8], [c[0] + dx * .75, c[1] + dy * .45 - 1.4, 1.3], [c[0] + dx, c[1] + dy, .4]], { m: 'gold', spec: 1, bias: bi })));
  };
  claw([49, 40], [39, 46], [29, 46], true);
  // 尾端毛筆
  G(s, 'tail', () => {
  s.poly([[81, 38], [75, 28], [78, 18], [83, 9], [85, 20], [92, 14], [90, 28], [87, 38]], { m: skin, bevel: 3 });
  s.poly([[82, 37], [80, 27], [83, 19], [85, 29], [88, 26], [86, 37]], { m: mane, glow: .95, bevel: 2 });
  });
  // 後 → 前：尾、地上那圈、胸頸
  seg([[68, 70, 6.6], [82, 65, 5], [87, 54, 3.6], [85, 42, 2.4], [84, 36, 2]], -1, 's3', 0, { to: 'tail' });
  seg([[55, 47, 7.6], [72, 50, 7], [83, 62, 6.4], [74, 72, 6], [54, 73, 5.2], [32, 73, 3.8], [20, 69, 2], [20, 63, .8]], -1, 's2', -.04);
  seg([[29, 24, 6.4], [42, 22, 6.6], [51, 29, 7.4], [50, 39, 8], [57, 48, 7.6]], 1, 's1', 0, { from: 'head' });
  // 墨珠（ink_pearl）先畫，爪子扣在上面
  G(s, 'paw', () => {
  s.ell(27, 58, 7, 7, { m: 'purple', spec: 1, id: 'pearl' }); s.ell(27, 58, 4.4, 4.4, { m: 'ink', spec: 1, id: 'pearl2' }); s.dots([[24, 55], [25, 55], [24, 56]], '#ffffff');
  });
  claw([52, 44], [46, 57], [35, 58], false);
  G(s, 'head', () => {
  // 鬃毛：三大片往後飄
  G(s, 'mane', () => {
  [[[27, 14], [40, 4], [57, 5], [46, 11], [62, 15], [44, 19], [32, 21]], [[30, 22], [46, 18], [61, 24], [48, 26], [55, 36], [39, 31], [30, 30]], [[26, 31], [35, 31], [39, 39], [32, 36], [30, 40]]].forEach((p, i) => s.poly(p, { m: mane, glow: .5, bevel: 3.5, id: 'm' + i }));
  [[[34, 17], [58, 12], [44, 17]], [[36, 27], [53, 33], [42, 29]], [[30, 35], [37, 42], [30, 39]]].forEach((p, i) => s.poly(p, { m: mane, glow: .15, bevel: 3, bias: -.25, id: 'md' + i }));
  s.tube([[29, 17, .8], [40, 9, 1.2], [53, 7, .5]], { m: mane, glow: 1 }); s.tube([[32, 26, .8], [44, 23, 1.2], [55, 25, .5]], { m: mane, glow: 1 });
  });
  s.tube([[24, 14, 2.6], [31, 6, 1.8], [40, 2, .6]], { m: 'gold', bias: -.35 });
  // 下顎、頭（閉嘴）
  if (s.pose?.open) flat(s, [[4, 29], [27, 26], ...[[23, 30], [18, 31], [8, 33]].map(p => turn(s, 'jaw', p))], '#5a1478');
  if (s.pose?.open) flat(s, [[9, 33], [18, 30], [21, 31], [12, 34]].map(p => turn(s, 'jaw', p)), '#c060c8');
  G(s, 'jaw', () => {
  s.poly([[24, 29], [16, 35], [7, 35], [6, 32], [18, 29]], { m: belly, bevel: 2.5, tilt: [0, .3], id: 'jaw' });
  if (s.pose?.open) [[10, 33, 8], [16, 33, 15]].forEach(([a, b, c], i) => s.poly([[a - 1.5, b], [a + 1.5, b], [c + .5, b - 4.5]], { m: 'bone', bevel: 1, bias: .3, id: 'lf' + i }));
  });
  s.poly([[3, 27], [5, 22], [10, 22], [14, 23], [20, 14], [29, 15], [34, 22], [31, 31], [23, 30], [14, 31], [4, 31]], { m: skin, bevel: 6, id: 'head' });
  s.dots([[6, 24], [7, 24]], '#08081a', 0);
  if (!s.pose?.open) flat(s, [[4, 30], [16, 30], [24, 27], [25, 28], [17, 32], [4, 31]], '#12082c');
  s.poly([[9, 31], [12, 31], [10.5, 36]], { m: 'bone', bevel: 1, bias: .3 });
  eye(s, 18, 21, ['#fffbe0', '#ffc830', '#e07818'], '#08081a');
  s.poly([[13, 19], [20, 14], [31, 16], [30, 20], [22, 19], [15, 21]], { m: skin, bevel: 2, tilt: [-.25, -.65], id: 'brow' });
  s.tube([[26, 16, 3], [36, 10, 2.2], [46, 12, .6]], { m: 'gold', spec: .8 }); s.tube([[35, 11, 1.4], [38, 4, .5]], { m: 'gold' });
  s.tube([[6, 28, 1], [3, 35, .9], [4, 45, .8], [10, 50, .5]], { m: mane, glow: .85 }); s.tube([[7, 22, 1], [2, 16, .8], [4, 8, .6], [10, 7, .4]], { m: mane, glow: .85 });
  });
  drop(8, 71, 2.8); drop(90, 73, 2); drop(13, 57, 1.6);
  return s;
};
