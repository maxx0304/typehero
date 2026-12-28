// HD-2D 場景第一批：新芽草原（早晨）、迷霧森林。DEFS 給樣品頁用（含打光設定與粒子），HS 給看圖工具用。
import { rng, TEX } from './core.js';
import { noise, H, HZ, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, ground, project, scatter, glow, rays, pick, grad, render, OX, OY, idx } from './scene.js';
import { sprite, lit, leaves as foliage, tree, bush, crag as rock, tuft, ridge, band, row, sideRow, shade, lip, mound, spr, cloud, crystal, banner, sword, tower } from './scenes-props.js';

const P = list => list.map(hex);

/* ───────── 新芽草原 ───────── */
const grass = {
  name: '新芽草原', shade: '#2c3058', vignette: .46, grade: { sat: .74, con: 1.16, mul: [.9, .93, .96] },
  look: { dir: [-.62, -.64, .46], amb: .34, dif: .8, rim: '#ffe6a6', rimDir: [-.6, -.8], tint: '#ffd9a0', shadow: '#2c3470' },
  fx: [{ type: 'mote', n: 34, c: ['#fff6c0', '#ffffff'], box: [0, 60, 480, 170], seed: 4 }, { type: 'fall', n: 7, c: ['#8a9a50', '#a87c44'], box: [0, 20, 480, 240], seed: 9 }],
  build({ back, add, front }) {
    const look = grass.look, pal = { bark: ['#f0c690', '#bd8a5c', '#8a5c44', '#62402f', '#442c2c', '#291b24'], leaf: ['#c8d47c', '#86a24e', '#4f7c3c', '#2e5c38', '#1d403a', '#122832'] };
    const sky = P(['#4f8fd8', '#6fb0e8', '#9fd2ee', '#d4ecea', '#ffeac2']);
    paint(back, (x, y) => mix(grad(sky, y / 108), hex('#fff0c0'), clamp(1 - Math.hypot(x - 136, y - 36) / 190) ** 1.6), 0, HZ + 6);
    /* 雲：上緣受光偏暖、下緣偏藍紫 */
    const clouds = layer(), cl = P(['#fffbe8', '#f6eee6', '#d5dff0', '#b4c8ea']);
    [[150, 30, 44, 13], [330, 22, 60, 17], [455, 52, 40, 11], [250, 66, 30, 7], [20, 76, 36, 8]].forEach(([cx, cy, rx, ry], k) => {
      paint(clouds, (x, y) => {
        const u = (x - cx) / rx, v = (y - cy) / ry, n = noise(x * .09 + k * 7, y * .14) * .8 + noise(x * .25, y * .3) * .35;
        let d = 1.25 - u * u - (v > 0 ? v * v * 3.5 : v * v) - n * 1.1; if (d <= 0) return null;
        return [...pick(cl, clamp(v * .7 + .45 + u * .18 - n * .35), x, y), clamp(d * 4)];
      });
    });
    if (OX) [[-74, 46, 48, 14], [-16, 14, 30, 8], [552, 26, 54, 16], [600, 74, 40, 10]].forEach(([x, y, rx, ry], k) => cloud(clouds, x, y, rx, ry, ['#fffbe8', '#f6eee6', '#d5dff0', '#b4c8ea'], 1, k + 11));
    over(back, clouds);
    glow(add, 136, 34, 80, 70, '#ffe9a8', .55); glow(add, 136, 34, 15, 15, '#fffbe6', 1.3);
    /* 最遠的山 */
    const far = layer();
    ridge(far, x => 80 + Math.sin(x * .021) * 10 + Math.sin(x * .057 + 1) * 5 - Math.max(0, 30 - Math.abs(x - 185) * .42) - (OX ? Math.max(0, 26 - Math.abs(x + 72) * .46) + Math.max(0, 22 - Math.abs(x - 548) * .4) : 0), HZ + 4, ['#6d7fc0', '#7f95cc', '#97b0da', '#bccde6'], { lightK: 1, rim: '#e8ecf4' });
    /* 雪頂與背光山面：讓遠山有稜有角 */
    paint(far, (x, y) => {
      if (!far[idx(x, y) + 3]) return null;
      const rib = x - 185 - (y - 50) * .35 + noise(x * .1, y * .12) * 16 - 8, snow = y < 66 + noise(x * .3, 1) * 8 - Math.abs(x - 185) * .1 && Math.abs(x - 185) < 40;
      if (snow) return hex(rib > 0 ? '#c2cdf0' : '#fff6e6'); return rib > 0 && rib < 34 && y < 104 ? [80, 92, 158, .5] : null;
    }, 40, 108);
    haze(far, '#d9e6ea', (x, y) => clamp((y - 82) / 46) * .85);
    over(back, blur(far, 1));
    const near = layer();
    ridge(near, x => 96 + Math.sin(x * .029 + 2) * 7 + Math.sin(x * .083) * 3, HZ + 4, ['#4f74a0', '#5f8aa8', '#76a4ac', '#98c0b0'], { lightK: 1.2, rim: '#d4e4c8' });
    haze(near, '#d4e6e2', (x, y) => .25 + clamp((y - 96) / 28) * .5);
    over(back, blur(near, 1));
    /* 中遠丘陵、風車、小屋 */
    const hills = layer(), R = rng(8);
    const hy = x => 103 - 20 * Math.exp(-(((x - 388) / 56) ** 2)) - 9 * Math.exp(-(((x - 40) / 70) ** 2)) + Math.sin(x * .035) * 4;
    ridge(hills, hy, HZ + 6, ['#4f8a78', '#62a272', '#7fb96e', '#a4cf74', '#d3e48a'], { lightK: 1.3, rim: '#eef2a0' });
    for (let i = 0; i < 70; i++) { const x = R() * 480; if (x > 345 && x < 430) continue; const y = hy(x) + 3 + R() * 12, s = sprite(14, 15); s.tube([[7, 14, 1], [7, 9, 1]], { m: pal.bark }); s.ell(7, 7, 3 + R() * 2.5, 3.5 + R() * 2.5, { m: pal.leaf, tex: TEX.fur(1.4) }); blit(hills, lit(s, look, { outline: false }), x, y + 4); }
    if (OX) { const RS = rng(81); for (let i = 0; i < 36; i++) { const x = i % 2 ? 480 + RS() * OX : -RS() * OX, y = hy(x) + 3 + RS() * 12, s = sprite(14, 15); s.tube([[7, 14, 1], [7, 9, 1]], { m: pal.bark }); s.ell(7, 7, 3 + RS() * 2.5, 3.5 + RS() * 2.5, { m: pal.leaf, tex: TEX.fur(1.4) }); blit(hills, lit(s, look, { outline: false }), x, y + 4); } }
    const mill = sprite(60, 74), mw = ['#fffdf0', '#f6e6c4', '#d9bc98', '#a88878', '#75606c', '#4a3c52'];
    mill.poly([[20, 73], [24, 30], [38, 30], [44, 73]], { m: mw, bevel: 9 });
    mill.poly([[20, 33], [31, 16], [43, 33]], { m: 'leather', bevel: 3 });
    mill.poly([[28, 72], [28, 60], [31, 57], [35, 60], [35, 72]], { m: 'wood', bevel: 2 });
    mill.ell(31, 45, 2.6, 3, { m: 'blue', bias: -.2 });
    [[-48], [42], [132], [222]].forEach(([a]) => { const c = Math.cos(a * Math.PI / 180), d = Math.sin(a * Math.PI / 180), q = (t, o) => [31 + c * t - d * o, 32 + d * t + c * o]; mill.poly([q(6, 0), q(28, 0), q(28, 8), q(9, 7)], { m: 'cloth', bevel: 1.5, tex: (u, v, x, y) => (x + y) % 4 === 0 ? -.8 : 0 }); mill.tube([[31, 32, 1], [...q(29, 0), 1]], { m: 'wood' }); });
    mill.ell(31, 32, 2.5, 2.5, { m: 'wood' });
    blit(hills, lit(mill, look), 388, hy(388) + 9);
    [[333, 0], [350, 1], [62, 0], ...(OX ? [[-52, 1], [-36, 0], [556, 0]] : [])].forEach(([x, k]) => { const s = sprite(22, 18); s.poly([[4, 17], [4, 9], [18, 9], [18, 17]], { m: mw, bevel: 3 }); s.poly([[2, 10], [8, 2], [15, 2], [20, 10]], { m: k ? 'stone' : 'leather', bevel: 2 }); s.poly([[9, 17], [9, 12], [13, 12], [13, 17]], { m: 'wood', bevel: 1 }); blit(hills, lit(s, look), x, hy(x) + 12); });
    haze(hills, '#cfe4dc', (x, y) => .24 + clamp((y - 100) / 30) * .3);
    over(back, hills);
    /* 透視草地＋蜿蜒小路 */
    const G = P(['#2f6b45', '#3f8445', '#559c46', '#6fb347', '#8cc84c', '#b0da56', '#d6e86a']), D = P(['#7a5446', '#9b6c4c', '#bd8a5a', '#d8a86a', '#eac684', '#f6dc9e']);
    const path = z => Math.sin(z * .0062 + .6) * 95 - 40 + (z - 200) * .12;
    ground(back, (wx, wz, x, y) => {
      const n = noise(wx * .022, wz * .014), m = noise(wx * .11, wz * .075), fine = noise(wx * .5, wz * .3);
      const sun = clamp(1.15 - Math.hypot((x - 225) / 210, (y - 196) / 72)), cloud = clamp((noise(wx * .006 + 3, wz * .004) - .52) * 4);
      let t = .24 + (n - .5) * .55 + (m - .5) * .42 + (fine - .5) * .22 + sun * .34 - cloud * .2;
      const pd = Math.abs(wx - path(wz)) / (26 + noise(wz * .04, 2) * 14) + (m - .5) * .9;
      let c;
      if (pd < 1) { const peb = noise(wx * .28, wz * .2); c = pick(D, .2 + sun * .46 + (m - .5) * .5 + (peb > .7 ? .25 : peb < .28 ? -.22 : 0) - (pd > .72 ? .2 : 0), x, y); }
      else c = pick(G, t + (pd < 1.25 ? .14 : 0), x, y);
      return mix(c, hex('#c8dcc0'), clamp((150 - y) / 34) * .75);
    });
    const roll = x => 119 - 11 * Math.exp(-(((x - 118) / 46) ** 2)) - 7 * Math.exp(-(((x - 196) / 22) ** 2)) - 9 * Math.exp(-(((x - 318) / 52) ** 2)) - 5 * Math.exp(-(((x - 470) / 40) ** 2)) + Math.sin(x * .09) * 1.5 + (noise(x * .2, 4) - .5) * 3;
    mound(back, roll, x => 126 + noise(x * .03, 2) * 14, ['#4f8a66', '#6aa25e', '#86b866', '#a8d076'], { fog: '#cfe4d4', fogK: .3 });
    band(back, look, [pal.leaf], [...row(19, 16, 117, 7, 15, [222, 272]), ...sideRow(83, 4, 117, 7, 15)], 300, '#b8d6b4', .34, 1);
    scatter(2600, 21, (sx, sy, s, R, wx, wz) => {
      if (Math.abs(wx - path(wz)) < 34 || s < .34) return;
      const sun = 1.15 - Math.hypot((sx - 225) / 210, (sy - 196) / 72), a = sun > .45 ? ['#4f9444', '#7dbc46', '#c4e262'] : ['#2c6240', '#468a42', '#7db84a'];
      tuft(back, sx, sy, s * (R() > .93 ? 9 : 4.2), a, R, s > 1 ? 5 : 3);
    });
    scatter(150, 5, (sx, sy, s, R, wx) => { if (s < .5 || (Math.abs(sx - 240) < 60 && sy > 190)) return; const w = Math.round(2 + s * 3); for (let i = 0; i < w; i++) { put(back, sx + i, sy, hex('#4c5058')); if (i && i < w - 1) put(back, sx + i, sy - 1, hex('#b8bcb0')); } });
    /* 木柵欄、樹、樹叢、石頭 */
    const post = (x, y, h) => { const s = sprite(8, h + 2); s.poly([[1, h + 1], [1, 3], [4, 0], [7, 3], [7, h + 1]], { m: 'wood', bevel: 2.5, tex: TEX.wood(1) }); blit(back, lit(s, look), x, y); };
    const rail = (x0, y0, x1, y1, th) => { const w = x1 - x0, s = sprite(w, Math.abs(y1 - y0) + 6); s.tube([[0, y0 > y1 ? y0 - y1 + 2 : 2, th], [w - 1, y0 > y1 ? 2 : y1 - y0 + 2, th]], { m: 'wood', tex: TEX.wood(2), straight: true }); blit(back, lit(s, look), x0, Math.min(y0, y1) - 2, { ax: 0, ay: 0 }); };
    const fx = [302, 330, 362, 398, 438, 482], fy = [146, 149, 153, 158, 164, 171];
    if (OX) { fx.push(530, 584, 642); fy.push(178, 185, 192); }
    for (let i = 0; i < fx.length - 1; i++) { rail(fx[i], fy[i] - 14 - i, fx[i + 1], fy[i + 1] - 15 - i, 1.6); rail(fx[i], fy[i] - 6, fx[i + 1], fy[i + 1] - 7, 1.4); }
    fx.slice(0, -1).forEach((x, i) => post(x, fy[i] + 1, 19 + Math.min(i, 5) * 2));
    const sm = tree(look, pal, 61, .46);
    const shadowAt = (cx, cy, rx, ry, k = .45) => shade(back, cx, cy, rx, ry, [28, 40, 82], k);
    shadowAt(451, 145, 30, 5); blit(back, sm, 446, 147);
    shadowAt(148, 142, 17, 3); blit(back, tree(look, pal, 77, .3), 146, 143);
    shadowAt(95, 176, 115, 17); blit(back, tree(look, pal, 14, 1.14), 26, 180);
    shadowAt(94, 182, 32, 5); shadowAt(456, 183, 36, 5);
    blit(back, bush(look, pal.leaf, 31, 52, 30), 88, 183); blit(back, rock(look, ['#e0e4d8', '#a8aca4', '#7c8084', '#585c6c', '#3c3e54', '#26263c'], 36, 30, 26, pal.leaf), 124, 176);
    blit(back, bush(look, pal.leaf, 33, 62, 36), 452, 184);
    const st = ['#fbf4e0', '#d5cbb8', '#a89fa0', '#7c7488', '#56506c', '#36324c'];
    shadowAt(399, 204, 24, 4); blit(back, rock(look, st, 3, 38, 24, pal.leaf), 392, 207); blit(back, rock(look, st, 9, 19, 12), 418, 210);
    shadowAt(96, 224, 18, 3); blit(back, rock(look, st, 12, 28, 17, pal.leaf), 90, 226); blit(back, rock(look, st, 17, 13, 9), 160, 158);
    /* 路牌 */
    const sign = sprite(30, 34), tx = TEX.wood(2);
    sign.poly([[13, 33], [13, 8], [17, 6], [18, 33]], { m: 'wood', bevel: 2, tex: tx });
    sign.poly([[3, 9], [24, 8], [29, 12], [24, 16], [3, 17]], { m: 'wood', bevel: 2, tex: tx, bias: .06 }); sign.poly([[1, 20], [6, 18], [25, 19], [25, 25], [6, 26]], { m: 'wood', bevel: 2, tex: tx });
    sign.dots([[8, 12], [9, 12], [10, 12], [13, 13], [14, 13], [15, 13], [18, 12], [19, 12], [10, 22], [11, 22], [14, 23], [15, 23], [18, 22]], '#4a2a20', 0);
    shadowAt(352, 186, 18, 3); blit(back, lit(sign, look), 346, 188);
    if (OX) {
      /* 西側：乾草堆、手推車、一排向日葵 */
      const RS = rng(91), grey = ['#e0e4d8', '#a8aca4', '#7c8084', '#585c6c', '#3c3e54', '#26263c'];
      /* 西側：崩塌的瞭望塔、破戰旗、插在土裡的斷劍 */
      shadowAt(-62, 182, 40, 6); blit(back, tower(look, grey, 7, 62, 104), -62, 184);
      shadowAt(-14, 196, 12, 3); blit(back, banner(look, 'red', 3, 58), -10, 197);
      for (const [x, y, k] of [[-40, 232, 34], [-22, 222, 26], [-96, 224, 30]]) { shadowAt(x + 2, y - 1, 8, 2, .4); blit(back, sword(look, k), x, y); }
      shadowAt(-72, 214, 26, 4); blit(back, rock(look, grey, 24, 40, 24, pal.leaf), -74, 216); blit(back, rock(look, grey, 25, 20, 13), -50, 219);
      shadowAt(-96, 180, 40, 6); blit(back, tree(look, pal, 23, .62), -100, 182);
      /* 東側：水塘、蓮葉、蘆葦、石頭 */
      const pond = (cx, cy, rx, ry) => paint(back, (x, y) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(x * .08, y * .14) - .5) * .3; if (d >= 1.12) return null; if (d >= 1) return hex('#7a6a48'); if (d > .9) return hex('#e0f0d0'); return pick(P(['#235a80', '#327ca0', '#4ca4bc', '#7ccccc', '#c4f0e0']), 1 - (y - cy + ry) / (ry * 2) + (noise(x * .05, y * .9) - .5) * .5, x, y); }, cy - ry * 2, cy + ry * 2);
      pond(542, 214, 58, 20);
      for (const [x, y, k] of [[524, 210, .7], [556, 222, 1]]) { shade(back, x, y, 12 * k, 3, [10, 30, 50], .5); blit(back, rock(look, grey, 61 + x, Math.round(20 * k), Math.round(12 * k)), x, y + 1); }
      for (let i = 0; i < 16; i++) tuft(back, 486 + RS() * 22 + (i % 2) * 88, 204 + RS() * 24, 16, ['#2c6240', '#4f9444', '#c4e262'], RS, 5);
      shadowAt(496, 236, 22, 4); blit(back, rock(look, ['#fbf4e0', '#d5cbb8', '#a89fa0', '#7c7488', '#56506c', '#36324c'], 31, 34, 22, pal.leaf), 492, 238);
      shadowAt(548, 176, 30, 5); blit(back, tree(look, pal, 41, .7), 552, 178);
      blit(back, bush(look, pal.leaf, 43, 48, 28), 584, 214); shadowAt(472, 210, 10, 3); blit(back, sword(look, 30), 470, 212);
    }
    /* 舞台前緣：一道土坡邊，像模型底座 */
    const edge = x => 248 + Math.sin(x * .031) * 3 + noise(x * .08, 5) * 5 - clamp((Math.abs(x - 240) - 130) / 110) * 6;
    lip(back, edge, ['#e6ee78', '#8cc84c'], ['#1f4a3a', '#2f6b45', '#559c46'], ['#241a30', '#3b2838', '#573a3c', '#755040', '#946a48']);
    /* 晨霧與斜射的光 */
    paint(back, (x, y) => [255, 236, 196, .34 * clamp(1 - Math.abs(y - 126) / 20) * (.5 + noise(x * .02, y * .08))], 104, 148);
    rays(add, 128, -14, [[30, 4, .24], [46, 3, .18], [62, 6, .26], [82, 3, .12], [112, 4, .14]], '#ffedae', 400);
    glow(add, 205, 196, 180, 62, '#ffe59a', .13);
    /* 最前景（失焦）：左右下角的高草與花、右上角垂下的枝葉 */
    const RF = rng(52);
    for (let i = 0; i < 46; i++) { const side = i % 2, x = side ? 480 + OX - RF() ** 1.5 * 116 : -OX + RF() ** 1.5 * 126, d = side ? (480 + OX - x) / 116 : (x + OX) / 126; tuft(front, x, 278, 68 * (1 - d * .7), ['#122a36', '#1c4a38', '#5f9a40', '#a8d050'], RF, 5); }
    const br = sprite(180, 76); br.tube([[180, 6, 6], [130, 16, 3.5], [76, 22, 1.5]], { m: pal.bark });
    [[150, 16, 34, 18], [112, 26, 24, 14], [172, 34, 22, 20], [84, 22, 15, 9]].forEach(([x, y, rx, ry], i) => foliage(br, x, y, rx, ry, pal.leaf, 90 + i, { r: 6, bias: -.16 }));
    blit(front, lit(br, look), 480 + OX, -4 - OY / 2, { ax: 1, ay: 0 });
    blur(front, 1);
  }
};

/* ───────── 迷霧森林 ───────── */
const forest = {
  name: '迷霧森林', shade: '#101a38', vignette: .6, grade: { sat: .8, con: 1.14, mul: [.9, .95, .98] },
  look: { dir: [-.42, -.78, .46], amb: .28, dif: .76, rim: '#a8ffe0', rimDir: [.8, -.4], tint: '#c8f0c0', shadow: '#122c50' },
  fx: [{ type: 'fly', n: 12, c: ['#d8ff8a', '#9fffe0'], box: [20, 90, 440, 140], seed: 6 }, { type: 'mote', n: 26, c: ['#e8fff0'], box: [60, 30, 340, 170], seed: 2 }],
  build({ back, add, front }) {
    const look = forest.look, leaf = ['#d6f29a', '#7fbe68', '#3f8a5a', '#25624f', '#184347', '#0e2a35'], deep = ['#8fc79a', '#4f9274', '#2f6a60', '#1e4a4e', '#14333e', '#0c222e'];
    const bark = ['#d3c79a', '#98906e', '#6a6256', '#474246', '#2f2c3a', '#1c1b2a'], moss = ['#e2f27c', '#9ec750', '#5e9443', '#38683f', '#244838', '#152c2e'];
    paint(back, (x, y) => grad(P(['#24505a', '#4d8a80', '#a8d6b6', '#e4f4cc', '#9cc8ac']), y / 140 + (1 - clamp(1 - Math.hypot((x - 220) / 1.6, y - 92) / 120)) * -.0), 0, HZ + 8);
    paint(back, (x, y) => { const d = clamp(Math.hypot((x - 225) / 250, (y - 96) / 120)); return [18, 52, 64, d ** 1.4 * .85]; }, 0, HZ + 8);
    /* 三層遠近的樹幹：越遠越淡、越糊 */
    const R = rng(41);
    const trunks = (n, w0, col, edge, fogK, bl, baseY) => {
      const L = layer(), c = P(col), e = hex(edge);
      for (let i = 0; i < n; i++) {
        const cx = (i + .2 + R() * .6) * 480 / n, w = w0 * (.6 + R() * .8), lean = (R() - .5) * .12, bot = baseY + R() * 8;
        if (Math.abs(cx - 225) < 34 && w0 > 8) continue;
        paint(L, (x, y) => {
          const root = Math.max(0, y - bot + 14) ** 2 * .06, mid = cx + (y - 60) * lean + Math.sin(y * .05 + i) * 1.6, u = (x - mid) / (w / 2 + root);
          if (Math.abs(u) > 1 || y > bot) return null; return u < -.55 ? e : c[noise(x * .7, y * .09) > .55 ? 1 : 0];
        }, 0, bot + 1);
        for (let k = 0; k < 2; k++) { const y = 20 + R() * 60, dir = k ? 1 : -1; for (let t = 0; t < 26; t++) for (let j = 0; j < Math.max(1, w / 4 - t / 9); j++) put(L, cx + (y - 60) * lean + dir * (w / 2 + t - 2), y - t * .6 + j, c[0]); }
      }
      if (OX) { const RS = rng(400 + n); for (let i = 0; i < Math.ceil(n * OX / 480) * 2; i++) {
        const left = i % 2, cx = left ? -OX + RS() * OX : 480 + RS() * OX, w = w0 * (.6 + RS() * .8), lean = (RS() - .5) * .12, bot = baseY + RS() * 8;
        paint(L, (x, y) => { const mid = cx + (y - 60) * lean + Math.sin(y * .05 + i) * 1.6, u = (x - mid) / (w / 2 + Math.max(0, y - bot + 14) ** 2 * .06); if (Math.abs(u) > 1 || y > bot) return null; return u < -.55 ? e : c[noise(x * .7, y * .09) > .55 ? 1 : 0]; }, 0, bot + 1);
      } }
      haze(L, '#a9d4bc', fogK); over(back, blur(L, bl));
    };
    trunks(17, 6, ['#4f8a80', '#5d988a'], '#9cc8ac', .45, 2, 118);
    const mist = (y0, h, a, seed) => paint(back, (x, y) => [196, 232, 208, a * clamp(1 - Math.abs(y - y0) / h) ** 1.3 * clamp(noise(x * .016 + seed, y * .07) * 1.7 - .25)], y0 - h, y0 + h);
    mist(112, 26, .85, 1);
    trunks(9, 12, ['#2c5c60', '#376c68'], '#6fa892', .18, 1, 125);
    mist(122, 18, .7, 9);
    /* 苔地、落葉、光斑 */

    const G = P(['#0f2434', '#163440', '#1f4a44', '#2e6445', '#498244', '#72a24a', '#a8c45a']), D = P(['#1d1c30', '#33283a', '#4f3a40', '#745444', '#9b764a', '#c4a25c']);
    ground(back, (wx, wz, x, y) => {
      const n = noise(wx * .024, wz * .016), m = noise(wx * .12, wz * .08), fine = noise(wx * .55, wz * .32);
      const pool = clamp(1.2 - Math.hypot((x - 232) / 150, (y - 203) / 46)), dapple = noise(wx * .045 + 9, wz * .028) > .66 ? .16 : 0;
      const t = .2 + (n - .5) * .6 + (m - .5) * .45 + (fine - .5) * .24 + pool * .46 + dapple * (.4 + pool);
      const pd = Math.abs(wx - Math.sin(wz * .01) * 50) / 52 + (m - .5) * 1.3 + (n - .5);
      return mix(pick(pd < .8 ? D : G, t, x, y), hex('#8fc0a8'), clamp((156 - y) / 38) * .72);
    });
    mound(back, x => 118 - 9 * noise(x * .035, 7) - 5 * noise(x * .11, 3) - 6 * Math.exp(-(((x - 150) / 40) ** 2)), x => 124 + noise(x * .04, 9) * 16, ['#2c5a58', '#3c6e60', '#528668', '#74a478'], { fog: '#86bca8', fogK: .34 });
    band(back, look, [deep], row(33, 34, 119, 5, 24, [225, 240]), 400, '#86bca8', .55, 2);
    band(back, look, [deep, leaf], row(37, 11, 130, 10, 24, [120, 345]), 430, '#6fa898', .26);
    mist(132, 10, .4, 21);
    scatter(520, 13, (sx, sy, s, R) => { if (s < .4) return; const c = hex(['#c8803a', '#8a5236', '#d8b04a', '#5e4038'][Math.floor(R() * 4)]), dim = clamp(1.1 - Math.hypot((sx - 232) / 190, (sy - 203) / 60)), k = mix(hex('#182438'), c, .35 + dim * .65); put(back, sx, sy, k); put(back, sx + 1, sy, k); if (s > 1) { put(back, sx + 1, sy - 1, k); put(back, sx + 2, sy, mix(k, [0, 0, 20], .35)); } });
    scatter(900, 22, (sx, sy, s, R) => { if (s < .4 || (Math.abs(sx - 232) < 90 && sy > 176 && R() < .8)) return; tuft(back, sx, sy, s * (R() > .9 ? 8 : 3.6), Math.hypot((sx - 232) / 170, (sy - 195) / 55) < 1 ? ['#2e6445', '#5a9446', '#b4d464'] : ['#10303a', '#1d4a44', '#3c7248'], R, 4); });
    mist(134, 12, .5, 4);
    /* 左右兩棵大樹：樹根爬到地面，青苔長在受光面 */
    const giant = (seed, flipRoots) => {
      const s = sprite(170, 252), tx = TEX.wood(2.6), o = { m: bark, tex: tx, id: 't' }, R = rng(seed);
      s.tube([[84, -6, 26], [80, 60, 22], [86, 130, 23], [82, 184, 29], [82, 200, 31]], o);
      [[[72, 185, 17], [46, 208, 9], [22, 214, 5], [4, 222, 1.5]], [[92, 190, 17], [116, 212, 9], [140, 214, 4.5], [166, 224, 1]], [[82, 198, 14], [74, 217, 7], [60, 228, 2]], [[96, 196, 12], [98, 218, 6], [112, 228, 1.5]]].forEach((p, i) => s.tube(p, { ...o, id: 'r' + i }));
      s.tube([[92, 62, 9], [124, 40, 5], [150, 36, 2.5], [170, 22, 1.5]], o); s.tube([[76, 92, 8], [46, 76, 4], [20, 78, 1.5]], o);
      for (let i = 0; i < 9; i++) { const x = 62 + i * 5 + R() * 3; s.tube([[x, -4, 1.2], [x + R() * 6 - 3, 70 + R() * 40, 1.6], [x + R() * 10 - 5, 150 + R() * 40, .8]], { m: bark, bias: i % 2 ? -.2 : .08, id: 't', z: 1 }); }
      s.ell(70, 112, 6, 11, { m: bark, bias: -.45 }); s.ell(70, 114, 3.4, 7.5, { m: 'ink', bias: -.5 });
      for (let i = 0; i < 70; i++) { const low = R() < .6, x = low ? 30 + R() * 90 : 58 + R() * 16, y = low ? 186 + R() * 30 : 30 + R() * 160; const p = s.px[(y | 0) * 170 + (x | 0)]; if (p) s.ell(x, y, 2 + R() * 4, 1.2 + R() * 2, { m: moss, tex: TEX.fur(1.3), bias: -.14, clip: (a, b) => !!s.px[b * 170 + a] }); }
      for (let i = 0; i < 3; i++) { const y = 140 + i * 17, x = flipRoots ? 108 - i * 2 : 104 - i; s.ell(x, y, 10 - i, 3.6, { m: ['#fff0c8', '#f0c070', '#c8804a', '#8a5040', '#5a3440', '#38243a'], spec: .6 }); s.ell(x, y + 2, 8 - i, 1.6, { m: 'bone', bias: -.3 }); }
      return lit(s, look);
    };
    const shadowAt = (cx, cy, rx, ry, k = .6) => shade(back, cx, cy, rx, ry, [8, 16, 40], k);
    shadowAt(56, 217, 90, 15); blit(back, giant(5, false), 38, 254);
    shadowAt(432, 206, 86, 14); blit(back, giant(23, true), 446, 242);
    blit(back, bush(look, deep, 71, 56, 30), 120, 178); blit(back, bush(look, deep, 73, 48, 26), 368, 172);
    const st = ['#cfe0d0', '#94a8a4', '#657880', '#465462', '#2e384c', '#1c2236'];
    shadowAt(382, 198, 24, 4); blit(back, rock(look, st, 7, 36, 23, moss), 378, 201); blit(back, rock(look, st, 19, 18, 12, moss), 140, 160);
    const blue = ['#eafffa', '#8ff5e0', '#3fc8cc', '#2a86a8', '#20507c', '#182c54'];
    const shard = (w, h) => spr(w, h, look, s => { crystal(s, w * .3, h - 2, h * .55, w * .11, -w * .12, blue, .7); crystal(s, w * .55, h - 2, h * .92, w * .13, w * .04, blue, .8); crystal(s, w * .78, h - 2, h * .44, w * .1, w * .12, blue, .6); });
    [[124, 214, 30, 36], [352, 186, 22, 26], [160, 156, 14, 18]].forEach(([x, y, w, h]) => { shadowAt(x, y - 1, w * .6, 3); blit(back, shard(w, h), x, y); glow(add, x, y - h * .5, w * 1.4, h * .8, '#4fc8e0', .38); });
    shadowAt(410, 224, 18, 3); blit(back, rock(look, st, 15, 30, 26, moss), 410, 225);
    /* 倒木：讓中景不是一片平地 */
    const log = sprite(112, 40); log.tube([[14, 24, 12], [60, 22, 11], [98, 26, 9]], { m: bark, tex: TEX.wood(2.4) }); log.tube([[70, 20, 4], [84, 6, 2], [90, 3, 1]], { m: bark });
    log.ell(14, 24, 7, 12, { m: ['#f6dca8', '#d0a870', '#a47c54', '#74543e', '#4a362e', '#2c2028'], tex: (u, v) => Math.sin(Math.hypot(u, v) * 14) * .9, flat: .7, z: 99 });
    for (let i = 0; i < 26; i++) log.ell(26 + i * 2.8, 13 + noise(i, 4) * 6, 3 + noise(i, 2) * 3, 2, { m: moss, tex: TEX.fur(1.2), bias: -.1 });
    shadowAt(336, 150, 50, 5); blit(back, lit(log, look), 338, 154);
    blit(back, shard(14, 18), 296, 154); glow(add, 296, 148, 20, 14, '#4fc8e0', .3);
    if (OX) {
      const RS = rng(95);
      band(back, look, [deep, leaf], sideRow(97, 4, 130, 10, 26), 470, '#6fa898', .3);
      /* 西側：爬滿青苔的小石祠和石燈籠 */
      const shrine = spr(64, 66, look, s => { s.poly([[10, 63], [12, 54], [52, 54], [54, 63]], { m: st, bevel: 3, tex: TEX.rock(1) }); s.poly([[18, 54], [18, 30], [46, 30], [46, 54]], { m: st, bevel: 4, tex: TEX.rock(1) }); s.poly([[24, 54], [24, 40], [32, 34], [40, 40], [40, 54]], { m: 'ink', bevel: 1 }); s.ell(32, 47, 4, 5, { m: ['#ffffff', '#fff3b0', '#ffcf58', '#f09030', '#a85020', '#5a2a18'], glow: 1 }); s.poly([[4, 32], [16, 16], [32, 8], [48, 16], [60, 32], [46, 28], [32, 24], [18, 28]], { m: st, bevel: 5, tex: TEX.rock(1.2) }); for (let i = 0; i < 34; i++) { const x = 8 + RS() * 48; s.ell(x, 17 + Math.abs(x - 32) * .5 + RS() * 4 - 5, 3, 2, { m: moss, tex: TEX.fur(1.2) }); } });
      const lantern = spr(20, 40, look, s => { s.poly([[5, 39], [7, 33], [13, 33], [15, 39]], { m: st, bevel: 2 }); s.poly([[8, 33], [8, 20], [12, 20], [12, 33]], { m: st, bevel: 2 }); s.poly([[4, 20], [4, 12], [16, 12], [16, 20]], { m: st, bevel: 2 }); s.poly([[7, 18], [7, 14], [13, 14], [13, 18]], { m: ['#ffffff', '#fff3b0', '#ffcf58', '#f09030', '#a85020', '#5a2a18'], glow: 1, bevel: 1 }); s.poly([[1, 12], [10, 3], [19, 12]], { m: st, bevel: 3 }); s.ell(9, 6, 5, 2.4, { m: moss, tex: TEX.fur(1) }); });
      shadowAt(-64, 190, 38, 7); blit(back, shrine, -66, 192); glow(add, -66, 176, 30, 24, '#ffb050', .5);
      for (const [x, y] of [[-20, 176], [-102, 214]]) { shadowAt(x, y - 1, 12, 3); blit(back, lantern, x, y); glow(add, x, y - 24, 24, 20, '#ffb050', .55); }
      blit(back, shard(28, 34), -30, 222); glow(add, -30, 208, 40, 30, '#4fc8e0', .4); shadowAt(-84, 224, 14, 3); blit(back, sword(look, 34), -84, 226);
      /* 東側：螢光水潭、空心樹樁、紅蘑菇圈 */
      paint(back, (x, y) => { const d = Math.hypot((x - 536) / 56, (y - 216) / 18) + (noise(x * .08, y * .14) - .5) * .35; if (d >= 1.12) return null; if (d >= 1) return hex('#1c2a30'); if (d > .9) return hex('#8fe8c8'); return pick(P(['#10283c', '#16485c', '#1e7078', '#3aa890', '#a8f0c8']), 1.05 - d + (noise(x * .06, y * .9) - .5) * .6, x, y); }, 190, 242);
      glow(add, 536, 214, 70, 30, '#4fe8c0', .5);
      const stump = spr(60, 50, look, s => { s.tube([[30, 14, 17], [30, 34, 18], [30, 42, 21]], { m: bark, tex: TEX.wood(2.4), straight: true }); for (const dx of [-1, 1]) s.tube([[30 + dx * 14, 40, 7], [30 + dx * 28, 49, 1.5]], { m: bark, tex: TEX.wood(2) }); s.ell(30, 13, 17, 6, { m: ['#f6dca8', '#d0a870', '#a47c54', '#74543e', '#4a362e', '#2c2028'], flat: .8, z: 99, tex: (u, v) => Math.sin(Math.hypot(u, v) * 13) * .9 }); s.ell(30, 13, 8, 3, { m: 'ink', z: 100 }); for (let i = 0; i < 20; i++) s.ell(14 + RS() * 14, 16 + RS() * 24, 3, 2, { m: moss, tex: TEX.fur(1.2), bias: -.1, clip: (a, b) => !!s.px[b * 60 + a] }); });
      shadowAt(504, 176, 34, 6); blit(back, stump, 502, 179); blit(back, rock(look, st, 44, 36, 30, moss), 536, 188); blit(back, banner(look, 'green', 4, 46), 470, 190);
      shadowAt(486, 236, 20, 4); blit(back, rock(look, st, 51, 30, 20, moss), 484, 238); blit(back, bush(look, deep, 77, 54, 30), 584, 230); blit(back, bush(look, deep, 79, 50, 28), -96, 240);
    }
    /* 前緣土坡與樹根 */
    const edge = x => 249 + Math.sin(x * .027 + 2) * 3 + noise(x * .08, 8) * 5;
    lip(back, edge, ['#8cb450', '#3c7248'], ['#10303a', '#1f4a44', '#498244'], ['#0c0c1c', '#181428', '#292034', '#43303a', '#5e463e']);
    /* 樹冠 */
    const can = sprite(480, 90);
    [[0, 10, 80, 40], [70, -2, 66, 28], [138, -8, 44, 22], [318, -6, 54, 26], [396, 2, 70, 34], [478, 16, 68, 42], [190, -16, 30, 22], [270, -18, 34, 22]].forEach(([x, y, rx, ry], i) => foliage(can, x, y, rx, ry, i % 2 ? deep : leaf, 200 + i, { r: 7, bias: -.14 }));
    [[108, 60], [132, 34], [356, 46], [372, 66], [30, 66]].forEach(([x, h], i) => { can.tube([[x, 0, 1], [x + 3, h * .6, 1], [x, h, .6]], { m: moss, bias: -.25 }); for (let y = 8; y < h; y += 5) can.ell(x + Math.sin(y * .1) * 2 + (y % 10 ? 2 : -2), y, 2.2, 1.5, { m: leaf, bias: -.1 }); });
    blit(back, lit(can, look), 0, 0, { ax: 0, ay: 0 });
    if (OX) {
      /* 上方與兩側的樹冠：寬版多出來的天頂要有葉子蓋住 */
      const top = sprite(720, 66); for (let i = 0; i < 16; i++) { const x = i * 48 + (i % 3) * 9, side = x < 130 || x > 590; foliage(top, x, side ? 24 : 8, side ? 50 : 36, side ? 30 : 17, i % 2 ? deep : leaf, 300 + i, { r: 7, bias: -.16 }); }
      blit(back, lit(top, look), -OX, -OY, { ax: 0, ay: 0 });
    }
    mist(178, 16, .16, 14);
    /* 從樹冠缺口灑下的光束 */
    rays(add, 168, -40, [[66, 4, .34], [77, 2.4, .42], [87, 4.5, .22], [55, 3, .28], [99, 2.2, .16]], '#d4ffc8', 340);
    glow(add, 228, 96, 120, 62, '#d8ffd0', .22); glow(add, 232, 204, 120, 34, '#c8f088', .12);
    /* 最前景（失焦）：蕨葉與粗樹根 */
    const fern = sprite(150, 90), dk = ['#b4dc84', '#64a066', '#2f6a54', '#1a4448', '#102a3a', '#0a1a2c'];
    [[-2.7, 60], [-2.2, 72], [-1.75, 66], [-1.2, 74], [-.7, 66], [-.3, 52]].forEach(([a, l], i) => {
      let px = 72, py = 92; for (let k = 1; k <= 11; k++) { const t = k / 11, x = 72 + Math.cos(a) * l * t, y = 92 + Math.sin(a) * l * t + t * t * 26; fern.tube([[px, py, 1.4], [x, y, 1]], { m: dk, id: 'f' + i }); for (const q of [-1, 1]) fern.tube([[x, y, 2.6 * (1 - t) + 1], [x + Math.cos(a + q * 1.1) * 13 * (1 - t * .7), y + Math.sin(a + q * 1.1) * 11 * (1 - t * .7) + 2, .5]], { m: dk, bias: q < 0 ? .08 : -.08, id: 'f' + i }); px = x; py = y; }
    });
    const F = lit(fern, look);
    blit(front, F, 30 - OX, 270); blit(front, F, 452 + OX, 272, { flip: true });
    const root = sprite(200, 40); root.tube([[0, 8, 12], [44, 22, 9], [100, 38, 6], [160, 44, 3]], { m: bark, tex: TEX.wood(2), bias: -.3 });
    blit(front, lit(root, look), -10 - OX, 278, { ax: 0 });
    blur(front, 1);
  }
};

export const DEFS = { grass, forest };
export const HS = { grass: () => render(grass), forest: () => render(forest) };
