// 村莊的三種光（白天／黃昏／夜晚）：同一份底圖與圖塊，只在貼上畫面前換色，不重畫美術。
export const MODES = ['day', 'dusk', 'night'];
export const MODE_NAME = { day: '白天', dusk: '黃昏', night: '夜晚' };

/* wash：疊上去的色層 [合成方式, 顏色, 濃度]；halo：燈與窗光暈的強度；glass：亮著的窗與燈怎麼處理 */
export const LIGHT = {
  day: { wash: [['soft-light', '#fff2cc', .85], ['screen', '#1c2418', .78]], halo: 0, flame: 0, glass: '#5b7088', sky: '#33463c' },
  dusk: { wash: [], halo: 1, flame: 1, glass: null, sky: '#111c24' },
  night: { wash: [['multiply', '#4c58a0', .96], ['screen', '#0c1230', 1]], halo: 1.45, flame: 1.5, glass: 'lit', sky: '#070a18' }
};

export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** 對 g 上的 (x,y,w,h) 上色層；只適用於整塊不透明的圖 */
export function wash(g, mode, x, y, w, h) {
  for (const [op, color, a] of LIGHT[mode].wash) { g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = color; g.fillRect(x, y, w, h); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}

/** 有透明邊的圖塊：上色後用原圖把透明處切回來，再處理窗與燈 */
export function tone(src, glow, mode) {
  if (mode === 'dusk') return src;
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); wash(g, mode, 0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-over';
  if (glow) {
    const m = canvas(c.width, c.height), x = m.getContext('2d'), d = x.createImageData(c.width, c.height);
    for (let i = 0; i < glow.length; i++) if (glow[i]) d.data[i * 4 + 3] = 255;
    x.putImageData(d, 0, 0); x.globalCompositeOperation = 'source-in';
    if (LIGHT[mode].glass === 'lit') { x.drawImage(src, 0, 0); g.drawImage(m, 0, 0); }
    else { x.fillStyle = LIGHT[mode].glass; x.fillRect(0, 0, c.width, c.height); g.globalAlpha = .82; g.drawImage(m, 0, 0); g.globalAlpha = 1; }
  }
  return c;
}
