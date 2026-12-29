/* 畫怪物的工具：逐列指定每一段的起訖格（手定階梯），再加暗面、內線、有色外框，輸出字串格子。
   這是老師通過的 B 案四隻（art/hd/mon-px-b.js）當初用的同一套做法；frog.mjs 是對照範例，重算要跟定案圖一格不差。
   不提供圓、橢圓、曲線、自動打光：那種畫法老師退過三次（看起來像貼紙）。 */
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

export class Grid {
  constructor(w, h) { this.w = w; this.h = h; this.g = Array.from({ length: h }, () => Array(w).fill('.')); }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.g[y][x] : '.'; }
  set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c; }
  each(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) fn(x, y, this.g[y][x]); return this; }
  /** 從第 y0 列起，每列一段 [起,訖]，或多段 [[起,訖],[起,訖]]，null 跳過；only＝只蓋在這些字上 */
  rows(ch, y0, spans, only) {
    spans.forEach((sp, i) => { if (sp) (Array.isArray(sp[0]) ? sp : [sp]).forEach(([a, b]) => { for (let x = a; x <= b; x++) if (!only || only.includes(this.at(x, y0 + i))) this.set(x, y0 + i, ch); }); });
    return this;
  }
  dots(ch, pts, only) { pts.forEach(([x, y]) => { if (!only || only.includes(this.at(x, y))) this.set(x, y, ch); }); return this; }
  /** 直接貼一小塊手擺的格子（眼睛、鼻、牙） */
  put(x, y, rows) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') this.set(x + i, y + j, c); })); return this; }
  /** 暗面：往右下偏移後落在形狀外的格子就降階（規則由外往內寫）；bounce＝最底一排留反光 [暗階, 反光階] */
  vol(chars, rules, bounce) {
    const m = new Set(); this.each((x, y, c) => { if (c !== '.') m.add(y * 999 + x); });
    const has = (x, y) => x >= 0 && m.has(y * 999 + x);
    this.each((x, y, c) => { if (c !== '.' && chars.includes(c)) for (const [dx, dy, to] of rules) if (!has(x + dx, y + dy)) { this.g[y][x] = to; break; } });
    if (bounce) this.each((x, y, c) => { if (c === bounce[0] && !has(x, y + 1) && has(x - 1, y)) this.g[y][x] = bounce[1]; });
    return this;
  }
  /** 兩階交界補一格中間色：[底, 鄰, 中間] */
  soften(table) {
    const add = [];
    for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < this.w - 1; x++) for (const [a, b, mid] of table) if (this.g[y][x] === a && N4.some(([i, j]) => this.at(x + i, y + j) === b)) add.push([x, y, mid]);
    add.forEach(([x, y, c]) => { this.g[y][x] = c; }); return this;
  }
  /** 毛尖、棘刺：從 (x,y) 往 (dx,dy) 縮小的小三角 */
  tuft(x, y, dx, dy, ch, n = 3) { for (let i = 0; i < n; i++) for (let k = 0; k < n - i; k++) { const px = x + dx * i + (dx ? 0 : k), py = y + dy * i + (dx ? k : 0); if (this.at(px, py) === '.') this.set(px, py, ch); } return this; }
  /** 零件外圍加 1 格同色深階內線 */
  outline(ch = 'I') { const add = []; this.each((x, y, c) => { if (c === '.' && N4.some(([i, j]) => !['.', ch].includes(this.at(x + i, y + j)))) add.push([x, y]); }); add.forEach(([x, y]) => { this.g[y][x] = ch; }); return this; }
  /** 整個零件平移（調位置不用重打起訖格） */
  shift(dx, dy) { const o = new Grid(this.w, this.h); this.each((x, y, c) => { if (c !== '.') o.set(x + dx, y + dy, c); }); this.g = o.g; return this; }
  over(o) { o.each((x, y, c) => { if (c !== '.') this.set(x, y, c); }); return this; }
  /** 同一個身體的兩個零件相接處不要線：把 part 的內線在 body 的 under 字上擦掉（或換成 to） */
  seam(part, ys, under, to = '.') { ys.forEach(y => { for (let x = 0; x < this.w; x++) if (part.at(x, y) === 'I' && under.includes(this.at(x, y))) part.set(x, y, to); }); return this; }
  /** 最外圈換成旁邊材質的極深色；上緣左緣受光再淺一階。groups＝每種材質用到的字，codes＝[[暗, 亮], …] */
  rims(groups, codes) {
    const op = (x, y) => this.at(x, y) !== '.', out = [];
    this.each((x, y, c) => {
      if (c !== 'I' || N4.every(([i, j]) => op(x + i, y + j))) return;
      const near = N8.map(([i, j]) => this.at(x + i, y + j)).filter(v => v !== '.' && v !== 'I');
      let gi = 0; for (const v of near) { const k = groups.findIndex(s => s.includes(v)); if (k >= 0) { gi = k; break; } }
      out.push([x, y, codes[gi][(!op(x, y - 1) || !op(x - 1, y)) && op(x, y + 1) ? 1 : 0]]);
    });
    out.forEach(([x, y, c]) => { this.g[y][x] = c; }); return this;
  }
  toRows() {
    const ys = [], xs = []; this.each((x, y, c) => { if (c !== '.') { ys.push(y); xs.push(x); } });
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return this.g.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1).join(''));
  }
}
/** 一個零件：從 y0 起逐列填同一個字 */
export const part = (w, h, ch, y0, spans) => new Grid(w, h).rows(ch, y0, spans);

/* 共用色階（從 B 案四隻抽出來，亮→暗）：[反光, 亮, 主, 中, 暗, 內線, 外框暗, 外框亮]。新材質先挑這裡的，真的沒有才加一條。 */
export const RAMPS = {
  blue: ['#d0f4e0', '#80d0d0', '#50a8bc', '#3a86a2', '#30708e', '#21405e', '#1c2a48', '#305874'],
  green: ['#fbffb4', '#c8ea78', '#94c654', '#669a46', '#4e8442', '#20402c', '#152a1e', '#30543a'],
  red: ['#f8a888', '#e06a52', '#c84c42', '#a83c44', '#6a2442', '#54303a', '#361024', '#6c2636'],
  fur: ['#f4b878', '#e09458', '#c47042', '#a45438', '#803a32', '#58242a', '#32101a', '#62282c'],
  gold: ['#fff2a4', '#ffd868', '#ee9e40', '#d68232', '#b4642e', '#58242a', '#4c221e', '#8a4628'],
  cream: ['#fff6d2', '#f8ecc2', '#eedcac', '#c8b088', '#a89078', '#54303a', '#48343e', '#806458'],
  grey: ['#fffaee', '#e2dcd8', '#bcaeae', '#94868e', '#705258', '#44303c', '#281624', '#6c4a50']
};
/** 把字對到色階：pal({ HLBmD: 'blue', tYu: ['cream', 0, 2, 3] })；內線 I 與外框 1～6 由 rim 依序給（每種材質一組暗、亮） */
export function pal(map, rim, extra = {}) {
  const o = {};
  for (const [chs, r] of Object.entries(map)) { const [name, ...ix] = Array.isArray(r) ? r : [r]; [...chs].forEach((c, i) => { o[c] = RAMPS[name][ix.length ? ix[i] : i]; }); }
  o.I = RAMPS[rim[0]][5]; rim.forEach((n, i) => { o[2 * i + 1] = RAMPS[n][6]; o[2 * i + 2] = RAMPS[n][7]; });
  return { ...o, ...extra };
}
/** 兩色的中間色（soften 的中間階用） */
export const mix = (a, b, t = .5) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
