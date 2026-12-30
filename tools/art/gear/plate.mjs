/* 立體打光（老師 2026-12-30：跟新楓之谷還有差距）。forge.mjs 每塊只有 2～3 階平色；這支讓造型只給「形狀、鼓多高、接縫在哪」，
   7 階明暗、小亮點、零件互壓的影子、細邊條都由這裡算，每一件才會有同樣的立體感。 */
export const N = 48;
/* 7 階：亮部偏暖黃、暗部偏冷紫，不是單純加白加黑 */
export const TONE = {
  carap: ['#ffd6a4', '#e67c56', '#c04c3c', '#983430', '#6b212c', '#491627', '#290c1b'], bone: ['#fffbe2', '#fbe0a0', '#dfae62', '#b07a3e', '#7b4e2e', '#4a2c24', '#271519'],
  gold: ['#fffde0', '#ffe676', '#f2b52e', '#bd7a1c', '#80491a', '#4d2918', '#281414'], horn: ['#ffffff', '#d6dde9', '#a3adc2', '#717a96', '#4a506c', '#2e3149', '#181a2a'],
  steel: ['#ffffff', '#dfe7f1', '#a9b6ca', '#74809c', '#4b536e', '#2f344c', '#191b2c'], slate: ['#f4f9ff', '#b4cfe8', '#7ea0c4', '#53719a', '#374c70', '#232f4c', '#131a2e'],
  wood: ['#ffe6b4', '#dcaa6c', '#b07c48', '#805435', '#573528', '#39211f', '#1f1115'], coral: ['#ffdcb0', '#f08a5c', '#cc5a40', '#9f3b30', '#702428', '#481722', '#280c18'],
  sea: ['#e4f8ff', '#86c4e8', '#4a8cc0', '#2f6396', '#22426e', '#182a4c', '#0d162c'], fin: ['#f2d6ff', '#b88ad0', '#865a9e', '#5f3d78', '#432a5a', '#2c1c40', '#170f24'],
  beak: ['#fff4c0', '#ffc45a', '#e8923a', '#b2622a', '#7c3f22', '#4c241c', '#281212'], foam: ['#ffffff', '#c4f8f4', '#6fdcea', '#3aa6cc', '#22709f', '#174870', '#0c2440'],
  dark: ['#5b5470', '#443e58', '#332e45', '#262136', '#1b1728', '#13101d', '#0c0a14']
};
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const seg = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
const toLine = (x, y, L) => Math.min(...L.slice(1).map((q, i) => seg(x, y, L[i], q)));
export const R2 = Math.SQRT1_2;
/** 斜放的武器：u 沿武器往右上，v 往左上 */
export const uvxy = (ox, oy) => ([u, v]) => [ox + (u - v) * R2, oy - (u + v) * R2];
/** 沿中心線長出有粗細的形狀；hi、lo＝兩側各多寬（0～1 的函式） */
export const ribbon = (pts, hi, lo = hi) => { const A = [], B = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, k = i / (pts.length - 1); A.push([p[0] + nx * hi(k), p[1] + ny * hi(k)]); B.push([p[0] - nx * lo(k), p[1] - ny * lo(k)]); }); return { P: [...A, ...B.slice().reverse()], hi: A, lo: B }; };
export const prof = pts => k => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (k - a) / (b - a || 1); } return pts.at(-1)[1]; };
export const mirror = P => P.map(([x, y]) => [48 - x, y]).reverse();
/** 左右一對：右邊自動鏡射，傾斜方向也反過來 */
export const pair = o => [o, { ...o, P: mirror(o.P), seams: o.seams?.map(mirror), trim: o.trim && mirror(o.trim), tilt: [-(o.tilt?.[0] || 0), o.tilt?.[1] || 0] }];
const LIGHT = (() => { const a = [-.55, -.65, .58], n = Math.hypot(...a); return a.map(v => v / n); })(), OL = '#0d080c';
/** parts 由後到前。P 輪廓、m 材質、r 邊緣圓角多寬、k 鼓多高、tilt 整塊朝哪邊斜、seams 凹下去的接縫、trim 1 格寬的亮邊條（tm 材質）、
    glow 自己發亮的邊（{ L 線, w 多寬 }，不吃光影）、g 同一組的零件之間不畫深線、tips 改用別種材質的範圍、sd 接縫多深（小於 1 是纏布）、lit 邊條固定亮 */
export function plate(parts) {
  const own = new Int8Array(N * N).fill(-1), at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : own[y * N + x], out = new Array(N * N).fill(null);
  parts.forEach((p, i) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inside(x + .5, y + .5, p.P)) own[y * N + x] = i; });
  const H = (p, x, y) => {
    const e = inside(x, y, p.P) ? toLine(x, y, [...p.P, p.P[0]]) : 0, t = Math.min(1, e / p.r); let h = p.k * Math.sqrt(1 - (1 - t) ** 2);
    if (p.seams) { const s = Math.min(...p.seams.map(L => toLine(x, y, L))); if (s < 2) h -= (1 - s / 2) * (p.sd ?? 1.1); }
    return h + x * (p.tilt?.[0] || 0) + y * (p.tilt?.[1] || 0);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = at(x, y);
    if (i < 0) { if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) >= 0)) out[y * N + x] = OL; continue; }
    const p = parts[i], X = x + .5, Y = y + .5, over = (a, b) => { const j = at(x + a, y + b); return j > i && !(p.g && parts[j].g === p.g); };
    if (p.glow) { const d = toLine(X, Y, p.glow.L); if (d < p.glow.w) { out[y * N + x] = TONE.foam[Math.min(3, Math.floor(d / p.glow.w * 3.2))]; continue; } }
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => over(a, b))) { out[y * N + x] = TONE[p.m][6]; continue; }   // 被前面的零件壓住：一圈深線
    const gx = H(p, X + .6, Y) - H(p, X - .6, Y), gy = H(p, X, Y + .6) - H(p, X, Y - .6), n = Math.hypot(gx, gy, 1.2);
    const s = (-gx * LIGHT[0] - gy * LIGHT[1] + 1.2 * LIGHT[2]) / n; let t = Math.round(6.4 * (1 - s) + .55), m = p.tips?.some(T => inside(X, Y, T.P)) ? p.tips.find(T => inside(X, Y, T.P)).m : p.m;
    if (p.trim && toLine(X, Y, p.trim) < 1.05) { m = p.tm || 'gold'; t = p.lit ? Math.min(1, t) : Math.max(0, t - 2); }
    else {
      if (p.seams && Math.min(...p.seams.map(L => toLine(X, Y, L))) < .5) t = p.sd < 1 ? Math.min(6, t + 2) : 6;
      if (over(-1, -1) || over(0, -2) || over(-2, -1)) t += 2; else if (over(0, -3) || over(-2, -2)) t += 1;                                                  // 前面零件落下的影子（往右下）
      if (t <= 0 && s < .985) t = 1;                                                                                                // 最亮只留給正對光的幾格，才不會像塑膠
    }
    out[y * N + x] = TONE[m][Math.max(0, Math.min(6, t))];
  }
  return out;
}
