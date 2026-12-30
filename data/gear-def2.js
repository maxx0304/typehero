/* 新防禦公式與縮小後的防具基底（docs/GEAR-SPEC.md §2.2～2.3）。旗標 AFFIX_ON 開才用；純資料，公式在 core/gear/def2.js。 */
export const DEF2 = {
  W: { armor: 3, helm: 1.5, gloves: 1, boots: 2 },   // 部位權重；護腳 2（2026-12-30，原 1）：護腳只剩防禦，1 的話灰綠護腳強化一級會被四捨五入吃掉
  DU: 0.55, K: 30, C: 100, CAP: 0.18,   // 減傷 ＝ min(CAP, 防禦 ÷ (防禦 ＋ K×魔物等級 ＋ C))
  DQ: { gray: 1, green: 1.25, blue: 1.6, purple: 2.0, orange: 2.6, gold: 2.7 },   // 防禦專用品質倍率
  FLAT_K: 0.03, FLAT_MAX: 0.5, PCT_MAX: 0.5,   // 兩層防禦（GEAR-SPEC §3b）：固定扣除 ＝ min(一招×FLAT_MAX, FLAT_K×難度傷害倍率×防禦)，再乘 (1－min(PCT_MAX, 減傷詞條%))
  HP_W: 1.2, SH0: 0.05, SH_W: 0.02   // 頭盔生命、護手舉盾
};
