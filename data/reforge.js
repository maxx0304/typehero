/* 詞條「重新打磨」的費用與次數（docs/SPEC-REFORGE.md §3.3）。為什麼獨立一檔：數字是建議值，等老師確認，之後只改這裡。
   字元＝coinBase × 品質倍率（data/gear.js 的 COLOR_MUL）；材料是通用材料 1 顆，mat 是「最低要哪個顏色」，同色以上可代替。 */
export const REFORGE = { coinBase: 30, perDay: 3, mat: { green: 'gray', blue: 'gray', purple: 'green', orange: 'green', gold: 'green' } };
