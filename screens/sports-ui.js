/* 運動會活動的進度條（佈告欄活動卡與詳情頁共用）。只負責產生 HTML，資料來自 svc/events-io.js 的 eventProgress（p.stages 等）。
   進度條上有各階的節點（顏色一階比一階亮：藍→紫→橙；不是裝備箱的階用金色），下面一階一列：場數、獎品名稱、已領／可領／還差幾場。
   手機（窄）也能看：節點只放圓點，文字都在下面的清單裡，清單可換行。 */
const GLOW = { blue: ['#5aa9ff', '#2d6fc0'], purple: ['#b57bff', '#7a45c2'], orange: ['#ffa23a', '#c26a12'] };
const FALLBACK = ['#8ec96b', '#e8b64c', '#ffd98a', '#ffe9a8', '#fff2c4'];

/** 這一階的代表顏色：獎品裡有裝備箱就用箱子的顏色，否則依序給金色系 */
const colorOf = (stage, i) => {
  const box = (stage.items || []).find(x => x && x.type === 'gearbox' && GLOW[x.key]);
  return box ? GLOW[box.key][0] : FALLBACK[Math.min(i, FALLBACK.length - 1)];
};

/**
 * @param {any} p  eventProgress(e) 的回傳（要有 stages）
 * @param {{ escHtml: (s: any) => string, itemLabel: (it: any) => string }} X
 * @param {boolean} [ended]  活動已結束
 * @returns {string}
 */
export function sportsHtml(p, X, ended) {
  const st = p.stages || [];
  if (!st.length) return '';
  const max = st[st.length - 1].n, n = p.n || 0, pct = Math.min(100, n / max * 100);
  const ticks = st.map((s, i) => {
    const c = colorOf(s, i), on = s.reached;
    return `<span data-spstage="${i}" data-spon="${on ? 1 : 0}" style="position:absolute;left:${s.n / max * 100}%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:${on ? c : '#2a2740'};border:3px solid ${c};box-shadow:${on ? '0 0 8px ' + c : 'none'};box-sizing:border-box"></span>`;
  }).join('');
  const rows = st.map((s, i) => {
    const c = colorOf(s, i), prize = s.items.map(X.itemLabel).filter(Boolean).join('、') || '（沒有獎品）';
    const tag = s.got ? '<span class="px-chip" data-spgot style="color:#8ec96b">✓ 已領取</span>'
      : s.reached ? '<span class="px-chip" data-spwait style="color:#ffd98a">達標了，背包空出位子再打一場就領得到</span>'
        : `<span class="px-chip" data-spleft style="color:#aab0d8">還差 ${s.n - n} 場</span>`;
    return `<div class="flex items-center gap-2 flex-wrap" data-sprow="${i}" style="margin-top:6px"><b style="color:${c};min-width:4.2em">${s.n} 場</b><span class="px-text text-sm" style="flex:1;min-width:8em;overflow-wrap:anywhere;${s.got ? 'opacity:.7' : ''}">${X.escHtml(prize)}</span>${tag}</div>`;
  }).join('');
  const head = p.allDone ? `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場，獎勵全部領完了！🎉`
    : p.next ? `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場，再 <b data-spnext>${p.left}</b> 場就能拿到「${X.escHtml(p.next.items.map(X.itemLabel).filter(Boolean).join('、') || '下一份獎勵')}」`
      : `已打贏 <b data-spn style="color:#ffd98a">${n}</b> 場`;
  return `<div class="mt-2" data-sports><div class="px-text text-sm">${head}${ended ? '（活動已結束）' : ''}</div>
    <div data-sptrack style="position:relative;height:18px;margin:10px 9px 4px 9px"><div style="position:absolute;left:-9px;right:-9px;top:50%;height:10px;margin-top:-5px;border-radius:5px;background:#1b1930;border:2px solid #3b3760;box-sizing:border-box;overflow:hidden"><i data-spfill style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#5aa9ff,#b57bff 55%,#ffa23a);background-size:${pct > 0 ? 10000 / pct : 100}% 100%"></i></div>${ticks}</div>
    ${rows}</div>`;
}
