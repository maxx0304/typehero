/* 掉裝備旗標（__NW_LOOT__）開了才用的平衡數字（BALANCE-GEAR-LOOP §6.1、§6.2，N=200 模擬的建議值，老師還沒同意）。
   獨立一檔：data/std-secs.js 是行數只准降不准升的舊檔。 */
/* 新裝備下森林 ★5 血量 ×1.10 後的標準秒數；其他格照 STD_SECS */
export const STD_SECS_LOOT = {
  'forest:shroom': [218, 234, 242, 260, 316], 'forest:coo': [178, 205, 214, 238, 282], 'forest:wolf': [231, 250, 271, 275, 343]
};
/** 森林 ★5 的魔物血量倍率 */
export const FOREST5_HP_LOOT = 1.10;

/* 傷害上限 2026-12-30 拿掉了（老師決定）。這兩個名字留一版，給快取到舊 stats.js 的頁面（R6），下一版刪 */
export const GEAR_CAP_LOOT = { grass: 9, forest: 9 };
export const GEAR_CAP_LOOT_DEFAULT = 9;

/* 背包上限。老師 2026-12-14 決定背包 60→100 件（不做郵筒、不新增存檔欄位）。
   分兩步：先讓「整理存檔」認得到 100 件（GEAR_KEEP_MAX，已上線），再把新增裝備的上限（data/gear.js 的 GEAR_MAX）改成 100（2026-12-30）。為什麼：Pages 快取會讓少數學生跑到舊版程式，舊的 cleanGear 會把超過 60 件的存檔砍到 60 件、多的就永遠消失；
   先讓所有人的程式都認得 100，再讓大家能存到 100，這個風險就沒有了。
   放在這個新檔（不放 data/gear.js）：既有檔新增 export、又被既有檔 import，舊快取會讓整個遊戲載入失敗（R6）。 */
export const GEAR_KEEP_MAX = 100;
/** 背包快滿的提醒線：上限的 9 成（上限 100 時是 90 件）。結算與背包提醒「去鐵匠鋪分解」 */
export const nearFull = max => Math.ceil(max * 0.9);
