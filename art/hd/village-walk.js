// 可走路的 HD-2D 村莊（樣品）：地圖、碰撞、尋路、互動距離都跟 screens/village.js 同一套（16 單位一格），只有畫的時候乘 3。還沒接進遊戲。
// 畫面分三層，全部用 CSS 整組平移：底圖（地面、房子、樹已經拼好）、少數幾塊會動的小畫布、每個角色一張小畫布。走路時幾乎不用重畫。
import { villageCanvas } from '../village.js';
import { VILLAGE as V } from '../../data/village.js';
import { T, MX, MY, BASE_W, BASE_H } from './village-walk-ground.js';
import { haloOf, kOf, SIZE } from './village-walk-build.js';
import { chunkKeys, spriteKeys, charKeys, runner, CW, CH } from './village-walk-jobs.js';
import { LIGHT, canvas, wash, tone } from './village-walk-light.js';
import { iconImage } from './icons-a.js';
import { CELL } from './village-walk-npc.js';
import { rng } from './core.js';

const U = 16, S = T / U;                       // 邏輯一格 16，畫面一格 48
const REACH = 26, SPEED = 6 * U;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toCanvas = ({ w, h, data }) => { const c = canvas(w, h); c.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0); return c; };
const doorTile = b => [b.x + 1, b.y + 3];
const tileX = tx => Math.round(tx * T + MX), tileY = ty => Math.round(ty * T + MY);
const hit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

/* 碰撞與樹的位置是舊村莊畫圖時順便算的（亂數順序綁在一起），直接叫它算一次，才保證跟遊戲裡一格不差。
   那張舊地面順便當進村前幾百毫秒的替身：一次整張寫進畫布（逐點 fillRect 在慢電腦上要半秒） */
export function mapData() {
  const M = { ...V }, grid = villageCanvas(M, []), old = canvas(grid.w, grid.h), g = old.getContext('2d'), img = g.createImageData(grid.w, grid.h), seen = new Map();
  for (let i = 0; i < grid.d.length; i++) {
    const c = grid.d[i]; if (!c) continue;
    let v = seen.get(c); if (!v) seen.set(c, v = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)));
    img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  /* 房子的輪廓：屋頂和牆兩塊就夠認出位置 */
  for (const b of V.buildings) {
    const x = b.x * 16, y = b.y * 16;
    g.fillStyle = '#4a3a34'; g.fillRect(x + 4, y + 20, 40, 28);
    g.fillStyle = '#6e4a34'; g.beginPath(); g.moveTo(x, y + 22); g.lineTo(x + 12, y + 4); g.lineTo(x + 36, y + 4); g.lineTo(x + 48, y + 22); g.fill();
    g.fillStyle = '#241c1c'; g.fillRect(x + 19, y + 34, 10, 14);
  }
  return { blocked: M.blocked, trees: M.trees, old };
}

const CSS = `.vw{position:relative;overflow:hidden;background:#111c24;touch-action:manipulation;cursor:pointer}
.vw-a,.vw-w{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.vw-a canvas{position:absolute;image-rendering:pixelated}
.vw-fly{position:absolute;width:4px;height:4px;background:#ffe88c;box-shadow:none;animation:vw-fly 3.6s steps(9) infinite;z-index:2}
.vw-flame{animation:vw-flame 1.1s steps(6) infinite;z-index:2}
.vw-arrow{z-index:3;animation:vw-arrow 1s steps(8) infinite}
.vw-tag{position:absolute;transform:translate(-50%,-100%);white-space:nowrap;font:900 13px/1.5 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#efe6d4;background:rgba(20,14,12,.88);border:2px solid #b98a46;padding:0 7px;pointer-events:none;display:flex;gap:4px;align-items:center}
.vw-tag.wip{border-color:#5a5f6a;color:#aab0b8}.vw-tag canvas{width:16px;height:16px}.vw-tag.dim{opacity:.25}
.vw-new{position:absolute;right:-34px;top:-14px;background:#e8b84a;color:#2a1a10;border:2px solid #0a0714;padding:0 4px;font-size:12px}
.vw-bang{position:absolute;transform:translate(-50%,-100%);font:900 18px/1.2 sans-serif;color:#fff;background:#b83028;border:2px solid #0a0714;pointer-events:none;padding:0 6px;white-space:nowrap;animation:vw-bob 1s steps(4) infinite}
.vw-mark{position:absolute;width:0;height:0;border:9px solid transparent;border-top:13px solid #f0c04a;transform:translate(-50%,-100%);animation:vw-bob .8s steps(4) infinite;pointer-events:none;filter:drop-shadow(0 2px 0 #2a1a08)}
.vw-say{position:absolute;transform:translate(-50%,-100%);width:max-content;max-width:min(260px,80vw);font:700 14px/1.55 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#f0e6d0;background:#231c1a;border:3px solid #0b0a0c;box-shadow:0 0 0 1px #6b5a48;padding:5px 9px;pointer-events:none;display:none;z-index:2}
.vw-say b{color:#e8c478}
.vw-ask{position:absolute;transform:translate(-50%,0);white-space:nowrap;font:900 14px/1.6 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#fff;background:#231c1a;border:2px solid #e8b84a;padding:0 9px;cursor:pointer;display:none;z-index:1}
.vw-mini{position:absolute;right:6px;bottom:6px;z-index:5;padding:3px;background:#0a0714;border:2px solid #c9b896;line-height:0}
.vw-mini canvas{image-rendering:pixelated;cursor:pointer;touch-action:manipulation}
.vw-wait{position:absolute;left:8px;top:8px;z-index:4;color:#f0d890;font:900 13px sans-serif;background:rgba(10,7,20,.8);padding:2px 8px;pointer-events:none}
@keyframes vw-bob{50%{translate:0 -4px}}
@keyframes vw-flame{50%{opacity:.62}}
@keyframes vw-fly{0%,100%{opacity:0;translate:0 0}50%{opacity:1;translate:14px -10px}}
@keyframes vw-arrow{0%,100%{opacity:.35}50%{opacity:1}}
@media(prefers-reduced-motion:reduce){.vw-fly{display:none}.vw-flame,.vw-arrow,.vw-bang,.vw-mark{animation:none}}`;

/**
 * @param {HTMLElement} host 要有固定寬高
 * @param {{state?:object, flags?:object, mode?:string, guide?:string, onEnter?:Function, onTp?:Function, start?:number[], noWorker?:boolean, showBlocked?:boolean, reduce?:MediaQueryList}} o
 */
export function mountWalkVillage(host, o = {}) {
  const t0 = performance.now();
  if (!document.getElementById('vw-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'vw-css', textContent: CSS }));
  const still = o.reduce || matchMedia('(prefers-reduced-motion: reduce)');
  const state = { ...o.state }, flags = { notice: false, mail: 0, forge: false, fresh: [], ...o.flags };
  let mode = o.mode || 'dusk', guide = o.guide || '';
  host.classList.add('vw'); host.textContent = '';
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.append(e); return e; };
  const layerA = el('div', 'vw-a', host), layerW = el('div', 'vw-w', host), wait = el('div', 'vw-wait', host);
  const place = (e, x, y, w, h) => { e.style.left = x + 'px'; e.style.top = y + 'px'; if (w) { e.style.width = w + 'px'; e.style.height = h + 'px'; } };
  const sheet = (x, y, w, h, z) => { const c = canvas(w, h); layerA.append(c); place(c, x, y, w, h); if (z !== undefined) c.style.zIndex = z; return c; };

  const { blocked, trees, old } = mapData();
  const walkable = (x, y) => x >= 0 && y >= 0 && x < V.cols && y < V.rows && !blocked.has(x + ',' + y);
  const footFree = (fx, fy) => [[-4, 0], [4, 0], [-4, 4], [4, 4]].every(([dx, dy]) => walkable(Math.floor((fx + dx) / U), Math.floor((fy + dy) / U)));
  function bfs(from, to) {
    const key = (x, y) => y * V.cols + x, prev = new Map([[key(...from), null]]), q = [from];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i]; if (x === to[0] && y === to[1]) break;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (walkable(nx, ny) && !prev.has(k)) { prev.set(k, [x, y]); q.push([nx, ny]); } }
    }
    if (!prev.has(key(...to))) return null;
    const path = []; for (let c = to; c; c = prev.get(key(...c))) path.unshift(c);
    return path.slice(1);
  }

  const start = o.start || V.start;
  const P = { fx: start[0] * U + 8, fy: start[1] * U + 12, dir: 'down', path: [], then: null, moving: false, step: 0, near: null };
  const tileOf = () => [Math.floor(P.fx / U), Math.floor(P.fy / U)];
  /* 邏輯座標 → 底圖像素。腳底在 fy+3（舊村莊小人也是畫到這裡） */
  const bx = fx => Math.round(fx * S + MX), by = fy => Math.round((fy + 3) * S + MY);

  /* ── 固定圖塊清單：位置只跟地圖座標有關，圖到了才貼得上去 ── */
  const art = {}, glow = {}, toned = {}, items = [];
  const addItem = (key, base, at, more) => { const it = { key, base, at, ...more }; items.push(it); return it; };
  const tree = (key, tx, ty, fade) => addItem(key, tileY(ty + 1) - 2, img => [tileX(tx + .5) - img.width / 2, tileY(ty + 1) - img.height + 3], { fade });
  trees.forEach(([tx, ty], i) => tree(ty >= V.rows - 2 ? 'low' + (i + tx) % 3 : 'tree' + (i * 5 + tx) % 6, tx, ty, true));
  /* 地圖外圈：左右是樹林、上下是矮樹，只是背景，不影響碰撞；位置加亂數才不會排成直線 */
  const R = rng(21);
  for (let i = 0; i < 110; i++) { const ty = (i >> 1) * .42 + R() * 1.1 - .5, d = R() * 2.9, tx = i % 2 ? -.9 - d : V.cols - .1 + d; tree('tree' + (R() * 6 | 0), tx, ty); }
  for (let i = 0; i < 150; i++) { const top = i % 2, tx = R() * V.cols - .5; tree('low' + (R() * 3 | 0), tx, top ? -1.9 - R() * 3 : V.rows + .5 + R() * 3.6); }
  /* 外圈布置：左右上下的木樁柵欄、傳送門兩側戰旗、角落的骨柱與武器架（全在地圖外，不擋路） */
  const deco = (k, tx, ty) => addItem('deco:' + k, tileY(ty), img => [tileX(tx) - img.width / 2, tileY(ty) - img.height + 3]);
  for (let tx = 0; tx < V.cols; tx++) { deco('fence', tx + .5, -.25); if (tx < 14 || tx > 17) deco('fence', tx + .5, V.rows + .62); }
  for (let ty = .5; ty <= V.rows + .6; ty += .42) { deco('stake', -.22, ty); deco('stake', V.cols + .22, ty); }
  for (const [k, tx, ty] of [['warflag', 13.7, 22.8], ['warflag', 18.3, 22.8], ['totem', -.6, 7.6], ['totem', 32.6, 7.6], ['totem', -.6, 22.4], ['totem', 32.6, 22.4], ['arms', 11, -.05], ['arms', 21.5, -.05], ['drying', 4, -.05], ['drying', 28, -.05], ['warflag', 14.6, -.1], ['warflag', 17.4, -.1]]) deco(k, tx, ty + .05);
  for (const d of V.decor) {
    if (d.k === 'flowers') continue;
    const cx = tileX(d.x + .5), base = tileY(d.y + 1) - 4;
    addItem('prop:' + d.k, base, img => [cx - (d.k === 'lamp' ? img.width : img.width - 5) / 2, base - img.height + (d.k === 'lamp' ? 0 : 3)]);
  }
  addItem('fountain', tileY(V.plaza.y) + 28, img => [tileX(V.plaza.x) - (img.width - 5) / 2, tileY(V.plaza.y) - 70]);
  addItem('gate', tileY(22) - 6, img => [tileX(16) - (img.width - 5) / 2, tileY(22) - img.height + 4], { gate: true });
  const houses = {};
  for (const b of V.buildings) {
    const k = kOf(b.id), w = Math.ceil((SIZE[b.id][0] + 2) * k), h = Math.ceil((SIZE[b.id][1] + 2) * k), cx = tileX(b.x + 1.5), base = tileY(b.y + 3);
    houses[b.id] = addItem(`b:${b.id}:${state[b.id] || 'open'}`, base - 2, () => [Math.round(cx - (w - 2 * k) / 2), Math.round(base - h + k)], { bld: b, fade: true, cx, top: Math.round(base - h + k), w, h, k });
  }
  items.sort((a, b) => a.base - b.base);
  /* 換狀態時新圖還沒到，先沿用上一張 */
  const imgOf = it => art[it.key] || art[it.shown];
  /* 白天把亮窗蓋成暗玻璃；傳送門和爐火白天也是亮的 */
  const lit = key => toned[key] || (toned[key] = tone(art[key], mode === 'day' && (key === 'gate' || key.startsWith('b:forge')) ? null : glow[key], mode));
  const rectOf = it => { const img = imgOf(it); if (!img) return null; const [x, y] = it.at(img); return [Math.round(x), Math.round(y), img.width, img.height]; };

  function halos() {
    const list = [], add = (x, y, rx, ry, c, a) => list.push({ x, y, rx, ry, c, a });
    for (const d of V.decor) if (d.k === 'lamp') { const cx = tileX(d.x + .5), base = tileY(d.y + 1) - 4; add(cx, base - 76, 76, 70, '#ffb050', .4); add(cx, base, 100, 36, '#ff9840', .3); }
    add(tileX(V.plaza.x), tileY(V.plaza.y) - 34, 70, 52, '#90c0e8', .16);
    add(tileX(16), tileY(22) - 56, 100, 90, '#8848f0', .35);
    for (const b of V.buildings) {
      const st = state[b.id] || 'open', it = houses[b.id], base = it.top + it.h - it.k;
      if (st === 'wip') continue;
      for (const h of haloOf(b.id)) add(it.cx + h.dx, base + h.dy, h.rx * 1.5, h.ry * 1.5, h.c, st === 'open' ? .34 : .16);
      if (st === 'open') add(it.cx, base - 4, 96, 26, '#ffa048', .2);
    }
    return list;
  }

  /* ── 底圖：分塊拼。哪一塊有新東西就只重拼那一塊 ── */
  const base = sheet(0, 0, BASE_W, BASE_H, 0), bg = base.getContext('2d', { alpha: false });
  const dirty = new Set(chunkKeys()), rectC = k => { const [, x, y] = k.split(':').map(Number); return [x, y, Math.min(CW, BASE_W - x), Math.min(CH, BASE_H - y)]; };
  let lights = halos(), version = 0;
  const mark = r => { if (r) for (const k of chunkKeys()) if (hit(rectC(k), r)) dirty.add(k); };
  const spots = {};
  const spot = c => spots[c] || (spots[c] = (() => { const k = canvas(64, 64), x = k.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c); gr.addColorStop(.35, c + '88'); gr.addColorStop(1, c + '00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return k; })());
  function compose(key) {
    const r = rectC(key), [x, y, w, h] = r;
    bg.save(); bg.beginPath(); bg.rect(x, y, w, h); bg.clip(); bg.imageSmoothingEnabled = false;
    if (art[key]) bg.drawImage(art[key], x, y);
    else { bg.fillStyle = '#26382a'; bg.fillRect(x, y, w, h); bg.drawImage(old, MX, MY, V.cols * T, V.rows * T); bg.fillStyle = 'rgba(40,28,30,.45)'; bg.fillRect(x, y, w, h); }
    wash(bg, mode, x, y, w, h);
    for (const it of items) {
      const q = rectOf(it);
      if (q) { if (hit(q, r)) bg.drawImage(lit(art[it.key] ? it.key : it.shown), q[0], q[1]); continue; }
    }
    const k = LIGHT[mode].halo;
    bg.globalCompositeOperation = 'lighter';
    for (const l of k ? lights : []) if (hit([l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2], r)) { bg.globalAlpha = Math.min(1, l.a * k); bg.drawImage(spot(l.c), l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2); }
    bg.restore();
    if (o.showBlocked) { bg.fillStyle = 'rgba(255,40,40,.35)'; for (const s of blocked) { const [tx, ty] = s.split(',').map(Number); if (hit([tileX(tx), tileY(ty), T, T], r)) bg.fillRect(tileX(tx) + 2, tileY(ty) + 2, T - 4, T - 4); } }
  }
  /* 一個畫面最多花 6ms 拼圖，剩下的下一格再做；離鏡頭中心近的先拼 */
  let flushAt = 0;
  function flushBase() {
    /* 進村時圖一件一件到，同一塊會被弄髒很多次：攢一下再拼，省掉重複的工 */
    const loading = !stats.fullMs;
    if (!dirty.size || (loading && performance.now() - flushAt < 120)) return;
    const mx = (cam ? cam[0] : 0) + vw / 2, my = (cam ? cam[1] : 0) + vh / 2, d = k => { const r = rectC(k); return Math.abs(r[0] + r[2] / 2 - mx) + Math.abs(r[1] + r[3] / 2 - my); };
    const end = performance.now() + (loading && !P.moving ? 24 : 6);
    for (const k of [...dirty].sort((a, b) => d(a) - d(b))) { dirty.delete(k); compose(k); if (performance.now() > end) break; }
    flushAt = performance.now(); version++;
  }

  /* ── 會動的小畫布 ── */
  const water = [[tileX(V.creek.x0) - 4, tileY(V.creek.y0), T * 2 + 8, (V.creek.y1 - V.creek.y0 + 1) * T], [tileX(V.pond.x0), tileY(V.pond.y0), (V.pond.x1 - V.pond.x0 + 1) * T, (V.pond.y1 - V.pond.y0 + 1) * T]].map(r => ({ r, g: sheet(...r, 1).getContext('2d') }));
  const ftn = [tileX(V.plaza.x) - 40, tileY(V.plaza.y) - 82, 80, 80], ftnG = sheet(...ftn, 2).getContext('2d');
  const fg = houses.forge, chim = [Math.round(fg.cx + (SIZE.forge[0] / 2 - 15.5) * fg.k) - 40, fg.top + 2 * fg.k - 70, 80, 96], smokeG = sheet(...chim, 2).getContext('2d');
  let flames = [];
  function makeFlames() {
    flames.forEach(f => f.remove()); flames = [];
    const k = LIGHT[mode].flame; if (!k) return;
    const add = (x, y, r, c, a) => { const f = sheet(x - r, y - r, r * 2, r * 2); f.className = 'vw-flame'; f.style.animationDelay = -(x % 11) / 10 + 's'; const g = f.getContext('2d'); g.globalAlpha = Math.min(1, a * k); g.drawImage(spot(c), 0, 0, r * 2, r * 2); flames.push(f); };
    for (const d of V.decor) if (d.k === 'lamp') add(tileX(d.x + .5), tileY(d.y + 1) - 80, 30, '#ffc060', .38);
    add(tileX(16), tileY(22) - 56, 50, '#9050ff', .24);
    if ((state.forge || 'open') === 'open') add(fg.cx - 14 * fg.k, fg.top + fg.h - 14 * fg.k, 34, '#ff6820', .4);
  }
  for (let i = 0; i < 16; i++) { const d = el('i', 'vw-fly', layerA); place(d, tileX(1 + (i * 7.31) % 30), tileY(2 + (i * 4.7) % 19)); d.style.animationDelay = -(i * .47 % 3.6) + 's'; }
  const dot = (g, x, y, w, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, w > 3 ? w : 2); };
  function animate(t) {
    const q = still.matches ? 0 : t;
    water.forEach(({ r, g }, n) => {
      g.clearRect(0, 0, r[2], r[3]);
      for (let i = 0; i < (n ? 8 : 26); i++) {
        const k = (i * .618) % 1, p = (q * .35 + i * .137) % 1, tx = n ? .2 + k * 3.4 : .3 + k * 1.3;
        const ty = n ? 1 + ((i * .37) % 1) * 2 : (((i * .281) % 1) * (r[3] / T) + q * .6) % (r[3] / T), abs = ty + V.creek.y0;
        if (!n && abs > V.creek.bridge.y0 - .2 && abs < V.creek.bridge.y1 + 1.1) continue;
        dot(g, tx * T, ty * T, 4 + (i % 3) * 2, `rgba(190,222,236,${(mode === 'night' ? .3 : .5) * Math.sin(Math.PI * (still.matches ? .5 : p))})`);
      }
    });
    ftnG.clearRect(0, 0, 80, 80); smokeG.clearRect(0, 0, 80, 96);
    if (still.matches) return;
    for (let i = 0; i < 10; i++) { const k = (t * .9 + i / 10) % 1, a = i * 2.4; dot(ftnG, 40 + Math.cos(a) * k * 30, 26 - Math.sin(k * Math.PI) * 16 + k * 40, 2, `rgba(220,240,250,${.85 * (1 - k)})`); }
    const st = state.forge || 'open';
    if (st === 'wip') return;
    for (let i = 0; i < 5; i++) { const k = (t * .45 + i / 5) % 1; dot(smokeG, 40 + Math.sin(k * 6 + i) * 9, 70 - k * 60, 6 + Math.round(k * 9), `rgba(170,160,176,${.55 * (1 - k)})`); }
    if (flags.forge && st === 'open') for (let i = 0; i < 6; i++) { const k = (t * 1.1 + i / 6) % 1; dot(smokeG, 40 + Math.sin(i * 3.7) * 16 * k, 70 - k * 44 + k * k * 18, 3, i % 2 ? '#ffd060' : '#ff8a30'); }
  }

  /* ── 角色：一人一張小畫布。站在房子、樹後面時，把被擋住的部分擦掉（主角只擦一半，才找得到自己） ── */
  const npcs = V.npcs.map(n => ({ ...n, fx: n.x * U + 8, fy: n.y * U + 12, dir: 'down', goal: null, wait: 1 + Math.random() * 2, line: 0, until: 0, moving: false }));
  const actor = () => { const c = sheet(0, 0, 80, 96); return { c, g: c.getContext('2d'), key: '' }; };
  const heroA = actor(); npcs.forEach(n => (n.a = actor()));
  let shadow = null;
  const feetShadow = () => shadow || (shadow = (() => { const k = canvas(36, 12), x = k.getContext('2d'); x.fillStyle = 'rgba(12,8,24,.5)'; for (let y = 0; y < 12; y++) { const w = Math.round(18 * Math.sqrt(1 - ((y - 5.5) / 6) ** 2)); x.fillRect(18 - w, y, w * 2, 1); } return k; })());
  /* 角色的圖都從這裡拿：腳在動就用走路 4 格，站著用站姿 */
  const charKey = (who, dir, moving, step) => ({ key: `${who}:${dir}:${moving ? step % 4 : 's'}` });
  /* 圖還沒算好就先用同一人的站姿，再不行用剪影：進村那一刻人一定要在，轉向也不能消失 */
  const ready = key => { const [who] = key.split(/:(?=(?:down|up|left|right):)/), dir = key.split(':').at(-2); return [key, `${who}:${dir}:s`, `${who}:down:s`].find(k => art[k]); };
  let ghost = null;
  const silhouette = () => ghost || (ghost = (() => { const k = canvas(48, 66), x = k.getContext('2d'); x.fillStyle = '#1c1620'; x.fillRect(13, 6, 22, 24); x.fillRect(11, 30, 26, 22); x.fillRect(14, 52, 8, 11); x.fillRect(26, 52, 8, 11); x.fillStyle = '#d8c090'; x.fillRect(15, 8, 18, 20); x.fillStyle = '#4a6a8a'; x.fillRect(13, 32, 22, 18); return k; })());
  function drawActor(a, x, y, f, hero) {
    const have = ready(f.key), sig = `${x},${y},${f.key},${version},${have}`;
    if (sig === a.key) return false;
    a.key = sig;
    const ox = x - 40, oy = y - 76, g = a.g;
    a.c.style.transform = `translate(${ox}px,${oy}px)`; a.c.style.zIndex = 10 + y;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, 80, 96);
    g.drawImage(feetShadow(), 22, 68);
    g.drawImage(have ? lit(have) : silhouette(), 40 - CELL.ox, 76 - CELL.oy);
    if (hero && have && !stats.heroMs) stats.heroMs = Math.round(performance.now() - t0);
    let behind = false;
    g.globalCompositeOperation = 'destination-out';
    for (const it of items) {
      if (it.base <= y) continue;
      const q = rectOf(it); if (!q || !hit(q, [ox + 24, oy + 16, 32, 60])) continue;
      if (hero && it.fade) { g.globalAlpha = .6; behind = it; } else g.globalAlpha = 1;
      g.drawImage(lit(art[it.key] ? it.key : it.shown), q[0] - ox, q[1] - oy);
    }
    return behind;
  }

  /* ── 名牌與提示（DOM，跟著鏡頭整組平移，中文字才清楚） ── */
  let tags = [], zoom = 1;
  const icon = (parent, name) => { const c = toCanvas(iconImage(name)); parent.append(c); return c; };
  const say = el('div', 'vw-say', layerW), ask = el('button', 'vw-ask', layerW); ask.type = 'button';
  const css = (e, x, y, up = 0) => { e.style.left = x * zoom + 'px'; e.style.top = y * zoom - up + 'px'; };
  const bld = {};
  function labels() {
    tags.forEach(t => t.e.remove()); tags = [];
    const tag = (text, x, y, cls, iconName) => { const e = el('div', 'vw-tag' + (cls ? ' ' + cls : ''), layerW); if (iconName) icon(e, iconName); el('span', '', e, text); tags.push({ e, x, y, up: 0 }); return e; };
    /* 驚嘆號與信件數疊在名牌正上方，往上推「名牌高度＋3」，才不會壓到招牌 */
    const bang = (tg, x, y, text, iconName) => { tg.bang = true; const e = el('div', 'vw-bang', layerW); if (iconName) icon(e, iconName).style.cssText = 'width:20px;height:20px;vertical-align:-4px'; e.append(text); tags.push({ e, x, y, up: tg.offsetHeight + 3 }); };
    for (const b of V.buildings) {
      const it = houses[b.id], st = state[b.id] || 'open', x = it.cx, y = it.top + 2;
      const t = (bld[b.id] = tag(b.name + (st === 'locked' ? `・Lv ${b.lv || 2}` : st === 'wip' ? '・施工中' : ''), x, y, st === 'wip' ? 'wip' : '', st === 'locked' ? 'lock' : null));
      if (st === 'open' && flags.fresh.includes(b.id)) el('span', 'vw-new', t, 'NEW');
      if (st === 'open' && ((b.id === 'notice' && flags.notice) || (b.id === 'forge' && flags.forge))) bang(t, x, y, '！');
    }
    const mb = V.decor.find(d => d.k === 'mailbox'), mx = tileX(mb.x + .5), my = tileY(mb.y + 1) - 58, m = tag('郵筒', mx, my);
    if (flags.mail > 0) bang(m, mx, my, ' ' + flags.mail, 'mail');
    tag('傳送門・回舊世界', tileX(16), tileY(22) - 128);
    placeTags();
  }
  const placeTags = () => tags.forEach(t => css(t.e, t.x, t.y, t.up));

  /* ── 任務指引：地上的箭頭走到門口、屋頂上一個倒三角 ── */
  let arrows = [], arrow = null, guideAt = '';
  const arrowImg = () => { const c = canvas(20, 20), g = c.getContext('2d'); g.fillStyle = '#f0c04a'; g.strokeStyle = '#2a1a08'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, 2); g.lineTo(17, 10); g.lineTo(5, 18); g.lineTo(8, 10); g.closePath(); g.fill(); g.stroke(); return c; };
  function drawGuide() {
    const b = V.buildings.find(x => x.id === guide), tile = tileOf(), sig = b ? guide + tile : '';
    if (sig === guideAt) return;
    guideAt = sig;
    arrows.forEach(a => a.remove()); arrows = []; arrow?.remove(); arrow = null;
    if (!b) return;
    const path = bfs(tile, doorTile(b)) || [], img = arrowImg();
    let prev = tile;
    path.forEach((c, i) => {
      const ang = Math.atan2(c[1] - prev[1], c[0] - prev[0]); prev = c;
      if (i >= path.length - 1) return;
      const a = sheet(tileX(c[0]) + 14, tileY(c[1]) + 14, 20, 20, 3); a.className = 'vw-arrow'; a.getContext('2d').drawImage(img, 0, 0); a.style.transform = `rotate(${ang}rad)`; a.style.animationDelay = i * .12 - 2 + 's'; arrows.push(a);
    });
    arrow = el('div', 'vw-mark', layerW);
    css(arrow, houses[b.id].cx, houses[b.id].top + 2, bld[b.id].offsetHeight + (bld[b.id].bang ? 34 : 2));
  }

  /* ── 小地圖：點建築＝傳送到門口（規則同 screens/village.js） ── */
  const ms = innerWidth < 640 ? 3 : 5, mini = el('div', 'vw-mini', host), mc = canvas(V.cols * ms, V.rows * ms), mg = mc.getContext('2d'), mbase = canvas(mc.width, mc.height);
  mini.append(mc); mc.setAttribute('aria-label', '小地圖：點建築，會傳送到它的門口');
  function paintMini() {
    const g = mbase.getContext('2d'), F = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    F(0, 0, mc.width, mc.height, '#4c5c38');
    V.zones.forEach(z => F(z.x0 * ms, z.y0 * ms, (z.x1 - z.x0 + 1) * ms, (z.y1 - z.y0 + 1) * ms, '#8a7458'));
    V.roads.forEach(p => p.slice(1).forEach(([x1, y1], i) => { const [x0, y0] = p[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * ms); for (let k = 0; k <= n; k++) F((x0 + (x1 - x0) * k / n + .5) * ms - 1, (y0 + (y1 - y0) * k / n + .5) * ms - 1, 2, 2, '#c0a478'); }));
    const { pond: pd, creek: ck, cliff: cl, gateBlock: gt } = V;
    F(pd.x0 * ms, pd.y0 * ms, (pd.x1 - pd.x0 + 1) * ms, (pd.y1 - pd.y0 + 1) * ms, '#3c7c9c');
    F(ck.x0 * ms, ck.y0 * ms, (ck.x1 - ck.x0 + 1) * ms, (ck.y1 - ck.y0 + 1) * ms, '#3c7c9c'); F(ck.x0 * ms - 1, ck.bridge.y0 * ms, (ck.x1 - ck.x0 + 1) * ms + 2, (ck.bridge.y1 - ck.bridge.y0 + 1) * ms, '#8a6038');
    F(0, cl.y * ms, mc.width, ms, '#5a5458'); F(cl.stairs.x0 * ms, cl.y * ms, (cl.stairs.x1 - cl.stairs.x0 + 1) * ms, ms, '#c4bcab');
    F(gt.x0 * ms, gt.y0 * ms, (gt.x1 - gt.x0 + 1) * ms, (gt.y1 - gt.y0 + 1) * ms, '#7b4dff');
    for (const b of V.buildings) {
      const st = state[b.id] || 'open';
      F(b.x * ms, b.y * ms, 3 * ms, 3 * ms, '#0a0714'); F(b.x * ms + 1, b.y * ms + 1, 3 * ms - 2, 3 * ms - 2, st === 'wip' ? '#6a6f7a' : '#e0ac50');
      if (st === 'locked') { F(b.x * ms + 2 * ms, b.y * ms, ms, ms, '#0a0714'); F(b.x * ms + 2 * ms + 1, b.y * ms + 1, ms - 2, ms - 2, '#f0eee8'); }
    }
  }
  let miniSig = '';
  function drawMini() {
    const x = Math.floor(P.fx / U * ms), y = Math.floor(P.fy / U * ms), sig = `${x},${y}`;
    if (sig === miniSig) return;
    miniSig = sig;
    mg.drawImage(mbase, 0, 0); mg.fillStyle = '#0a0714'; mg.fillRect(x - 2, y - 2, 5, 5); mg.fillStyle = '#ffe08a'; mg.fillRect(x - 1, y - 1, 3, 3);
  }
  const miniAt = e => {
    const r = mc.getBoundingClientRect(), tx = (e.clientX - r.left) / ms, ty = (e.clientY - r.top) / ms, d = b => Math.hypot(tx - b.x - 1.5, ty - b.y - 1.5);
    return V.buildings.filter(b => tx >= b.x - 1 && tx <= b.x + 4 && ty >= b.y - 1 && ty <= b.y + 4).sort((a, b) => d(a) - d(b))[0];
  };
  function teleport(tile) { P.fx = tile[0] * U + 8; P.fy = tile[1] * U + 12; P.path = []; P.then = null; cam = null; say.style.display = 'none'; }
  mini.onclick = e => { e.stopPropagation(); const b = miniAt(e); if (b) { teleport(doorTile(b)); o.onTp?.(b.id); } };

  /* ── 鏡頭 ── */
  let vw = 0, vh = 0, cam = null, camText = '';
  function size() {
    const cw = host.clientWidth, ch = host.clientHeight; if (!cw || !ch) return;
    /* 手機：2 倍螢幕用 0.5、3 倍螢幕用 2/3，一個美術像素才會是整數個裝置像素 */
    zoom = cw < 700 && devicePixelRatio >= 2 ? (devicePixelRatio >= 3 ? 2 / 3 : .5) : 1;
    vw = cw / zoom; vh = ch / zoom; cam = null; camText = '';
    if (bld.notice) { placeTags(); guideAt = null; }
  }
  const ro = new ResizeObserver(size); ro.observe(host); size();
  function camera() {
    const hx = bx(P.fx), hy = by(P.fy);
    /* 畫面放得下整張地圖時照底圖置中；放不下時左右上下都只比地圖多看一格，跟舊村莊看到的範圍一樣 */
    const lim = (v, view, all, edge) => (view >= all ? (all - view) / 2 : view <= all - 2 * edge + 2 * T ? clamp(v, edge - T, all - edge + T - view) : clamp(v, 0, all - view));
    const goal = [lim(hx - vw / 2, vw, BASE_W, MX), lim(hy - 40 - vh / 2, vh, BASE_H, MY)];
    if (!cam || still.matches) cam = goal; else cam = cam.map((v, i) => (Math.abs(goal[i] - v) < .6 ? goal[i] : v + (goal[i] - v) * .18));
    const text = `translate3d(${-Math.round(cam[0]) * zoom}px,${-Math.round(cam[1]) * zoom}px,0)`;
    if (text !== camText) { camText = text; layerA.style.transform = `${text} scale(${zoom})`; layerW.style.transform = text; }
  }

  /* ── 走路、村民、互動 ── */
  const keys = new Set(), stats = { frames: [], mode: '', readyMs: 0, viewMs: 0, heroMs: 0, fullMs: 0, cached: 0, errors: [] };
  let alive = true, raf = 0, clock = 0, fxAt = -1, last = performance.now();
  function update(dt, now) {
    let ix = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    let iy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    P.moving = false;
    const face = (dx, dy) => { P.dir = Math.abs(dx) >= Math.abs(dy) && dx ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; };
    if (ix || iy) {
      P.path = []; P.then = null;
      const len = Math.hypot(ix, iy), sx = ix / len * SPEED * dt, sy = iy / len * SPEED * dt;
      face(ix, iy);
      if (sx && footFree(P.fx + sx, P.fy)) { P.fx += sx; P.moving = true; }
      if (sy && footFree(P.fx, P.fy + sy)) { P.fy += sy; P.moving = true; }
    } else if (P.path.length) {
      const [tx, ty] = P.path[0], dx = tx * U + 8 - P.fx, dy = ty * U + 12 - P.fy, d = Math.hypot(dx, dy), s = SPEED * dt;
      face(dx, dy); P.moving = true;
      if (d <= s) { P.fx += dx; P.fy += dy; P.path.shift(); if (!P.path.length && P.then) { const f = P.then; P.then = null; f(); } }
      else { P.fx += dx / d * s; P.fy += dy / d * s; }
    }
    P.step = Math.floor(clock / .14) % 4;
    for (const n of npcs) {
      n.moving = false;
      if (clock < n.until || still.matches) continue;
      n.wait -= dt;
      if (!n.goal && n.wait <= 0) {
        const gx = n.x * U + 8 + (Math.random() - .5) * 4 * U, gy = n.y * U + 12 + (Math.random() - .5) * 3 * U;
        n.goal = footFree(gx, gy) ? [gx, gy] : null; n.wait = 1 + Math.random() * 3;
      }
      if (!n.goal) continue;
      const dx = n.goal[0] - n.fx, dy = n.goal[1] - n.fy, d = Math.hypot(dx, dy), s = 1.4 * U * dt;
      if (d <= s || !footFree(n.fx + dx / d * s, n.fy + dy / d * s)) n.goal = null;
      else { n.fx += dx / d * s; n.fy += dy / d * s; n.moving = true; n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; }
    }
  }

  const mb = V.decor.find(d => d.k === 'mailbox');
  const PLACES = [
    ...V.buildings.map(b => { const t = doorTile(b); return { x: t[0] * U + 8, y: t[1] * U + 8, id: b.id, ref: b, tile: t, label: `看看「${b.name}」`, name: b.name }; }),
    { x: V.gate.approach[0] * U + 8, y: V.gate.approach[1] * U + 14, id: 'gate', tile: V.gate.approach, label: '回舊世界', name: '傳送門' },
    { x: mb.x * U + 8, y: (mb.y + 1) * U + 8, id: 'mail', tile: [mb.x, mb.y + 1], label: '打開信箱', name: '郵筒' }
  ];
  const people = () => npcs.map(n => ({ x: n.fx, y: n.fy, id: n.id, npc: n, tile: [Math.floor(n.fx / U), Math.floor(n.fy / U)], label: `跟${n.name}說話`, name: n.name }));
  const labelOf = p => { const st = p.ref && (state[p.id] || 'open'); return !st ? p.label : st === 'open' ? `進入「${p.name}」` : st === 'locked' ? `「${p.name}」要 Lv ${p.ref.lv || 2}` : `「${p.name}」還在蓋`; };
  function enter(p) {
    if (p.npc) return talk(p.npc);
    o.onEnter?.({ id: p.id, name: p.name, state: p.ref ? state[p.id] || 'open' : 'open', lv: p.ref && p.ref.lv });
  }
  let sayHalf = 0;
  function talk(n) {
    const lv = n.openFor && state[n.openFor] === 'locked';
    const lines = lv ? ['等你升級，我就幫你打第一件裝備！', '東邊過了小橋就是市集。'] : n.sayOpen && (state[n.openFor] || 'open') === 'open' ? n.sayOpen : n.say;
    say.textContent = ''; el('b', '', say, n.name); el('br', '', say); say.append(lines[n.line++ % lines.length]);
    say.style.display = 'block'; n.until = clock + 3.6; n.goal = null; n.dir = 'down'; say.npc = n; sayHalf = say.offsetWidth / 2;
  }
  /* 對話框靠近畫面邊緣時往內推，不讓字被切掉 */
  function sayPlace() {
    const n = say.npc; if (!n || say.style.display === 'none') return;
    if (clock > n.until) { say.style.display = 'none'; return; }
    const half = sayHalf / zoom + 6;
    css(say, clamp(bx(n.fx), (cam ? cam[0] : 0) + half, (cam ? cam[0] : 0) + vw - half), by(n.fy) - 66);
  }

  function walkTo(tile, then) {
    const path = bfs(tileOf(), tile); if (!path) return false;
    P.path = path; P.then = then || null;
    if (!path.length && then) { P.then = null; then(); }
    return true;
  }

  let askText = '', askPos = '';
  function prompt() {
    let best = null;
    for (const p of [...PLACES, ...people()]) { const d = Math.hypot(P.fx - p.x, P.fy - p.y); if (d <= REACH && (!best || d < best.d)) best = { d, p }; }
    P.near = best && best.p;
    if (!P.near) { if (askText) { ask.style.display = 'none'; askText = ''; } return; }
    const text = `Enter：${labelOf(P.near)}`;
    if (askText !== text) { ask.textContent = askText = text; ask.style.display = 'block'; askPos = ''; }
    const x = clamp(bx(P.fx), (cam ? cam[0] : 0) + 110 / zoom, (cam ? cam[0] : 0) + vw - 110 / zoom), y = by(P.fy) + 10, pos = `${Math.round(x)},${y}`;
    if (pos !== askPos) { askPos = pos; css(ask, x, y); }
  }

  let hidden = null;
  function actors() {
    const behind = drawActor(heroA, bx(P.fx), by(P.fy), charKey('hero', P.dir, P.moving, P.step), true);
    /* drawActor 沒重畫時回傳 false，只有重畫時才更新名牌的淡出 */
    if (behind !== false || heroA.key !== hidden) {
      const tg = behind && behind.bld && bld[behind.bld.id];
      for (const b of V.buildings) if (bld[b.id]) bld[b.id].classList.toggle('dim', bld[b.id] === tg);
    }
    hidden = heroA.key;
    for (const n of npcs) drawActor(n.a, bx(n.fx), by(n.fy), charKey('npc:' + n.id, n.dir, n.moving, Math.floor(clock * 6)));
  }

  /* 鏡頭裡看得到的東西都是正式的圖了 */
  function viewDone() {
    const v = [cam[0], cam[1], vw, vh];
    for (const k of dirty) if (hit(rectC(k), v)) return false;
    for (const k of pending) if (k.startsWith('g:') ? hit(rectC(k), v) : items.some(it => it.key === k && hit([...it.at({ width: 1, height: 1 }), 1, 1], v))) return false;
    return true;
  }
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    const a = performance.now();
    update(dt, now); camera(); flushBase(); actors(); prompt(); sayPlace(); drawGuide(); drawMini();
    /* 水、煙、噴泉一秒 9 次就夠，省下的時間留給走路 */
    if (clock - fxAt > .11) { fxAt = clock; animate(clock); }
    if (stats.frames.length < 3000) stats.frames.push({ js: performance.now() - a, gap: dt * 1000, moving: P.moving });
    if (!stats.viewMs && viewDone()) stats.viewMs = Math.round(performance.now() - t0);
    if (!stats.fullMs && allArrived && !dirty.size) { stats.fullMs = Math.round(performance.now() - t0); wait.remove(); fullDone(); }
    raf = requestAnimationFrame(frame);
  }

  /* ── 要算的圖：人物先、再來是出生點附近的地面與東西 ── */
  let allArrived = false, fullDone, pending = new Set();
  const full = new Promise(r => (fullDone = r));
  const near = (x, y) => Math.hypot(x - bx(P.fx), y - by(P.fy));
  const buildingKeys = () => V.buildings.map(b => `b:${b.id}:${state[b.id] || 'open'}`);
  const chars = charKeys(), first = k => k.startsWith('hero:') || k.endsWith(':down:s');
  /* 主角先、村民正面站姿次之、接著眼前的地面和東西；村民走路的格子最後 */
  const wanted = ['hero:down:s', ...chars.filter(k => first(k) && k !== 'hero:down:s'), ...[...chunkKeys().map(k => { const r = rectC(k); return [k, near(r[0] + r[2] / 2, r[1] + r[3] / 2)]; }), ...spriteKeys().map(k => [k, 300]), ...buildingKeys().map(k => [k, near(houses[k.split(':')[1]].cx, houses[k.split(':')[1]].top)])].sort((a, b) => a[1] - b[1]).map(a => a[0]), ...chars.filter(k => !first(k))];
  wanted.forEach(k => pending.add(k));
  const chunkSet = new Set(chunkKeys());
  function arrive({ key, img, error, cached }) {
    if (cached !== undefined) stats.cached = cached;
    if (error) { stats.errors.push(error); console.error(error); }
    if (!key) return;
    pending.delete(key); allArrived = !pending.size;
    art[key] = toCanvas(img); glow[key] = img.glow; delete toned[key];
    if (chunkSet.has(key)) dirty.add(key);
    else for (const it of items) if (it.key === key) { it.shown = key; mark(rectOf(it)); }
  }
  let want, worker = null;
  const onMain = () => { stats.mode = 'main'; const run = runner({ trees, heroLook: o.heroLook || {} }, m => alive && arrive(m)); want = keys => run(keys); want([...pending]); };
  if (o.noWorker || !window.Worker) onMain();
  else {
    stats.mode = 'worker';
    let got = false;
    worker = new Worker(new URL('./village-walk-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { got = true; arrive(data); };
    /* 瀏覽器不支援模組 Worker：改在主畫面一小步一小步算 */
    worker.onerror = e => { e.preventDefault(); if (!got) { worker.terminate(); worker = null; onMain(); } };
    worker.postMessage({ input: { trees, heroLook: o.heroLook || {} }, want: wanted });
    want = keys => worker.postMessage({ want: keys });
  }

  const MOVE = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'];
  const key = down => e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '')) return;
    const k = e.key.toLowerCase();
    if (MOVE.includes(k)) { if (down) keys.add(k); else keys.delete(k); if (k.startsWith('arrow')) e.preventDefault(); }
    if (down && e.key === 'Enter' && P.near && e.target?.tagName !== 'BUTTON') { e.preventDefault(); enter(P.near); }
  };
  const kd = key(true), ku = key(false), blur = () => keys.clear();
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
  ask.onclick = e => { e.stopPropagation(); ask.blur(); P.near && enter(P.near); };
  host.onclick = e => {
    const r = host.getBoundingClientRect(), x = (e.clientX - r.left) / zoom + Math.round(cam[0]), y = (e.clientY - r.top) / zoom + Math.round(cam[1]);
    const npc = npcs.find(n => Math.abs(bx(n.fx) - x) < 26 && y > by(n.fy) - 60 && y < by(n.fy) + 6);
    if (npc) return talk(npc);
    const hitIt = [...items].reverse().find(it => { if (!it.bld && !it.gate) return false; const q = rectOf(it); return q && hit(q, [x, y, 1, 1]); });
    const mail = Math.abs(x - tileX(mb.x + .5)) < 26 && y > tileY(mb.y + 1) - 60 && y < tileY(mb.y + 1);
    const p = mail ? PLACES.find(q => q.id === 'mail') : hitIt && PLACES.find(q => q.id === (hitIt.bld ? hitIt.bld.id : 'gate'));
    if (p) return walkTo(p.tile, () => enter(p));
    const tx = Math.floor((x - MX) / T), ty = Math.floor((y - MY) / T);
    if (walkable(tx, ty)) walkTo([tx, ty]);
  };

  const relight = () => { for (const k in toned) delete toned[k]; lights = halos(); chunkKeys().forEach(k => dirty.add(k)); version++; makeFlames(); host.style.background = LIGHT[mode].sky; };
  camera(); paintMini(); labels();
  /* 先把舊地面整張鋪上：分塊拼還沒輪到的地方才不會是黑的 */
  bg.imageSmoothingEnabled = false; bg.fillStyle = '#26382a'; bg.fillRect(0, 0, BASE_W, BASE_H); bg.drawImage(old, MX, MY, V.cols * T, V.rows * T); wash(bg, mode, 0, 0, BASE_W, BASE_H);
  relight(); flushBase(); raf = requestAnimationFrame(frame);
  stats.readyMs = Math.round(performance.now() - t0);
  wait.textContent = '村子整理中…';

  return {
    full, stats, blocked,
    pos: () => tileOf(),
    walkTo,
    reachable: tile => !!bfs(V.start, tile),
    teleport,
    face(d) { P.dir = d; },
    places: () => [...PLACES, ...people()].map(p => ({ id: p.id, tile: p.tile })),
    state: id => state[id] || 'open',
    setState(id, st) {
      state[id] = st;
      const it = houses[id]; it.key = `b:${id}:${st}`;
      if (art[it.key]) { it.shown = it.key; } else { pending.add(it.key); want([it.key]); }
      lights = halos(); mark([it.cx - 160, it.top - 60, 320, it.h + 140]); version++; makeFlames(); paintMini(); miniSig = ''; guideAt = null; labels();
    },
    setFlags(f) { Object.assign(flags, f); labels(); guideAt = null; },
    setMode(m) { mode = m; relight(); },
    setGuide(id) { guide = id; guideAt = null; },
    destroy() { alive = false; cancelAnimationFrame(raf); worker?.terminate(); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); host.onclick = null; host.textContent = ''; }
  };
}
