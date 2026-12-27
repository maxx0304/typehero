// HD-2D 戰鬥樣品的舞台：場景底圖、三線紅藍預警、魔物動作格、主角、光效。只管畫，狀態由 hd2d-battle.js 給。
import { light, toCanvas } from '../../art/hd/core.js';
import { buildScene, compose, particles, layer } from '../../art/hd/scene.js';
import { heroBack, flip } from '../../art/hd/hero-a.js';

export const W = 480, H = 270;
/* 主角三線的中心、魔物與主角的腳底：主角站得比魔物低，中線才只蓋到腳 */
export const LANE_X = [180, 240, 300], MON_Y = 206, HERO_Y = 266;
const load = (path, name) => import(path).then(m => m[name] || m).catch(e => { console.warn('載不到', path, e.message); return {}; });

export async function loadArt() {
  const [a, b, c, ha, hb, anim] = await Promise.all([
    load('../../art/hd/scenes-a.js', 'DEFS'), load('../../art/hd/scenes-b.js', 'DEFS'), Promise.resolve({}),
    load('../../art/hd/monsters-a.js', 'HM_A'), load('../../art/hd/monsters-b.js', 'HM_B'), import('../../art/hd/anim.js').catch(() => null)
  ]);
  return { defs: { ...a, ...b, ...c }, mons: { ...ha, ...hb }, anim };
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* 圖層是預乘 alpha，貼到畫布前要除回來 */
function layerCanvas(L) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < d.length; i += 4) { const a = L[i + 3]; if (!a) continue; for (let j = 0; j < 3; j++) d[i + j] = L[i + j] / a; d[i + 3] = a * 255; }
  return toCanvas({ w: W, h: H, data: d });
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
/* 動作格是用預設燈光烘的，這裡照場景的主光色與暗部色再染一次，才像站在同一個地方 */
function tint(img, look) {
  const t = rgb(look.tint), s = rgb(look.shadow), d = new Uint8ClampedArray(img.data);
  let bottom = 0, top = img.h;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if (d[(y * img.w + x) * 4 + 3]) { bottom = y; if (y < top) top = y; }
  for (let y = top; y <= bottom; y++) {
    const low = Math.max(0, (y - top) / Math.max(1, bottom - top) - .45) * .45;
    for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4; if (!d[i + 3]) continue; for (let j = 0; j < 3; j++) { const c = d[i + j] * (1 - .22 * (1 - t[j] / 255)); d[i + j] = c + (s[j] - c) * low; } }
  }
  return { c: toCanvas({ w: img.w, h: img.h, data: d }), bottom };
}

export function createStage(cv, art, { still }) {
  const g = cv.getContext('2d'), bgs = new Map(), monCache = new Map(), heroCache = new Map(), halos = new Map();
  const lit = canvas(200, 160), lg = lit.getContext('2d');
  let def, bg, front, mon = null, specs = [], region = '', monKey = '', job = 0;

  /* 底圖丟給 Worker 算（主畫面算一次要 0.2～0.5 秒）；不支援就自己算 */
  let worker = null, wid = 0; const waiting = new Map();
  const local = k => { const sc = buildScene(art.defs[k]); return { bg: toCanvas(compose({ ...sc, front: layer() })), front: layerCanvas(sc.front) }; };
  try {
    worker = new Worker(new URL('../../art/hd/scene-worker.js', import.meta.url), { type: 'module' });
    /* waiting 的值是 [名字, 收到結果時做什麼, Worker 做不出來時的退路] */
    worker.onmessage = ({ data }) => { const w = waiting.get(data.id); waiting.delete(data.id); if (!w) return; if (data.error) w[2](); else w[1](data.v || { bg: toCanvas(data), front: layerCanvas(data.front) }); };
    worker.onerror = () => { worker = null; for (const w of waiting.values()) w[2](); waiting.clear(); };
  } catch { worker = null; }
  const load1 = k => worker ? new Promise(ok => { waiting.set(++wid, [k, ok, () => ok(local(k))]); worker.postMessage({ id: wid, region: k, split: true }); }) : Promise.resolve(local(k));
  async function setRegion(k) {
    if (!bgs.has(k)) bgs.set(k, await load1(k));
    region = k; def = art.defs[k]; specs = def.fx || [];
    ({ bg, front } = bgs.get(k)); heroCache.clear();
  }
  /* 先放靜態圖，動作格一格一格算（每格讓出主執行緒），算好就換上 */
  function setMonster(k) {
    monKey = k; const key = region + '/' + k, mine = ++job;
    if (monCache.has(key)) { mon = monCache.get(key); return; }
    let still0; try { still0 = tint(light(art.mons[k]()), def.look); } catch (e) { console.warn('魔物畫不出來', k, e); mon = null; return; }
    mon = { w: still0.c.width, h: still0.c.height, ox: (still0.c.width - 96) / 2, frames: null, idle: still0 };
    const look = def.look, done = v => {
      if (mine !== job || !v) return;
      const flat = Object.keys(v.frames).flatMap(n => v.frames[n].map((f, i) => [n, i, f])), frames = {};
      /* 染色分批，26 格一次做會卡 */
      const paintNext = () => {
        if (mine !== job) return;
        const t0 = performance.now();
        while (flat.length && performance.now() - t0 < 12) { const [n, i, f] = flat.shift(); (frames[n] ||= [])[i] = { ...tint(f, look), ms: f.ms }; }
        if (flat.length) return setTimeout(paintNext, 4);
        mon = { w: v.w, h: v.h, ox: v.ox, frames, idle: frames.idle[0] }; monCache.set(key, mon);
      };
      paintNext();
    };
    if (worker) { waiting.set(++wid, [k, done, () => done(localFrames(k))]); worker.postMessage({ id: wid, mon: k, frames: true }); } else setTimeout(() => done(localFrames(k)), 30);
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

  function hero(weapon, body, face) {
    const k = [weapon, body, face].join();
    if (!heroCache.has(k)) {
      let s = heroBack({ weapon, body, ...(body === 'f' ? { armor: '#b8506a', hair: '#e8b64c', style: 'long' } : {}) });
      if (face > 0) s = flip(s);
      heroCache.set(k, toCanvas(light(s, def.look)));
    }
    return heroCache.get(k);
  }
  /* 弓口、杖頭、刀尖在主角圖上的位置；面向右邊時左右鏡射 */
  const TIP = { staff: [13, 19], bow: [5, 39], dagger: [66, 37] };
  function tip(weapon, lane) { const [x, y] = TIP[weapon], face = lane === 0 ? 1 : -1; return [LANE_X[lane] - 40 + (face > 0 ? 79 - x : x), HERO_Y - 77 + y]; }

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
  const lanePath = i => { const top = MON_Y + 6, far = 36, near = 60; g.beginPath(); g.moveTo(240 + (i - 1.5) * far, top); g.lineTo(240 + (i - .5) * far, top); g.lineTo(240 + (i - .5) * near, H); g.lineTo(240 + (i - 1.5) * near, H); g.closePath(); };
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
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .45; g.drawImage(lit, x, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
  }

  function heroDraw(S, T) {
    const lx = S.hx, face = S.lane === 0 ? 1 : -1, img = hero(S.weapon, S.body, face);
    g.fillStyle = 'rgba(10,6,28,.55)'; g.beginPath(); g.ellipse(lx, HERO_Y - 1, 22, 4.5, 0, 0, 7); g.fill();
    px(lx - 17, HERO_Y + 1, 34, 2, '#ffd24a');
    if (S.down) { g.save(); g.filter = 'grayscale(1) brightness(.7)'; g.translate(lx, HERO_Y - 12); g.rotate(Math.PI / 2 * -face); g.drawImage(img, -40, -46); g.restore(); return; }
    const since = T - S.atkAt, recoil = since < .2 ? -Math.sin(since / .2 * Math.PI) * 5 : 0, hurt = T - S.hurtAt;
    const bob = still() ? 0 : Math.sin(T * 4) > 0 ? 0 : 1, shake = !still() && hurt < .35 ? Math.round(Math.sin(T * 80) * 3) : 0;
    const x = Math.round(lx - 40 + shake), y = Math.round(HERO_Y - 77 + bob - recoil * .6);
    if (still() || !(hurt < .4 && Math.floor(T * 20) % 2)) g.drawImage(img, x, y);
    if (hurt < .5) glow(lx, HERO_Y - 40, 34, 40, '#ff3020', (.5 - hurt) * 1.4);
    if (S.shieldUntil > T) {
      glow(lx, HERO_Y - 36, 44, 48, '#60b0ff', .45); g.strokeStyle = 'rgba(190,230,255,.95)'; g.lineWidth = 2; g.beginPath(); g.ellipse(lx, HERO_Y - 36, 33, 42, 0, 0, 7); g.stroke();
    }
    const [tx, ty] = tip(S.weapon, S.lane);
    if (S.weapon === 'staff') glow(tx, ty, 14, 14, COL.bolt, .55);
  }

  function effects(S, T) {
    const cx = 240, cy = MON_Y - 34;
    for (const f of S.fx) {
      const t = T - f.t0, p = Math.min(1, t / f.fly), q = (t - f.fly) / .45;
      if (t < 0 || q > 1) continue;
      const [sx, sy] = tip(f.weapon, f.lane), x = sx + (cx - sx) * p, y = sy + (cy - sy) * p;
      if (p < 1) {
        if (f.kind === 'bolt') { for (let i = 1; i < 6; i++) { const u = Math.max(0, p - i * .05); glow(sx + (cx - sx) * u, sy + (cy - sy) * u, 10 - i, 10 - i, COL.bolt, .8 - i * .12); } glow(x, y, 20, 20, COL.bolt, 1); px(x - 2, y - 2, 5, 5, '#fff'); }
        if (f.kind === 'arrow') { const ux = (cx - sx), uy = (cy - sy), l = Math.hypot(ux, uy); line(x - ux / l * 18, y - uy / l * 18, x, y, f.big ? 4 : 2, f.big ? '#ffd24a' : '#f4f8ff'); px(x - 1, y - 1, 3, 3, '#fff'); glow(x, y, 14, 14, COL.arrow, .8); }
        /* 貼地跟著走的光 */
        glow(x, MON_Y + (HERO_Y - MON_Y) * (1 - p), 30, 9, COL[f.kind] || COL.hit, .65);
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

  function motes(T) {
    for (const p of particles(specs, T)) {
      if (p.halo) glow(Math.round(p.x), Math.round(p.y), p.halo, p.halo, p.c, p.a * .7);
      if (!p.s) continue; g.globalAlpha = Math.min(1, p.a); px(p.x, p.y, p.h === 2 ? 1 : p.s, p.h === 1 ? 1 : p.s, p.c); g.globalAlpha = 1;
    }
  }

  function draw(S, T) {
    g.drawImage(bg, 0, 0);
    groundLight(S, T); lanes(S, T); monster(S, T); heroDraw(S, T);
    g.drawImage(front, 0, 0);
    effects(S, T); motes(still() ? 1.5 : T);
  }
  return { draw, setRegion, setMonster, isDone, get ready() { return !!mon?.frames; }, get monster() { return monKey; } };
}
