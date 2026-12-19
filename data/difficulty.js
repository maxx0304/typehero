/* 困難模式（batch-1 A 建置、2026-12-19 完整版）：數值只放這裡，程式不寫死倍率，夜黎/老師調這裡就好。
   旗標 DIFFICULTY_ON 在 config/flags.js，預設關；要開就改那一行為 true（一鍵開），學生端不用更新存檔。
   設計（小學生打字遊戲，困難是「值得挑戰」不是挫折牆）：
   - 血 ×1.5、傷 ×1.3：戰鬥拉長約一半、失誤更有感，但出招頻率與題目不變，不會一擊倒地。
   - 獎勵刻意比難度漲得多（夜黎：「更多好的獎勵」）：經驗/字元 ×2、素材 ×2、圖紙機率 ×2
     （保底場數也減半，見 core/gear/forge.js rollBlueprints 的 rateMul）。
     血 ×1.5 但獎勵 ×2，打困難的時間效率比一般好，強的孩子有理由挑戰；素材/圖紙加倍只算打贏，
     輸了不給，避免故意輸來刷。
   - 解鎖：完成主線 1-7「討伐草原 ★5」（第一章通關、森林開放）就解鎖，不等主線全通關——
     全通關才開的話，困難模式出場時遊戲已經打完了，沒東西可打。第一章打完代表基本操作都學會了。
   - 困難勝場稱號：stat.hardWins（跟 flowWin 一樣動態欄位，不動存檔格式），稱號在 data/words-extra.js。 */
export const DIFFICULTIES = {
  normal: { id: 'normal', name: '一般', hpMul: 1, dmgMul: 1, rewardMul: 1, matMul: 1, bpMul: 1, desc: '照平常的節奏打' },
  hard: { id: 'hard', name: '困難', hpMul: 1.5, dmgMul: 1.3, rewardMul: 2, matMul: 2, bpMul: 2, desc: '魔物血更多、打更痛；經驗、字元、素材 ×2，圖紙更容易掉' },
};
export const difficultyOf = id => DIFFICULTIES[id] || DIFFICULTIES.normal;
/* 解鎖困難模式的主線任務 id（1-7＝討伐草原 ★5，第一章通關） */
export const HARD_UNLOCK_QUEST = '1-7';
/** @param {string[]} done @param {string[]} mainIds */
export const hardUnlocked = (done, mainIds) => mainIds.length > 0 && mainIds.every(id => (done || []).includes(id));
