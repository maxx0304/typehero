/* batch-2 F 新增稱號的解鎖條件（資料列在 data/words-extra.js）：全部看既有存檔欄位，
   老玩家進遊戲下一次 checkWords 就會補發，不用新欄位、不用遷移。 */
/** @type {Record<string, { test: (n: any) => boolean }>} */
export const WORD_FN_EXTRA = {
  expert: { test: n => n.hr >= 15 },
  master: { test: n => n.hr >= 40 },
  wins100: { test: n => n.stat.wins >= 100 },
  dodge100: { test: n => n.stat.dodgeOk >= 100 },
  def100: { test: n => n.stat.defOk >= 100 },
  dex10: { test: n => Object.values(n.dex || {}).some(v => v >= 10) },
  dex50: { test: n => Object.values(n.dex || {}).some(v => v >= 50) },
  perfect10: { test: n => (n.perfect || 0) >= 10 },
  forgeup10: { test: n => ((n.forge && n.forge.ups) || 0) >= 10 },
  elite10: { test: n => ((n.elite && n.elite.won) || 0) >= 10 },
  hard1: { test: n => ((n.stat && n.stat.hardWins) || 0) >= 1 },
  hard10: { test: n => ((n.stat && n.stat.hardWins) || 0) >= 10 },
  hard30: { test: n => ((n.stat && n.stat.hardWins) || 0) >= 30 },
  spend1000: { test: n => ((n.shop && n.shop.spent) || 0) >= 1000 },
  peak: { test: n => n.hr >= 50 },
  wins300: { test: n => n.stat.wins >= 300 },
  dodge300: { test: n => n.stat.dodgeOk >= 300 },
  def300: { test: n => n.stat.defOk >= 300 },
  perfect50: { test: n => (n.perfect || 0) >= 50 },
  elite30: { test: n => ((n.elite && n.elite.won) || 0) >= 30 },
  forgeup50: { test: n => ((n.forge && n.forge.ups) || 0) >= 50 },
  spend5000: { test: n => ((n.shop && n.shop.spent) || 0) >= 5000 }, hard7: { test: n => n.quest.done.includes('h-7') }, loop10: { test: n => ((n.loop && n.loop.n) || 0) >= 10 }, loop30: { test: n => ((n.loop && n.loop.n) || 0) >= 30 }, loop100: { test: n => ((n.loop && n.loop.n) || 0) >= 100 }, shore5: { test: n => n.quest.done.includes('5-7') }
};
