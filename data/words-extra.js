/* 稱號詞條擴充（batch-2 F）：跟 data/words.js 同格式，條件在 core/progress/words-extra.js 以 id 對上。
   為什麼獨立一檔：data/words.js 有行數上限（baseline 只准下降），新一批詞條放這裡、words.js 併入，
   圖鑑與物品索引讀 WORD_ROWS 就自動包含，不用另外登記。條件都看既有存檔欄位，不用新欄位。 */
import { COAST_WORD } from './coast.js'; export const WORD_ROWS_EXTRA = [
  { id: 'expert', w: '高手', g: '等級', how: '獵人等級 15' },
  { id: 'master', w: '大師', g: '等級', how: '獵人等級 40' },
  { id: 'wins100', w: '常勝', g: '成就', how: '討伐成功 100 次' },
  { id: 'dodge100', w: '風一樣', g: '成就', how: '閃避成功 100 次' },
  { id: 'def100', w: '鐵壁', g: '成就', how: '防禦成功 100 次' },
  { id: 'dex10', w: '老朋友', g: '成就', how: '同一隻魔物打倒 10 次（圖鑑開第二層）' },
  { id: 'dex50', w: '魔物博士', g: '成就', how: '同一隻魔物打倒 50 次（圖鑑資料全開）' },
  { id: 'perfect10', w: '神準', g: '成就', how: '正確率 100% 打贏 Lv10 以上的魔物 10 次' },
  { id: 'forgeup10', w: '強化達人', g: '成就', wip: '2b', how: '強化裝備 10 次' },
  { id: 'elite10', w: '菁英終結者', g: '成就', wip: '2b', how: '打倒 10 隻菁英魔物' },
  { id: 'hard1', w: '挑戰者', g: '成就', how: '困難模式打贏 1 次' },
  { id: 'hard10', w: '無畏', g: '成就', how: '困難模式打贏 10 次' },
  { id: 'hard30', w: '傳說獵人', g: '成就', how: '困難模式打贏 30 次' },
  { id: 'spend1000', w: '大買家', g: '成就', wip: '3s', how: '在商店花掉 1000 字元' },
  /* batch-4：IDEAS-FUTURE 稱號詞條擴充第二批，條件一樣只看既有欄位 */
  { id: 'peak', w: '巔峰', g: '等級', how: '獵人等級 50（滿級）' },
  { id: 'wins300', w: '三百戰', g: '成就', how: '討伐成功 300 次' },
  { id: 'dodge300', w: '幻影', g: '成就', how: '閃避成功 300 次' },
  { id: 'def300', w: '不動', g: '成就', how: '防禦成功 300 次' },
  { id: 'perfect50', w: '零失誤', g: '成就', how: '正確率 100% 打贏 Lv10 以上的魔物 50 次' },
  { id: 'elite30', w: '菁英獵手', g: '成就', wip: '2b', how: '打倒 30 隻菁英魔物' },
  { id: 'forgeup50', w: '鍛造大師', g: '成就', wip: '2b', how: '強化裝備 50 次' },
  { id: 'spend5000', w: '大收藏家', g: '成就', wip: '3s', how: '在商店花掉 5000 字元' }, { id: 'hard7', w: '硬派', g: '成就', wip: '3q', how: '困難模式打贏森林 ★5' }, { id: 'loop10', w: '熱心獵人', g: '成就', wip: '3q', how: '做完 10 條循環任務' }, { id: 'loop30', w: '可靠獵人', g: '成就', wip: '3q', how: '做完 30 條循環任務' }, { id: 'loop100', w: '百戰委託', g: '成就', wip: '3q', how: '做完 100 條循環任務' }, COAST_WORD
];
