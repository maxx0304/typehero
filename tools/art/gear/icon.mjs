/* 圖示打光（第三版，2026-12-30）。跟新楓之谷一格一格比過才定的規則：
   ①每個零件自己有完整的亮到暗（照面積配額分階，不會整半邊沉掉）②暗面仍有顏色，純黑只出現在 1 格的交界線與外框
   ③亮點落在塊面裡面，不貼邊 ④邊條一路都是亮的 ⑤成品約 34 格，跟參考圖同一種格子大小。 */
export const TONE = {   // 亮點、亮、中亮、本色、暗、線。同一個色相直接加深加淺，不往酒紅或奶油偏；線一律純黑
  carap: ['#ffffff', '#ff9977', '#dd5533', '#aa2c1c', '#66140c', '#000000'], bone: ['#ffffff', '#eeeedd', '#ccccaa', '#aa9977', '#776644', '#000000'], gold: ['#ffffff', '#ffff44', '#ffcc00', '#dd8800', '#995500', '#000000'],
  horn: ['#ffffff', '#dddde6', '#aaaabb', '#777788', '#444455', '#000000'], dark: ['#666677', '#4a4a58', '#363642', '#262630', '#181820', '#000000'], steel: ['#ffffff', '#e4e8f0', '#b4bccc', '#808a9c', '#4c5464', '#000000'],
  tide: ['#ffffff', '#d8e4f4', '#a4bcdc', '#6c88b4', '#3c5480', '#000000'],
  slate: ['#ffffff', '#cce0ff', '#88aaee', '#4c74c4', '#284888', '#000000'], wood: ['#ffeecc', '#ccaa77', '#997744', '#6e5028', '#443014', '#000000'], coral: ['#ffffff', '#ff8866', '#ee4422', '#aa2211', '#661108', '#000000'],
  navy: ['#ffffff', '#6c98dc', '#3560a8', '#1e3c74', '#0e1e44', '#000000'], crab: ['#ffffff', '#ff8050', '#d84020', '#98240f', '#501006', '#000000'], sand: ['#ffffff', '#ffee66', '#ffc020', '#d08000', '#8a5000', '#000000'], plume: ['#ffffff', '#f4f6fa', '#ccd2dc', '#8c98a8', '#4c5868', '#000000'],
  sea: ['#ffffff', '#88bbff', '#3377dd', '#1a4faa', '#0c2c70', '#000000'], fin: ['#ffffff', '#bb88dd', '#8855bb', '#5c3388', '#381a58', '#000000'], beak: ['#ffffff', '#ffcc44', '#ee9911', '#bb6600', '#774000', '#000000'], foam: ['#ffffff', '#99eeff', '#33bbff', '#0077dd', '#0044aa', '#000000']
};
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const near = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return [Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy), t]; };
const toLine = (x, y, L) => { let b = [1e9, 0]; L.slice(1).forEach((q, i) => { const [d, t] = near(x, y, L[i], q); if (d < b[0]) b = [d, (i + t) / (L.length - 1)]; }); return b; };
const QUOTA = [.05, .24, .52, .8];
/** parts 由後到前：P 輪廓、m 材質、seams 接縫、trims [{ L 線, m 材質, one 固定一階 }]、q 整塊偏暗多少（0～.2）、g 同組不畫交界線、one 固定一階、
    hi／lo 長條形的兩側（明暗橫著走，刀身和握柄用；sway 沿長度忽亮忽暗的幅度）、glow { L, w } 自己發亮的邊、tips [{ P, m }] 局部換材質、tex 表面有零星亮暗點（殼、鱗）、wire 一格寬的弦（不加外框）；scale 把 48 格的座標縮到成品大小 */
export function icon(raw, N = 36, scale = 1) {
  const sc = L => L?.map(([x, y]) => [x * scale, y * scale]), wires = raw.filter(p => p.wire), parts = raw.filter(p => p.P).map(p => scale === 1 ? p : { ...p, P: sc(p.P), hi: sc(p.hi), lo: sc(p.lo), seams: p.seams?.map(sc), trims: p.trims?.map(t => ({ ...t, L: sc(t.L) })), tips: p.tips?.map(t => ({ ...t, P: sc(t.P) })), glow: p.glow && { L: sc(p.glow.L), w: p.glow.w * scale } });
  const own = new Int8Array(N * N).fill(-1), at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? -1 : own[y * N + x], out = new Array(N * N).fill(null), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  parts.forEach((p, i) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inside(x + .5, y + .5, p.P)) own[y * N + x] = i; });
  const cover = (x, y, i) => D4.some(([a, b]) => { const j = at(x + a, y + b); return j > i && !(parts[i].g && parts[i].g === parts[j].g); });
  parts.forEach((p, i) => {
    const cells = []; let x0 = 99, x1 = 0, y0 = 99, y1 = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) === i) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cells.push([x, y]); }
    const cx = x0 + (x1 - x0) * .34, cy = y0 + (y1 - y0) * .28, w = Math.max(3, x1 - x0) / 2, h = Math.max(3, y1 - y0) / 2, body = [];   // 亮點在塊面的左上內側
    for (const [x, y] of cells) {
      const k = y * N + x, X = x + .5, Y = y + .5;
      if (cover(x, y, i)) { out[k] = TONE[p.m][5]; continue; }
      if (p.glow) { const [d] = toLine(X, Y, p.glow.L); if (d < p.glow.w) { out[k] = TONE.foam[d < p.glow.w * .45 ? 0 : d < p.glow.w * .75 ? 1 : 2]; continue; } }
      const tr = p.trims?.map(t => [t, toLine(X, Y, t.L)]).find(([, [d]]) => d < .72);
      if (tr) { const u = tr[1][1]; out[k] = TONE[tr[0].m || 'gold'][tr[0].one ?? (u < .12 ? 0 : u < .45 ? 1 : u < .8 ? 2 : 3)]; continue; }
      if (p.seams?.some(L => toLine(X, Y, L)[0] < .5)) { out[k] = TONE[p.m][4]; continue; }
      if (p.one != null) { out[k] = TONE[p.m][p.one]; continue; }
      let d = Math.hypot((x - cx) / w, (y - cy) / h) + (x - cx) / w * .22 + (y - cy) / h * .3;
      if (p.hi) { const [a, u] = toLine(X, Y, p.hi), b = toLine(X, Y, p.lo)[0]; d = Math.abs(a / (a + b || 1) - .24) + (a > b ? .1 : 0) + (p.sway ?? .2) * Math.sin(u * 15 + 1) + ((x * 5 + y * 11) % 7) * .025;   // 沿著長度忽亮忽暗，不然會是一條條平行色帶（盲測抓到）
        }
      if (p.seams) for (const L of p.seams) { if (toLine(X - 1, Y - 1, L)[0] < .6) d -= .3; if (toLine(X + 1, Y + 1, L)[0] < .6) d += .25; }              // 接縫：下緣受光、上緣背光
      body.push([d, k]);
    }
    body.sort((a, b) => a[0] - b[0]).forEach(([, k], n) => { const u = n / body.length + (p.q || 0) + (body.length < 16 ? .06 : 0), t = QUOTA.findIndex((v, q) => (q || n < 4) && u + (body.length > 24 && ((k % N) + Math.floor(k / N)) % 2 ? .045 : 0) < v), X = k % N + .5, Y = Math.floor(k / N) + .5; out[k] = TONE[p.tips?.find(q => inside(X, Y, q.P))?.m || p.m][Math.max(1, Math.min(4, (t < 0 ? 4 : t) + (p.tex ? [-1, 1][(X * 37 + Y * 91 | 0) % 9] || 0 : 0))) * (t !== 0)]; });
    if (body.length > 40 && !p.hi) for (const [, k] of body) { const x = k % N, y = Math.floor(k / N); if (at(x + 2, y + 1) !== i && at(x + 1, y) === i && !cover(x + 1, y, i) && y > cy + h * .3 && y % 3) out[k] = TONE[p.m][2]; }   // 右下緣一點反光
  });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) < 0 && D4.some(([a, b]) => at(x + a, y + b) >= 0)) out[y * N + x] = '#000000';
  for (const { wire, m, one = 1 } of wires) { const [a, b] = sc(wire), n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); for (let i = 0; i <= n; i++) { const x = Math.floor(a[0] + (b[0] - a[0]) * i / n), y = Math.floor(a[1] + (b[1] - a[1]) * i / n); if (at(x, y) < 0) out[y * N + x] = m ? TONE[m][one] : '#000000'; } }
  return out;
}
export const flip = (P, W = 36) => P.map(([x, y]) => [W - x, y]);
/** 左右一對，右邊鏡射、只比左邊暗一點點 */
export const pair = (o, q = .08) => [o, { ...o, P: flip(o.P), seams: o.seams?.map(L => flip(L)), trims: o.trims?.map(t => ({ ...t, L: flip(t.L).reverse() })), q: (o.q || 0) + q }];
