// HD-2D 戰鬥樣品的舞台：場景底圖、三線紅藍預警、魔物動作格、主角、光效。只管畫，狀態由 hd2d-battle.js 給。
import { light, toCanvas } from '../../art/hd/core.js';
import { buildScene, compose, particles, BLEED } from '../../art/hd/scene.js';
import { relight } from '../../art/hd/scene-mood.js';
import { createHero } from './hd2d-battle-hero.js';
import { statusBack, statusFront } from './hd2d-battle-status.js';

export const W = 480, H = 270;
/* 主角三線的中心、魔物與主角的腳底。主角身高約 67：腳在 248（舞台前緣土坡上面），頭頂 181，魔物腳底 170，中線也不互擋 */
export const LANE_X = [180, 240, 300], MON_Y = 170, HERO_Y = 248;
const load = (path, name) => import(path).then(m => m[name] || m).catch(e => { console.warn('載不到', path, e.message); return {}; });

export async function loadArt() {
  const [a, b, c, ha, hb, anim] = await Promise.all([
    load('../../art/hd/scenes-a.js', 'DEFS'), load('../../art/hd/scenes-b.js', 'DEFS'), Promise.resolve({}),
    load('../../art/hd/monsters-a.js', 'HM_A'), load('../../art/hd/monsters-b.js', 'HM_B'), import('../../art/hd/anim.js').catch(() => null)
  ]);
  return { defs: { ...a, ...b, ...c }, mons: { ...ha, ...hb }, anim };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* 戰鬥場景是寬版：720×294，中央 480×270 是原本的構圖 */
const SW = W + BLEED.x * 2, SH = H + BLEED.y;
/* 圖層是預乘 alpha，貼到畫布前要除回來 */
function unpremultiply(L) {
  const d = new Uint8ClampedArray(SW * SH * 4);
  for (let i = 0; i < d.length; i += 4) { const a = L[i + 3]; if (!a) continue; for (let j = 0; j < 3; j++) d[i + j] = L[i + j] / a; d[i + 3] = a * 255; }
  return { w: SW, h: SH, data: d };
}
/* 前景大半是空的：只記有東西的方塊，每格少疊一大片透明像素 */
function tiles(img, T = 36) {
  const out = [];
  for (let y = 0; y < img.h; y += T) {
    let run = null;
    for (let x = 0; x < img.w; x += T) {
      let any = false;
      for (let v = y; !any && v < Math.min(img.h, y + T); v++) for (let u = x; u < Math.min(img.w, x + T); u++) if (img.data[(v * img.w + u) * 4 + 3]) { any = true; break; }
      if (!any) run = null; else if (run) run[2] += Math.min(T, img.w - x); else out.push(run = [x, y, Math.min(T, img.w - x), Math.min(T, img.h - y)]);
    }
  }
  return out;
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* 動作格是用預設燈光烘的，這裡照場景的主光色與暗部色再染一次，才像站在同一個地方 */
function tint(img, look, mood) {
  const t = rgb(look.tint), s = rgb(look.shadow), d = new Uint8ClampedArray(img.data);
  let bottom = 0, top = img.h;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (d[(y * img.w + x) * 4 + 3]) { bottom = y; if (y < top) top = y; }
  for (let y = top; y <= bottom; y++) {
    const low = Math.max(0, (y - top) / Math.max(1, bottom - top) - .45) * .45;
    for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4; if (!d[i + 3]) continue; for (let j = 0; j < 3; j++) { const c = d[i + j] * (1 - .22 * (1 - t[j] / 255)); d[i + j] = c + (s[j] - c) * low; } }
  }
  return { c: toCanvas(relight({ w: img.w, h: img.h, data: d }, mood, { scenery: false })), bottom };
}

export function createStage(cv, art, { still }) {
  const g = cv.getContext('2d'), bgs = new Map(), monCache = new Map(), halos = new Map();
  const lit = canvas(200, 160), lg = lit.getContext('2d');
  let def, bg, front, parts = [], mon = null, specs = [], region = '', mood = 'day', monKey = '', job = 0, cw = W, ch = H, ox = 0, oy = 0;

  /* 底圖丟給 Worker 算（主畫面算一次要 0.2～0.5 秒）；不支援就自己算 */
  let worker = null, wid = 0; const waiting = new Map();
  const local = k => { const sc = buildScene(art.defs[k], { wide: true }); return { bg: compose({ ...sc, front: null }), front: sc.front }; };
  try {
    worker = new Worker(new URL('../../art/hd/scene-worker.js', import.meta.url), { type: 'module' });
    /* waiting 的值是 [名字, 收到結果時做什麼, Worker 做不出來時的退路] */
    worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (!w) return; if (data.error) w[2](); else w[1](data.v || { bg: data, front: data.front }); };
    worker.onerror = () => { worker = null; for (const w of waiting.values()) w[2](); waiting.clear(); };
  } catch { worker = null; }
  const load1 = k => worker ? new Promise(ok => { waiting.set(++wid, [k, ok, () => ok(local(k))]); worker.postMessage({ id: wid, region: k, split: true, wide: true }); }) : Promise.resolve(local(k));
  /* 原始像素一區只算一次；換天氣只是重新上色 */
  async function setRegion(k, key = 'day') {
    if (!bgs.has(k)) { const raw = await load1(k); bgs.set(k, { bg: raw.bg, front: unpremultiply(raw.front) }); }
    const raw = bgs.get(k), shade = img => toCanvas(relight({ w: img.w, h: img.h, data: new Uint8ClampedArray(img.data) }, key, { horizon: 118 + BLEED.y }));
    region = k; mood = key; def = art.defs[k]; specs = key === 'rain' ? [] : def.fx || [];
    bg = shade(raw.bg); front = shade(raw.front); parts = tiles(raw.front);
  }
  function resize(width, height) {
    if (width !== cw || height !== ch) { cw = width; ch = height; ox = Math.round((cw - W) / 2); oy = ch - H; cv.width = cw; cv.height = ch; }
  }
  /* 丟給 Worker，做不出來或沒有 Worker 就在主畫面做 */
  function ask(tag, msg, fallback, done, alive = () => true) {
    const run = () => setTimeout(() => alive() && done(fallback()), 30);
    if (!worker) return run();
    waiting.set(++wid, [tag, done, run]); worker.postMessage({ id: wid, ...msg });
  }
  const hero = createHero(ask);
  /* 預熱用：動作格做好就畫一次 */
  const scratch = canvas(4, 4).getContext('2d');
  function setMonster(k) {
    monKey = k; const key = region + '/' + mood + '/' + k, mine = ++job, m = mood;
    if (monCache.has(key)) { mon = monCache.get(key); return; }
    let still0; try { still0 = tint(light(art.mons[k]()), def.look, m); } catch (e) { console.warn('魔物畫不出來', k, e); mon = null; return; }
    mon = { w: still0.c.width, h: still0.c.height, ox: (still0.c.width - 96) / 2, frames: null, idle: still0 };
    const look = def.look, done = v => {
      if (mine !== job || !v) return;
      const flat = Object.keys(v.frames).flatMap(n => v.frames[n].map((f, i) => [n, i, f])), frames = {};
      /* 染色分批，26 格一次做會卡 */
      const paintNext = () => {
        if (mine !== job) return;
        const t0 = performance.now();
        while (flat.length && performance.now() - t0 < 12) { const [n, i, f] = flat.shift(); const done = tint(f, look, m); scratch.drawImage(done.c, 0, 0); (frames[n] ||= [])[i] = { ...done, ms: f.ms }; }
        if (flat.length) return setTimeout(paintNext, 4);
        mon = { w: v.w, h: v.h, ox: v.ox, frames, idle: frames.idle[0] }; monCache.set(key, mon);
      };
      paintNext();
    };
    ask({ mon: k }, { mon: k, frames: true }, () => localFrames(k), done, () => mine === job);
  }
  const localFrames = k => { try { return art.anim.build(k, art.mons[k]); } catch (e) { console.warn('動作還沒做好，先用靜態圖', k, e.message); return null; } };

  function frameOf(action, since, t) {
    if (!mon.frames) return mon.idle;
    const list = mon.frames[action] || mon.frames.idle, total = list.reduce((a, f) => a + f.ms, 0);
    let ms = (action === 'idle' || action === 'angry' ? t : since) * 1000;
    if (action === 'idle' || action === 'angry') ms %= total;
    for (const f of list) { if (ms < f.ms) return f; ms -= f.ms; }
    return list[list.length - 1];
  }
  const isDone = (action, since) => !mon?.frames || since * 1000 > mon.frames[action].reduce((a, f) => a + f.ms, 0);

  function halo(color) {
    if (!halos.has(color)) {
      const c = canvas(64, 64), x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, color + 'ee'); r.addColorStop(.35, color + '66'); r.addColorStop(1, color + '00');
      x.fillStyle = r; x.fillRect(0, 0, 64, 64); halos.set(color, c);
    }
    return halos.get(color);
  }
  /** 加亮的光斑：打在空氣或地面（ry 小＝貼地） */
  function glow(x, y, rx, ry, color, a) {
    if (a <= .01) return;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a);
    g.drawImage(halo(color), x - rx, y - ry, rx * 2, ry * 2);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function line(x0, y0, x1, y1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }

  /* 三條線畫成貼地的梯形：遠端（魔物腳下）窄、近端寬 */
  const lanePath = i => { const top = MON_Y + 10, far = 40, near = 60; g.beginPath(); g.moveTo(240 + (i - 1.5) * far, top); g.lineTo(240 + (i - .5) * far, top); g.lineTo(240 + (i - .5) * near, H); g.lineTo(240 + (i - 1.5) * near, H); g.closePath(); };
  function lanes(S, T) {
    for (let i = 0; i < 3; i++) { lanePath(i); g.strokeStyle = 'rgba(255,240,200,.28)'; g.lineWidth = 1; g.stroke(); }
    for (const s of S.cast?.strikes || []) {
      if (s.done || T < s.warn) continue;
      const k = Math.min(1, (T - s.warn) / (s.hit - s.warn)), a = .55 + .38 * k * (still() ? 1 : Math.sin(T * 20) > 0 ? 1 : .6);
      /* 先壓暗地面再上色：半透明紅直接疊在草地上會變成褐色，看不出是危險 */
      lanePath(s.lane); g.fillStyle = 'rgba(14,4,20,.55)'; g.fill(); g.fillStyle = s.slam ? `rgba(40,130,255,${a})` : `rgba(255,20,44,${a})`; g.fill();
      g.strokeStyle = '#1a0610'; g.lineWidth = 4; g.stroke(); g.strokeStyle = s.slam ? '#e0f0ff' : '#ffe0d0'; g.lineWidth = 2; g.stroke();
      glow(LANE_X[s.lane], HERO_Y - 8, 40, 16, s.slam ? '#4088ff' : '#ff4020', .5 * k);
    }
    for (const f of S.flash) { const p = (T - f.t0) / .35; if (p < 1 && !still()) { lanePath(f.lane); g.fillStyle = `rgba(255,236,200,${(1 - p) * .8})`; g.fill(); } }
  }

  const COL = { bolt: '#b070ff', arrow: '#ffd070', slash: '#60c8ff', hit: '#ffd070', burn: '#ff7020' };
  /* 這一刻所有特效打在魔物身上的光量與顏色：畫魔物與地面時一起用 */
  function lightOn(S, T) {
    let a = 0, c = COL.hit;
    for (const f of S.fx) { if (!f.land) continue; const p = (T - f.t0 - f.fly) / .45; if (p >= 0 && p < 1 && 1 - p > a) { a = 1 - p; c = COL[f.kind]; } }
    if (S.cast && S.monAct === 'idle') { const k = Math.min(1, (T - S.cast.start) / S.cast.dur); if (k * .55 > a) { a = k * .55; c = COL.burn; } }
    return [still() ? Math.min(a, .5) : a, c];
  }

  /* 地面的光要在紅線之前畫，才不會把紅線染橘 */
  function groundLight(S, T) { const [a, c] = lightOn(S, T); glow(240, MON_Y + 2, 96, 22, c, a * .85); }

  function monster(S, T) {
    if (!mon) return;
    const since = T - S.actAt, f = frameOf(still() && S.monAct === 'idle' ? 'idle' : S.monAct, still() ? (S.monAct === 'down' ? 9 : .1) : since, still() ? 0 : T);
    const x = Math.round(240 - 48 - mon.ox), y = MON_Y - f.bottom;
    g.fillStyle = 'rgba(10,6,28,.5)'; g.beginPath(); g.ellipse(242, MON_Y, 36, 6, 0, 0, 7); g.fill();
    const [a, c] = lightOn(S, T);
    g.drawImage(f.c, x, y);
    if (a > .02) {
      /* 打光版：只染魔物自己的像素，越靠受光的下緣越亮 */
      if (lit.width < mon.w) lit.width = mon.w; if (lit.height < mon.h) lit.height = mon.h;
      lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, lit.width, lit.height); lg.drawImage(f.c, 0, 0);
      lg.globalCompositeOperation = 'source-in'; const gr = lg.createLinearGradient(0, mon.h, mon.w * .7, 0); gr.addColorStop(0, c); gr.addColorStop(1, c + '22'); lg.fillStyle = gr; lg.fillRect(0, 0, lit.width, lit.height);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .22; g.drawImage(lit, x, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
  }

  function heroDraw(S, T) {
    const lx = S.hx;
    g.fillStyle = 'rgba(10,6,28,.55)'; g.beginPath(); g.ellipse(lx, HERO_Y - 1, 20, 4, 0, 0, 7); g.fill();
    px(lx - 16, HERO_Y + 2, 32, 2, '#ffd24a');
    const hurt = T - S.hurtAt;
    hero.draw(g, S, T, lx, HERO_Y, def.look, still());
    if (hurt < .5 && !S.down) glow(lx, HERO_Y - 34, 30, 36, '#ff3020', (.5 - hurt) * 1.2);
    if (S.shieldUntil > T) {
      glow(lx, HERO_Y - 34, 40, 44, '#60b0ff', .45); g.strokeStyle = 'rgba(190,230,255,.95)'; g.lineWidth = 2; g.beginPath(); g.ellipse(lx, HERO_Y - 34, 29, 38, 0, 0, 7); g.stroke();
    }
    if (S.weapon === 'staff' && !S.down) { const e = hero.emit('staff', S.lane, lx, HERO_Y); if (T - S.atkAt > .6) glow(e.idle[0], e.idle[1], 12, 12, COL.bolt, .5); }
  }

  /* 從動作格的出手點、順著姿勢的方向出去，再彎向魔物 */
  function flight(f, p) {
    const e = hero.emit(f.weapon, f.lane, LANE_X[f.lane], HERO_Y), [x0, y0] = e.at, cx = 240, cy = MON_Y - 34;
    const rad = e.deg * Math.PI / 180, kx = x0 + Math.cos(rad) * 44, ky = y0 + Math.sin(rad) * 44, q = 1 - p;
    return [q * q * x0 + 2 * q * p * kx + p * p * cx, q * q * y0 + 2 * q * p * ky + p * p * cy];
  }

  function effects(S, T) {
    const cx = 240, cy = MON_Y - 34;
    for (const f of S.fx) {
      const t = T - f.t0, p = Math.min(1, t / f.fly), q = (t - f.fly) / .45;
      if (t < 0 || q > 1) continue;
      if (p < 1) {
        const [x, y] = flight(f, p);
        if (f.kind === 'bolt') { for (let i = 1; i < 6; i++) { const [u, v] = flight(f, Math.max(0, p - i * .05)); glow(u, v, 10 - i, 10 - i, COL.bolt, .8 - i * .12); } glow(x, y, 20, 20, COL.bolt, 1); px(x - 2, y - 2, 5, 5, '#fff'); }
        if (f.kind === 'arrow') { const [u, v] = flight(f, Math.max(0, p - .22)); glow(x, y, 12, 12, COL.arrow, .5); line(u, v, x, y, f.big ? 6 : 5, '#2a1830'); line(u, v, x, y, f.big ? 3 : 2, f.big ? '#ffd24a' : '#f4f8ff'); const d = Math.atan2(y - v, x - u), tri = (len, wid, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + Math.cos(d) * len, y + Math.sin(d) * len); for (const k of [1, -1]) g.lineTo(x - Math.cos(d) * 2 - Math.sin(d) * wid * k, y - Math.sin(d) * 2 + Math.cos(d) * wid * k); g.fill(); }; tri(9, 6, '#2a1830'); tri(6, 3.5, '#fff0a0'); }
        /* 刀氣：出手點一彎月牙往魔物飛 */
        if (f.kind === 'slash') { const [u, v] = flight(f, Math.max(0, p - .2)), a = Math.atan2(y - v, x - u); for (const [w, c] of [[5, '#1e1846'], [3, '#60c8ff'], [1, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, 9, a - 1.3, a + 1.3); g.stroke(); } glow(x, y, 16, 16, COL.slash, .8); }
        /* 貼地跟著走的光 */
        glow(x, MON_Y + (HERO_Y - MON_Y) * (1 - p), 28, 8, COL[f.kind] || COL.hit, .6);
      } else if (q >= 0) {
        const r = 6 + q * 34;
        if (f.kind === 'slash') for (const [dx, k] of [[-1, 0], [1, .15]]) { const e = Math.min(1, Math.max(0, q * 3 - k * 2)); const x0 = cx - 30 * dx, x1 = x0 + 60 * dx * e; line(x0, cy - 28, x1, cy - 28 + 56 * e, 7, `rgba(30,24,70,${1 - q})`); line(x0, cy - 28, x1, cy - 28 + 56 * e, 4, `rgba(96,200,255,${1 - q})`); line(x0, cy - 28, x1, cy - 28 + 56 * e, 1.5, `rgba(255,255,255,${1 - q})`); }
        glow(cx, cy, r * 1.5, r * 1.5, COL[f.kind], (1 - q) * .9);
        for (let i = 0; i < 12; i++) { const a = i * .524 + f.t0 * 7, rr = r * (i % 2 ? 1 : .65); px(cx + Math.cos(a) * rr - 1, cy + Math.sin(a) * rr * .8 - 1 + q * q * 14, q < .5 ? 3 : 2, q < .5 ? 3 : 2, i % 3 ? COL[f.kind] : '#fff'); }
      }
    }
    /* 魔物出手打在線上：火花往上噴、地面亮一下 */
    for (const f of S.flash) { const p = (T - f.t0) / .6; if (p >= 1) continue; glow(LANE_X[f.lane], HERO_Y - 10, 52, 30, f.slam ? '#60a0ff' : '#ff7020', 1 - p); for (let i = 0; i < 14; i++) { const a = (i * 37 % 14) / 14; px(LANE_X[f.lane] - 24 + a * 48 + Math.sin(i * 9) * 6 * p, HERO_Y - 4 - p * (20 + (i * 13 % 26)), 2, 3, i % 3 ? (f.slam ? '#b8d8ff' : '#ffb040') : '#fff'); } }
  }

  /* 雨：一次描完所有雨絲，比一條一條畫省很多；地上幾圈水花 */
  function rain(T) {
    const n = 170, x0 = -ox, y0 = -oy;
    g.strokeStyle = 'rgba(200,222,255,.55)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i * .618034) % 1, b = (i * .754877) % 1, y = y0 + (b * ch + T * (210 + a * 90)) % ch, x = x0 + ((a * cw - (y - y0) * .22) % cw + cw) % cw;
      g.moveTo(x, y); g.lineTo(x - 2.2, y + 9 + a * 5);
    }
    g.stroke();
    g.strokeStyle = 'rgba(214,232,255,.6)'; g.beginPath();
    for (let i = 0; i < 34; i++) {
      const p = (T * 1.6 + i * .37) % 1, c = Math.floor(T * 1.6 + i * .37), x = x0 + ((i * .618034 + c * .29) % 1) * cw, y = 160 + ((i * .754877 + c * .17) % 1) * 102, r = 1 + p * 5;
      g.moveTo(x + r, y); g.ellipse(x, y, r, r * .35, 0, 0, 7);
    }
    g.stroke();
  }

  function motes(T) {
    for (const p of particles(specs, T, true)) {
      if (p.halo) glow(Math.round(p.x), Math.round(p.y), p.halo, p.halo, p.c, p.a * .7);
      if (!p.s) continue; g.globalAlpha = Math.min(1, p.a); px(p.x, p.y, p.h === 2 ? 1 : p.s, p.h === 1 ? 1 : p.s, p.c); g.globalAlpha = 1;
    }
  }

  function draw(S, T) {
    g.save(); g.translate(ox, oy);
    g.drawImage(bg, -BLEED.x, -BLEED.y);
    const tools = { g, glow, px, still: still() };
    groundLight(S, T); lanes(S, T); monster(S, T); statusBack(tools, S, T, S.hx, HERO_Y); heroDraw(S, T); statusFront(tools, S, T, S.hx, HERO_Y, MON_Y);
    for (const [x, y, w, h] of parts) g.drawImage(front, x, y, w, h, x - BLEED.x, y - BLEED.y, w, h);
    effects(S, T); motes(still() ? 1.5 : T); if (mood === 'rain') rain(still() ? 1.5 : T); g.restore();
  }
  return { draw, resize, setRegion, setMonster, isDone, setHero: (w, b) => hero.set(w, b, mood), get mood() { return mood; }, attackDelay: hero.delay, get heroReady() { return hero.ready; }, get ready() { return !!mon?.frames; }, get monster() { return monKey; } };
}
