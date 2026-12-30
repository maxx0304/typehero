/* 裝備範本的打光（老師 2026-12-30 指定：預告「升級版美術」的升級版炎牙刀，art/hd-blade.js）。
   造型只回答「這一格是什麼材質、多高」，光源、分階、外框都在這裡統一，換一件才會像同一個人畫的。 */
export const N = 48, R2 = Math.SQRT1_2, sq = v => Math.sqrt(Math.max(0, v));
export const RAMP = {
  steel: ['#ffffff', '#e2e8f0', '#aeb9c8', '#77829a', '#454c62'], gold: ['#fff2b8', '#f5c94a', '#c98a22', '#7e4a14'],
  leather: ['#b0743f', '#7c4a26', '#4c2a16'], coral: ['#e08a62', '#cf674c', '#a8432f', '#642318'],
  wood: ['#d8ae7c', '#a9794e', '#744e36', '#402a22'], fin: ['#b48ac0', '#7c5490', '#553a6c', '#33234a'],
  slate: ['#e6eaee', '#8aa8c6', '#536f92', '#2a3448'], beak: ['#ffd66a', '#e8953a', '#ab602a', '#5c3018'],
  carap: ['#c8664f', '#a8483e', '#822d28', '#45150f'], sand: ['#ecd5a8', '#cba470', '#9c7048', '#553826'],
  horn: ['#a4a2ac', '#77747e', '#524e58', '#2c2a32'], dark: ['#443a50', '#30283a', '#221c2a', '#16121c'],
  sea: ['#6fa9d0', '#3f79ac', '#2c5488', '#1c3558'],
  shell: ['#5f9c8c', '#35766c', '#1f5050', '#123238'], foam: ['#ffffff', '#b8f4f0', '#4cc8d8', '#1f7fa8']
};
const OL = '#1a1209', OL_FOAM = '#0e2c48';
/** partAt(x,y) → null 或 { m 材質, h 高度, lvl 固定色階（發光邊用）, o 加深幾階, hi 強制最亮 } */
export function forge(partAt) {
  const P = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) P.push(partAt(x, y));
  const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? null : P[y * N + x], H = (x, y) => at(x, y)?.h ?? 0;
  const L = [-.55, -.65, .75], ln = Math.hypot(...L), out = new Array(N * N).fill(null);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = at(x, y);
    if (!p) { const q = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => at(x + i, y + j)).filter(Boolean); if (q.length) out[y * N + x] = q.some(t => t.m === 'foam') ? OL_FOAM : OL; continue; }
    const r = RAMP[p.m]; if (p.lvl != null) { out[y * N + x] = r[p.lvl]; continue; }
    const gx = (H(x + 1, y) - H(x - 1, y)) * 1.6, gy = (H(x, y + 1) - H(x, y - 1)) * 1.6, s = (-gx * L[0] - gy * L[1] + L[2]) / ln / Math.hypot(gx, gy, 1);
    out[y * N + x] = p.hi ? r[0] : r[Math.min(r.length - 1, (s > .93 ? 0 : s > .74 ? 1 : s > .5 ? 2 : 3) + (p.m === 'steel' ? 1 : 0) + (p.o || 0))];
  }
  return out;
}
/** 握把在左下、刀尖朝右上：u 沿著武器往尖端，v 正的是左上 */
export const uv = (x, y, ox = 5.5, oy = 42.5) => { const dx = x + .5 - ox, dy = y + .5 - oy; return [(dx - dy) * R2, (-dx - dy) * R2]; };
