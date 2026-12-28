// 樣品頁把介面上的 emoji 換成 art/hd/icons-a.js 的圖示。battle-ui.js 會一直重寫文字，所以盯著 DOM 換，不改它。
import { iconImage } from '../../art/hd/icons-a.js';

/* 照意思對，不照 EMOJI_ICON 盲換：「⚡ 標準 1:30」講的是時間。空字串＝沒有合適的圖，直接拿掉 */
const MAP = { '⚠': 'warning', '🛡': 'shield', '✅': 'done', '❤': 'heart', '⚡': 'hourglass', '🔥': 'burn', '❄': 'ice', '🎉': 'party', '✨': 'sparkle', '👉': '', '🍄': '', '🫧': '' };
const RE = new RegExp(`(${Object.keys(MAP).join('|')})\uFE0F? ?`, 'u');
const urls = new Map();
function urlOf(name) {
  if (!urls.has(name)) { const i = iconImage(name), c = document.createElement('canvas'); c.width = i.w; c.height = i.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(i.data), i.w, i.h), 0, 0); urls.set(name, c.toDataURL()); }
  return urls.get(name);
}
function swap(node) {
  let m;
  while (node && (m = RE.exec(node.data))) {
    const rest = node.splitText(m.index); rest.data = rest.data.slice(m[0].length);
    const name = MAP[m[1]];
    /* 用背景圖的 span：出招時文字一直被重寫，<img> 每次重新解碼會閃 */
    if (name) { const i = document.createElement('span'); i.className = 'hdb-icon'; i.style.backgroundImage = `url(${urlOf(name)})`; i.setAttribute('role', 'img'); i.setAttribute('aria-label', m[1]); rest.before(i); }
    node = rest;
  }
}
export function useIcons(root) {
  const walk = el => { if (el.nodeType === 3) return swap(el); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) list.push(w.currentNode); list.forEach(swap); };
  new MutationObserver(records => { for (const r of records) { if (r.type === 'characterData') swap(r.target); else r.addedNodes.forEach(walk); } }).observe(root, { subtree: true, childList: true, characterData: true });
  walk(root);
}
