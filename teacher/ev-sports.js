/* 教師頁「運動會」活動的表單輔助：階段編輯區、檢查、預覽。tab-events.js 已經很大，運動會的部分放這裡。
   欄位說明見 core/ranking/events.js 檔頭；階段與進度算法在 core/ranking/sports.js（經 ./nw.js）。 */
import { EVENT_DEFAULTS, sportsState, sportsHtml } from './nw.js';
import { itemError, itemLabel } from './gifts.js';
import { mountItems } from './gift-ui.js';
import { $, esc } from './util.js';

/** 預設四階：5／10／15／30 場，綠／藍／紫／橙色隨機裝備箱 */
export const SPORTS_DEFAULT_STAGES = () => EVENT_DEFAULTS.sports.stages.map((n, i) => ({ n, items: [{ type: 'gearbox', key: EVENT_DEFAULTS.sports.colors[i] }] }));

/** 學生活動卡的運動會進度條（預覽用，0 場） */
export function sportsPreviewHtml(ev) {
  const ss = sportsState(ev, { n: 0 });
  return sportsHtml({ n: 0, stages: ss.rows, next: ss.next, left: ss.left, allDone: ss.allDone }, { escHtml: esc, itemLabel });
}

/** 檢查階段並寫進 d.stages；有錯回錯誤文字，沒錯回 ''。int(v, lo, hi) 是 tab-events 的整數檢查 */
export function sportsDoc(stages, d, int) {
  const st = stages || [];
  if (!st.length || st.length > EVENT_DEFAULTS.sports.maxStages) return `階段要 1～${EVENT_DEFAULTS.sports.maxStages} 階`;
  for (let i = 0; i < st.length; i++) {
    if (!int(st[i].n, 1, 999)) return `第 ${i + 1} 階的場數要是 1～999 的整數`;
    if (i && +st[i].n <= +st[i - 1].n) return '場數要一階比一階多';
    if (!st[i].items.length) return `第 ${i + 1} 階請放至少一個獎勵`;
    const bad = st[i].items.map(itemError).find(Boolean); if (bad) return `第 ${i + 1} 階：${bad}`;
  }
  d.stages = st.map(s => ({ n: +s.n, items: s.items.map(i => Object.assign({}, i)) }));   // 不帶鍵 k：已領記號＝順序；開始後的鍵由 editPatch 沿用原文件
  return '';
}

/** 表單裡的階段編輯區（場數輸入 data-stn、獎勵清單 data-stitems、插一階 data-stadd、刪一階 data-stdel）。lock＝活動開始後加減階按鈕的 disabled 屬性 */
export const stagesHtml = (stages, lock = '') => `<div style="margin-top:8px" data-stages><b>階段獎勵</b> <span class="dim">（打贏幾場領什麼；不限魔物、不限區域，菁英也算；每階每人領一次。已經領過的人不會再領）</span>${lock ? '<div class="dim" data-stlock>活動開始後不能加減階段，請另外開一個。場數和獎品可以改。</div>' : ''}${stages.map((s, i) => `<div class="px-panel in" style="margin-top:6px;padding:8px 10px" data-stage="${i}"><label>第 ${i + 1} 階：打贏 <input class="inp" type="number" min="1" max="999" step="1" data-stn="${i}" value="${esc(s.n)}" style="width:80px"> 場</label> ${stages.length < EVENT_DEFAULTS.sports.maxStages ? `<button type="button" class="px-btn sm" data-stadd="${i}" ${lock}>下面加一階</button>` : ''} ${stages.length > 1 ? `<button type="button" class="px-btn sm danger" data-stdel="${i}" ${lock}>刪掉這階</button>` : ''}<div data-stitems="${i}" style="margin-top:4px"></div></div>`).join('')}</div>`;
export const mountStages = (el, stages, onChange) => stages.forEach((s, i) => mountItems($(`[data-stitems="${i}"]`, el), s.items, onChange, { disabled: false }));
