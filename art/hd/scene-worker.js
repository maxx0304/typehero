// HD-2D 場景在背景算：建靜態層要幾百毫秒，放在 Worker 主畫面就不會卡。收 {id, region, mon}，回 {id, w, h, data, ms}。
import { buildScene, compose } from './scene.js';

/* 別的檔可能還在做：載不到就少那幾樣，不讓整個 Worker 掛掉 */
const load = (path, name) => import(path).then(m => m[name] || {}).catch(() => ({}));
const tables = Promise.all([
  ...['a', 'b', 'village', 'world'].map(k => load(`./scenes-${k}.js`, 'DEFS')),
  load('./monsters-a.js', 'HM_A'), load('./monsters-b.js', 'HM_B')
]).then(([a, b, v, w, ha, hb]) => ({ defs: { ...a, ...b, ...v, ...w }, mons: { ...ha, ...hb } }));
const built = new Map();

onmessage = async ({ data: { id, region, mon, split, wide, frames, hero } }) => {
  try {
    /* 主角動作格：一格一次完整打光，一樣放背景算 */
    if (hero) {
      const v = (await import('./hero-battle.js')).renderHero(hero);
      return postMessage({ id, v }, Object.values(v).flat().map(f => f.data.buffer));
    }
    const { defs, mons } = await tables, t0 = performance.now();
    /* 魔物動作格一格要幾十毫秒，也在這裡算；anim.js 別人在改，用到才載 */
    if (frames) {
      const v = (await import('./anim.js')).build(mon, mons[mon]);
      return postMessage({ id, v }, Object.values(v.frames).flat().map(f => f.data.buffer));
    }
    const key = region + (wide ? ':wide' : '');
    if (!built.has(key)) built.set(key, buildScene(defs[region], { wide }));
    /* 戰鬥畫面要把魔物夾在底圖和前景中間：底圖不含前景，前景圖層原樣交回 */
    if (split) {
      const sc = built.get(key), base = compose({ ...sc, front: null }), front = sc.front.slice();
      return postMessage({ id, w: base.w, h: base.h, data: base.data, front, ms: Math.round(performance.now() - t0) }, [base.data.buffer, front.buffer]);
    }
    let s = null; try { s = mons[mon]?.() || null; } catch (e) { console.warn('這隻魔物還畫不出來', mon, e); }
    const img = compose(built.get(key), s);
    postMessage({ id, w: img.w, h: img.h, data: img.data, ms: Math.round(performance.now() - t0) }, [img.data.buffer]);
  } catch (e) { postMessage({ id, error: String(e) }); }
};
