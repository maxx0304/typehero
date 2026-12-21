/* 掉裝備的「隱性保底」參數（老師 2026-12-21）：學生打了 100 場還沒有紫裝，所以連續掉了一定件數沒出紫（橙）就逐步提高、到上限必出。
   計數單位是「掉落件數」（不是場數；掉落率平均約 35%＋菁英必掉）。不顯示給學生。數字用 tools/nw-sim/loot-pity.mjs 模擬決定，要調改這裡。
   start：連續這麼多件沒出，下一件開始有機會被強制；hard：第 hard 件一定出（start～hard 之間機率線性加到 100%）。 */
export const LOOT_PITY = {
  purple: { start: 7, hard: 12 },
  orange: { start: 28, hard: 45 }
};
