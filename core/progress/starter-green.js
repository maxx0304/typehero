/* 主線 1-7 的綠色初心武器：漏發的補一把，每人一次。為什麼有這個檔：掉裝備（v3.18.9）上線前就過 1-7 的人沒拿到；
   過關時背包滿的人以前直接換成字元，現在先欠著，有空位再給。
   給過沒有記在 nw.quest.sg（舊版程式會原樣留著 quest 裡不認得的鍵）。存檔看不出是漏發還是自己分解掉，所以分解過的人也會再拿一把（老師 2026-12-31 同意）。 */
import { addLoot } from '../gear/loot.js';
import { lootOn } from '../gear/formula.js';
import { LV_BY_COLOR } from '../../data/gear-loot.js';

/**
 * 在 checkQuests 發完獎勵之後呼叫。
 * @param {any} nw
 * @returns {''|'given'|'has'|'full'}  given／has＝記號剛寫好、要存檔；full＝背包滿了，下次再試
 */
export function settleStarterGreen(nw) {
  if (!lootOn() || !nw.starter || nw.quest.sg || !nw.quest.done.includes('1-7')) return '';
  const k = 'w_' + nw.starter;
  if ((nw.gear || []).some(g => g.k === k && g.c === 'green')) { nw.quest.sg = 1; return 'has'; }
  if (addLoot(nw, { k, c: 'green', lv: LV_BY_COLOR.green, r: 50 }) === 'full') return 'full';
  nw.quest.sg = 1; return 'given';
}
