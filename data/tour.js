/* 圖片導覽「看圖學新功能」的內容。寫法與檢查表在 .claude/skills/typehero-tour/SKILL.md。
   一頁＝一張真的遊戲畫面＋一句大字（8 字上下）＋一句小字（15 字上下）。圖用 tools/tour/shoot.cjs 拍，不要手動截圖。
   TOUR.id：換新的一輪就改 id，學生會再看到一次、禮物也重新可以領；只改字不要動 id。 */
export const TOUR = {
  id: '2026-12-29',
  pages: [
    { id: 'gear', big: '紅色 ▲ 就是變強！', small: '滑鼠指著裝備，就看得到戰力。' },
    { id: 'affix', big: '指著詞條看用途', small: '在裝備按右鍵，再指著詞條。' },
    { id: 'best', big: '按一下，穿最強！', small: '背包裡的「一鍵穿最強」。' },
    { id: 'hard', big: '敢挑戰「困難」嗎？', small: '打贏可以過主線第 4 章。' },
    { id: 'shop', big: '用字元換新稱號', small: '商店有 6 個新的稱號。' },
    { id: 'lock', big: '房間可以上鎖', small: '把 4 個數字告訴朋友。' }
  ],
  /* 小禮物：只送一次。量不要大，這是「看完的獎勵」，不是字元來源（docs/ECONOMY.md） */
  gift: [{ type: 'coins', n: 50, ic: '🪙', text: '字元 ×50' }, { type: 'mat', key: 'ust_gray', n: 1, sprite: 'mat:ust_gray:3', text: '灰通用材料 ×1' }],
  after: '材料可以拿去鐵匠鋪強化灰色裝備。'
};
