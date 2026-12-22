// 新世界預告（冒險者手札）的樣式：木框羊皮紙、書籤分頁、像素徽章。全部硬邊、整數像素，沒有漸層與模糊光暈。
// 框線圖都是 art/preview-art.js 用點陣畫出來的 dataURL，用 border-image 九宮格拉。--u＝一格幾像素（桌機 3、手機 2）。
import { frameUrl, paperUrl, stageUrl, ribbonUrl, arrowUrl, drawScene } from './preview-art.js';
import { PX } from './px.js';

const bi = (name, slice, w, fill = true) => `border-style:solid;border-width:${w};border-image:url(${frameUrl(name)}) ${slice}${fill ? ' fill' : ''} / ${w} / 0 stretch;`;
const INK = '#3a2814';

export function previewCss() {
  const card = bi('card', 4, 'calc((var(--u) - 1) * 4px)');
  return `
#nw-modal{--u:3;background:#0a0d2a!important}
@media(max-width:760px){#nw-modal{--u:2}}
.nwp-scenebox{position:absolute;inset:0;overflow:hidden;z-index:0}
#nwp-scene{position:absolute;left:0;top:0;image-rendering:pixelated;z-index:0}
#nw-modal img,#nw-modal canvas{image-rendering:pixelated}
.nwp-wrap{position:relative;z-index:1;height:100%;max-width:1000px;margin:0 auto;display:flex;flex-direction:column;gap:6px;padding:8px 10px 14px;box-sizing:border-box}
.nwp-head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.nwp-banner{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 6px;color:#fff6d8;font-weight:900;font-size:18px;letter-spacing:.08em;white-space:nowrap;text-shadow:2px 2px 0 #5a1a14;
  border-style:solid;border-width:0 32px;border-image:url(${ribbonUrl()}) 0 16 fill / 0 32px / 0 round}
.nwp-ico{display:inline-block;width:24px;height:24px;vertical-align:-6px;flex:none}.nwp-ico.sm{width:12px;height:12px;vertical-align:-2px}
.nwp-x,.nwp-foot button,.nwp-cta,.nw-add{${bi('tabOn', 3, 'calc(var(--u) * 3px)')}background-color:transparent;color:#3a1a00;font-weight:900;cursor:pointer;font-family:inherit;text-shadow:1px 1px 0 #fff0a0}
.nwp-x{padding:2px 6px;font-size:15px}
.nwp-x:hover,.nwp-foot button:hover,.nwp-cta:hover,.nw-add:hover,.nwp-chip:hover,.nwp-cat:hover{filter:brightness(1.12)}
.nwp-nav{display:flex;flex-wrap:wrap;gap:4px}
.nwp-chip,.nwp-cat,.nwp-mini{${bi('tabOff', 3, 'calc((var(--u) - 1) * 3px)')}color:#fff6d8;font-weight:800;font-size:14px;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:3px;padding:0 4px;text-shadow:1px 1px 0 #1a1209;background-color:transparent}
.nwp-chip[aria-pressed="true"],.nwp-cat[aria-pressed="true"]{${bi('tabOn', 3, 'calc((var(--u) - 1) * 3px)')}color:#3a1a00;text-shadow:1px 1px 0 #fff0a0;transform:translateY(-2px)}
.nwp-mini{font-size:13px;padding:0 6px}
.nwp-page{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:8px;padding:6px 8px;color:${INK};background:url(${paperUrl()}) 0 0 / calc(32px * var(--u)) repeat;
  ${bi('wood', 8, 'calc(8px * var(--u))', false)}--gold:#8a4a00;--gr:#2a6a30;--dim:#6a5230;--ink:${INK};--line:#8a6a3a;--panel2:#f4e6bd}
.nwp-page.flip>*{animation:nwpFlip .24s steps(4) both}
@keyframes nwpFlip{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.nwp-page.flip>*{animation:none}}
.nwp-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.nwp-foot button{padding:0 8px;font-size:16px;display:inline-flex;align-items:center;gap:6px;min-height:32px}
.nwp-foot button:disabled{opacity:.55;cursor:default;filter:grayscale(1)}
.nwp-foot .dim{color:#fff6d8;text-shadow:2px 2px 0 #0a0d2a;font-weight:800}
.nwp-arw{display:inline-block;width:12px;height:22px;background:url(${arrowUrl(false)}) 0 0 / 100% 100%}.nwp-arw.l{background-image:url(${arrowUrl(true)})}
.nwp-cols{display:flex;gap:14px;align-items:center;flex:1;min-height:0}
.nwp-cols.col{flex-direction:column;align-items:stretch;gap:8px}
.nwp-cols>.nw-px,.nwp-cols>.nwp-wood,.nwp-cols>.nwp-doll,.nwp-cols>.nwp-badges{flex:0 0 48%;min-width:0}
.nwp-cols.col>.nw-px{flex:0 0 auto}
.nwp-text{flex:1;min-width:0;line-height:1.55;font-size:17px}
.nwp-text h3,.nwp-page>h3{font-size:22px;font-weight:900;color:#7a2a10;margin:0 0 4px;text-shadow:2px 2px 0 #e6cf94}
.nwp-text p{margin:4px 0}
.nwp-sm{font-size:14px;color:#6a5230;line-height:1.45}
.nwp-page b{color:#2a1a08}
.nwp-cta{padding:8px;font-size:18px}
.nwp-note{${card}background-color:#f4e6bd;padding:6px 10px}
.nwp-tag{display:inline-flex;align-items:center;gap:3px;font-size:12px;font-weight:800;padding:1px 8px 1px 5px;border:2px solid #1a1209;background:#a89870;color:#fff6d8;white-space:nowrap;box-shadow:inset 0 -3px 0 rgba(0,0,0,.28),inset 0 2px 0 rgba(255,255,255,.3);text-shadow:1px 1px 0 #1a1209}
.nwp-tag.ok{background:#3c9a4a;color:#f4fff6}.nwp-tag.wip{background:#e0a02c;color:#2a1a02;text-shadow:1px 1px 0 #ffe9a8}.nwp-tag.plan{background:#4a78d0;color:#f2f6ff}
.nwp-latest{position:relative;${bi('notice', 4, 'calc((var(--u) - 1) * 4px)')}background-color:#f8e6a8;padding:6px 12px}
.nwp-latest::before,.nwp-sheet::before{content:"";position:absolute;left:50%;top:calc(-2px * var(--u));width:10px;height:10px;margin-left:-5px;background:#d8483c;border:2px solid #1a1209;box-shadow:inset -2px -2px 0 #8a2a2a,inset 2px 2px 0 #f08070}
.nwp-latest h3{margin:0 0 4px;font-size:21px;font-weight:900;color:#8a2a10}
.nwp-new{display:inline-block;background:#d83a3a;color:#fff6d8;border:2px solid #1a1209;box-shadow:inset 0 -3px 0 #8a1414;font-size:14px;padding:0 8px;vertical-align:middle;text-shadow:1px 1px 0 #5a0a0a}
.nwp-ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;font-size:15px}.nwp-ul li{display:flex;gap:8px;line-height:1.35}.nwp-ul b{flex:none;color:#8a2a10}.nwp-ul span{min-width:0;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.nwp-h3{margin:2px 0 0;font-size:17px;font-weight:900}.nwp-grid.nwp-open{align-content:start;flex:none}
.nwp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;flex:1;min-height:0;align-content:center}
.nwp-card{${card}background-color:#f6ead0;padding:6px 8px;min-width:0}
.nwp-card.open{box-shadow:inset 6px 0 0 #3c9a4a}.nwp-card.soon.wip{box-shadow:inset 6px 0 0 #e0a02c}.nwp-card.soon.plan,.nwp-card.soon.idea{box-shadow:inset 6px 0 0 #4a78d0}
.nwp-card.soon,.nwp-card.open{padding-left:14px}
.nwp-why{margin-top:6px;padding:4px 8px;background:#dfe6f2;border-left:4px solid #4a78d0;font-size:14px;font-weight:700;line-height:1.4;color:#1f2a40}
.nwp-steps{list-style:none;margin:6px 0;padding:0;display:flex;flex-direction:column;gap:6px}
.nwp-steps li{display:flex;gap:8px;align-items:flex-start;line-height:1.4}
.nwp-steps li>b{flex:none;width:1.9em;height:1.9em;box-sizing:border-box;${bi('tabOn', 3, '6px')}display:grid;place-items:center;font-size:14px;color:#3a1a00}
.nwp-wood{display:flex;justify-content:center;gap:8px;padding:14px 8px;background:url(${PX.wood().toDataURL()}) 0 0 / 96px;border:4px solid #1a1209;box-shadow:inset 0 0 0 2px #c8901c}
.nwp-sheet{position:relative;background:#e8d8b0 url(${paperUrl()}) 0 0 / 64px;color:#3a2814;padding:8px 4px 6px;text-align:center;display:flex;flex-direction:column;align-items:center;font-size:13px;min-width:0;border:2px solid #1a1209}
.nwp-sheet::before{top:-5px;width:8px;height:8px;margin-left:-4px}
.nwp-sheet .nw-px{background:none;padding:0;border:0}
.nwp-doll{display:flex;align-items:center;justify-content:center;gap:6px}
.nwp-b{display:flex;flex-direction:column;gap:24px}
.nwp-doll .nw-px{width:170px;flex:none}
.nwp-slot{width:56px;height:56px;position:relative;${bi('inset', 4, '8px')}box-sizing:border-box}
.nwp-slot i{position:absolute;left:-6px;right:-6px;bottom:-17px;text-align:center;font-style:normal;font-size:11px;font-weight:800;color:#3a2814}
.nwp-four{display:flex;gap:6px}.nwp-four>div{flex:1;text-align:center;font-size:12px;min-width:0}
.nwp-badges{display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center}
.nwp-badges>div{display:flex;flex-direction:column;align-items:center;gap:2px}.nwp-badges p{flex-basis:100%}
.nwp-mix{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:18px;margin:8px 0}
.nwp-mix span{${bi('tabOn', 3, '6px')}padding:0 6px;font-weight:800;color:#3a1a00}.nwp-mix b{color:#8a2a10}
.nwp-stance{background:#0a0714;border:2px solid #8ec96b;padding:2px 6px;font-weight:900;margin-bottom:3px;color:#f0eee8}.nwp-sbar{height:.5em;background:#14102a;margin-top:2px}.nwp-sbar i{display:block;height:100%;width:70%;background:#8ec96b}
.nw-stage{background:url(${stageUrl()}) 0 0 / 48px;padding:6px;${bi('inset', 4, '8px', false)}}
.nwp-vbanner{${bi('notice', 4, 'calc((var(--u) - 1) * 4px)')}background-color:#f8e6a8;padding:4px 10px}
.nwp-vh{font-size:20px;font-weight:900;color:#8a2a10}.nwp-who{font-size:14px}
.nwp-cats{display:flex;gap:6px;flex-wrap:wrap}.nwp-cat{flex:1;min-width:120px;justify-content:center;padding:6px;font-size:15px}
.nwp-input{display:flex;gap:8px}
.nwp-input input,.nwp-adm input{flex:1;min-width:0;padding:8px 10px;font-size:18px;${bi('field', 3, '6px')}background-color:transparent;color:${INK};font-family:inherit;outline:none}
.nwp-input input::placeholder{color:#8a7650}.nwp-input input:disabled{opacity:.55}
.nw-add{padding:0 16px;font-size:16px;white-space:nowrap}
.nw-vote{${bi('tabGo', 3, '6px')}padding:2px 10px;color:#f4fff6;font-weight:900;font-size:15px;cursor:pointer;white-space:nowrap;background-color:transparent;font-family:inherit;text-shadow:1px 1px 0 #0a3a14}
.nw-vote.done{${bi('tabOff2', 3, '6px')}color:#2a1a08;text-shadow:none}
.nw-add:disabled,.nw-vote:disabled{opacity:.4;cursor:default;filter:grayscale(1)}
.nwp-rank{min-width:1.6em;text-align:center;color:#8a2a10;font-size:18px}
.nw-nom{display:flex;align-items:center;gap:8px;${card}background-color:#f6ead0;padding:2px 8px}.nw-nom.fresh{box-shadow:inset 6px 0 0 #e0a02c}.nw-nom.hid{opacity:.55}
.nwp-list{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;gap:6px}
.nwp-ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nwp-vfoot{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.nwp-vfoot .nwp-sm{margin-right:auto}
.nwp-adm{display:flex;gap:6px}.nwp-adm button{${bi('tabOn', 3, '6px')}background-color:transparent;padding:0 12px;font-weight:900;color:#3a1a00}
#nw-modal .dim{color:#6a5230}
.nwp-bigico .nwp-ico{width:48px;height:48px;vertical-align:0}
.nwp-soonG{flex:1!important;align-content:stretch!important}.nwp-soonG .nwp-card b{font-size:20px}.nwp-soonG .nwp-sm{font-size:16px}.nwp-soonG .nwp-why{font-size:15px}
.nwp-arth{margin:0;font-size:22px;font-weight:900;color:#7a2a10;text-shadow:2px 2px 0 #e6cf94}
.nwp-cmp{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;flex:1;min-height:0;align-items:stretch}
.nwp-cmp figure{margin:0;display:flex;flex-direction:column;gap:3px;min-width:0}
.nwp-cmp figcaption{text-align:center;font-weight:900;font-size:16px;color:#7a2a10}
.nwp-cmp-box{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.nwp-cmp-box canvas{display:block}
.nwp-cmp figure:nth-child(2) figcaption::before{content:'';display:inline-block;width:12px;height:22px;margin-right:6px;vertical-align:-5px;background:url(${arrowUrl(false)}) 0 0/100% 100%}
.nwp-artt{margin:2px 0 0;font-size:17px;font-weight:700;line-height:1.45}
.nwb-plate,.nwb-timer,.nwb-tag{color:#f0eee8}
@media(max-width:760px){
  .nwp-wrap{padding:6px 6px 12px;gap:4px}
  .nwp-banner{font-size:15px;padding:0 2px}
  .nwp-nav{gap:3px}.nwp-chip{flex-direction:column;gap:0;font-size:11px;padding:1px 3px;min-width:44px;justify-content:center}
  .nwp-page{padding:3px 4px;gap:5px}
  .nwp-cols{flex-direction:column;align-items:stretch;gap:8px}
  .nwp-cols>.nw-px,.nwp-cols>.nwp-wood,.nwp-cols>.nwp-doll,.nwp-cols>.nwp-badges{flex:0 0 auto}
  .nwp-text{font-size:14px;line-height:1.4}.nwp-text h3,.nwp-page>h3{font-size:19px;margin:0}.nwp-text p{margin:2px 0}.nwp-steps{gap:3px;margin:3px 0}
  .nwp-grid{grid-template-columns:1fr 1fr;gap:8px}.nwp-soonG .nwp-card:only-child{grid-column:1/-1}.nwp-card{padding:4px 6px}.nwp-card.soon,.nwp-card.open{padding-left:10px}
  .nwp-vbanner{padding:3px 6px}.nwp-vh{font-size:16px}.nwp-vbanner .nwp-steps{font-size:12.5px}
  .nwp-input input{padding:5px 6px;font-size:16px}.nwp-cat{padding:3px 2px;font-size:13px;min-width:46%}
  .nwp-bigico{display:inline;margin-right:4px}.nwp-open .nwp-sm{font-size:12.5px;line-height:1.35}.nwp-latest{padding:4px 8px}.nwp-ul{font-size:13.5px}.nwp-bigico .nwp-ico{width:24px;height:24px}.nwp-soonG .nwp-card b{font-size:16px}.nwp-cmp{grid-template-columns:1fr 1fr}.nwp-cmp figure:nth-child(3){grid-column:1/3}.nwp-arth{font-size:17px}.nwp-artt{font-size:14px}
  .nwp-doll .nw-px{width:120px}.nwp-slot{width:44px;height:44px}
  .nwp-foot button{font-size:14px;min-height:30px}
}`;
}

let styleEl = null;
export function injectPreviewCss() {
  if (styleEl) return; styleEl = document.createElement('style'); styleEl.id = 'nwp-css'; styleEl.textContent = previewCss(); document.head.appendChild(styleEl);
}
/** 夜空營地背景：點陣格 3 或 4 像素一格，整數倍放大 */
export function mountScene(modal) {
  let cv = modal.querySelector('#nwp-scene');
  if (!cv) { const box = document.createElement('div'); box.className = 'nwp-scenebox'; cv = document.createElement('canvas'); cv.id = 'nwp-scene'; box.appendChild(cv); modal.prepend(box); }
  const S = innerWidth < 760 ? 3 : 4, W = Math.ceil(innerWidth / S), H = Math.ceil(innerHeight / S);
  drawScene(cv, W, H); cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
}
/** 換頁的淡入＋滑入（steps，不模糊）；改 class 重新觸發 */
export function flipIn(el) { el.classList.remove('flip'); void el.offsetWidth; el.classList.add('flip'); }
