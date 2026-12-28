// 樣品共用的立體化：同一個 id 的切面併成一塊肉，重算圓潤法線與材質紋理；打光仍交給 core.light()，場景染色照常。
import { noise } from './core.js';

/* 色階：[亮點, 亮, 主, 暗, 深, 線]；kind 決定表面畫法 */
export const mat = (kind, ...c) => Object.assign(c, { kind });

const TEXEL = {
  fur: (x, y) => { const a = noise(x * .62 - y * .34, x * .11 + y * .17); return a > .66 ? .2 : a < .34 ? -.2 : 0; },
  skin: (x, y) => { const a = noise(x * .16, y * .2) - noise(x * .16 + .4, y * .2 + .5); return a > .34 ? -.15 : a < -.4 ? .08 : 0; },
  stone: (x, y) => { const a = noise(Math.floor((x + y * .4) / 5) * 1.7, Math.floor(y / 4) * 2.3); return (a - .5) * .5; },
  leaf: (x, y) => { const a = noise(x * .2 + y * .45, y * .09 - x * .05); return a > .68 ? .14 : a < .3 ? -.14 : 0; },
  metal: () => 0, shell: () => 0, bone: (x, y) => noise(x * .5, y * .2) < .26 ? -.14 : 0, cloth: (x, y) => { const a = Math.sin(x * .55 + y * .12 + noise(x * .12, y * .1) * 3); return a > .7 ? .18 : a < -.7 ? -.22 : 0; }
};
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const L = (() => { const v = [-.55, -.7, .6], n = Math.hypot(...v); return v.map(a => a / n); })();

export function vol(s) {
  const { w, h, px } = s, at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? null : px[y * w + x];
  const soft = p => p && !p.fix && !p.glow && p.r.kind;   // 眼睛、刻線這些手點的細節不重算
  const groups = new Map();
  for (let i = 0; i < w * h; i++) { const p = px[i]; if (soft(p)) (groups.get(p.id) || groups.set(p.id, []).get(p.id)).push(i); }
  const out = [];
  for (const [id, list] of groups) {
    const inside = (x, y) => { const q = at(x, y); return !!q && (q.id === id || ((q.fix || q.glow) && q.z > 0)); };
    const d = new Map(); let front = [];
    for (const i of list) if (DIR.some(([a, b]) => !inside(i % w + a, (i / w | 0) + b))) { d.set(i, 1); front.push(i); }
    for (let k = 2; front.length; k++) { const next = []; for (const i of front) for (const [a, b] of DIR) { const j = i + a + b * w; if (!d.has(j) && px[j] && px[j].id === id) { d.set(j, k); next.push(j); } } front = next; }
    const xs = list.map(i => i % w), ys = list.map(i => i / w | 0), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const R = Math.max(1.5, Math.min(8, Math.max(...list.map(i => d.get(i) || 1))));
    const H = i => { if (!d.has(i)) return 0; const t = Math.min(1, (d.get(i) - .4) / R); return R * Math.sqrt(1 - (1 - t) ** 2); };
    const Hs = i => (H(i) * 2 + H(i - 1) + H(i + 1) + H(i - w) + H(i + w)) / 6;
    for (const i of list) {
      const x = i % w, y = i / w | 0;
      const gx = (Hs(i + 1) - Hs(i - 1)) / 2, gy = (Hs(i + w) - Hs(i - w)) / 2;
      /* 整塊的大球面＋邊緣的小圓角：只用後者會像充氣，只用前者邊界會糊掉 */
      const u = ((x - x0) / (x1 - x0 || 1) * 2 - 1) * .7, v = ((y - y0) / (y1 - y0 || 1) * 2 - 1) * .7, big = list.length > 60 ? .9 : .4;
      let n = [-gx * 1.1 + u * big, -gy * 1.1 + v * big, Math.sqrt(Math.max(.1, 1 - (u * u + v * v) * .7))];
      const len = Math.hypot(...n); n = n.map(a => a / len);
      const p = px[i], kind = p.r.kind;
      let b = TEXEL[kind](x, y) - (v > .35 ? (v - .35) * .35 : 0);
      const lit = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
      if (kind === 'metal' || kind === 'shell') {
        b += (lit - .72) * .45;                                              // 硬表面反差大
        if (d.get(i) === 2 && lit < .25) b += .34;                           // 暗邊內側的反光
        if (d.get(i) === 2 && lit > .7) b += .28;                            // 亮邊線
      }
      /* 下緣與右緣多壓一格，外框看起來是 2 格 */
      if (d.get(i) === 1 && (!at(x, y + 1) || !at(x + 1, y)) && list.length > 30) { b = -2; n = [0, 0, 1]; }       // 法線朝正面，core 的右緣背光才不會把外框染亮
      out.push([i, n, b]);
    }
  }
  for (const [i, n, b] of out) { px[i].n = n; px[i].b = b; }
  return s;
}
