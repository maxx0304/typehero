/* 困難模式看板的像素圖與樣式：深紫紅褐背板、鐵灰邊框、紅色警示。木板磚用程式畫的小格像素，只有板縫，沒有 emoji、漸層或模糊發光。 */
import { mk, put, rect, blit } from '../art/core.js';

const cache = {};
const once = (id, f) => cache[id] || (cache[id] = f());

/** 深色木板底 36×36（可重複鋪）：只有橫向板縫 */
function plank() {
  const s = mk(36, 36), W1 = '#4a2a34', W2 = '#402430', W3 = '#563240', LN = '#241018';
  rect(s, 0, 0, 36, 36, W1); rect(s, 0, 9, 36, 9, W2); rect(s, 0, 27, 36, 9, W2);
  [0, 9, 18, 27].forEach(y => { rect(s, 0, y, 36, 1, LN); rect(s, 0, y + 1, 36, 1, W3); });
  return s;
}
const url = (id, mkF, k) => once(id, () => blit(mkF(), k, false).toDataURL());
export const plankUrl = () => url('plank', plank, 3);

const CSS = `.hd-bar{position:relative;margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:3px 10px!important;min-height:44px;box-sizing:border-box}
.hd-bar .px-btn,.hd-bar+[data-regtabs] .px-btn{padding:4px 12px}
@media (min-width:861px){.hd-bar+[data-regtabs]{position:relative;margin:-48px 10px 12px 280px}}
.hd-bar.on{background:#2a1618;border:3px solid #4a505b;box-shadow:inset 0 0 0 2px #5e1512;border-radius:0}
.hd-bar.on .px-text{color:#f0dcd6}
.hd-bar.on .px-btn:not(.gold){background:#2b1a1c;color:#d9c8c4;border-color:#4a505b}
.hd-bar.on .px-btn.gold{background:#8c1f1f;color:#fff0ea;border-color:#d9503f}
.hd-bar.on~#board #nwbd-board{background:#3a2230 var(--hd-plank) 0 0/108px 108px!important;border-color:#0b0506!important;box-shadow:inset 0 0 0 3px #4a505b,inset 0 0 0 6px #5e1512!important}
.hd-bar.on~#board .nwbd-sign,.hd-bar.on~#board .nwbd-tab{background:#2b1a1c;color:#ffd0c4;border-color:#0b0506;box-shadow:inset 0 0 0 2px #6b7380}
.hd-bar.on~#board .nwbd-tab[aria-pressed="true"]{background:#8c1f1f;color:#fff0ea}
.hd-bar.on~#board .qs{background:#3a2832!important;color:#f3e4d6;box-shadow:inset 0 0 0 3px #6a4a4e,inset 0 0 0 5px #24161c}
.hd-bar.on~#board .qs-stars{color:#e8b24c;text-shadow:none}
.hd-bar.on~#board .qs-stars i{color:#6e5862}
.hd-bar.on~#board .qs-name{color:#f6e6d6;border-top-color:#7a5a60}
.hd-bar.on~#board .qs-meta{color:#d9c4b8}
.hd-bar.on~#board .qs-pic{background:#241820;padding:2px}
.hd-bar.on~#board .qs-stamp{color:#ff8f7c;border-color:#ff8f7c}
.hd-bar.on~#board .qs-role{border-color:#0b0506}
.hd-bar.on~#board .qs-role.easy{background:#5f8a63;color:#0f1f12}
.hd-bar.on~#board .qs-role.mid{background:#c9a24a;color:#2a1a00}
.hd-bar.on~#board .qs-role.hard{background:#b8402f;color:#fff}
.hd-bar.on~#board .qs.lock{color:#b8a8a0}
.hd-bar.on~#board .nwbd-goal,.hd-bar.on~#board .nwbd-room{background:#3a2430;color:#f0dcd6;border-color:#8c1f1f;box-shadow:none}
.hd-bar.on~#board .nwbd-side{background:#2a1a2a;border:3px solid #4a505b;box-shadow:inset 0 0 0 2px #5e1512;color:#f0dcd6}
.hd-bar.on~#board .nwbd-side .px-text,.hd-bar.on~#board .nwbd-info{color:#f0dcd6}
.hd-bar.on~#board .nwbd-mapbox{border-color:#4a505b;background:#0a0506}
body:has(.hd-bar.on){background:#1c1226!important}
.hd-q{width:28px;height:28px;padding:0;font-weight:bold;line-height:1;border:2px solid #6b7380;background:#2b1a1c;color:#ffd0c4;cursor:pointer;border-radius:0}
.hd-q:hover{border-color:#d9503f}
#hd-help{position:fixed;inset:0;z-index:60;background:rgba(10,4,5,.82);display:flex;align-items:center;justify-content:center;padding:12px}
#hd-help .hd-win{width:min(420px,100%);max-height:100%;overflow-y:auto;box-sizing:border-box;background:#1a0d0f;border:4px solid #4a505b;box-shadow:inset 0 0 0 3px #5e1512;color:#f0dcd6;padding:14px 12px 12px;position:relative;text-align:center}
#hd-help h3{margin:0 0 6px;color:#ff8a78;font-size:18px;font-weight:900}
#hd-help h4{margin:8px 0 4px;color:#ffd98a;font-size:15px;font-weight:900}
#hd-help .hd-only{margin:6px 0 4px;font-size:13px;color:#c9b0ac}
#hd-help ul{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
#hd-help li{width:calc((100% - 12px)/3);box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 2px;background:#2b1a1c;border:2px solid #4a505b;font-size:13px;font-weight:800;line-height:1.3}
#hd-help li b{min-height:18px;display:flex;align-items:center;color:#ff6a5a;font-size:14px}
.hd-pic{height:32px;display:flex;align-items:center}
.hd-ico{image-rendering:pixelated;height:auto;display:block}
#hd-help button{display:block;margin:10px auto 0;padding:6px 22px;background:#8c1f1f;color:#fff0ea;border:2px solid #d9503f;cursor:pointer;font-size:15px;border-radius:0}
.hd-gain{display:none}
@media (min-width:700px){
#hd-help .hd-win{width:min(660px,100%);display:grid;grid-template-columns:1fr 1fr;column-gap:10px;align-content:start}
#hd-help .hd-win>*{grid-column:1/-1}
#hd-help .hd-win>h3+h4{grid-area:2/1;align-self:end}
#hd-help .hd-win>.hd-only{grid-area:2/2;align-self:end}
#hd-help .hd-win>h3+h4+ul{grid-area:3/1}
#hd-help .hd-win>.hd-only+ul{grid-area:3/2}
#hd-help .hd-win li{width:calc((100% - 6px)/2);flex-direction:row;flex-wrap:wrap;justify-content:center;column-gap:6px}
#hd-help .hd-win li>span+span{order:1;width:100%}
#hd-help .hd-win ul:last-of-type li{width:calc((100% - 24px)/5)}
}
@media (min-width:861px){.hd-gain{display:flex;gap:14px;margin-left:auto}.hd-gain>span{display:flex;align-items:center;gap:2px}.hd-bar+[data-regtabs]{width:fit-content}}
.hd-res{color:#ff9a88}`;
export function ensureHardCss() {
  if (typeof document === 'undefined') return;
  let st = document.getElementById('nw-hd-css');
  if (!st) { st = document.createElement('style'); st.id = 'nw-hd-css'; document.head.appendChild(st); }
  st.textContent = `:root{--hd-plank:url(${plankUrl()})}${CSS}`;
}
