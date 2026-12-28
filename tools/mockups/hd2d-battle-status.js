// HD-2D 戰鬥樣品的四種狀態光效：燃燒、冰凍（打在主角身上）、孢子、泡泡（從魔物飄過來）。只有畫面，不扣血。
const on = (S, T, k) => (S.status[k] || 0) > T;
const fade = (S, T, k) => Math.min(1, (S.status[k] - T) / .6);
/* 光點和泡泡先畫好一張，每格只要貼上去 */
function bake(r, paint) { const c = document.createElement('canvas'); c.width = c.height = r * 2; paint(c.getContext('2d'), r); return c; }
const SPORE = [7, 10, 14].map(r => bake(r, (g, r) => { const q = g.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, '#f0ffa0ff'); q.addColorStop(.4, '#a8f04090'); q.addColorStop(1, '#80d02000'); g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); }));
const BUBBLE = [10, 14, 19].map(r => bake(r, (g, r) => {
  const q = g.createRadialGradient(r, r, r * .3, r, r, r); q.addColorStop(0, 'rgba(120,200,255,.12)'); q.addColorStop(.75, 'rgba(140,215,255,.5)'); q.addColorStop(.86, 'rgba(235,250,255,1)'); q.addColorStop(1, 'rgba(70,150,255,0)');
  g.fillStyle = q; g.fillRect(0, 0, r * 2, r * 2); g.fillStyle = '#fff'; g.fillRect(Math.round(r * .5), Math.round(r * .48), Math.max(2, r >> 2), Math.max(2, r >> 2)); g.fillRect(Math.round(r * 1.3), Math.round(r * 1.35), 2, 2);
}));
const rnd = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

/* 主角身後：地上的光與霜 */
export function statusBack({ g, glow }, S, T, x, y) {
  if (on(S, T, 'burn')) glow(x, y - 2, 66, 24, '#ff7018', fade(S, T, 'burn') * (.9 + .1 * Math.sin(T * 17)));
  if (on(S, T, 'burn')) glow(x, y - 34, 46, 52, '#ff3808', fade(S, T, 'burn') * .8);
  if (on(S, T, 'ice')) {
    const a = fade(S, T, 'ice'); glow(x, y - 2, 66, 22, '#50c0ff', a); glow(x, y - 34, 40, 48, '#3890ff', a * .7);
    g.globalAlpha = a;
    for (let i = 0; i < 9; i++) {
      const cx = Math.round(x - 30 + i * 7.5), h = 7 + Math.round(rnd(i) * 13) * (i % 4 === 0 || i > 6 ? 1.4 : .7), w = 3;
      for (const [fill, k] of [['#16305c', 1], ['#8fe4ff', 0], ['#ffffff', -1]]) {
        g.fillStyle = fill; g.beginPath();
        if (k === 1) { g.moveTo(cx - w - 1, y + 2); g.lineTo(cx, y - h - 1); g.lineTo(cx + w + 1, y + 2); }
        else if (k === 0) { g.moveTo(cx - w, y + 1); g.lineTo(cx, y - h); g.lineTo(cx + w, y + 1); }
        else { g.moveTo(cx - w, y + 1); g.lineTo(cx, y - h); g.lineTo(cx - 1, y + 1); }
        g.fill();
      }
    }
    g.globalAlpha = 1;
  }
}

/* 主角與魔物之前：火舌、雪花、孢子、泡泡 */
export function statusFront({ g, glow, px, still }, S, T, x, y, monY) {
  const t = still ? 1.3 : T;
  if (on(S, T, 'burn')) {
    const a = fade(S, T, 'burn'); g.globalAlpha = a;
    /* 身體兩側的火舌：外紅、中橘、芯黃，臉留空 */
    for (let i = 0; i < 8; i++) {
      const cx = x + (i % 2 ? 1 : -1) * (13 + (i >> 1) * 6), h = 26 - (i >> 1) * 3 + Math.sin(t * 11 + i * 2) * 5;
      for (const [w, k, c] of [[6, 1, '#d03018'], [4, .72, '#ff8a1c'], [2, .4, '#ffe060']]) {
        g.fillStyle = c; g.beginPath(); g.moveTo(cx - w, y - 1); g.quadraticCurveTo(cx - w, y - h * k * .5, cx + Math.sin(t * 9 + i) * 3, y - h * k); g.quadraticCurveTo(cx + w, y - h * k * .5, cx + w, y - 1); g.fill();
      }
    }
    for (let i = 0; i < 16; i++) {
      const p = (t * (1.1 + rnd(i)) + rnd(i + 3)) % 1, fx = x + (i % 2 ? 1 : -1) * (12 + rnd(i + 9) * 22) + Math.sin(t * 7 + i) * 2, fy = y - 12 - p * (30 + rnd(i + 5) * 36), s = Math.max(1, Math.round((1 - p) * 4));
      px(fx - s / 2, fy - s, s, s * 2, p < .3 ? '#fff2a0' : p < .65 ? '#ff9a26' : '#c8321c');
    }
    g.globalAlpha = 1; glow(x, y - 30, 30, 40, '#ff6010', a * .4);
  }
  if (on(S, T, 'ice')) {
    const a = fade(S, T, 'ice'); g.globalAlpha = a;
    for (let i = 0; i < 18; i++) { const p = (t * (.3 + rnd(i) * .3) + rnd(i + 7)) % 1, fx = x - 34 + rnd(i + 2) * 68 + Math.sin(t * 2 + i) * 4, fy = y - 82 + p * 84; px(fx, fy - 1, 1, 3, '#e8fbff'); px(fx - 1, fy, 3, 1, '#e8fbff'); }
    g.globalAlpha = 1; glow(x, y - 34, 30, 40, '#70d0ff', a * .35);
  }
  if (on(S, T, 'spore')) {
    const a = fade(S, T, 'spore');
    glow(240, monY - 30, 100, 64, '#90e040', a * .55);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .9;
    const at = i => { const p = (t * (.22 + rnd(i) * .2) + rnd(i + 11)) % 1; return [240 + (rnd(i + 1) - .5) * (60 + p * 300) + Math.sin(t * 2.4 + i) * 7, monY - 44 + p * (56 + rnd(i + 4) * 54) - Math.sin(p * 3.14) * 34, i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0]; };
    for (let i = 0; i < 40; i++) { const [x1, y1, k] = at(i), r = SPORE[k].width / 2; g.drawImage(SPORE[k], Math.round(x1 - r), Math.round(y1 - r)); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
    /* 芯畫實色，亮背景上才看得到 */
    for (let i = 0; i < 40; i++) { const [x1, y1, k] = at(i), s = 2 + k; const c = i % 3 ? '#d8ff60' : '#ffffd0'; px(x1 - s / 2, y1 - s / 2, s, s, c); px(x1 - s / 2 - 2, y1 - .5, s + 4, 1, c); px(x1 - .5, y1 - s / 2 - 2, 1, s + 4, c); }
    g.globalAlpha = 1;
  }
  if (on(S, T, 'bubble')) {
    const a = fade(S, T, 'bubble'); g.globalAlpha = a;
    for (let i = 0; i < 16; i++) {
      const p = (t * (.16 + rnd(i) * .14) + rnd(i + 21)) % 1, k = i % 3, fx = 214 + (rnd(i + 8) - .5) * (50 + p * 270) + Math.sin(t * 1.8 + i) * 6, fy = monY - 36 + (rnd(i + 2) - .3) * 76 * p - p * 42, r = BUBBLE[k].width / 2;
      g.drawImage(BUBBLE[k], Math.round(fx - r), Math.round(fy - r));
    }
    g.globalAlpha = 1;
  }
}
