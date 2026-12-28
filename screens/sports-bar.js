/* 運動會活動的進度條（佈告欄活動卡與詳情頁共用）。只負責產生 HTML，資料來自 svc/events-io.js 的 eventProgress（p.stages 等）。
   版型參考老師給的活動面板，但全部是像素風（粗邊框、方角、純色色塊、硬邊高光，沒有漸層／模糊／發光陰影）：
   一排、一條分段的長橫條，每階一段、一個方塊節點（已達成＝亮色實心＋勾，沒達成＝暗灰），獎品圖示在條的上面、
   場數在節點下面、再下面是「已領／可領／還差 N 場」；已填的部分是該階顏色的色塊＋亮色高光條；目前進度是一支像素小旗。
   各階平均分配寬度（手機 390 寬也放得下四階），段內再依場數比例填。裝備箱圖示是 screens/box-icon.js。 */
import { boxIconHtml } from './box-icon.js';

const GLOW = { green: '#6fd36a', blue: '#5aa9ff', purple: '#b57bff', orange: '#ffa23a' };
const FALLBACK = ['#8ec96b', '#e8b64c', '#ffd98a', '#ffe9a8', '#fff2c4'];
const boxOf = stage => (stage.items || []).find(x => x && x.type === 'gearbox' && GLOW[x.key]);
/** 這一階的代表顏色：獎品裡有裝備箱就用箱子的顏色，否則依序給金色系 */
const colorOf = (stage, i) => { const b = boxOf(stage); return b ? GLOW[b.key] : FALLBACK[Math.min(i, FALLBACK.length - 1)]; };
const BD = '#1a1209', PX_HI = 'inset 2px 2px 0 rgba(255,255,255,.45)';
/** 第 i 段（從上一階的場數到這一階）填了多少（0～1） */
const segFill = (st, i, n) => { const lo = i ? st[i - 1].n : 0; return Math.max(0, Math.min(1, (n - lo) / (st[i].n - lo))); };

/**
 * @param {any} p  eventProgress(e) 的回傳（要有 stages）
 * @param {{ escHtml: (s: any) => string, itemLabel: (it: any) => string }} X
 * @param {boolean} [ended]  活動已結束
 * @returns {string}
 */
export function sportsHtml(p, X, ended) {
  const st = p.stages || [];
  if (!st.length) return '';
  const N = st.length, n = p.n || 0, done = n >= st[N - 1].n, TOP = 64, bar = TOP + 12;
  const raw = s => s.items.map(X.itemLabel).filter(Boolean), clean = t => t.replace(/^[\p{Extended_Pictographic}\uFE0F]+\s*/u, '');
  const prize = s => raw(s).map(clean).join('、') || '（沒有獎品）';
  const segs = st.map((s, i) => {
    const c = colorOf(s, i), f = segFill(st, i, n);
    return `<div style="flex:1;height:14px;background:#120e2c;border:2px solid ${BD};border-left-width:${i ? 0 : 2}px;box-sizing:border-box;position:relative"><i data-spfill="${i}" style="position:absolute;left:0;top:0;bottom:0;width:${Math.round(f * 100)}%;background:${c};box-shadow:inset 0 2px 0 rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.25)"></i></div>`;
  }).join('');
  const cols = st.map((s, i) => {
    const c = colorOf(s, i), b = boxOf(s), on = s.reached || s.got, lab = prize(s);
    const icon = b ? boxIconHtml(b.key, 68) : `<span style="font-size:30px;line-height:44px">${X.escHtml((raw(s)[0] || '🎁').split(' ')[0])}</span>`;
    const tag = s.got ? '<span data-spgot style="color:#8ec96b">✓ 已領取</span>'
      : s.reached ? '<span data-spwait style="color:#ffd98a">可領！</span>'
        : `<span data-spleft style="color:#aab0d8">還差 ${s.n - n} 場</span>`;
    return `<div data-sprow="${i}" title="${X.escHtml(lab)}" style="position:absolute;left:${(i + 1) / N * 100}%;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;width:76px;max-width:25%;${s.got ? 'opacity:.85' : ''}">
      <div style="height:${TOP}px;display:flex;align-items:flex-end;justify-content:center;${on ? '' : 'filter:grayscale(1) brightness(.7)'}">${icon}</div>
      <span data-spstage="${i}" data-spon="${on ? 1 : 0}" style="margin-top:2px;width:20px;height:20px;background:${on ? c : '#3a3650'};border:3px solid ${BD};box-sizing:border-box;box-shadow:${on ? PX_HI : 'none'};position:relative;z-index:2;color:${BD};font:bold 12px/14px monospace;text-align:center">${on ? '✓' : ''}</span>
      <b class="px-text" style="color:${on ? c : '#8d89b0'};font-size:.85em;margin-top:2px;white-space:nowrap">${s.n} 場</b>
      <span class="px-text" style="font-size:.7em;white-space:nowrap">${tag}</span></div>`;
  }).join('');
  /* 目前進度的小旗：落在第 k 段的 f 位置 */
  const k = Math.min(N - 1, st.findIndex(s => n < s.n) < 0 ? N - 1 : st.findIndex(s => n < s.n)), nowPct = (k + segFill(st, k, n)) / N * 100;
  const flag = n > 0 && !done ? `<span data-spnow style="position:absolute;left:${nowPct}%;top:${bar - 12}px;width:6px;height:24px;margin-left:-3px;background:#fff;border:2px solid ${BD};box-sizing:border-box;z-index:3"></span>` : '';
  const head = p.allDone ? `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場，獎勵全部領完了！🎉`
    : p.next ? `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場，再 <b data-spnext>${p.left}</b> 場就能拿到「${X.escHtml(prize(p.next))}」`
      : `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場`;
  const stars = [[8, 10], [30, 40], [62, 14], [88, 30], [48, 56], [76, 6]].map(([x, y]) => `linear-gradient(#cfc8ff,#cfc8ff) ${x}% ${y}%/2px 2px no-repeat`).join(',');
  return `<div class="mt-2" data-sports style="padding:8px 6px 6px;background:${stars},#2a1f5a;border:3px solid ${BD};outline:2px solid #6a55b8;outline-offset:-5px;box-sizing:border-box">
    <div class="px-text text-sm" style="text-align:center">${head}${ended ? '（活動已結束）' : ''}</div>
    <div data-sptrack style="position:relative;height:${TOP + 52}px;margin:6px 40px 0 6px">
      <div style="position:absolute;left:0;right:0;top:${bar - 7}px;display:flex">${segs}</div>${flag}${cols}</div></div>`;
}
