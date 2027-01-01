/* 為什麼有這個檔：主線第 4 章「困難的挑戰」與循環任務的資料（docs/SPEC-MAIN-HARD-LOOP.md）。
   data/quests.js 有行數上限，所以 h 列放這裡、由它併進 MAIN_QUEST_ROWS；判斷與抽題在 core/progress/hard-loop.js。 */
export const HARD_LOOP_STAGE = '3q';
/* side4：不算進「現在的任務」（不然任務條會停在打不過的任務上）；early：第 2、3 章卡住也照樣判定；hardT：委託板的困難目標單（不用 target，不動原本的目標邏輯） */
const row = (id, t, rewardText, reward, hardT) => Object.assign({ id, ch: 4, soft: true, early: true, side4: true, t, hint: '打不過沒關係，裝備變好再來。', rewardText, reward }, hardT ? { hardT } : {});
/** @type {any[]} */
export const HARD_ROWS = [
  row('h-1', '困難模式打贏 1 場', '字元 ×20', { coins: 20 }),
  row('h-2', '困難裡擋下或閃過 20 次（輸了也算）', '獵人經驗 +40', { hrExp: 40 }),
  row('h-3', '困難打贏 3 種魔物', '字元 ×30', { coins: 30 }),
  row('h-4', '困難打贏草原 ★3', '獵人經驗 +60', { hrExp: 60 }, { rk: 'grass', star: 3 }),
  row('h-5', '困難打贏森林 ★1', '字元 ×50', { coins: 50 }, { rk: 'forest', star: 1 }),
  row('h-6', '困難打贏森林 ★3', '獵人經驗 +80', { hrExp: 80 }, { rk: 'forest', star: 3 }),
  row('h-7', '困難打贏森林 ★5', '稱號詞條「硬派」', { word: 'hard7' }, { rk: 'forest', star: 5 })
];
/* 第 3 種魔物任務用位元記打贏過哪幾隻；順序不能改（存檔的 hard.k 靠它） */
export const HARD_MONS = ['coo', 'frog', 'shroom', 'wolf'];
/* 循環任務：每週前 perWeek 條給灰色材料 ×1＋字元 coins；每 hardEvery 條出 1 條困難；uMin＝輸的場次要有在打字的比例，擋閃次數才算（贏的不看） */
export const LOOP = { perWeek: 3, coins: 10, hardEvery: 3, acc: 0.95, blocks: 5, uMin: 0.6 };
