/* 困難模式的節奏表（docs/SPEC-HARD-TEMPO.md §0.00 第三版；老師 2026-12-22 決定）。數字只放這裡；旗標 HARD_TEMPO_ON／HARD_COMBO_ON 在 config/flags.js，預設開（可關）。
   魔物等級 +10 是在這裡（lvPlus），血量與單下傷害公式本來就吃等級，所以下面的 hpMul／dmgMul 是「Lv+10 之後」再乘（強度線不重新發明）。
   間隔 ＝ max(atkInterval(Lv+10)×iv×ivS，讀條×durMul＋minGap)：ivS 0.30 讓每一格都撞到下限，所以實際間隔＝讀條 ×0.65＋2.5 秒（草原約 9.3～10.3、森林 8.4～9.3 秒，是困難的絕對秒數，不是對一般的倍率）。
   防禦減傷分母仍用基準等級（困難不用 Lv+10 去算）；經驗與字元 ×1.0（等級已經把獎勵拉高），素材 ×1.5、掉裝備 ×1.4 仍在 data/difficulty.js。 */
import { COAST_HARD } from './coast.js'; export const HARD_TEMPO = {
  lvPlus: 10,
  hpMul: { grass: 1.3, forest: 1.2, coast: COAST_HARD.hpMul }, dmgMul: 1.4,   // 草原用 ×1.3（規格 ×1.4 會讓中位手速★5 的 TTK 剛好 240 秒），森林 ×1.2
  iv: { grass: [0.82, 0.78, 0.74, 0.70, 0.66], forest: [0.88, 0.85, 0.82, 0.80, 0.78], coast: COAST_HARD.iv }, ivS: 0.30, durMul: 0.65, minGap: 2.5,
  expMul: 1, rewardMul: 1,
  chainP: { grass: [0, 0.10, 0.20, 0.25, 0.30], forest: [0, 0, 0, 0, 0], coast: COAST_HARD.chainP },   // 連擊機率（取代原招）；森林這版不做連擊
  comboGap: 2.0,   // 兩下出手相隔（秒）；第 2 下的紅線在第 1 下出手前 1.0 秒亮（預警 3.0 秒）。測試發現閃避成功率掉到 40% 以下，先把這個拉到 2.4
};
/* 草原魔物專屬連擊（每隻一個，連打兩下）：mul＝兩下各自的傷害倍率（乘在該魔物原本單下上）；second＝第 2 下怎麼出：side＝左或右路隨機紅線、slam＝全場重壓（×1.5，要 Alt） */
export const HARD_COMBO = {
  coo: { name: '連環啄', mul: [0.7, 0.7], second: 'side' },
  frog: { name: '舌頭連彈', mul: [0.9, 0.9], second: 'side' },
  shroom: { name: '連跳壓', mul: [1, 1], second: 'slam' },
};
