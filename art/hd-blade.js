// 升級版炎牙刀（示意圖）：48×48 高細節像素，彎刀、金色護手、紅寶石柄頭、刀背火紋。
// 做法：每一格先算「是哪種材質、多高」，再用左上光源切成 3～4 階色塊（沒有漸層）。外框一圈黑，挨著火的外框用深紅褐。
const N = 48, OL = '#1a1209', OL_FIRE = '#4a1608';
const RAMP = {
  steel: ['#ffffff', '#e2e8f0', '#aeb9c8', '#77829a', '#454c62'],
  gold: ['#fff2b8', '#f5c94a', '#c98a22', '#7e4a14'],
  leather: ['#b0743f', '#7c4a26', '#4c2a16'],
  gem: ['#ffd8c0', '#ff5a32', '#b8241c', '#5e0e10'],
  fire: ['#fff4c4', '#ffcc3e', '#ff7f1a', '#c23a16']
};
const OX = 5.5, OY = 42.5, R2 = Math.SQRT1_2, TIP = 54;
const sq = v => Math.sqrt(Math.max(0, v));

function partAt(x, y) {
  const dx = x + .5 - OX, dy = y + .5 - OY, u = (dx - dy) * R2, v = (-dx - dy) * R2;
  const rg = Math.hypot(u - 16, v);
  if (rg <= 1.75) return { m: 'gem', h: .95 + .35 * sq(1 - (rg / 1.75) ** 2) };
  if (rg <= 2.75) return { m: 'gold', h: .95 };
  if (u >= 14.2 && u <= 17.9 && Math.abs(v) <= 7.0) { const cu = (u - 16.05) / 2.1; return { m: 'gold', h: .45 + .4 * sq(1 - cu * cu) - (Math.abs(v) > 6 ? .15 : 0) }; }
  for (const s of [-1, 1]) {
    if (u < 17.5 || u > 22.6) continue;
    const k = u - 17.5, vc = s * (6.4 - .11 * k * k), t = (22.6 - u) / 5.1 * 1.35 + .15;
    if (Math.abs(v - vc) <= t) return { m: 'gold', h: .55 * (1 - Math.abs(v - vc) / (t + .6)) + .2 };
  }
  const rp = Math.hypot(u - 2.3, v);
  if (rp <= 1.45) return { m: 'gem', h: .9 + .3 * sq(1 - (rp / 1.45) ** 2) };
  if (rp <= 2.8) return { m: 'gold', h: .5 + .35 * sq(1 - (rp / 2.8) ** 2) };
  if (u >= 4.4 && u <= 14.3 && Math.abs(v) <= 1.9) {
    const groove = ((u + v * .9) % 3.1 + 3.1) % 3.1 < 1.0;
    return { m: 'leather', h: .5 * sq(1 - (v / 2.1) ** 2) + (groove ? -.12 : .05), o: groove ? 1 : 0 };
  }
  if (u >= 17.6 && u <= TIP) {
    const k = u - 17.6, c = -.0034 * k * k;
    let vs = c - 2.4;
    if (k >= 3 && k <= 15) { const ph = (k - 3) % 4; if (ph < 2.2) vs -= 1.5 * (1 - ph / 2.2); }
    let ve = c + 3.5 + 1.0 * Math.sin(Math.PI * Math.min(k / 30, 1));
    if (u > 45) ve = vs + (ve - vs) * sq((TIP - u) / (TIP - 45));
    if (u > 50) vs += (u - 50) * .35;
    if (v < vs || v > ve) return null;
    const vr = vs + 1.7, h = v > vr ? .8 - .15 * (v - vr) : .8 - .26 * (vr - v);
    const b = (ve - v) - .45 * (.6 * Math.sin(u * .8) + .4 * Math.sin(u * 1.9 + 1));
    if (k > 1.2) { const lvl = b < .8 ? 0 : b < 1.5 ? 1 : b < 2.2 ? 2 : b < 2.75 ? 3 : -1; if (lvl >= 0) return { m: 'fire', h, lvl }; }
    return { m: 'steel', h, ridge: Math.abs(v - vr) < .6 };
  }
  return null;
}

let built = null;
function build() {
  if (built) return built;
  const P = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) P.push(partAt(x, y));
  const H = (x, y) => (x < 0 || y < 0 || x >= N || y >= N || !P[y * N + x]) ? 0 : P[y * N + x].h;
  const L = (() => { const a = [-.55, -.65, .75], n = Math.hypot(...a); return a.map(v => v / n); })();
  const color = new Array(N * N).fill(null), body = new Array(N * N).fill(null);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = P[y * N + x]; if (!p) continue;
    const gx = (H(x + 1, y) - H(x - 1, y)) * 1.6, gy = (H(x, y + 1) - H(x, y - 1)) * 1.6;
    const n = [-gx, -gy, 1], s = (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / Math.hypot(...n);
    p.s = s;
    if (p.m === 'fire') { color[y * N + x] = RAMP.fire[p.lvl]; continue; }
    const r = RAMP[p.m], i = s > .93 ? 0 : s > .74 ? 1 : s > .5 ? 2 : 3;
    color[y * N + x] = r[Math.min(r.length - 1, i + (p.m === 'steel' ? 1 : 0) + (p.o || 0))];
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = P[y * N + x]; if (!p) continue;
    const u = (x + .5 - OX - (y + .5 - OY)) * R2;
    if (p.m === 'steel' && p.ridge && ((u > 24 && u < 29) || (u > 38 && u < 40.5))) color[y * N + x] = RAMP.steel[0];
    if (p.m === 'gem' && p.s > .9) color[y * N + x] = RAMP.gem[0];
  }
  for (let i = 0; i < N * N; i++) body[i] = color[i];
  const emit = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (body[y * N + x]) { const p = P[y * N + x]; if (p.m === 'fire' && p.lvl === 0) emit.push([x, y]); continue; }
    let near = false, fire = false;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= N || Y >= N) continue; const q = P[Y * N + X]; if (q) { near = true; if (q.m === 'fire') fire = true; } }
    if (near) color[y * N + x] = fire ? OL_FIRE : OL;
  }
  return (built = { color, body, P, emit });
}

/** 刀本體 48×48，背景透明，scale 倍 */
export function hdBlade(scale) {
  const { color } = build(), c = document.createElement('canvas'); c.width = c.height = N * scale; const g = c.getContext('2d');
  color.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect((i % N) * scale, Math.floor(i / N) * scale, scale, scale); } });
  return c;
}

/** 戰鬥時的樣子（示意）：64×64 場景，身後有暖色分階光圈、硬邊影子、地面與刀的陰影、刃口火星，邊緣左上偏暖右下偏冷 */
export function hdBladeScene(scale) {
  const { color, body, P, emit } = build(), W = 64, ox = 8, oy = 4, fy = 55, cx = ox + 24, cy = oy + 22;
  const c = document.createElement('canvas'); c.width = c.height = W * scale; const g = c.getContext('2d');
  const set = (x, y, col) => { if (x < 0 || y < 0 || x >= W || y >= W) return; g.fillStyle = col; g.fillRect(x * scale, y * scale, scale, scale); };
  const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const AURA = ['#3a1e36', '#2e1b3c', '#241a3c'];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (y >= fy) { set(x, y, y === fy ? '#2a2358' : ((x + (y - fy > 4 ? 4 : 0)) % 8 === 0 || y === fy + 5) ? '#0c0a1a' : '#120e24'); continue; }
    const d = Math.hypot((x - cx) * .9, y - cy) + (bayer[y & 3][x & 3] / 16 - .5) * 2.2;
    set(x, y, d < 13 ? AURA[0] : d < 19 ? AURA[1] : d < 25 ? AURA[2] : '#1b1738');
  }
  for (let y = fy + 1; y < fy + 5; y++) for (let x = cx - 18; x <= cx + 18; x++) { const e = ((x - cx) / 14) ** 2 + ((y - fy - 2.5) / 1.6) ** 2; if (e <= 1 || (e <= 1.6 && (x + y) % 2 === 0)) set(x, y, '#06040c'); }
  for (let i = 0; i < N * N; i++) if (color[i]) { const y = oy - 1 + Math.floor(i / N) + 3; if (y < fy) set(ox + i % N + 3, y, '#110c24'); }
  const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !!body[y * N + x];
  const mix = (a, b, k) => { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  color.forEach((cv, i) => {
    if (!cv) return; const x = i % N, y = Math.floor(i / N); let col = cv;
    if (body[i]) {
      if (!inB(x - 1, y - 1) || !inB(x - 1, y) || !inB(x, y - 1)) col = mix(cv, '#ffcf7a', P[i].m === 'fire' ? .15 : .42);
      else if (!inB(x + 1, y + 1) || !inB(x + 1, y) || !inB(x, y + 1)) col = mix(cv, '#6a86e8', .38);
    }
    set(ox + x, oy - 1 + y, col);
  });
  [[2, 4, '#fff4c4'], [8, 8, '#ffcc3e'], [14, 12, '#ff7f1a'], [20, 6, '#8a2a10'], [26, 14, '#ffcc3e']].forEach(([k, up, col]) => { const e = emit[Math.min(emit.length - 1, k * 2)]; if (e) set(ox + e[0], oy - 1 + e[1] - Math.floor(up / 2), col); });
  const tx = ox + 45, ty = oy + 2;   // 刀尖的像素星芒
  set(tx, ty, '#ffffff'); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(tx + a, ty + b, '#ffffff'); for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) set(tx + a, ty + b, '#ffe9a8');
  return c;
}
