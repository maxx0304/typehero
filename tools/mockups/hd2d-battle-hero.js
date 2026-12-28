// HD-2D 戰鬥樣品的主角：播放動作格、算出手點在畫面上的位置。
import { heroPoses } from '../../art/hd/hero-a.js';
import { relight } from '../../art/hd/scene-mood.js';
import { EMIT, lookOf, renderHero } from '../../art/hd/hero-battle.js';

const PAD_X = 32, PAD_T = 12, W = 80 + PAD_X * 2;

export function createHero(ask) {
  const cache = new Map();
  let now = '', frames = null;
  const canvasOf = (f, mood) => {
    const img = relight({ w: f.w, h: f.h, data: new Uint8ClampedArray(f.data) }, mood, { scenery: false }), c = document.createElement('canvas'); c.width = f.w; c.height = f.h;
    c.getContext('2d').putImageData(new ImageData(img.data, f.w, f.h), 0, 0); return { c, ms: f.ms };
  };
  /* 每格一塊草稿畫布畫一下：第一次上傳在這裡付掉，不留到出手那一刻 */
  const scratch = document.createElement('canvas').getContext('2d'); scratch.canvas.width = scratch.canvas.height = 4;
  function set(weapon, body, mood = 'day') {
    const key = now = [weapon, body, mood].join(); frames = cache.get(key) || null; if (frames) return;
    const look = lookOf(weapon, body);
    ask({ hero: key }, { hero: look }, () => renderHero(look), v => {
      /* 上色分批，一次做完會卡一下 */
      const todo = Object.entries(v).flatMap(([a, list]) => list.map((f, i) => [a, i, f])), out = {};
      const next = () => {
        const t0 = performance.now();
        while (todo.length && performance.now() - t0 < 8) { const [a, i, f] = todo.shift(), done = canvasOf(f, mood); scratch.drawImage(done.c, 0, 0); (out[a] ||= [])[i] = done; }
        if (todo.length) return setTimeout(next, 4);
        cache.set(key, out); if (now === key) frames = out;
      };
      next();
    });
  }
  const at = (list, ms) => { for (const f of list) { if (ms < f.ms) return f; ms -= f.ms; } return null; };
  function pick(S, T, still) {
    if (S.down) return still || T - S.downAt > .26 ? frames.down[1] : frames.down[0];
    if (S.over) return still ? frames.victory[2] : at(frames.victory, (T - S.winAt) * 1000) || frames.victory[2];
    const hurt = at(frames.hurt, (T - S.hurtAt) * 1000); if (hurt) return hurt;
    const atk = at(frames.attack, (T - S.atkAt) * 1000);
    if (atk) return still ? frames.attack[EMIT[S.weapon].frame] : atk;
    if (still) return frames.idle[0];
    return at(frames.idle, T * 1000 % frames.idle.reduce((a, f) => a + f.ms, 0));
  }
  /* 左線的主角在魔物左邊，整張鏡射成面向右 */
  function draw(g, S, T, x, y, look, still) {
    if (!frames) return;
    const f = pick(S, T, still), dx = Math.round(x - 40 - PAD_X), dy = y - 77 - PAD_T;
    if (S.lane !== 0) return g.drawImage(f.c, dx, dy);
    g.save(); g.translate(dx + W, dy); g.scale(-1, 1); g.drawImage(f.c, 0, 0); g.restore();
  }
  function emit(weapon, lane, x, y) {
    const e = EMIT[weapon], flip = lane === 0, pos = (px, py) => [x - 40 + (flip ? 79 - px : px), y - 77 + py];
    return { at: pos(e.x, e.y), deg: flip ? 540 - e.deg : e.deg, idle: e.idle && pos(...e.idle) };
  }
  const delay = weapon => heroPoses(weapon, 'attack').slice(0, EMIT[weapon].frame).reduce((a, p) => a + p.ms, 0) / 1000;
  return { set, draw, emit, delay, get ready() { return !!frames; } };
}
