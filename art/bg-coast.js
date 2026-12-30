// 淺海沙灘的戰鬥背景（跟 art/bg.js 的草原、森林同尺寸：高 96、寬 W，地面從 y=46 開始）。art/px.js 的 PX.bg('coast') 用。
// 放的東西只限岸邊看得到的：淺水、浪花、濕沙、潮池小礁石、貝殼。中間刻意留空，細節只擺兩側，才不搶怪物。
import { mk, put, rect, line, ell, sky, rng } from './core.js';

export function bgCoastW(W) {
  const s = mk(W, 96), R = rng(53), cx = W / 2;
  sky(s, ['#6cc0ea', '#9cdaf2', '#dcf4f6'], 0, 25);
  for (let i = 0; i < Math.ceil(W / 66); i++) { const x = 16 + i * 66 + (i % 2) * 12, y = 7 + (i % 3) * 3; ell(s, x, y, 10, 2, '#ffffff'); ell(s, x - 2, y - 2, 6, 2, '#ffffff'); rect(s, x - 8, y + 2, 17, 1, '#d4eef4'); }
  // 海：遠處藍、近岸越來越淺，看得到底下的沙
  [['#3a9ac4', 25, 3], ['#48b0cc', 28, 4], ['#62c6d0', 32, 4], ['#86d8d0', 36, 4], ['#b0e4cc', 40, 4], ['#cce6c0', 44, 2]].forEach(([c, y, h]) => rect(s, 0, y, W, h, c));
  rect(s, 0, 25, W, 1, '#8cd0e0');
  for (let i = 0; i < W / 6; i++) { const y = 27 + Math.floor(R() * 8); rect(s, Math.floor(R() * W), y, 2 + Math.floor((y - 25) / 4), 1, '#90dce0'); }
  // 三層浪花：遠的細而斷、近的連成一條起伏的白邊
  for (const [y0, amp, gap, col] of [[33, 1, 9, '#c8f0ec'], [39, 1.4, 5, '#e4faf4']]) for (let x = 0; x < W; x++) if ((x + y0 * 3) % (gap + 14) > gap) put(s, x, y0 + Math.round(amp * Math.sin(x * .13 + y0)), col);
  // 乾沙、濕沙帶
  sky(s, ['#dcc290', '#e6cf9e', '#eed9aa'], 46, 96);
  for (let x = 0; x < W; x++) {
    const e = 45 + Math.round(1.4 * Math.sin(x * .11) + .8 * Math.sin(x * .29 + 1)), wet = 53 + Math.round(1.6 * Math.sin(x * .07 + 2) + Math.sin(x * .23));
    rect(s, x, e, 1, wet - e, '#c6a87a'); rect(s, x, e - 1, 1, 2, '#f4fffa'); put(s, x, e + 1, '#d8d4b4'); put(s, x, wet, '#d2b684');
  }
  for (let i = 0; i < W / 10; i++) rect(s, Math.floor(R() * W), 48 + Math.floor(R() * 4), 2 + Math.floor(R() * 4), 1, '#d6c49a');
  // 沙地透視格：只比沙色深一點點
  for (let k = 3; k < 8; k++) { const y = Math.round(46 + 50 * Math.pow(k / 7, 1.7)); line(s, 0, y, W - 1, y, '#dfc694'); }
  for (let xb = -W; xb <= W * 2; xb += 24) line(s, cx + (xb - cx) * .4, 58, xb, 95, '#dfc694');
  for (let i = 0; i < W / 7; i++) put(s, Math.floor(R() * W), 56 + Math.floor(R() * 39), i % 2 ? '#c4a470' : '#f8ecc6');
  // 潮池：一窪淺水圍幾顆小礁石
  const rock = (x, y, w, h) => { ell(s, x, y + 1, w, h, '#a8906c'); ell(s, x, y, w, h, '#8c8078'); ell(s, x - 1, y - 1, Math.max(1, w - 2), Math.max(1, h - 1), '#aca092'); rect(s, x - Math.floor(w / 2), y - h, Math.max(1, w - 1), 1, '#c8bca8'); };
  const pool = (x, y, w, h) => { ell(s, x, y, w + 1, h + 1, '#c6a87a'); ell(s, x, y, w, h, '#86ccc4'); rect(s, x - w + 3, y - 1, w - 2, 1, '#d8f8f0'); };
  pool(13, 62, 11, 3); rock(3, 59, 5, 3); rock(22, 60, 4, 2); rock(10, 57, 3, 2);
  // 貝殼與海星（小、少、靠邊）
  const shell = (x, y) => { rect(s, x + 1, y, 3, 1, '#fff6e4'); rect(s, x, y + 1, 5, 1, '#f4cdbc'); rect(s, x + 1, y + 2, 3, 1, '#d8a490'); put(s, x + 2, y + 1, '#fff6e4'); };
  shell(8, 82); shell(Math.round(W * .36), 92);
  // 右半邊是怪物站的地方，不擺礁石貝殼；海星只放最角落
  const sx = W - 4, sy = 92; rect(s, sx - 2, sy, 5, 1, '#e8866c'); rect(s, sx, sy - 2, 1, 4, '#e8866c'); put(s, sx - 2, sy + 2, '#e8866c'); put(s, sx + 2, sy + 2, '#e8866c'); put(s, sx - 1, sy + 1, '#e8866c'); put(s, sx + 1, sy + 1, '#e8866c'); put(s, sx, sy, '#f8b49c');
  return s;
}
