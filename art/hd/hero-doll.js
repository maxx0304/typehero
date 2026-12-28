// 紙娃娃主角（樣品，還沒接進遊戲）：一副固定骨架＋套上去的裝備層。約 2.8 頭身（頭含髮佔全身三分之一）。
// 身體單位：u＝離中線（右為正）、v＝離腳底（往上為負）。裝備只照錨點畫，所以姿勢、視角、尺寸換了都不用重畫。
// view：'front' 正面、'back' 戰鬥背側（面向左上）、'side' 面向左（向右由呼叫端翻面）。
import { sprite, light, rampOf } from './core.js';
import { skinRamp, hairRamp } from './hero-kit.js';
import { weapon } from './hero-weapon.js';
import { PIECES, fist } from './hero-doll-gear.js';

export const SIZES = { battle: { w: 80, h: 80, ox: 41, oy: 76, k: 1 }, portrait: { w: 64, h: 80, ox: 32, oy: 76, k: 1 }, walk: { w: 48, h: 66, ox: 24, oy: 63, k: .82 } };
const INK = '#2a1626';

/* 骨架：只回傳錨點。l/r＝畫面左右；side 視角的 l＝遠側、r＝近側。
   腿短軀幹厚、膝微彎、兩腳前後錯開：直挺挺站著就像假人模特兒 */
export function skeleton(view, pose = 'idle', body = 'm') {
  const f = body === 'f', sw = f ? 8.4 : 10.4, hw = 4.2;
  const S = { f, view, sw, ww: f ? 6 : 8, hipW: f ? 7.4 : 7.2, head: [0, -46.5], neck: [0, -38], waist: -24, hip: -20 };
  const limb = (side, sh, el, ha, hp, kn, ft) => { S[side] = { sh, el, ha, hp, kn, ft, toe: side === 'l' ? -1 : 1 }; };
  if (view === 'front') {
    limb('l', [-sw, -34], [-sw - 4.4, -27], [-sw - 4, -20.5], [-hw, -20], [-hw - 3.2, -11], [-hw - 4.2, -2.6]);
    limb('r', [sw, -34], [sw + 4, -28.5], [sw + 1.6, -23], [hw, -20], [hw + 2.8, -12.6], [hw + 3.4, -5]);
    if (pose === 'stride') { limb('l', S.l.sh, [-sw - 3, -28], [-sw - 2.4, -22.5], [-hw, -20], [-hw - 1.6, -12.6], [-hw - 1.4, -5.6]); limb('r', S.r.sh, [sw + 3.4, -28], [sw + 3.6, -21], [hw, -20], [hw + 2, -11], [hw + 2.4, -2.6]); }
  } else if (view === 'back') {
    S.head = [-2.5, -46]; S.neck = [-1.5, -37.6];
    limb('l', [-sw, -34], [-sw - 4.4, -27.4], [-sw - 7.4, -23.6], [-4.6, -20], [-9.6, -11], [-12, -5]);
    limb('r', [sw, -34], [sw + 3.6, -26.6], [sw + 2.4, -20], [4.6, -20], [8.8, -11.6], [10.6, -2.6]);
    if (pose === 'attack') { S.head = [-4, -45]; S.neck = [-2.5, -37]; limb('l', [-sw - 2, -33], [-sw - 8, -28.6], [-sw - 13, -28], [-5.4, -19], [-11, -12], [-14, -4]); limb('r', [sw - 2, -34], [sw + 4, -29], [sw - 1, -25], [3.4, -19], [9, -10.6], [12, -2.8]); }
  } else {
    S.head = [-3.6, -45.6]; S.neck = [-1.8, -37.4];
    const st = pose === 'stride';
    limb('l', [-.4, -34], st ? [3.4, -27] : [.6, -27], st ? [6, -22] : [-1.6, -21], [1.6, -20], st ? [2.6, -12] : [1, -11.4], st ? [9, -5] : [4.4, -3.6]);
    limb('r', [1.8, -34], st ? [-1.6, -27] : [3, -27], st ? [-6, -22] : [1, -20.6], [-.6, -20], st ? [-6.4, -11.6] : [-4.6, -11.4], st ? [-8, -2.8] : [-3.8, -2.6]);
    S.l.toe = S.r.toe = -1;
  }
  return S;
}

/* 畫筆：身體單位 → 畫布像素。dot 類（眼睛、鉚釘、高光）不縮放，位置才換算 */
function pen(s, size) {
  const { ox, oy, k } = size, X = u => ox + u * k, Y = v => oy + v * k, P = p => [X(p[0]), Y(p[1])];
  const g = {
    s, k, X, Y,
    poly: (pts, m, id, o = {}) => s.poly(pts.map(P), { m, id, bevel: 2.5 * k, ...o }),
    tube: (pts, m, id, o = {}) => s.tube(pts.map(p => [...P(p), p[2] * k]), { m, id, straight: true, ...o }),
    curve: (pts, m, id, o = {}) => s.tube(pts.map(p => [...P(p), p[2] * k]), { m, id, ...o }),
    ell: (u, v, rx, ry, m, id, o = {}) => s.ell(X(u), Y(v), rx * k, ry * k, { m, id, ...o }),
    dot: (u, v, c, dx = 0, dy = 0) => s.dot(Math.round(X(u)) + dx, Math.round(Y(v)) + dy, c, 0),
    /* 沿骨頭 a→b 走 t、往旁邊偏 off（裝備跟著手腳走靠這個） */
    at: (a, b, t, off = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return [a[0] + dx * t - dy / d * off, a[1] + dy * t + dx / d * off]; }
  };
  return g;
}

/* 頭的零件整組放大（含頭盔）：以頭心為軸。頭含髮約佔全身三分之一 */
function headPen(g, [hu, hv], z) {
  const U = u => hu + (u - hu) * z, V = v => hv + (v - hv) * z, P = p => p.length > 2 ? [U(p[0]), V(p[1]), p[2] * z] : [U(p[0]), V(p[1])];
  return { ...g, poly: (pts, m, id, o) => g.poly(pts.map(P), m, id, o), tube: (pts, m, id, o) => g.tube(pts.map(P), m, id, o), curve: (pts, m, id, o) => g.curve(pts.map(P), m, id, o), ell: (u, v, rx, ry, m, id, o) => g.ell(U(u), V(v), rx * z, ry * z, m, id, o), dot: (u, v, c, dx, dy) => g.dot(U(u), V(v), c, dx, dy) };
}

/* ── 底層身體：獵人學徒的內著（亞麻短衫、深棕粗布褲、寬皮帶小包、綁腿短靴）。裝備都蓋在這上面 */
const coarse = (u, v, x, y) => ((x + (y >> 2)) % 6 === 0 ? -.5 : 0);
function baseLeg(g, S, C, L, id, bias) {
  g.tube([[...L.hp, S.f ? 4.4 : 4.6], [...L.kn, 3.5]], C.pants, 'leg' + id, { bias, tex: coarse });
  g.tube([[...L.kn, 3.5], [...L.ft, 3]], C.pants, 'leg' + id, { bias });
}
function baseShoe(g, S, C, L, id, bias) {
  const [u, v] = L.ft, d = S.view === 'back' ? -1 : L.toe, a = t => g.at(L.kn, L.ft, t);
  g.tube([[...a(.42), 3.6], [u, v + .6, 3.3]], C.shoe, 'shoe' + id, { bias });
  g.ell(u + d * 1.6, v + 1.3, 4.3, 2.5, C.shoe, 'shoe' + id, { bias });
  [.56, .8].forEach(t => g.tube([[...g.at(L.kn, L.ft, t, 3.2), .6], [...g.at(L.kn, L.ft, t + .1, -3.2), .6]], C.cord, 'wrap' + id, { bias }));
}
function baseTorso(g, S, C) {
  const { sw, ww, hipW } = S, n = S.neck[0];
  if (S.view === 'side') {
    g.poly([[-7, -34], [-2, -39], [4.4, -37.6], [7.4, -31], [6.4, -24], [7, -18.4], [-5.6, -18.4], [-5, -25], [-7.6, -29.6]], C.shirt, 'torso', { flat: .55 });
    g.poly([[2, -37], [7.4, -31], [6.4, -24], [7, -18.4], [3, -18.4], [2.4, -28]], C.shirt, 'torso', { flat: 1, bias: -.2 });
    g.tube([[-5, -23.4, 1.9], [6, -23.4, 1.9]], C.sash, 'sash'); g.ell(3.6, -20.6, 2.8, 3, C.sash, 'bag', { bias: .2 });
    g.dot(-5, -23.4, C.buckle);
    return;
  }
  g.poly([[n - sw, -35], [n - 2.8, -38], [n + 2.8, -38], [n + sw, -35], [sw - 1, -29], [ww, -24], [hipW, -18.6], [0, -16.8], [-hipW, -18.6], [-ww, -24], [-sw + 1, -29]], C.shirt, 'torso', { flat: .55 });
  g.poly([[n + 2.4, -36], [n + sw, -35], [sw - 1, -29], [ww, -24], [hipW, -18.6], [2.4, -17.4]], C.shirt, 'torso', { flat: 1, bias: -.2 });
  g.tube([[-ww + .2, -23.2, 2.4], [ww - .2, -23.2, 2.4]], C.sash, 'sash');
  const u = S.view === 'back' ? 4.4 : -4.4;
  g.ell(u, -19.6, 3, 3.2, C.cord, 'bag', { bias: -.1 }); g.tube([[u - 2.6, -21, .8], [u + 2.6, -21, .8]], C.sash, 'bag', { bias: -.2 });
  if (S.view === 'front') {
    g.poly([[n - 3.4, -38.4], [n + 3.4, -38.4], [n, -28]], C.skin, 'vneck', { flat: 1, bias: -.14 });
    /* 領口綁帶：用點的，兩道交叉 */
    [-33.6, -30.6].forEach(v => [[-1, -1], [0, 0], [1, 1], [-1, 1], [1, -1]].forEach(([a, b]) => g.dot(n, v, C.sash[3], a, b)));
    g.dot(0, -23.4, C.buckle); g.dot(0, -23.4, C.buckle, -1); g.dot(0, -23.4, C.buckle, 1);
  }
}
function baseArm(g, S, C, L, id, bias) {
  g.tube([[...L.el, 2.7], [...L.ha, 2.3]], C.skin, 'arm' + id + 's', { bias });
  g.tube([[...g.at(L.sh, L.el, .7), 2.9], [...L.el, 2.7]], C.skin, 'arm' + id + 's', { bias });
  g.tube([[...L.sh, 3.8], [...g.at(L.sh, L.el, .66), 3.2]], C.shirt, 'arm' + id, { bias });
  g.tube([[...g.at(L.sh, L.el, .58), 3.6], [...g.at(L.sh, L.el, .74), 3.5]], C.shirt, 'cuff' + id, { bias: bias + .22 });
}
const baseHand = (g, S, C, L, id, bias) => fist(g, L, C.skin, 'hand' + id, bias, 3.3);

/* ── 頭：臉 → 五官 → 髮；戴頭盔時只留盔外露得出來的髮 */
function headLayer(body, S, C, helm) {
  const g = headPen(body, S.head, 1.14);
  const [u, v] = S.head, view = S.view, skin = C.skin, j = S.f ? .8 : 0;
  const P = pts => pts.map(([a, b]) => [u + a, v + b]);
  g.tube([[...S.neck, 2.8], [u * .6 + S.neck[0] * .4, v + 6, 2.6]], skin, 'neck', { bias: -.24 });
  if (view === 'front') {
    [-1, 1].forEach(k => g.ell(u + k * 7, v + 1, 1.6, 2.2, skin, 'ear' + k, { flat: .4 }));
    g.poly(P([[-6.8, -5], [-4, -7.5], [4, -7.5], [6.8, -5], [6.8, 2], [4.6 - j, 6], [2 - j, 8], [-2 + j, 8], [-4.6 + j, 6], [-6.8, 2]]), skin, 'face', { flat: .7, glow: .22 });
    g.poly(P([[6.8, 1], [4.6 - j, 6], [2 - j, 8], [-2 + j, 8], [-4.6 + j, 6], [0, 6.6], [4, 4.6]]), skin, 'face', { flat: 1, bias: -.16 });
    face(g, C, u - 3.6, v, -1); face(g, C, u + 3.4, v, 1);
    g.dot(u, v + 3, skin[3]); g.dot(u, v + 3, skin[3], 1);
    g.dot(u, v + 5.4, skin[4], -1); g.dot(u, v + 5.4, skin[4]);
  } else {
    /* 背側與側面同一個側臉輪廓，面向左 */
    g.poly(P([[-6, -5], [-3, -7.5], [4, -7.5], [7, -4], [6.4, 3], [2, 5.4], [-1, 8], [-4.8, 7.6], [-6.2, 4.4], [-6.4, 2.4], [-7.8, 1.6], [-6.4, -.4]]), skin, 'face', { flat: .7, glow: .22 });
    g.poly(P([[6.4, 2], [2, 5.4], [-1, 8], [-4.8, 7.6], [-1, 5.4], [3, 2.6]]), skin, 'face', { flat: 1, bias: -.18 });
    face(g, C, u - 4.4, v, -1);
    g.dot(u - 5.4, v + 2.8, skin[3]);
    g.dot(u - 4.8, v + 5.4, skin[4]); g.dot(u - 4.8, v + 5.4, skin[4], 1);
    g.ell(u + 1.8, v + 1, 1.5, 2.2, skin, 'ear', { flat: .4 });
    g.dot(u + 1.8, v + 1, skin[4]);
  }
  hair(g, S, C, !!helm);
  helm?.head(g, S, C);
}
function face(g, C, u, v, out) {
  /* 上眼線一道深線、下面一格虹膜；眉毛粗、緊貼著眼、內側壓低 */
  const x = out < 0 ? 0 : -1, o = (a, b, c) => g.dot(u, v, c, x + (out < 0 ? a : 1 - a), b);
  o(-1, 0, INK); o(0, 0, INK); o(1, 0, INK); o(0, 1, C.iris); o(1, 1, INK); o(-1, 1, '#e4dcd8');
  o(-1, -3, C.hair[4]); o(0, -3, C.hair[4]); o(0, -2, C.hair[4]); o(1, -2, C.hair[4]); o(2, -2, C.hair[4]); o(2, -1, C.hair[4]);
}
/* 髮：4 階平塗色塊＋一束一束有方向的髮束。tone：1 亮、0 本色、-1 暗、-2 最暗 */
const TONE = { 1: .24, 0: 0, '-1': -.22, '-2': -.44 };
function hair(g, S, C, covered) {
  const [u, v] = S.head, m = C.hair, f = C.style === 'long';
  let n = 0;
  const L = (pts, tone = 0, id) => g.poly(pts.map(([a, b]) => [u + a, v + b]), m, id || 'hair' + n++, { flat: 1, bias: TONE[tone], tex: null });
  const C3 = (pts, tone = 0, id) => g.curve(pts.map(([a, b, r]) => [u + a, v + b, r]), m, id || 'hair' + n++, { bias: TONE[tone] });
  const tie = (a, b) => g.ell(u + a, v + b, 2.2, 1.8, C.tie, 'tie');
  if (S.view === 'front') {
    if (f) {
      C3([[6, -8, 2.6], [10.6, -8, 3.8], [10.8, 2, 3.2], [9.2, 9, 2], [13, 14, .4]], -1, 'tail'); tie(8.4, -8);
      L([[-8.6, -4], [-10.6, 5], [-9.6, 13], [-12, 17], [-7, 14], [-6, 6], [-5.8, -2]], -1);
      L([[7.4, -2], [9.4, 6], [7, 12], [6, 6], [6, -1]], -2);
    } else [-1, 1].forEach(k => L([[k * 6, -5], [k * 10.6, -3], [k * 8.6, -.6], [k * 9.4, 3], [k * 6.4, 1.4], [k * 5.8, -2]], -1));
    if (covered) return;
    if (f) {
      L([[-10, -1], [-9.6, -8], [-5, -11.6], [1, -12.6], [7, -11], [10, -6], [9, 2], [6.6, -3], [-6, -3]], 0, 'cap');
      L([[3, -11.6], [5, -15.6], [9.6, -14.4], [8, -10]], 0);
      L([[5, -11], [8, -6], [3.6, -3.6], [-2.4, -3], [-7, -.6], [-8.8, 2.4], [-8, -5], [-3, -10]], 0);
      L([[4.6, -10.4], [6, -7], [1, -4.6], [-4, -3.6], [-2, -7]], -1);
      L([[-6.6, -7.6], [-3, -10.6], [3, -11], [-1.6, -8.6], [-5, -5.6]], 1);
      L([[5.6, -6], [8.8, -3], [8, 4], [6.4, 0]], -2);
    } else {
      L([[-8.8, -2], [-8.6, -7], [-5, -10.6], [1, -11.4], [6, -10], [9, -6], [8.6, -1], [6.4, -4], [-6, -4.4]], 0, 'cap');
      L([[-4, -10.4], [1, -13.4], [3.4, -11.6], [10.4, -15.4], [7.6, -9]], 0);
      L([[-8.2, -6], [-4, -9], [-5, -5], [-4.6, -1.8], [-7.4, -3]], -1);
      L([[-4.4, -8.6], [1.4, -8.6], [-.4, -5], [-1, -2.2], [-3.6, -5]], 0);
      L([[.6, -9], [6.6, -8], [5, -5], [5.6, -2], [2, -4.6]], -1);
      L([[6, -8], [9, -5], [8.4, -.6], [6.8, -3.4]], -2);
      L([[-5.6, -8.4], [-2, -10.4], [3.6, -10.2], [0, -9], [-3.6, -6.8]], 1);
    }
    return;
  }
  /* 背側／側面（面向左）：後腦的髮往後翹 */
  if (f) {
    C3(covered ? [[5, 2, 2.4], [10.6, 6, 3.4], [11, 15, 2.4], [8, 21, .4]] : [[4.6, -9, 2.6], [10.4, -10, 3.8], [11.6, -1, 3.8], [10, 8, 2.6], [14, 13, .4]], 0, 'tail');
    C3([[8, -8.6, .8], [11.6, -5, 1.2], [11, 3, .4]], 1, 'tail');
    if (!covered) tie(7.4, -9.4); else tie(6, 3);
  }
  if (covered) {
    L([[2, 0], [8, -2], [9.4, 3], [12, 6], [7, 5.6], [5, 8.6], [3, 4]], -1);
    return;
  }
  L([[-6.4, -5], [-5.6, -9.4], [-1, -11.6], [5, -11], [9.4, -7], [9.8, 0], [8, 5], [4.4, 6.4], [3.4, 2.4], [2.4, -2.4], [-1, -3.6], [-3.6, -4]], 0, 'cap');
  if (f) {
    L([[-7.6, -1.6], [-7.4, -7], [-3, -11], [1, -9], [-2, -6], [-3.4, -2.6], [-5, -4]], 0);
    C3([[-.2, -3, 1.6], [.4, 6, 1.3], [-1.4, 11, .3]], 0); C3([[7, 0, 2.2], [8, 8, 1.8], [5.4, 14, .3]], -2);
    L([[0, -10.6], [6.6, -14.4], [6, -10.6]], -1);
  } else {
    L([[-7.6, -2], [-8.2, -7.6], [-3.4, -10.8], [1, -9], [-2.6, -7], [-3, -3.4], [-5, -5]], 0);
    L([[-2, -10.6], [2.6, -13], [4.6, -11.6], [11.6, -15], [8.4, -8], [2, -8.6]], 0);
    L([[5, -7], [13, -4.6], [8.8, -2.4], [11.4, 1.6], [6, -.4]], -1);
    L([[5, 1], [9, 3], [11.4, 8.4], [6.4, 5.8], [4, 6.4]], -2);
  }
  L([[3.4, -6.4], [8.4, -3], [7, 3], [5.4, -1]], -1);
  L([[-4.6, -8.6], [-.6, -10.6], [5, -10], [1, -8.8], [-2.6, -7.6]], 1);
}

/* 繪製順序表：裝備只要宣告自己屬於哪一層。stow＝走路時背在身上的武器 */
const ORDER = {
  front: ['stow', 'cape', 'leg:l', 'boot:l', 'leg:r', 'boot:r', 'torso', 'skirt', 'hip', 'arm:l', 'glove:l', 'arm:r', 'glove:r', 'pad:l', 'pad:r', 'head'],
  back: ['arm:l', 'glove:l', 'leg:l', 'boot:l', 'leg:r', 'boot:r', 'torso', 'skirt', 'cape', 'arm:r', 'glove:r', 'pad:l', 'pad:r', 'head'],
  side: ['cape', 'arm:l', 'glove:l', 'pad:l', 'leg:l', 'boot:l', 'leg:r', 'boot:r', 'torso', 'skirt', 'stow', 'hip', 'head', 'arm:r', 'glove:r', 'pad:r']
};
/* 背法 [u, v, 角度]：杖弓斜跨背、弩在背後、匕首掛腰。腰上的要蓋在衣服外面 */
const HELD = { staff: .8, bow: .86, crossbow: 1, dagger: 1 };
const STOW = {
  front: { staff: [2, -27, -60], bow: [6, -31, 52], crossbow: [5, -30, -48], dagger: [-8.6, -20, 102] },
  side: { staff: [6, -26, -70], bow: [8.6, -28, 8], crossbow: [7.6, -28, -72], dagger: [2, -20.6, 58] }
};

/**
 * 一格。look：{ body:'m'|'f', style:'short'|'long', hair, skin, gear:{helm,armor,gloves,boots,weapon} }
 * 沒給的部位就露出底層。size：'battle'|'portrait'|'walk'
 */
export function dollSprite(look = {}, { view = 'front', pose = 'idle', size = 'portrait' } = {}) {
  const Z = SIZES[size], s = sprite(Z.w, Z.h), g = pen(s, Z), S = skeleton(view, pose, look.body), G = look.gear || {};
  const C = {
    skin: skinRamp(look.skin || '#f0c29c'), hair: hairRamp(look.hair || '#5a3a26'), style: look.style || 'short',
    shirt: rampOf(look.shirt || '#d8c8a0'), pants: rampOf('#3a2218'), shoe: rampOf('#8a4c1e'), sash: rampOf('#6a3410'), cord: rampOf('#a07c48'), tie: rampOf('#c02820'), buckle: '#f8d060', iris: look.iris || '#3c6cb0', L: { weaponId: G.weapon?.id }
  };
  const piece = slot => G[slot] && PIECES[slot][G[slot]];
  const worn = { helm: piece('helm'), armor: piece('armor'), gloves: piece('gloves'), boots: piece('boots') };
  /* 長兵器（杖、弓）在遠側手；短兵器預設在近側手。一律排在那隻手的手套前面，握柄才被蓋住 */
  const grip = G.weapon && (view === 'front' ? 'l' : G.weapon.hand || (G.weapon.kind === 'dagger' ? 'r' : 'l')), order = ORDER[view].slice();
  const carried = size === 'walk' && view !== 'back' && G.weapon, dag = G.weapon?.kind === 'dagger';
  if (grip && view !== 'side' && !carried) order.splice(order.indexOf('glove:' + grip), 0, 'weapon');
  /* 弓弦不畫成零件（會被描成一條粗黃線），打完光再補一條細的 */
  const arm = (x, y, a, sc) => {
    weapon(s, C, G.weapon.kind, x, y, a, { id: 'wp', noStr: true, sc });
    if (G.weapon.kind !== 'bow') return;
    const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180), P = side => [x + (-7 * c - n * side) * (sc || 1), y + (-7 * n + c * side) * (sc || 1)];
    s.string = [P(-21), P(21)];
  };
  for (const layer of order) {
    const [kind, side] = layer.split(':'), L = side && S[side], far = view === 'side' ? side === 'l' : view === 'back' && side === 'l';
    const bias = far ? -.18 : view === 'side' && (kind === 'arm' || kind === 'glove') ? .14 : 0;
    if (kind === 'leg') { baseLeg(g, S, C, L, side, bias); worn.boots?.leg?.(g, S, L, side, bias); }
    else if (kind === 'boot') worn.boots ? worn.boots.boot(g, S, L, side, bias) : baseShoe(g, S, C, L, side, bias);
    else if (kind === 'torso') { baseTorso(g, S, C); worn.armor?.torso(g, S); }
    else if (kind === 'skirt') worn.armor?.skirt?.(g, S);
    else if (kind === 'cape') worn.armor?.cape?.(g, S);
    else if (kind === 'arm') { baseArm(g, S, C, L, side, bias); worn.armor?.arm?.(g, S, L, side, bias); }
    else if (kind === 'glove') worn.gloves ? worn.gloves.glove(g, S, L, side, bias) : baseHand(g, S, C, L, side, bias);
    else if (kind === 'pad') worn.armor?.pad?.(g, S, L, side, bias);
    else if (kind === 'head') headLayer(g, S, C, worn.helm);
    else if ((kind === 'stow' || kind === 'hip') && carried && (kind === 'hip') === dag) {
      const [u, v, a] = STOW[view][G.weapon.kind];
      arm(Math.round(g.X(u)), Math.round(g.Y(v)), a, dag ? .8 : G.weapon.kind === 'staff' ? .7 : .86);
    } else if (kind === 'weapon' && G.weapon) {
      const H = S[grip].ha;
      arm(Math.round(g.X(H[0])), Math.round(g.Y(H[1])), view !== 'back' ? G.weapon.front : grip === 'r' ? G.weapon.near ?? G.weapon.back : G.weapon.back, HELD[G.weapon.kind]);
    }
  }
  return s;
}
/* 亮暗差拉大、外框壓到近黑（保留一點本色） */
export function doll(look, opt) {
  const s = dollSprite(look, opt), img = light(s, { amb: .25, dif: .88, rim: null });
  for (let i = 0; i < s.w * s.h; i++) if (!s.px[i] && img.data[i * 4 + 3]) for (let j = 0; j < 3; j++) img.data[i * 4 + j] *= .42;
  if (s.string) {
    const [a, b] = s.string, n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(a[0] + (b[0] - a[0]) * k / n), y = Math.round(a[1] + (b[1] - a[1]) * k / n), i = y * s.w + x;
      if (x >= 0 && y >= 0 && x < s.w && y < s.h && !s.px[i]) img.data.set([196, 184, 160, 255], i * 4);
    }
  }
  return img;
}
