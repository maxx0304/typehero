/* 打贏掉裝備的機率（老師 2026-12-30）：先骰這場掉幾件，再一件一件各自骰顏色。保底只有「至少 1 件」，顏色可能是灰。
   另有紫／橙隱性保底（data/loot-pity.js）。獨立一檔：快取規則 R6（舊檔不新增被別的舊檔 import 的名稱）。 */

/** 掉 1／2／3 件的機率。一般平均 1.5 件、困難 1.7 件、菁英 2.15 件。幸運詞條放大「2 件以上」那一段 */
export const DROP_COUNT = {
  normal: [0.60, 0.30, 0.10],
  hard: [0.45, 0.40, 0.15],
  elite: [0, 0.85, 0.15]
};

/** 每個星級的顏色機率（％；金色不從魔物掉）。elite＝菁英那一列。綠好掉、藍次之，紫與橙留給後期拼 */
export const COLOR_ODDS = {
  1: { gray: 40, green: 45, blue: 15 },
  2: { gray: 28, green: 47, blue: 22, purple: 3 },
  3: { gray: 18, green: 45, blue: 30, purple: 6, orange: 1 },
  4: { gray: 10, green: 45, blue: 33, purple: 10, orange: 2 },
  5: { gray: 5, green: 40, blue: 35, purple: 15, orange: 5 },
  elite: { green: 30, blue: 40, purple: 22, orange: 8 }
};

/** 詞條傾向：這隻魔物掉的裝備，下面幾個詞條的抽中權重 ×LEAN_MUL（部位、品質門檻照舊；抽不到的部位就沒有傾向） */
export const LEAN_MUL = 3;
export const AFFIX_LEAN = {
  coo: ['crit', 'critd', 'first', 'dodge'],
  shroom: ['hp', 'hp_pct', 'leech', 'recoup'],
  frog: ['slow', 'freeze', 'shield', 'cleanse'],
  wolf: ['burn', 'atk_pct', 'execute', 'def_pct']
};
