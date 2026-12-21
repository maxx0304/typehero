/* 魔物掉強化石（老師 2026-12-21：只有困難打贏才會掉；+6 起的強化要靠這個補材料，所以高段的強化石以困難為主）。數字只放這裡，要調改這裡。
   · 只有 data/difficulty.js 的 ustDrop 為 true 的難度（困難）才擲；一般模式 0。輸、逃走不擲。
   · 一場最多 1 顆（每場上限）。沒有「每日上限」：期望每場約 0.4 顆，一天打不了幾場，不另外記數，也不用動存檔。
   · 機率隨星級：★1 0.30、每高 1 星 +0.04（★5 0.46），平均約 0.38／場，打 30 場困難約 11 顆；菁英打贏 0.70。
   · 顏色看區域；菁英把灰換成綠。★4 以上從灰／綠各挪 UST_DROP_STAR_BLUE 到藍。灰＋綠＋藍加起來 100。
     草原以灰為主、森林以綠為主，更後面的區域藍的比例提高（強化石最高只有藍）。 */
export const UST_DROP_BASE = 0.30;
export const UST_DROP_PER_STAR = 0.04;
export const UST_DROP_ELITE = 0.70;
export const UST_DROP_MAX = 1;
export const UST_DROP_STAR_BLUE = 5;
export const UST_DROP_ODDS = {
  grass: { gray: 80, green: 20, blue: 0 },
  forest: { gray: 25, green: 65, blue: 10 },
  late: { gray: 10, green: 55, blue: 35 }   // 森林之後的區域
};
