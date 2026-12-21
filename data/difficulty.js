/* 困難模式（2026-12-19 完整版；2026-12-21 數值依 tools/nw-sim 重算）：數值只放這裡，夜黎/老師調這裡就好。旗標 DIFFICULTY_ON 在 config/flags.js，待老師確認才開。
   - 血 ×1.5、傷 ×1.3：戰鬥拉長約一半，但出招頻率與題目不變，不會一擊倒地。
   - expMul＝困難經驗倍率（單一常數，之後套 HR 經驗模型只改這裡）；rewardMul＝字元。經驗/字元/素材 ×1.5（原 ×2 太快：HR50 約 111 場，一般約 222 場；×1.5 約 148 場）。血 ×1.5 所以每分鐘經驗跟一般差不多，困難不是練功捷徑；素材只算打贏，避免故意輸來刷。
   - 掉裝備：dropBase／dropPity 取代 core/gear/loot.js 的起點／保底（一般 0.22／0.10＝平均每場 35.2%；困難 0.37／0.16＝49.2%，約 ×1.40，模擬 20 萬場確認）。stoneMul＝保護石掉落同一組 ×1.4（要 ENH.on 才會掉）；強化石只有困難打贏才掉（ustDrop，規則與數字在 data/ust.js），一般 0。菁英一定掉，不受影響。
   - bpMul 只在 __NW_LOOT__ 關掉的舊路徑擲圖紙時有用；預設走掉裝備，所以說明文字不提圖紙。
   - 解鎖：主線 1-7「討伐草原 ★5」（第一章通關）。全通關才開的話，困難出場時遊戲已打完。
   - 困難勝場稱號：stat.hardWins（動態欄位，不動存檔格式），稱號在 data/words-extra.js。 */
export const DIFFICULTIES = {
  normal: { id: 'normal', name: '一般', hpMul: 1, dmgMul: 1, rewardMul: 1, expMul: 1, matMul: 1, bpMul: 1, desc: '照平常的節奏打' },
  hard: { id: 'hard', name: '困難', hpMul: 1.5, dmgMul: 1.3, rewardMul: 1.5, expMul: 1.5, matMul: 1.5, bpMul: 2, dropBase: 0.37, dropPity: 0.16, stoneMul: 1.4, ustDrop: true, desc: '魔物血更多、打更痛；經驗、字元、素材 ×1.5，裝備更容易掉，打贏還會掉通用材料' },
};
export const difficultyOf = id => DIFFICULTIES[id] || DIFFICULTIES.normal;
/* 解鎖困難模式的主線任務 id（1-7＝討伐草原 ★5，第一章通關） */
export const HARD_UNLOCK_QUEST = '1-7';
/** @param {string[]} done @param {string[]} mainIds */
export const hardUnlocked = (done, mainIds) => mainIds.length > 0 && mainIds.every(id => (done || []).includes(id));
