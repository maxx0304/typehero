// 七區新魔物提案（HMP）共用：112×96 畫布、切面、刻線、怒眼。
import { sprite } from './core.js';

export const W = 112, H = 96;
/* 色階 6 格：亮點、亮、主、暗、深、外框母色（light() 會再壓暗，所以不要接近黑） */
export const ramp = (...c) => c;
const BIAS = [.42, .2, 0, -.2, -.39];
export function canvas(pose) { const s = sprite(W, H); s.pose = pose; return s; }
/* 平塗多邊形：tone 0 亮點～4 最深。不同 id 交界會自動壓一條暗線、前面的零件會投影 */
export const cel = (s, m, tone, pts, id, o = {}) => s.poly(pts, { m, flat: 1, bias: BIAS[tone], id, ...o });
/* 粗線與角：[x,y,半徑] */
export const bar = (s, m, tone, pts, id, o = {}) => s.tube(pts, { m, flat: 1, bias: BIAS[tone], id, straight: true, ...o });
export const ink = (s, pts, c = '#1c1420', r = .5) => s.tube(pts.map(p => [p[0], p[1], r]), { m: [c, c, c, c, c, c], straight: true, glow: 1 });
/* 一串短斜線：毛流、磨痕、刃口反光。list=[[x,y,dx,dy]] */
export const strokes = (s, list, c) => list.forEach(([x, y, dx, dy]) => ink(s, [[x, y], [x + dx, y + dy]], c));
export const rivet = (s, list, hi = '#f0f0f4', lo = '#20202c') => list.forEach(([x, y]) => { s.dots([[x, y], [x + 1, y]], hi); s.dots([[x, y + 1], [x + 1, y + 1]], lo); });
/* 怒眼：3 格高的白色楔形（後高前低）＋縱向眼瞳，上面壓 2 格粗的眉骨；(x,y) 是眼的前端下緣。閉眼只剩眉線 */
export function glare(s, x, y, { c = '#ffffff', iris = '#d82c20', brow = '#100a14', n = 7 } = {}) {
  const lift = i => Math.floor(i / 3), shut = s.pose?.shut;
  for (let i = -1; i <= n; i++) {
    const top = y - lift(i) - (i < 2 ? 1 : 2);
    for (let k = y - lift(i) + 1; k >= top; k--) s.dot(x + i, k, i < 0 || i === n || k === y - lift(i) + 1 || shut ? brow : c);
    s.dot(x + i, top - 1, brow); s.dot(x + i, top - 2, brow);
  }
  s.dot(x - 2, y - 2, brow); s.dot(x - 2, y - 1, brow); s.dot(x + n + 1, y - lift(n) - 4, brow);
  if (shut) return;
  for (let k = 0; k < 2; k++) { s.dot(x + 2, y - k, iris); s.dot(x + 3, y - k, iris); }
  s.dot(x + 2, y - 1, brow);
}
