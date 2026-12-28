// 主角圖的共用零件：色階、頭飾、翻轉、貼裝備圖。參數名沿用 core/gear/look.js 的 heroLook() 輸出，換色只換參數不重畫。
import { RAMP, rampOf } from './core.js';

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
/* 膚色暗部要偏暖：rampOf 的暗部偏藍紫，蓋在臉上會像髒掉 */
export const skinRamp = c => [mix(c, '#ffffff', .4), mix(c, '#fff2dc', .2), c, mix(c, '#b0503c', .26), mix(c, '#742c38', .46), mix(c, '#3a1426', .68)];
/* 黑髮亮部不能被推成米白、白髮暗部不能整片紫 */
export const hairRamp = c => {
  const lum = hex(c).reduce((a, v, i) => a + v * [.3, .59, .11][i], 0);
  if (lum < 60) return [mix(c, '#c0c8f0', .5), mix(c, '#8a90c0', .34), mix(c, '#565a88', .2), c, mix(c, '#05040c', .3), mix(c, '#05040c', .6)];
  if (lum > 200) return ['#ffffff', mix(c, '#ffffff', .35), c, mix(c, '#8a94b8', .4), mix(c, '#5c6490', .6), mix(c, '#363a60', .75)];
  return rampOf(c);
};

export const DEF = { body: 'm', style: 'short', hair: '#5a3a22', skin: '#f2c7a0', armor: '#4a8fb8', trim: '#e8b64c', boots: '#7a4a2a', hands: null, cape: null, helm: 'none', helmC: null, helmTrim: null, weapon: 'staff', weaponId: null, wfx: null, armorKind: null };
export function colors(look) {
  const L = { ...DEF, ...look };
  return {
    L, skin: skinRamp(L.skin), hair: hairRamp(L.hair), armor: rampOf(L.armor), pants: rampOf(mix(L.armor, '#241c3c', .46)),
    trim: rampOf(L.trim), mantle: rampOf(mix(L.armor, '#2a1c48', .38)), boots: rampOf(L.boots), hands: L.hands ? rampOf(L.hands) : skinRamp(L.skin), cape: L.cape && rampOf(L.cape)
  };
}

/* 左右翻轉（像素與法線一起翻），主角要朝另一邊時用 */
export function flip(s) {
  for (let y = 0; y < s.h; y++) {
    const row = s.px.slice(y * s.w, (y + 1) * s.w).reverse();
    for (let x = 0; x < s.w; x++) { const p = row[x]; s.px[y * s.w + x] = p ? { ...p, n: [-p.n[0], p.n[1], p.n[2]] } : null; }
  }
  return s;
}

/* 整組零件平移 (dx,dy)：動作格靠它移頭和上半身。位移一律取整數，不然臉上的單格點會掉、描邊會閃 */
export function shift(s, dx, dy) {
  dx = Math.round(dx); dy = Math.round(dy); if (!dx && !dy) return s;
  const P = pts => pts.map(([x, y, ...r]) => [x + dx, y + dy, ...r]);
  const T = {
    w: s.w, h: s.h, px: s.px,
    ell: (x, y, rx, ry, o) => (s.ell(x + dx, y + dy, rx, ry, o), T), tube: (p, o) => (s.tube(P(p), o), T), poly: (p, o) => (s.poly(P(p), o), T),
    part: (a, b, c, d, f, o) => (s.part(a + dx, b + dy, c + dx, d + dy, (x, y) => f(x - dx, y - dy), o), T),
    dot: (x, y, c, g) => (s.dot(x + dx, y + dy, c, g), T), dots: (l, c, g) => (s.dots(P(l), c, g), T)
  };
  return T;
}

const INK = '#2a1626';
/* 眼睛：立繪、背面、48×66 走路與村民同一支，四張圖才像同一個人。
   要「專注的冒險者」不要娃娃臉：扁而窄、上眼線粗平、有眼白，高光只點 1 格。
   (x,y)＝3×4 眼位左上角，out＝外眼角方向（-1 左、1 右）；state：open|narrow|closed|happy|dizzy */
export function eye(s, x, y, out, f, state = 'open', iris = '#4d6f9e') {
  const at = (a, b) => [out < 0 ? x + a : x + 2 - a, y + b], put = (l, c = INK) => s.dots(l.map(([a, b]) => at(a, b)), c, 0);
  /* 昏昏的：＞＜，看起來是暈了不是受重傷 */
  if (state === 'dizzy') return put([[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]);
  if (state === 'closed' || state === 'happy') return put([[-1, 1], [0, 2], [1, 2], [2, 2]]);
  put([[-1, 1], [0, 1], [1, 1], [2, 1]]);
  if (f) put([[-1, 0]]);
  if (state === 'narrow') { put([[0, 2]], '#e8e0da'); put([[1, 2], [2, 2]]); return; }
  put([[0, 2], [0, 3]], '#e8e0da'); put([[1, 2], [2, 2], [2, 3]]); put([[1, 3]], iris);
}

/* 眉毛壓低貼著眼睛、內側低一格：專注。slant=0 畫平眉（老人、商人） */
export function brow(s, x, y, out, color, { slant = 1, thick = false } = {}) {
  const l = [[-1, -1], [0, -1], [1, -1], [2, -1 + slant]];
  if (thick) l.push([0, -2], [1, -2]);
  s.dots(l.map(([a, b]) => [out < 0 ? x + a : x + 2 - a, y + b]), color, 0);
}

/* 兩節手臂：上臂、前臂固定長度，只給手的位置就解出手肘（bend 決定往哪邊彎） */
export function elbow(a, h, len, bend) {
  const dx = h[0] - a[0], dy = h[1] - a[1], d = Math.hypot(dx, dy) || 1, k = Math.sqrt(Math.max(0, len * len - d * d / 4));
  return [a[0] + dx / 2 - dy / d * k * bend, a[1] + dy / 2 + dx / d * k * bend];
}

/* 頭飾：cx,cy 是頭的中心，r 是頭的半寬。正面背面共用同一套，才是同一頂 */
export function hat(s, C, cx, cy, r, back) {
  const { L } = C; if (L.helm === 'none') return;
  const ramp = rampOf(L.helmC || { cloth: '#a08a6a', coo: '#6aa84f', shroom: '#c0392b', hood: L.armor, helm: '#aeb8c4', horn: '#aeb8c4', cat: '#5a4a6a' }[L.helm] || '#a08a6a');
  const trim = rampOf(L.helmTrim || L.trim), top = cy - r;
  const dome = (ry, m, o = {}) => s.part(cx - r - 3, top - 4, cx + r + 3, cy, (x, y) => {
    const u = (x - cx) / (r + 1.4), v = (y - (cy - 3)) / ry; if (v > 0 || u * u + v * v > 1) return null;
    return { n: [u * .9, v * .8, Math.sqrt(Math.max(0, 1 - u * u - v * v)) + .2], u, v };
  }, { m, id: 'hat', ...o });
  const brim = (w, y, m = ramp) => s.tube([[cx - w, y - 1, 1.3], [cx, y + .8, 1.8], [cx + w, y - 1, 1.3]], { m, id: 'brim' });
  if (L.helm === 'cloth') { dome(r - 1, ramp); brim(r + 1.5, cy - 3); s.tube([[cx - r, cy - 5, .5], [cx, cy - 3.6, .5], [cx + r, cy - 5, .5]], { m: trim, id: 'brim' }); }
  if (L.helm === 'coo') { dome(r - 1, ramp); brim(r + 1.5, cy - 3); [[-4, -6], [0, -8], [4, -6]].forEach(([a, b]) => s.tube([[cx, top + 1, 1], [cx + a * .7, top + b * .5, 1.8], [cx + a, top + b * .8, .4]], { m: 'white', id: 'fe' })); }
  if (L.helm === 'shroom') { dome(r + 1, ramp); brim(r + 3, cy - 3); [[-6, -8, 2.4], [3, -10, 2], [7, -5, 1.6], [-1, -5, 1.2]].forEach(([a, b, k]) => s.ell(cx + a, cy + b + 1, k, k * .8, { m: 'white', flat: .4, id: 'sp' + a })); }
  if (L.helm === 'cat') { [-1, 1].forEach(k => { s.poly([[cx + k * (r - 1), cy - 6], [cx + k * (r + 1), top - 8], [cx + k * 3, top]], { m: ramp, bevel: 2, id: 'hat' }); s.poly([[cx + k * (r - 2.5), cy - 8], [cx + k * (r - .5), top - 4], [cx + k * 6, top]], { m: rampOf('#f38ba8'), flat: .8, id: 'earin' + k }); }); }
  if (L.helm === 'hood' || L.helm === 'cat') {
    const m = { m: ramp, id: 'hat' };
    dome(r + 1, ramp); if (back) s.tube([[cx + r, cy - 4, 3], [cx + r - 1, cy + 6, 2.6]], m);
    s.tube([[cx - 1, top + 2, 4], [cx + 7, top - 1, 2.4], [cx + 13, top + 2, .4]], m);
    /* 背面的帽子往後收，左邊才露得出側臉 */
    if (back) { s.ell(cx + 3.5, cy, r - 2, r - .5, m); s.poly([[cx - 2, cy + 6], [cx + r + 2, cy + 3], [cx + r + 5, cy + 15], [cx + 7, cy + 13], [cx + 4, cy + 18], [cx, cy + 12]], { m: ramp, bevel: 4, id: 'cowl' }); s.tube([[cx - 1, cy + 8, .5], [cx + 5, cy + 10, .7], [cx + r + 1, cy + 4, .5]], { m: trim, id: 'cowl' }); }
    else {
      /* 兩側布料一路垂到頸下收成披肩，只停在耳朵會像耳罩 */
      [-1, 1].forEach(k => s.tube([[cx + k * r, cy - 4, 3], [cx + k * (r - .5), cy + 8, 2.8], [cx + k * 7, cy + 15, 2.6], [cx + k * 2, cy + 17, 1.6]], m));
      /* 帽簷往前蓋住額頭，底下的臉壓暗一階，才看得出是戴著兜帽不是包頭巾 */
      s.shade(cx - r, cy - 3, cx + r, cy + 4, () => -.32);
      s.tube([[cx - r, cy + 2, 1.6], [cx - r * .55, cy - 2, 2], [cx, cy - 3.5, 2.2], [cx + r * .55, cy - 2, 2], [cx + r, cy + 2, 1.6]], { m: ramp, id: 'hoodbrim', bias: .12 });
      s.tube([[cx - r + 1, cy + 2.5, .5], [cx - r * .5, cy - .6, .5], [cx, cy - 1.8, .5], [cx + r * .5, cy - .6, .5], [cx + r - 1, cy + 2.5, .5]], { m: ramp, id: 'hoodbrim', bias: -.4 });
    }
  }
  if (L.helm === 'helm' || L.helm === 'horn') {
    dome(r, ramp, { spec: .7 }); brim(r + 1, cy - 3, RAMP.steel); s.tube([[cx, top - 1, 1], [cx, cy - 4, 1]], { m: trim, id: 'ridge', spec: .6 });
    if (L.helm === 'horn') [-1, 1].forEach(k => s.tube([[cx + k * r, cy - 6, 2.4], [cx + k * (r + 4), cy - 9, 1.6], [cx + k * (r + 4), cy - 14, .4]], { m: 'bone', id: 'horn' + k }));
  }
}
