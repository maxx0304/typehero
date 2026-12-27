// 可走路的 HD-2D 村莊（樣品）：地圖、碰撞、尋路、互動距離都跟 screens/village.js 同一套（16 單位一格），只有畫的時候乘 3。
// 底圖與圖塊在 Worker 算好，走路時每格只貼圖。還沒接進遊戲。
import { villageCanvas } from '../village.js';
import { VILLAGE as V } from '../../data/village.js';
import { T, MX, MY, BASE_W, BASE_H } from './village-walk-ground.js';
import { haloOf, SIZE } from './village-walk-build.js';
import { iconImage } from './icons-a.js';
import { CELL } from './village-walk-npc.js';
import { rng } from './core.js';

const U = 16, S = T / U;                       // 邏輯一格 16，畫面一格 48
const REACH = 26, SPEED = 6 * U;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toCanvas = ({ w, h, data }) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(data, w, h), 0, 0); return c; };
const doorTile = b => [b.x + 1, b.y + 3];

/* 碰撞與樹的位置是舊村莊畫圖時順便算的（亂數順序綁在一起），直接叫它算一次，才保證跟遊戲裡一格不差 */
export function mapData() { const M = { ...V }; villageCanvas(M, []); return { blocked: M.blocked, trees: M.trees }; }

/* 在背景算圖；瀏覽器不支援模組 Worker 時，改在主畫面一件一件做 */
function loadArt(input, onItem, noWorker) {
  return new Promise((resolve, reject) => {
    const main = () => import('./village-walk-jobs.js').then(({ jobs }) => {
      const it = jobs(input), step = () => { try { const r = it.next(); if (r.done) return resolve('main'); onItem(...r.value); setTimeout(step); } catch (e) { reject(e); } };
      step();
    }, reject);
    if (noWorker || !window.Worker) return main();
    let got = false;
    const w = new Worker(new URL('./village-walk-worker.js', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => {
      if (data.done) { w.terminate(); return resolve('worker'); }
      if (data.error) { w.terminate(); return reject(new Error(data.error)); }
      got = true; onItem(data.key, data);
    };
    w.onerror = e => { e.preventDefault(); w.terminate(); if (got) reject(new Error(e.message)); else main(); };
    w.postMessage(input);
  });
}

const CSS = `.vw{position:relative;overflow:hidden;background:#111c24;touch-action:manipulation}
.vw>canvas{position:absolute;left:0;top:0;image-rendering:pixelated}
.vw>canvas.vw-c{cursor:pointer}.vw>canvas.vw-g{will-change:transform}
.vw-w{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.vw-tag{position:absolute;transform:translate(-50%,-100%);white-space:nowrap;font:900 13px/1.5 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#fff;background:rgba(10,7,20,.82);border:2px solid #e8b64c;padding:0 7px;pointer-events:none;display:flex;gap:4px;align-items:center}
.vw-tag.wip{border-color:#5a5f6a;color:#aab0b8}.vw-tag canvas{width:16px;height:16px}
.vw-new{position:absolute;right:-18px;top:-16px;background:#ffd24a;color:#2a1a10;border:2px solid #0a0714;padding:0 4px;font-size:12px;transform:rotate(8deg)}
.vw-bang{position:absolute;transform:translate(-50%,-100%);min-width:24px;text-align:center;font:900 20px/1.2 sans-serif;color:#fff;background:#d83a3a;border:2px solid #0a0714;pointer-events:none;padding:0 4px;white-space:nowrap;display:none}
.vw-say{position:absolute;transform:translate(-50%,-100%);width:max-content;max-width:min(260px,80vw);font:700 14px/1.55 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#f0e6d0;background:#232742;border:3px solid #0b0d17;box-shadow:0 0 0 1px #6b5a48;padding:5px 9px;pointer-events:none;display:none;z-index:2}
.vw-say b{color:#ffd98a}
.vw-ask{position:absolute;transform:translate(-50%,0);white-space:nowrap;font:900 14px/1.6 "Microsoft JhengHei","PingFang TC","Noto Sans TC",sans-serif;color:#fff;background:#232742;border:2px solid #ffd56a;padding:0 9px;cursor:pointer;display:none;z-index:1}
.vw-wait{position:absolute;inset:0;display:grid;place-items:center;color:#ffe07a;font:900 18px sans-serif}`;

/**
 * @param {HTMLElement} host 要有固定寬高
 * @param {{state?:object, flags?:object, onEnter?:Function, start?:number[], noWorker?:boolean, showBlocked?:boolean, reduce?:MediaQueryList}} o
 */
export function mountWalkVillage(host, o = {}) {
  if (!document.getElementById('vw-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'vw-css', textContent: CSS }));
  const still = o.reduce || matchMedia('(prefers-reduced-motion: reduce)');
  const state = { ...o.state }, flags = { notice: false, mail: 0, forge: false, fresh: [], ...o.flags };
  host.classList.add('vw'); host.textContent = '';
  const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; parent.append(e); return e; };
  /* 分兩層：地面是一張不動的大畫布，走路時只平移（交給顯示卡）；上面的畫布只畫角色、房子、會動的東西 */
  const ground = el('canvas', 'vw-g', host); ground.width = BASE_W; ground.height = BASE_H; ground.setAttribute('aria-hidden', 'true');
  const gg = ground.getContext('2d', { alpha: false });
  const cvs = el('canvas', 'vw-c', host); cvs.setAttribute('role', 'img'); cvs.setAttribute('aria-label', '獵人村地圖，用方向鍵走路');
  const g = cvs.getContext('2d'), world = el('div', 'vw-w', host), wait = el('div', 'vw-wait', host, '村子整理中…');

  const { blocked, trees } = mapData();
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
  const tileX = tx => Math.round(tx * T + MX), tileY = ty => Math.round(ty * T + MY);

  const art = {}, keys = new Set(), stats = { frames: [], flush: false, mode: '', artMs: 0 };
  let ready = false, alive = true, raf = 0, zoom = 1, vw = 0, vh = 0, cam = null, clock = 0, last = performance.now();

  /* ── 圖塊清單（依底邊 y 排序畫，遮擋才對） ── */
  let fixed = [], halos = [], baked = [];
  const npcs = V.npcs.map(n => ({ ...n, x0: tileX(n.x + .5), y0: by(n.y * U + 12), line: 0, until: 0 }));
  function rebuild() {
    fixed = []; halos = []; baked = [];
    const add = (img, x, y, base, more) => fixed.push({ img, x: Math.round(x), y: Math.round(y), base, ...more });
    /* 大片光暈不會變，烤進地面與房子裡；只有燈火本身那一小圈每格重畫才會閃。走路時省下大半的畫圖時間 */
    const halo = (x, y, rx, ry, c, a = .42) => baked.push({ x, y, rx, ry, c, a });
    const flame = (x, y, r, c, a = .4) => halos.push({ x, y, rx: r, ry: r, c, a, phase: x });
    trees.forEach(([tx, ty], i) => { const img = art[ty >= V.rows - 2 ? 'low' + (i + tx) % 3 : 'tree' + (i * 5 + tx) % 6]; add(img, tileX(tx + .5) - img.width / 2, tileY(ty + 1) - img.height + 3, tileY(ty + 1) - 2, { fade: true }); });
    /* 地圖外圈的樹林：只是背景，不影響碰撞 */
    const R = rng(21);
    for (let i = 0; i < 100; i++) {
      /* 左右各一片，位置加亂數，才不會排成三條直線 */
      const ty = (i >> 1) * .47 + R() * 1.1 - .5, d = R() * 2.9, tx = i % 2 ? -.9 - d : V.cols - .1 + d, img = art['tree' + (R() * 6 | 0)];
      /* 地圖外沒有人走得到，直接烤進地面 */
      baked.push({ img, x: Math.round(tileX(tx + .5) - img.width / 2), y: Math.round(tileY(ty + 1) - img.height), base: tileY(ty + 1) });
    }
    for (const d of V.decor) {
      if (d.k === 'flowers') continue;
      const img = art['prop:' + d.k], cx = tileX(d.x + .5), base = tileY(d.y + 1) - 4;
      add(img, cx - (d.k === 'lamp' ? img.width : img.width - 5) / 2, base - img.height + (d.k === 'lamp' ? 0 : 3), base);
      if (d.k === 'lamp') { halo(cx, base - 76, 76, 70, '#ffb850', .4); halo(cx, base, 92, 34, '#ffa040', .3); flame(cx, base - 76, 34, '#ffc870', .45); }
    }
    const f = art.fountain, px = tileX(V.plaza.x), py = tileY(V.plaza.y);
    add(f, px - (f.width - 5) / 2, py - 70, py + 28); halo(px, py - 34, 70, 52, '#a8d8ff', .22);
    const gt = art.gate, gx = tileX(16), gy = tileY(22);
    add(gt, gx - (gt.width - 5) / 2, gy - gt.height + 4, gy - 6, { gate: true }); halo(gx, gy - 56, 100, 90, '#9050ff', .35); flame(gx, gy - 56, 54, '#9050ff', .3);
    for (const b of V.buildings) {
      const st = state[b.id] || 'open', img = art[`b:${b.id}:${st}`], cx = tileX(b.x + 1.5), base = tileY(b.y + 3), k = img.width / (SIZE[b.id][0] + 2);
      add(img, cx - (img.width - 2 * k) / 2, base - img.height + k, base - 2, { bld: b, state: st, k, fade: true });
      if (st !== 'wip') { for (const h of haloOf(b.id)) halo(cx + h.dx, base + h.dy, h.rx * 1.5, h.ry * 1.5, h.c, st === 'open' ? .36 : .2); if (st === 'open') halo(cx, base - 4, 96, 26, '#ffa850', .2); }
      if (st === 'open' && b.id === 'forge') { const h = haloOf(b.id)[0]; flame(cx + h.dx, base + h.dy, 40, '#ff7020', .42); }
    }
    fixed.sort((a, b) => a.base - b.base);
    bake();
    labels();
  }

  function bake() {
    gg.drawImage(art.ground, 0, 0);
    for (const t of baked.filter(b => b.img).sort((a, b) => a.base - b.base)) gg.drawImage(t.img, t.x, t.y);
    const lights = baked.filter(b => !b.img);
    gg.globalCompositeOperation = 'lighter';
    for (const l of lights) { gg.globalAlpha = l.a; gg.drawImage(spot(l.c), l.x - l.rx, l.y - l.ry, l.rx * 2, l.ry * 2); }
    gg.globalAlpha = 1; gg.globalCompositeOperation = 'source-over';
    /* 房子與道具也要染到暖光：只染有圖的像素（source-atop） */
    for (const it of fixed) {
      const c = document.createElement('canvas'); c.width = it.img.width; c.height = it.img.height; const x = c.getContext('2d');
      x.drawImage(it.img, 0, 0); x.globalCompositeOperation = 'source-atop';
      for (const l of lights) if (l.x + l.rx > it.x && l.x - l.rx < it.x + c.width && l.y + l.ry > it.y && l.y - l.ry < it.y + c.height) { x.globalAlpha = l.a * .6; x.drawImage(spot(l.c), l.x - l.rx - it.x, l.y - l.ry - it.y, l.rx * 2, l.ry * 2); }
      it.img = c;
    }
  }

  /* ── 名牌與提示（DOM，跟著鏡頭整組平移，中文字才清楚） ── */
  let tags = [], bangs = {};
  const icon = (parent, name) => { const c = toCanvas(iconImage(name)); parent.append(c); return c; };
  const say = el('div', 'vw-say', world), ask = el('button', 'vw-ask', world); ask.type = 'button';
  const css = (e, x, y) => { e.style.left = x * zoom + 'px'; e.style.top = y * zoom + 'px'; };
  function labels() {
    tags.forEach(t => t.e.remove()); tags = []; bangs = {};
    const tag = (text, x, y, cls, iconName) => { const e = el('div', 'vw-tag' + (cls ? ' ' + cls : ''), world); if (iconName) icon(e, iconName); el('span', '', e, text); tags.push({ e, x, y }); return e; };
    for (const it of fixed) {
      if (!it.bld) continue;
      const b = it.bld, cx = it.x + (it.img.width - 2 * it.k) / 2, st = it.state;
      const t = it.tag = tag(b.name + (st === 'locked' ? `・Lv ${b.lv || 2}` : st === 'wip' ? '・施工中' : ''), cx, it.y + 8, st === 'wip' ? 'wip' : '', st === 'locked' ? 'lock' : null);
      if (st === 'open' && flags.fresh.includes(b.id)) el('span', 'vw-new', t, 'NEW');
    }
    const mb = V.decor.find(d => d.k === 'mailbox');
    tag('郵筒', tileX(mb.x + .5), tileY(mb.y + 1) - 58);
    tag('傳送門・回舊世界', tileX(16), tileY(22) - art.gate.height + 2);
    /* 驚嘆號與信件數疊在名牌正上方：用螢幕像素往上推，手機字比較大也不會蓋住名牌 */
    const bang = (id, x, y, text, iconName) => { const e = el('div', 'vw-bang', world); if (iconName) icon(e, iconName).style.cssText = 'width:20px;height:20px;vertical-align:-4px'; e.append(text); bangs[id] = { e, x, y }; };
    const top = id => fixed.find(it => it.bld && it.bld.id === id);
    const n = top('notice'), fg = top('forge');
    bang('notice', n.x + (n.img.width - 2 * n.k) / 2, n.y + 8, '！');
    bang('forge', fg.x + (fg.img.width - 2 * fg.k) / 2, fg.y + 8, '！');
    bang('mail', tileX(mb.x + .5), tileY(mb.y + 1) - 58, ' ' + flags.mail, 'mail');
    bangs.notice.on = flags.notice && (state.notice || 'open') === 'open';
    bangs.forge.on = flags.forge && (state.forge || 'open') === 'open';
    bangs.mail.on = flags.mail > 0;
    place();
  }
  function place() {
    for (const t of tags) css(t.e, t.x, t.y);
    for (const b of Object.values(bangs)) { css(b.e, b.x, b.y); b.e.style.top = b.y * zoom - 24 + 'px'; b.e.style.display = b.on ? 'block' : 'none'; }
  }

  function size() {
    const cw = host.clientWidth, ch = host.clientHeight; if (!cw || !ch) return;
    /* 手機 2 倍螢幕用 0.5：一個美術像素剛好一個裝置像素，看得到的格數跟現在手機版一樣 */
    zoom = cw < 700 && devicePixelRatio >= 2 ? .5 : 1;
    vw = Math.ceil(cw / zoom); vh = Math.ceil(ch / zoom); cvs.width = vw; cvs.height = vh;
    cvs.style.width = vw * zoom + 'px'; cvs.style.height = vh * zoom + 'px'; g.imageSmoothingEnabled = false;
    ground.style.width = BASE_W * zoom + 'px'; ground.style.height = BASE_H * zoom + 'px';
    cam = null; if (ready) place();
  }
  const ro = new ResizeObserver(size); ro.observe(host); size();

  /* ── 光暈：一種顏色一張 128×128，畫的時候拉成要的大小 ── */
  const spots = {};
  const spot = c => spots[c] || (spots[c] = (() => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, c); gr.addColorStop(.35, c + '88'); gr.addColorStop(1, c + '00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return k; })());
  let shadow = null;
  const feetShadow = () => shadow || (shadow = (() => { const k = document.createElement('canvas'); k.width = 36; k.height = 12; const x = k.getContext('2d'); x.fillStyle = 'rgba(16,12,48,.45)'; for (let y = 0; y < 12; y++) { const w = Math.round(18 * Math.sqrt(1 - ((y - 5.5) / 6) ** 2)); x.fillRect(18 - w, y, w * 2, 1); } return k; })());

  /* 主角的一格圖（village-walk-npc.js 放大過的走路小人） */
  const heroFrame = (dir, step, moving) => ({ img: art[`hero:${dir}:${moving ? step % 4 : 'stand'}`], cx: CELL.ox, foot: CELL.oy });

  function update(dt) {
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
    P.step = P.moving ? Math.floor(clock / .14) % 4 : 0;
  }

  /* 村民下面那格可能被道具擋住，找旁邊走得到的一格 */
  const beside = n => [[0, 1], [-1, 0], [1, 0], [0, -1]].map(([x, y]) => [n.x + x, n.y + y]).find(t => walkable(...t) && bfs(V.start, t)) || [n.x, n.y + 1];
  const places = () => {
    const l = V.buildings.map(b => { const t = doorTile(b); return { x: t[0] * U + 8, y: t[1] * U + 8, id: b.id, ref: b, tile: t, label: `看看「${b.name}」`, name: b.name }; });
    const mb = V.decor.find(d => d.k === 'mailbox');
    l.push({ x: V.gate.approach[0] * U + 8, y: V.gate.approach[1] * U + 14, id: 'gate', tile: V.gate.approach, label: '回舊世界', name: '傳送門' });
    l.push({ x: mb.x * U + 8, y: (mb.y + 1) * U + 8, id: 'mail', tile: [mb.x, mb.y + 1], label: '打開信箱', name: '郵筒' });
    for (const n of npcs) l.push({ x: n.x * U + 8, y: n.y * U + 12, id: n.id, npc: n, tile: beside(n), label: `跟${n.name}說話`, name: n.name });
    return l;
  };
  const PLACES = places();
  const labelOf = p => { const st = p.ref && (state[p.id] || 'open'); return !st ? p.label : st === 'open' ? `進入「${p.name}」` : st === 'locked' ? `「${p.name}」要 Lv ${p.ref.lv || 2}` : `「${p.name}」還在蓋`; };
  function enter(p) {
    if (p.npc) return talk(p.npc);
    o.onEnter && o.onEnter({ id: p.id, name: p.name, state: p.ref ? state[p.id] || 'open' : 'open', lv: p.ref && p.ref.lv });
  }
  function talk(n) {
    const lv = n.openFor && state[n.openFor] === 'locked';
    const lines = lv ? ['等你升級，我就幫你打第一件裝備！', '東邊過了小橋就是市集。'] : n.sayOpen && (state[n.openFor] || 'open') === 'open' ? n.sayOpen : n.say;
    say.textContent = ''; el('b', '', say, n.name); el('br', '', say); say.append(lines[n.line++ % lines.length]);
    say.style.display = 'block'; n.until = clock + 3.6; say.npc = n; sayPlace();
  }
  /* 對話框靠近畫面邊緣時往內推，不讓字被切掉 */
  function sayPlace() {
    const n = say.npc; if (!n || say.style.display === 'none') return;
    if (clock > n.until) { say.style.display = 'none'; return; }
    const half = say.offsetWidth / 2 / zoom + 6;
    css(say, clamp(n.x0, (cam ? cam[0] : 0) + half, (cam ? cam[0] : 0) + vw - half), n.y0 - 66);
  }

  function walkTo(tile, then) {
    const path = bfs(tileOf(), tile); if (!path) return false;
    P.path = path; P.then = then || null;
    if (!path.length && then) { P.then = null; then(); }
    return true;
  }

  let askId = '';
  function prompt() {
    let best = null;
    for (const p of PLACES) { const d = Math.hypot(P.fx - p.x, P.fy - p.y); if (d <= REACH && (!best || d < best.d)) best = { d, p }; }
    P.near = best && best.p;
    if (!P.near) { if (askId) { ask.style.display = 'none'; askId = ''; } return; }
    const text = `Enter：${labelOf(P.near)}`;
    if (askId !== text) { ask.textContent = askId = text; ask.style.display = 'block'; }
    css(ask, clamp(bx(P.fx), (cam ? cam[0] : 0) + 110, (cam ? cam[0] : 0) + vw - 110), by(P.fy) + 10);
  }

  function draw() {
    const hx = bx(P.fx), hy = by(P.fy), lim = (v, view, all) => (view >= all ? (all - view) / 2 : clamp(v, 0, all - view));
    const goal = [lim(hx - vw / 2, vw, BASE_W), lim(hy - 40 - vh / 2, vh, BASE_H)];
    if (!cam || still.matches) cam = goal; else cam = cam.map((v, i) => v + (goal[i] - v) * .18);
    const cx = Math.round(cam[0]), cy = Math.round(cam[1]);
    world.style.transform = `translate3d(${-cx * zoom}px,${-cy * zoom}px,0)`;
    ground.style.transform = `translate3d(${-cx * zoom}px,${-cy * zoom}px,0)`;
    g.clearRect(0, 0, vw, vh);
    if (o.showBlocked) { g.fillStyle = 'rgba(255,40,40,.35)'; for (const k of blocked) { const [x, y] = k.split(',').map(Number); g.fillRect(tileX(x) - cx + 2, tileY(y) - cy + 2, T - 4, T - 4); } }
    const t = still.matches ? 0 : clock;
    water(cx, cy, t);

    /* 會動的角色插進固定圖塊中間 */
    const movers = npcs.map(n => ({ base: n.y0, f: () => {
      const talking = clock < n.until, fr = still.matches ? 0 : Math.floor(clock * (talking ? 4.5 : 1.6) + n.x) % 2;
      g.drawImage(feetShadow(), n.x0 - 18 - cx, n.y0 - 8 - cy);
      /* 站著的呼吸：第二格整個人抬 1 像素 */
      g.drawImage(art[`npc:${n.id}:${talking ? 'talk' : 'idle'}${fr}`], n.x0 - CELL.ox - cx, n.y0 - CELL.oy - (talking ? 0 : fr) - cy);
    } }));
    const h = heroFrame(P.dir, P.step, P.moving);
    movers.push({ base: hy, f: () => { g.drawImage(feetShadow(), hx - 18 - cx, hy - 8 - cy); g.drawImage(h.img, hx - h.cx - cx, hy - h.foot - cy); } });
    movers.sort((a, b) => a.base - b.base);
    let m = 0;
    for (const it of fixed) {
      while (m < movers.length && movers[m].base <= it.base) movers[m++].f();
      const x = it.x - cx, y = it.y - cy; if (x > vw || y > vh || x + it.img.width < 0 || y + it.img.height < 0) continue;
      /* 走到房子或樹後面時，讓它變半透明，才找得到自己 */
      const hide = it.fade && hy < it.base && hx > it.x + 8 && hx < it.x + it.img.width - 8 && hy - 20 > it.y && hy - 50 < it.base;
      if (hide) g.globalAlpha = .45;
      /* 名牌跟著淡掉，不然剛好蓋在主角頭上 */
      if (it.tag) it.tag.style.opacity = hide ? .25 : 1;
      g.drawImage(it.img, x, y);
      if (hide) g.globalAlpha = 1;
    }
    while (m < movers.length) movers[m++].f();

    g.globalCompositeOperation = 'lighter';
    for (const l of halos) {
      const x = l.x - l.rx - cx, y = l.y - l.ry - cy; if (x > vw || y > vh || x + l.rx * 2 < 0 || y + l.ry * 2 < 0) continue;
      g.globalAlpha = l.a * (still.matches ? 1 : .9 + .1 * Math.sin(clock * 3.2 + l.phase) + .04 * Math.sin(clock * 11 + l.phase));
      g.drawImage(spot(l.c), x, y, l.rx * 2, l.ry * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    air(cx, cy, t);
    const bob = still.matches ? 0 : Math.round(Math.sin(clock * 5) * 3);
    for (const b of Object.values(bangs)) if (b.on) b.e.style.marginTop = bob * zoom + 'px';
  }
  const dot = (x, y, w, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, w > 3 ? w : 2); };
  function water(cx, cy, t) {
    const ck = V.creek;
    for (let i = 0; i < 36; i++) {
      const pond = i >= 28, k = (i * .618) % 1, q = (t * .35 + i * .137) % 1;
      const tx = pond ? .7 + k * 3.6 : ck.x0 + .3 + k * 1.3, ty = pond ? 18 + ((i * .37) % 1) * 2 : ck.y0 + (((i * .281) % 1) * (ck.y1 - ck.y0 + 1) + (still.matches ? 0 : t * .6)) % (ck.y1 - ck.y0 + 1);
      if (!pond && ty > ck.bridge.y0 - .2 && ty < ck.bridge.y1 + 1.1) continue;
      dot(tileX(tx) - cx, tileY(ty) - cy, 4 + (i % 3) * 2, `rgba(214,240,255,${.55 * Math.sin(Math.PI * (still.matches ? .5 : q))})`);
    }
  }
  function air(cx, cy, t) {
    if (still.matches) return;
    const px = tileX(V.plaza.x) - cx, py = tileY(V.plaza.y) - cy;
    for (let i = 0; i < 10; i++) { const k = (t * .9 + i / 10) % 1, a = i * 2.4; dot(px + Math.cos(a) * k * 30, py - 56 - Math.sin(k * Math.PI) * 16 + k * 40, 2, `rgba(232,247,255,${.9 * (1 - k)})`); }
    const fg = fixed.find(it => it.bld && it.bld.id === 'forge');
    if (fg.state !== 'wip') {
      /* 煙囪位置跟著 scenes-village 的鐵匠鋪：右上角 w-16.5 */
      const x = fg.x + (SIZE.forge[0] - 16.5) * fg.k - cx, y = fg.y + 2 * fg.k - cy, can = flags.forge && fg.state === 'open';
      for (let i = 0; i < 5; i++) { const k = (t * .45 + i / 5) % 1; dot(x + Math.sin(k * 6 + i) * 9, y - k * 60, 6 + Math.round(k * 9), `rgba(214,206,226,${.5 * (1 - k)})`); }
      if (can) for (let i = 0; i < 6; i++) { const k = (t * 1.1 + i / 6) % 1; dot(x + Math.sin(i * 3.7) * 16 * k, y - k * 44 + k * k * 18, 3, i % 2 ? '#ffe27a' : '#ff9a3c'); }
    }
    for (let i = 0; i < 22; i++) {
      const x = tileX(1 + (i * 7.31) % 30) + Math.sin(t * .4 + i) * 26 - cx, y = tileY(2 + (i * 4.7) % 19) + Math.sin(t * .6 + i * 2) * 16 - cy, a = Math.max(0, Math.sin(t * 1.3 + i * 1.7));
      if (x > 0 && x < vw && y > 0 && y < vh) { dot(x, y, 2, `rgba(255,232,140,${a})`); dot(x - 2, y - 1, 6, `rgba(255,200,90,${a * .18})`); }
    }
  }

  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
    const t0 = performance.now();
    update(dt); draw(); prompt(); sayPlace();
    const js = performance.now() - t0;
    /* 畫布的工作會延後做：量測時讀 1 個像素逼它做完 */
    if (stats.flush) g.getImageData(0, 0, 1, 1);
    if (stats.frames.length < 2000) stats.frames.push({ js, all: performance.now() - t0, gap: dt * 1000, moving: P.moving });
    raf = requestAnimationFrame(frame);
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
  ask.onclick = () => { ask.blur(); P.near && enter(P.near); };
  cvs.onclick = e => {
    if (!ready) return;
    const r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) / zoom + Math.round(cam[0]), y = (e.clientY - r.top) / zoom + Math.round(cam[1]);
    const npc = npcs.find(n => Math.abs(n.x0 - x) < 26 && y > n.y0 - 60 && y < n.y0 + 6);
    if (npc) return talk(npc);
    const hit = [...fixed].reverse().find(it => (it.bld || it.gate) && x > it.x && x < it.x + it.img.width && y > it.y && y < it.y + it.img.height);
    const mb = V.decor.find(d => d.k === 'mailbox'), mail = Math.abs(x - tileX(mb.x + .5)) < 26 && y > tileY(mb.y + 1) - 60 && y < tileY(mb.y + 1);
    const p = mail ? PLACES.find(q => q.id === 'mail') : hit && PLACES.find(q => q.id === (hit.bld ? hit.bld.id : 'gate'));
    if (p) return walkTo(p.tile, () => enter(p));
    const tx = Math.floor((x - MX) / T), ty = Math.floor((y - MY) / T);
    if (walkable(tx, ty)) walkTo([tx, ty]);
  };

  const t0 = performance.now();
  let n = 0;
  const done = loadArt({ trees, heroLook: o.heroLook }, (k, img) => { art[k] = toCanvas(img); wait.textContent = `村子整理中…（${++n}）`; }, o.noWorker).then(mode => {
    if (!alive) return;
    stats.mode = mode; stats.artMs = Math.round(performance.now() - t0); ready = true; wait.remove();
    rebuild(); last = performance.now(); raf = requestAnimationFrame(frame);
  });
  done.catch(e => { console.error(e); wait.textContent = '村子沒有畫出來，請重新整理。'; });

  return {
    ready: done, stats, blocked,
    pos: () => tileOf(),
    walkTo,
    reachable: tile => !!bfs(V.start, tile),
    teleport(tile) { P.fx = tile[0] * U + 8; P.fy = tile[1] * U + 12; P.path = []; P.then = null; cam = null; say.style.display = 'none'; },
    face(d) { P.dir = d; },
    places: () => PLACES.map(p => ({ id: p.id, tile: p.tile })),
    setState(id, st) { state[id] = st; if (ready) rebuild(); },
    state: id => state[id] || 'open',
    setFlags(f) { Object.assign(flags, f); if (ready) labels(); },
    destroy() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); host.textContent = ''; }
  };
}
