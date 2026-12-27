// HD-2D 戰鬥樣品的四種狀態光效：燃燒、冰凍（打在主角身上）、孢子、泡泡（從魔物飄過來）。只有畫面，不扣血。
const on = (S, T, k) => (S.status[k] || 0) > T;
const fade = (S, T, k) => Math.min(1, (S.status[k] - T) / .6);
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
    glow(240, monY - 30, 80, 50, '#90e040', a * .35);
    for (let i = 0; i < 34; i++) {
      const p = (t * (.22 + rnd(i) * .2) + rnd(i + 11)) % 1, fx = 240 + (rnd(i + 1) - .5) * (50 + p * 280) + Math.sin(t * 2.4 + i) * 7, fy = monY - 40 + p * (50 + rnd(i + 4) * 50) - Math.sin(p * 3.14) * 30, s = i % 5 === 0 ? 3 : 2;
      glow(fx, fy, 7, 7, '#b0f050', a * .7 * (1 - p * .5)); g.globalAlpha = a; px(fx - 1, fy - 1, s + 2, s + 2, '#2c4a18'); px(fx, fy, s, s, i % 3 ? '#c8f060' : '#fffbb0'); g.globalAlpha = 1;
    }
  }
  if (on(S, T, 'bubble')) {
    const a = fade(S, T, 'bubble'); g.globalAlpha = a; g.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const p = (t * (.16 + rnd(i) * .14) + rnd(i + 21)) % 1, r = 3 + rnd(i + 6) * 8, fx = 214 + (rnd(i + 8) - .5) * (40 + p * 250) + Math.sin(t * 1.8 + i) * 6, fy = monY - 36 + (rnd(i + 2) - .3) * 70 * p - p * 40;
      g.fillStyle = 'rgba(150,215,255,.2)'; g.beginPath(); g.arc(fx, fy, r, 0, 7); g.fill();
      g.strokeStyle = '#d4f2ff'; g.stroke(); px(fx - r * .5, fy - r * .5, 2, 2, '#ffffff'); glow(fx, fy, r * 1.6, r * 1.6, '#70b8ff', a * .3);
    }
    g.globalAlpha = 1;
  }
}
