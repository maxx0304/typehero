// 裝備樣品（gear-sample.js）的色階與畫法。塊面少而大：每一面自己指定用色階的第幾階，
// 不靠法線漸層與雜訊，縮到 32 格才不會糊。色階飽和、最後一階近黑（外框用它，才勾得出完整輪廓）。
export const M = {
  steel: ['#ffffff', '#d8e8f8', '#93aacd', '#56688f', '#333d60', '#0e1020'],
  iron: ['#bfcce8', '#7d8db4', '#515d84', '#36405e', '#242941', '#0c0c16'],
  gold: ['#fff7b4', '#ffd23c', '#e89818', '#a65a12', '#6a3410', '#180a0a'],
  bone: ['#ffffff', '#fff0c8', '#e4c488', '#ac8056', '#6c4636', '#1a0c0e'],
  wood: ['#f8cc84', '#d28c42', '#9c5c28', '#6a381c', '#442214', '#160a08'],
  leaf: ['#eaff8c', '#98d434', '#50a028', '#2c7c2c', '#184a2a', '#06160e'],
  teal: ['#c0fff0', '#38ccb4', '#109098', '#0a5c70', '#0a4050', '#03141c'],
  red: ['#ffb49c', '#f8503a', '#c8222e', '#84102a', '#540a22', '#1a040c'],
  purple: ['#e4baff', '#a864ea', '#7434ba', '#4c2084', '#2e1058', '#0e0522'],
  amethyst: ['#ffffff', '#f4b4ff', '#d058ff', '#9028e4', '#54169c', '#18052e'],
  fire: ['#fffbd0', '#ffe23c', '#ff980e', '#f2420a', '#aa160c', '#2a0604'],
  water: ['#ffffff', '#b4f4ff', '#34ccff', '#1274e0', '#0c3a90', '#030e2c'],
  dark: ['#8c7a9c', '#5a4a6a', '#3c3050', '#2a203a', '#1c1428', '#0a0610']
};

/* 平面不吃法線時，各階需要的明暗偏移（照 core.js light() 預設光算的） */
const B = [.4, .22, 0, -.22, -.42];
/* 一塊平面：第 k 階。同一個 id 的面之間沒有內線 */
export const F = (s, pts, m, k, id, o = {}) => s.poly(pts, { m, flat: 1, bias: B[k], id, ...o });
/* 一條 1 格寬（r 可改）的色線，勾亮邊用 */
export const L = (s, pts, m, k, id, r = .6, o = {}) => s.tube(pts.map(p => [p[0], p[1], r]), { m, flat: 1, bias: B[k], id, straight: true, ...o });
/* 金屬、寶石上的小而利的反光：幾格近白的短斜線 */
export const glint = (s, m, ...pts) => pts.forEach(([x, y]) => s.dots([[x, y], [x + 1, y - 1]], m[0]));
/* 自己會亮的面（火、寶石、能量），固定用那一階 */
export const G = (s, pts, c, id, o = {}) => s.poly(pts, { m: [c, c, c, c, c, '#14060c'], glow: 1, flat: 1, id, ...o });

const bez = (a, b, c, t) => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);
/* 彎刃／爪／角／羽：沿曲線從根部寬 w 收到尖。朝左上的半邊亮、另一半暗，外緣一條亮線 */
export const horn = (s, a, b, c, w, m, id, { lit = 1, shade = 3, edge = 0, belly = 0, o = {} } = {}) => {
  const n = 10, P = [], A = [], Z = [];
  for (let i = 0; i <= n; i++) P.push(bez(a, b, c, i / n));
  P.forEach((p, i) => {
    const q = P[Math.min(n, i + 1)], r = P[Math.max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1, t = i / n;
    let nx = -dy / d, ny = dx / d; if (nx + ny > 0) { nx = -nx; ny = -ny; }
    const h = w * (1 - t ** 2) + belly * Math.sin(t * Math.PI);
    A.push([p[0] + nx * h, p[1] + ny * h]); Z.push([p[0] - nx * h, p[1] - ny * h]);
  });
  F(s, [...A, ...Z.slice().reverse()], m, lit, id, o);
  F(s, [...P, ...Z.slice().reverse()], m, shade, id, o);
  if (edge !== null) L(s, A.slice(1, n), m, edge, id, .5, o);
};
/* 切面寶石：四個面四種亮度，左上一點白 */
export const cut = (s, T, R, Bt, Lf, m, id, o = {}) => {
  const C = [(T[0] + Bt[0] + Lf[0] + R[0]) / 4 - 1, (T[1] + Bt[1] + Lf[1] + R[1]) / 4 - 1];
  [[[T, C, Lf], 1], [[T, R, C], 2], [[Lf, C, Bt], 2], [[C, R, Bt], 3]].forEach(([p, k]) => G(s, p, m[k], id, o));
  L(s, [T, Lf], [m[0], m[0], m[0], m[0], m[0], m[5]], 0, id, .5, { glow: 1, ...o });
  const x = (C[0] + Lf[0] + T[0]) / 3, y = (C[1] + Lf[1] + T[1]) / 3;
  s.dots([[x, y], [x + 1, y - 1], [x, y - 1]], '#ffffff');
};
