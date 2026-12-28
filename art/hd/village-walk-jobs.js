// 可走路村莊要算的圖（village-walk）。Worker 與「沒有 Worker 的主畫面」跑同一套：一次只做一小步，算好一件送一件。
import { groundSteps, T, MX, MY, BASE_W, BASE_H } from './village-walk-ground.js';
import { SIZE, building, tree, prop, PROP_KEYS, scenery, SCENERY_KEYS, fountain, gate } from './village-walk-build.js';
import { WALK_DIRS } from './hero-walk.js';
import { npcCell, heroCell } from './village-walk-npc.js';
import { loadCache, saveCache } from './village-walk-cache.js';
import { VILLAGE as V } from '../../data/village.js';

/* 地面、建築、道具的畫法一改就要加一號，不然第二次進村還是舊圖 */
export const ART_VER = 'walk-5';
export const CW = 256, CH = 192;
export const chunkKeys = () => { const l = []; for (let y = 0; y < BASE_H; y += CH) for (let x = 0; x < BASE_W; x += CW) l.push(`g:${x}:${y}`); return l; };
export const spriteKeys = () => [...Array.from({ length: 6 }, (_, i) => `tree${i}`), 'low0', 'low1', 'low2', ...PROP_KEYS.map(k => `prop:${k}`), ...SCENERY_KEYS.map(k => `deco:${k}`), 'fountain', 'gate'];
export const charKeys = () => ['hero', ...V.npcs.map(n => 'npc:' + n.id)].flatMap(who => WALK_DIRS.flatMap(d => [0, 1, 2, 3, 's'].map(i => `${who}:${d}:${i}`)));

/* 靜態陰影：建築、樹、道具腳下，烤進地面底圖 */
export function shadowList(trees) {
  const at = (tx, ty) => [MX + tx * T, MY + ty * T];
  return [
    ...V.buildings.map(b => { const [x, y] = at(b.x + 1.9, b.y + 3); return [x, y - 6, 92, 22]; }),
    ...trees.map(([tx, ty]) => { const [x, y] = at(tx + .66, ty + 1); return [x, y - 6, 34, 11]; }),
    ...V.decor.filter(d => d.k !== 'flowers').map(d => { const [x, y] = at(d.x + .6, d.y + 1); return [x, y - 4, d.k === 'lamp' ? 16 : 22, 7]; }),
    [...at(V.plaza.x + .2, V.plaza.y + 1), 70, 20], [...at(16, 22), 80, 16]
  ];
}

function* make(key, { trees, heroLook }) {
  const [a, b, c, d] = key.split(':'), step = i => (i === 's' ? null : +i);
  if (a === 'g') return yield* groundSteps(shadowList(trees), [+b, +c, Math.min(CW, BASE_W - +b), Math.min(CH, BASE_H - +c)]);
  if (a === 'b') return yield* building(b, c);
  if (a === 'prop') return prop(b);
  if (a === 'deco') return scenery(b);
  if (a === 'hero') return heroCell(heroLook, b, step(c));
  if (a === 'npc') return npcCell(b, c, step(d));
  if (key === 'fountain') return fountain();
  if (key === 'gate') return gate();
  return a.startsWith('low') ? tree(+a.slice(3), true) : tree(+a.slice(4));
}

/** send(msg) 把成品交出去；回傳 want(keys)：照順序做，已經做過或正在排的不重做 */
export function runner(input, send) {
  const queue = [], seen = new Set(), made = new Map();
  let busy = false, cache = null, dirty = false, saveAt = 0;
  const ready = loadCache(ART_VER).then(m => { cache = m || new Map(); send({ cached: cache.size }); });
  const later = () => new Promise(r => setTimeout(r));
  async function pump() {
    if (busy) return; busy = true;
    await ready;
    /* 第二次進村：存好的先送，畫面立刻完整；人物沒存，排後面算 */
    if (cache.size) queue.sort((a, b) => (b === 'hero:down:s') - (a === 'hero:down:s') || cache.has(b) - cache.has(a));
    while (queue.length) {
      const key = queue.shift();
      try {
        let img = cache.get(key);
        if (!img) {
          const it = make(key, input); let r = it.next();
          while (!r.done) { await later(); r = it.next(); }
          img = r.value;
          /* 人物正在改版，而且很快就畫好，不存 */
          if (!/^(hero|npc):/.test(key)) { cache.set(key, img); dirty = true; }
          await later();
        }
        send({ key, img });
      } catch (e) { send({ error: `${key}：${e.message}` }); }
    }
    busy = false; send({ idle: true });
    if (dirty) { clearTimeout(saveAt); saveAt = setTimeout(() => { dirty = false; saveCache(ART_VER, cache); }, 800); }
  }
  return keys => { for (const k of keys) if (!seen.has(k)) { seen.add(k); queue.push(k); } pump(); };
}
