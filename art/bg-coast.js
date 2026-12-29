// 珊瑚海岸的戰鬥背景（跟 art/bg.js 的草原、森林同尺寸：高 96、寬 W，地面從 y=46 開始）。樣品，還沒接進遊戲。
import { mk, put, rect, line, disc, ell, sky, rng, poly } from './core.js';

export function bgCoastW(W) {
  const s = mk(W, 96), R = rng(53), cx = W / 2;
  sky(s, ['#4aa8dc', '#86d0ee', '#d8f4f4'], 0, 30);
  disc(s, W - 30, 10, 5, '#fff3c4');
  for (let i = 0; i < Math.ceil(W / 64); i++) { const x = 20 + i * 64, y = 8 + (i % 2) * 6; ell(s, x, y, 11, 2, '#ffffff'); ell(s, x - 3, y - 2, 6, 2, '#ffffff'); rect(s, x - 9, y + 2, 18, 1, '#cdeaf2'); }
  // 遠方：斷崖與沉船，交代「這裡沉過很多船」
  poly(s, [[0, 14], [14, 12], [24, 18], [30, 31], [0, 31]], '#5c8098'); poly(s, [[0, 14], [14, 12], [17, 17], [8, 21], [0, 22]], '#8ab0b8'); line(s, 20, 18, 24, 30, '#446680');
  sky(s, ['#2c86b8', '#3aa4c8', '#66ccd4'], 30, 46);
  for (let i = 0; i < W / 5; i++) { const y = 31 + Math.floor(R() * 13); rect(s, Math.floor(R() * W), y, 2 + Math.floor((y - 28) / 4), 1, y < 38 ? '#6cc0dc' : '#b8f0ec'); }
  const w = Math.round(W * .56);
  poly(s, [[w, 33], [w + 34, 27], [w + 30, 39], [w + 5, 40]], '#6a4a48'); poly(s, [[w, 33], [w + 34, 27], [w + 33, 30], [w + 1, 35]], '#a07860'); line(s, w + 12, 32, w + 7, 12, '#6a4a48'); line(s, w + 13, 32, w + 8, 12, '#a07860'); line(s, w + 3, 19, w + 16, 16, '#6a4a48'); poly(s, [[w + 9, 18], [w + 15, 17], [w + 17, 25], [w + 11, 26]], '#d8d0bc'); rect(s, w + 13, 22, 2, 3, '#a8a49c'); line(s, w + 26, 29, w + 24, 19, '#6a4a48');
  rect(s, w + 2, 40, 32, 1, '#d8fff4');
  sky(s, ['#d8b880', '#e8cc94', '#f2dcaa'], 46, 96);
  for (let x = 0; x < W; x++) { const h = 1 + Math.round(1.2 + Math.sin(x * .16) + .6 * Math.sin(x * .41)); rect(s, x, 46, 1, h, '#e8fff8'); put(s, x, 46 + h, '#b89468'); }
  for (let k = 1; k < 8; k++) line(s, 0, Math.round(46 + 50 * Math.pow(k / 7, 1.7)), W - 1, Math.round(46 + 50 * Math.pow(k / 7, 1.7)), '#c4a06c');
  for (let xb = -W; xb <= W * 2; xb += 24) line(s, cx + (xb - cx) * .25, 50, xb, 95, '#c4a06c');
  for (let i = 0; i < W / 9; i++) { const x = Math.floor(R() * W), y = 54 + Math.floor(R() * 40); if (i % 3 === 0) { rect(s, x, y, 3, 1, '#f07a6a'); put(s, x + 1, y - 1, '#f07a6a'); } else rect(s, x, y, 2, 1, i % 3 === 1 ? '#fff6dc' : '#a88458'); }
  for (const [x, f] of [[4, 1], [W - 6, -1]]) { line(s, x, 58, x, 46, '#b83c50'); line(s, x + f, 58, x + f, 46, '#f0786c'); line(s, x, 52, x + 5 * f, 47, '#f0786c'); line(s, x, 55, x - 4 * f, 50, '#b83c50'); line(s, x + 5 * f, 47, x + 5 * f, 44, '#f0786c'); rect(s, x - 3, 58, 7, 1, '#a88458'); }
  return s;
}
