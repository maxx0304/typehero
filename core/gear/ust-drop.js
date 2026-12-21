/* 魔物掉強化石（困難才擲）。規則與數字在 data/ust-drop.js。純函式，亂數由呼叫端注入。 */
import { UST_COLORS, UST_ID } from '../../data/ust.js';
import { UST_DROP_BASE, UST_DROP_PER_STAR, UST_DROP_ELITE, UST_DROP_MAX, UST_DROP_STAR_BLUE, UST_DROP_ODDS } from '../../data/ust-drop.js';

/**
 * 打贏一場之後，魔物掉不掉強化石。掉了直接加進 nw.mats。
 * @param {any} nw
 * @param {{ win: boolean, rk: string, star: number, elite?: boolean }} run
 * @param {() => number} [rnd]  回 0～1，測試用固定種子注入
 * @param {{ ustDrop?: boolean }} [diff]  data/difficulty.js 的難度；沒有 ustDrop（一般）不掉
 * @returns {{ id: string, color: string, n: number } | null}
 */
export function rollUstDrop(nw, run, rnd = Math.random, diff = {}) {
  if (!diff.ustDrop || !run.win) return null;
  const star = Math.max(1, Math.min(5, run.star | 0 || 1));
  const p = run.elite ? UST_DROP_ELITE : UST_DROP_BASE + UST_DROP_PER_STAR * (star - 1);
  if (rnd() >= p) return null;
  const o = { ...(UST_DROP_ODDS[run.rk] || UST_DROP_ODDS.late) };
  if (run.elite) { o.green += o.gray; o.gray = 0; }
  if (star >= 4) { const t = Math.min(UST_DROP_STAR_BLUE, o.gray + o.green), f = o.gray >= t ? 'gray' : 'green'; o[f] -= t; o.blue += t; }
  let x = rnd() * (o.gray + o.green + o.blue), color = 'blue';
  for (const c of UST_COLORS) { if ((x -= o[c]) < 0) { color = c; break; } }
  const id = UST_ID[color], n = UST_DROP_MAX;
  nw.mats = nw.mats || {}; nw.mats[id] = (nw.mats[id] || 0) + n;
  return { id, color, n };
}
