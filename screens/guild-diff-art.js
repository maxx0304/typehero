/* 困難模式看板的像素圖與樣式：暗紅黑底、鐵灰邊框、紅色警示。程式畫小格像素（骷髏、尖刺、裂紋），沒有 emoji、漸層或模糊發光。 */
import { mk, put, rect, blit } from '../art/core.js';

const OL = '#0b0506', BONE = '#d9d2c0', BONE_D = '#9d9684', RED = '#c0392b', RED_D = '#7a1a16', IRON = '#6b7380', IRON_D = '#3b414b', IRON_L = '#98a1ae';
const cache = {};
const once = (id, f) => cache[id] || (cache[id] = f());

/** 骷髏 11×12 */
function skull() {
  const s = mk(11, 12);
  rect(s, 2, 0, 7, 1, OL); rect(s, 1, 1, 9, 1, OL); rect(s, 0, 2, 11, 6, OL); rect(s, 1, 8, 9, 1, OL); rect(s, 2, 9, 7, 3, OL);
  rect(s, 2, 1, 7, 7, BONE); rect(s, 1, 2, 9, 5, BONE); rect(s, 1, 6, 1, 1, BONE_D); rect(s, 9, 2, 1, 5, BONE_D); rect(s, 3, 7, 5, 1, BONE_D);
  rect(s, 3, 3, 2, 3, OL); rect(s, 6, 3, 2, 3, OL); put(s, 3, 4, RED); put(s, 6, 4, RED); put(s, 5, 6, OL);
  rect(s, 3, 9, 5, 2, BONE); rect(s, 3, 9, 5, 1, BONE); put(s, 4, 10, OL); put(s, 6, 10, OL); rect(s, 3, 11, 5, 1, OL);
  return s;
}
/** 尖刺帶 16×8（可橫向重複）：鐵灰三角尖刺，底座一條紅線 */
function spikes() {
  const s = mk(16, 8);
  rect(s, 0, 6, 16, 2, IRON_D); rect(s, 0, 6, 16, 1, RED_D);
  for (const x0 of [0, 8]) {
    for (let y = 0; y < 6; y++) { const w = Math.floor(y / 2) + 1, x = x0 + 4 - w; rect(s, x, y, w * 2, 1, IRON); put(s, x, y, IRON_L); put(s, x + w * 2 - 1, y, IRON_D); }
    put(s, x0 + 3, 0, IRON_L);
  }
  return s;
}
/** 裂紋 24×24（鋪在底色上，很淡的一道） */
function crack() {
  const s = mk(24, 24), pts = [[12, 0], [11, 3], [13, 6], [12, 9], [9, 12], [10, 15], [7, 19], [8, 23]];
  pts.forEach(([x, y]) => { put(s, x, y, '#2a0f10'); put(s, x + 1, y, '#2a0f10'); });
  [[13, 6], [15, 8], [17, 9], [12, 9], [14, 11], [15, 14]].forEach(([x, y]) => put(s, x, y, '#2a0f10'));
  return s;
}
/** 焦黑木板底 36×36（可重複鋪）：橫向板縫、鐵釘、裂紋、幾處血漬 */
function plank() {
  const s = mk(36, 36), W1 = '#4a2a34', W2 = '#402430', W3 = '#563240', LN = '#241018';
  rect(s, 0, 0, 36, 36, W1); rect(s, 0, 9, 36, 9, W2); rect(s, 0, 27, 36, 9, W2);
  [0, 9, 18, 27].forEach(y => { rect(s, 0, y, 36, 1, LN); rect(s, 0, y + 1, 36, 1, W3); });
  [[5, 4], [30, 4], [5, 22], [30, 31], [18, 13]].forEach(([x, y]) => { rect(s, x, y, 2, 2, IRON_D); put(s, x, y, IRON_L); put(s, x + 1, y + 1, OL); });
  [[12, 3], [13, 4], [14, 5], [14, 6], [15, 7], [22, 20], [23, 21], [22, 22], [24, 23], [25, 24]].forEach(([x, y]) => put(s, x, y, LN));
  [[20, 1, 5], [27, 19, 6]].forEach(([x, y, h]) => { rect(s, x, y, 2, h, RED_D); put(s, x, y + h, RED_D); rect(s, x, y, 1, h - 1, RED); });
  return s;
}
const url = (id, mkF, k) => once(id, () => blit(mkF(), k, false).toDataURL());
export const skullUrl = () => url('skull', skull, 2);
export const spikeUrl = () => url('spike', spikes, 2);
export const plankUrl = () => url('plank', plank, 3);
export const crackUrl = () => url('crack', crack, 2);

const CSS = `.hd-bar{position:relative;margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.hd-bar.on{background:#2a1618;border:3px solid #4a505b;box-shadow:inset 0 0 0 2px #5e1512;padding:12px 10px 8px;border-radius:0}
.hd-bar.on .px-text{color:#f0dcd6}
.hd-bar.on .px-btn:not(.gold){background:#2b1a1c;color:#d9c8c4;border-color:#4a505b}
.hd-bar.on .px-btn.gold{background:#8c1f1f;color:#fff0ea;border-color:#d9503f}
.hd-bar.on::before{content:"";position:absolute;left:0;right:0;top:-3px;height:16px;background:var(--hd-spike) repeat-x 0 0/32px 16px;image-rendering:pixelated;pointer-events:none;opacity:.95}
.hd-bar.on~#board #nwbd-board{background:#3a2230 var(--hd-plank) 0 0/108px 108px!important;border-color:#0b0506!important;box-shadow:inset 0 0 0 3px #4a505b,inset 0 0 0 6px #5e1512!important}
.hd-bar.on~#board .nwbd-sign,.hd-bar.on~#board .nwbd-tab{background:#2b1a1c;color:#ffd0c4;border-color:#0b0506;box-shadow:inset 0 0 0 2px #6b7380}
.hd-bar.on~#board .nwbd-tab[aria-pressed="true"]{background:#8c1f1f;color:#fff0ea}
.hd-bar.on~#board .qs{filter:brightness(.82) saturate(.85) hue-rotate(-12deg)}
.hd-bar.on~#board .nwbd-goal,.hd-bar.on~#board .nwbd-prog,.hd-bar.on~#board .nwbd-room{background:#3a2430;color:#f0dcd6;border-color:#8c1f1f;box-shadow:none}
.hd-bar.on~#board .nwbd-side{background:#2a1a2a var(--hd-crack) no-repeat right bottom/48px 48px;border:3px solid #4a505b;box-shadow:inset 0 0 0 2px #5e1512;color:#f0dcd6}
.hd-bar.on~#board .nwbd-side .px-text,.hd-bar.on~#board .nwbd-info{color:#f0dcd6}
.hd-bar.on~#board .nwbd-mapbox{border-color:#4a505b;background:#0a0506}
body:has(.hd-bar.on){background:#1c1226!important}
.hd-skull{width:22px;height:24px;image-rendering:pixelated}
.hd-q{width:28px;height:28px;padding:0;font-weight:bold;line-height:1;border:2px solid #6b7380;background:#2b1a1c;color:#ffd0c4;cursor:pointer;border-radius:0}
.hd-q:hover{border-color:#d9503f}
#hd-help{position:fixed;inset:0;z-index:60;background:rgba(10,4,5,.82);display:flex;align-items:center;justify-content:center;padding:12px}
#hd-help .hd-win{width:min(420px,100%);background:#1a0d0f;border:4px solid #4a505b;box-shadow:inset 0 0 0 3px #5e1512;color:#f0dcd6;padding:22px 16px 14px;position:relative}
#hd-help .hd-win::before{content:"";position:absolute;left:-4px;right:-4px;top:-4px;height:16px;background:var(--hd-spike) repeat-x 0 0/32px 16px;image-rendering:pixelated}
#hd-help h3{margin:0 0 8px;color:#ff8a78;font-size:18px;display:flex;gap:8px;align-items:center}
#hd-help ul{margin:0 0 12px;padding-left:20px;list-style:disc;line-height:1.7;font-size:15px}
#hd-help button{display:block;margin:0 auto;padding:6px 22px;background:#8c1f1f;color:#fff0ea;border:2px solid #d9503f;cursor:pointer;font-size:15px;border-radius:0}
.hd-res{color:#ff9a88}`;
export function ensureHardCss() {
  if (typeof document === 'undefined') return;
  let st = document.getElementById('nw-hd-css');
  if (!st) { st = document.createElement('style'); st.id = 'nw-hd-css'; document.head.appendChild(st); }
  st.textContent = `:root{--hd-spike:url(${spikeUrl()});--hd-crack:url(${crackUrl()});--hd-plank:url(${plankUrl()})}${CSS}`;
}
