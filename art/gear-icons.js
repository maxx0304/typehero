/* 裝備卡的小像素圖示（老師 2026-12-21 定案 A+C 設計稿 mock/gear-ui 畫的那幾個）：攻擊（劍）、防禦（盾）、生命（心）、連擊（閃電）、閃避（殘影）、星星。
   為什麼輸出 SVG 字串而不是 canvas：卡片是組 HTML 字串（滑鼠移上去的說明也是），字串裡直接放得進去，不用再掛一次 mountSprites。
   畫法照 docs/UI-ART-SPEC.md：黑色粗邊、純色色塊、左上硬邊高光，不用漸層；一格一像素，shape-rendering 關掉反鋸齒。只依賴自己，不 import 任何檔。 */
const PAL = { k: '#0a0714', w: '#ffffff', y: '#ffd24a', d: '#8d96a0', b: '#6aa8e8', r: '#e5533c', c: '#6ad0ff' };
export const GEAR_ICON = {
  atk: ['......kkk', '.....kwwk', '....kwwdk', '...kwwdk.', 'k.kwwdk..', 'kykwdk...', '.kyydk...', '.kyyk....', 'kk.kk....'],
  def: ['kkkkkkkkk', 'kwwwbbbbk', 'kwbbbbbdk', 'kwbbbbbdk', 'kbbbbbddk', '.kbbbddk.', '..kbbdk..', '...kdk...', '....k....'],
  hp: ['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....', '.........'],
  combo: ['....kkk..', '...kyyk..', '..kyyk...', '.kyyyyk..', '..kkyyk..', '...kyk...', '..kyk....', '..kk.....', '.........'],
  dodge: ['.........', '..kk.....', '.kccck.kk', 'kccwck.kk', '.kcck.kcc', '..kk.kccc', '.kk.kcck.', 'kcck.kk..', '.kk......']
};
/* 每列連續同色的格子併成一個 rect，字串短一點 */
function rects(rows, colorOf) {
  let out = '';
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length;) {
      const ch = r[x], col = colorOf(ch, x, y); let n = 1;
      while (x + n < r.length && r[x + n] === ch && colorOf(r[x + n], x + n, y) === col) n++;
      if (col) out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${col}"/>`;
      x += n;
    }
  });
  return out;
}
const svg = (w, h, s, body, cls) => `<svg class="${cls}" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

/** @param {keyof typeof GEAR_ICON} name @param {number} [s] 倍率 */
export const gearIcon = (name, s = 2) => svg(9, 9, s, rects(GEAR_ICON[name] || GEAR_ICON.atk, ch => (ch === '.' ? '' : PAL[ch] || '#fff')), 'gi-ic');

const STAR = ['...x...', '...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.', '.x...x.'];
/** 一顆星：亮的上半淡黃、下半金黃，兩個腳尖深一階；暗的是紫灰 @param {boolean} on @param {number} [s] */
export function gearStar(on, s = 2) {
  let body = rects(STAR, (ch, x, y) => (ch !== 'x' ? '' : !on ? '#3a3070' : y < 3 ? '#fff2a8' : '#ffc83a'));
  if (on) body += '<rect x="1" y="6" width="1" height="1" fill="#b4731a"/><rect x="5" y="6" width="1" height="1" fill="#b4731a"/>';
  return svg(7, 7, s, body, 'gi-st' + (on ? ' on' : ''));
}
/** 星星列：total 格、亮 n 格 @param {number} n @param {number} [total] @param {number} [s] */
export const gearStars = (n, total = 10, s = 2) => Array.from({ length: total }, (_, i) => gearStar(i < n, s)).join('');
