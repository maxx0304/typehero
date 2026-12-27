// HD-2D 裝備與素材圖共用的小工具：色階、斜放武器的座標、切面與火焰。色階照各魔物舊圖（art/monsters.js）的主色，同一套才看得出是同一隻。
import { sprite, RAMP, rampOf } from './core.js';

export const R = {
  ...RAMP,
  linen: rampOf('#b09670'), coo: rampOf('#6aa84f'), frog: rampOf('#3e9a96'), cream: rampOf('#eadfa6'),
  wolf: ['#ffd9b8', '#e8895c', '#b4483c', '#7c2b38', '#4d1c33', '#2c1229'],
  wolfbelly: ['#fff6dc', '#fbdcae', '#e0a878', '#a96a58', '#6c3f48', '#3f2435'],
  cat: rampOf('#55408a'), jade: rampOf('#a7a7b2'), crab: rampOf('#dc5238'), iron: rampOf('#8a96a6'),
  octo: rampOf('#45468c'), sucker: rampOf('#e290bc'), tentacle: rampOf('#8a5ac8'), rock: rampOf('#62504c'), crane: rampOf('#e4ecf6'),
  dragon: rampOf('#6c46a0'), ink: rampOf('#2f56b0'), cyan: rampOf('#4ad0e0')
};
export const cv = () => sprite(48, 48);
export const solid = c => [c, c, c, c, c, c];

/* 斜向右上的座標：u 沿武器往上走，v 往右下偏。所有武器共用，握把都落在左下 */
const K = Math.SQRT1_2;
export const axis = (ox = 6, oy = 42) => (u, v = 0) => [ox + (u + v) * K, oy + (v - u) * K];
export const uv = (A, pts) => pts.map(([u, v]) => A(u, v));

/* 切面：同一顆寶石／刀身的各面用同一個 id，交界才不會多一條黑線 */
export const facet = (s, pts, m, bias, id, o = {}) => s.poly(pts, { m, flat: 1, bias, id, ...o });
export const line = (s, pts, r, m, o = {}) => s.tube(pts.map(p => [p[0], p[1], p[2] ?? r]), { m, straight: true, ...o });
export const curve = (s, pts, m, o = {}) => s.tube(pts, { m, ...o });
/* 三層火苗：glow 吃不到光，靠顏色分層做出立體 */
export const flame = (s, x, y, l, a, w) => {
  const c = Math.cos(a), d = Math.sin(a);
  [['#ee4f1e', 1, 1], ['#ff9626', .7, .72], ['#ffe27a', .4, .46]].forEach(([m, k, j]) => s.tube([[x, y, w * k], [x + c * l * .5 * j - d * 1.2, y + d * l * .5 * j + c * 1.2, w * .72 * k], [x + c * l * j, y + d * l * j, .4]], { m: solid(m), glow: 1, id: 'fire' }));
};
/* 圓寶石：底色球＋一點高光 */
export const gem = (s, x, y, r, m, o = {}) => { s.ell(x, y, r + 1.2, r + 1.2, { m: 'gold', spec: 1 }); s.ell(x, y, r, r, { m, spec: 1, bias: .08, glow: .25, ...o }); s.dot(x - r * .45, y - r * .45, '#ffffff'); return s; };
