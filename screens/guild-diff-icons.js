/* 困難模式說明的圖示與內容。獨立新檔：guild-diff.js 與 guild-diff-help.js 都要用，加在它們原本匯入的舊檔裡，同學的舊快取會缺 export（R6）。
   倍率與等級直接讀資料表，調數值時說明跟著變；單人與組隊／菁英不一樣的數字（血、傷、經驗、字元）只畫箭頭不寫倍率。 */
import { DIFFICULTIES } from '../data/difficulty.js';
import { HARD_TEMPO } from '../data/hard-tempo.js';
import { PX } from '../art/px.js';
import { icoUrl } from '../art/preview-art.js';
import { mk, put, outline, blit, OL } from '../art/core.js';

const ONE = '一個人打一般魔物';
/** 每項＝[圖示, 短字, 'up'（紅色上箭頭）或一小段字]。only＝只有這種情況才算（core/combat/tempo.js hardActive 排除組隊與菁英） */
export const HARD_GROUPS = [
  { title: '魔物更強', items: [['heart', '血更多', 'up'], ['atk', '打人更痛', 'up']] },
  { only: ONE, items: [['lv', `多 ${HARD_TEMPO.lvPlus} 級`, 'up'], ['fast', '出招更快', 'up']] },
  { title: '打贏獎勵更多', items: [['exp', '經驗', 'up'], ['coin', '字元', 'up'], ['mat', '材料', `×${DIFFICULTIES.hard.matMul}`], ['gear', '裝備更容易掉', 'up'], ['ust', '通用材料', '可能掉']] }
];

/* 遊戲裡沒有現成的小愛心、時鐘以外的「快」、升級圖，這幾個在這裡畫（'.'＝透明） */
const ART = {
  up: ['....r....', '...rrr...', '..rrrrr..', '.rrrrrrr.', 'rrrrrrrrr', '...rrr...', '...rrr...', '...rrr...', '.........'],
  heart: ['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
  lv: ['....y....', '...yyy...', '..yy.yy..', '.yy...yy.', '....y....', '...yyy...', '..yy.yy..', '.yy...yy.'],
  fast: ['.....yyy.', '....yyy..', '...yyy...', '..yyyyyy.', '....yyy..', '...yy....', '..yy.....', '.y.......']
};
const PAL = { r: '#ff5a4a', w: '#ffd0c8', y: '#ffd24a' };
const cache = {};
function drawn(name) {
  const rows = ART[name], s = mk(rows[0].length + 2, rows.length + 2);
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (PAL[c]) put(s, x + 1, y + 1, PAL[c]); }));
  return blit(outline(s, OL), 1, false).toDataURL();
}
const SRC = {
  atk: () => [icoUrl('sword'), 24], exp: () => [icoUrl('star'), 24], coin: () => [icoUrl('coin'), 24],
  mat: () => [PX.canvas('mat', 'wolf_fur', 1).toDataURL(), 32], gear: () => [PX.canvas('gear', 'wolf_mail', 1).toDataURL(), 32], ust: () => [PX.canvas('mat', 'ust_green', 1).toDataURL(), 32]
};
/** 圖示 <img>：原圖一格一點，放大整數倍才不會糊。呼叫時才畫（node 單元測試沒有 canvas） */
export function hardIco(name) {
  const [url, w] = cache[name] || (cache[name] = SRC[name] ? SRC[name]() : [drawn(name), ART[name][0].length + 2 << 1]);
  return `<img class="hd-ico" data-ico="${name}" src="${url}" style="width:${w}px" alt="" draggable="false">`;
}
const mark = v => v === 'up' ? hardIco('up') : v;
/** 說明彈窗的內容 */
export const hardGroupsHtml = () => HARD_GROUPS.map(g => (g.title ? `<h4>${g.title}</h4>` : `<p class="hd-only">${g.only}，還會：</p>`)
  + `<ul>${g.items.map(([i, t, v]) => `<li><span class="hd-pic">${hardIco(i)}</span><span>${t}</span><b>${mark(v)}</b></li>`).join('')}</ul>`).join('');
/** 難度列右側的小圖示（只在選到困難時）：圖＋紅箭頭，字放在提示裡 */
export function hardGain() {
  const list = [['exp', '經驗更多'], ['coin', '字元更多'], ['mat', '材料更多'], ['gear', '裝備更容易掉']];
  return `<span class="hd-gain" role="img" aria-label="打贏：${list.map(l => l[1]).join('、')}">${list.map(([i, t]) => `<span title="打贏：${t}">${hardIco(i)}${hardIco('up')}</span>`).join('')}</span>`;
}
