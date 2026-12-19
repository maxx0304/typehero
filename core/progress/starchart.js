/* 星圖台的純規則（GDD §19.2）：只能點跟已亮星星相連的（每區一條鏈＝前一顆亮了才能點下一顆），
   一顆花 1 顆沒花的星星（nw.stars），隨時免費重置、全額退回。段（'5'）沒開時 starFx 回全 0，
   所以就算存檔裡有點過的紀錄，學生現在的戰鬥與獎勵也不會變。 */
import { STAR_BRANCHES, STAR_NODES } from '../../data/starchart.js';

/** 存檔裡的已亮清單整理：只留認得的、每區只留從第一顆開始連續的那段（跳著亮的不算） */
export const cleanStarLit = lit => {
  const set = new Set(Array.isArray(lit) ? lit.filter(id => STAR_NODES[id]) : []);
  const out = [];
  for (const b of STAR_BRANCHES) for (const n of b.nodes) { if (!set.has(n.id)) break; out.push(n.id); }
  return out;
};
export const canLight = (nw, id) => {
  const n = STAR_NODES[id]; if (!n) return false;
  const lit = cleanStarLit(nw.starLit);
  return !lit.includes(id) && (!n.need || lit.includes(n.need)) && (nw.stars || 0) >= 1;
};
/** 點亮一顆；成功回 true（扣 1 顆星星），不行就什麼都不動回 false */
export function lightStar(nw, id) {
  if (!canLight(nw, id)) return false;
  nw.starLit = [...cleanStarLit(nw.starLit), id]; nw.stars -= 1; return true;
}
/** 免費重置：退回全部星星，回退了幾顆 */
export function resetStars(nw) {
  const n = cleanStarLit(nw.starLit).length;
  nw.starLit = []; nw.stars = (nw.stars || 0) + n; return n;
}
/** 已亮星星的效果加總；on＝星圖段開了沒（呼叫端傳 stageOpen('5')），沒開一律全 0 */
export function starFx(nw, on) {
  const fx = { dmg: 0, perfect: 0, dodgeNext: 0, defHeal: 0, coin: 0 };
  if (!on || !nw) return fx;
  for (const id of cleanStarLit(nw.starLit)) for (const k in fx) fx[k] += STAR_NODES[id].fx[k] || 0;
  return fx;
}
