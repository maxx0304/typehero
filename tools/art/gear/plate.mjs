/* 立體打光（老師 2026-12-30：跟新楓之谷還有差距）。forge.mjs 每塊只有 2～3 階平色；這支讓造型只給「形狀、鼓多高、接縫在哪」，
   7 階明暗、小亮點、零件互壓的影子、細邊條都由這裡算，每一件才會有同樣的立體感。 */
export const N = 48;
/* 7 階：亮部偏暖黃、暗部偏冷紫，不是單純加白加黑 */
export const TONE = {
  carap: ['#ffd6a4', '#e67c56', '#c04c3c', '#983430', '#6b212c', '#491627', '#290c1b'], bone: ['#fffbe2', '#fbe0a0', '#dfae62', '#b07a3e', '#7b4e2e', '#4a2c24', '#271519'],
  gold: ['#fffde0', '#ffe676', '#f2b52e', '#bd7a1c', '#80491a', '#4d2918', '#281414'], horn: ['#ffffff', '#d6dde9', '#a3adc2', '#717a96', '#4a506c', '#2e3149', '#181a2a'],
  dark: ['#5b5470', '#443e58', '#332e45', '#262136', '#1b1728', '#13101d', '#0c0a14']
};
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const seg = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
const toLine = (x, y, L) => Math.min(...L.slice(1).map((q, i) => seg(x, y, L[i], q)));
export const mirror = P => P.map(([x, y]) => [48 - x, y]).reverse();
/** 左右一對：右邊自動鏡射，傾斜方向也反過來 */
export const pair = o => [o, { ...o, P: mirror(o.P), seams: o.seams?.map(mirror), trim: o.trim && mirror(o.trim), tilt: [-(o.tilt?.[0] || 0), o.tilt?.[1] || 0] }];
const LIGHT = (() => { const a = [-.55, -.65, .58], n = Math.hypot(...a); return a.map(v => v / n); })(), OL = '#0d080c';
/** parts 由後到前。P 輪廓、m 材質、r 邊緣圓角多寬、k 鼓多高、tilt 整塊朝哪邊斜、seams 凹下去的接縫、trim 1 格寬的亮邊條（tm 材質） */
export function plate(parts) {
  const own = new Int8Array(N * N).fill(-1), at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : own[y * N + x], out = new Array(N * N).fill(null);
  parts.forEach((p, i) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inside(x + .5, y + .5, p.P)) own[y * N + x] = i; });
  const H = (p, x, y) => {
    const e = inside(x, y, p.P) ? toLine(x, y, [...p.P, p.P[0]]) : 0, t = Math.min(1, e / p.r); let h = p.k * Math.sqrt(1 - (1 - t) ** 2);
    if (p.seams) { const s = Math.min(...p.seams.map(L => toLine(x, y, L))); if (s < 2) h -= (1 - s / 2) * 1.1; }
    return h + x * (p.tilt?.[0] || 0) + y * (p.tilt?.[1] || 0);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = at(x, y);
    if (i < 0) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) >= 0)) out[y * N + x] = OL; continue; }
    const p = parts[i], X = x + .5, Y = y + .5;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) > i)) { out[y * N + x] = TONE[p.m][6]; continue; }   // 被前面的零件壓住：一圈深線
    const gx = H(p, X + .6, Y) - H(p, X - .6, Y), gy = H(p, X, Y + .6) - H(p, X, Y - .6), n = Math.hypot(gx, gy, 1.2);
    const s = (-gx * LIGHT[0] - gy * LIGHT[1] + 1.2 * LIGHT[2]) / n; let t = Math.round(6.4 * (1 - s) + .55), m = p.m;
    if (p.trim && toLine(X, Y, p.trim) < 1.05) { m = p.tm || 'gold'; t = Math.max(0, t - 2); }
    else {
      if (p.seams && Math.min(...p.seams.map(L => toLine(X, Y, L))) < .5) t = 6;
      if (at(x - 1, y - 1) > i || at(x, y - 2) > i || at(x - 2, y - 1) > i) t += 2; else if (at(x, y - 3) > i || at(x - 2, y - 2) > i) t += 1;                                                  // 前面零件落下的影子（往右下）
      if (t <= 0 && s < .985) t = 1;                                                                                                // 最亮只留給正對光的幾格，才不會像塑膠
    }
    out[y * N + x] = TONE[m][Math.max(0, Math.min(6, t))];
  }
  return out;
}
