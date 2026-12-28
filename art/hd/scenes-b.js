// HD-2D 場景第二批：珊瑚海岸、熔岩火山、冰封雪原（天空、深淵在 scenes-c.js，一起從這裡匯出）。
import { rng, TEX } from './core.js';
import { noise, H, HZ, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, ground, project, scatter, glow, rays, pick, grad, render, OX, idx } from './scene.js';
import { sprite, lit, crag as rock, tuft, ridge, shade, lip, mound, P, sky, cloud, spr, crystal, banner, sword, tower } from './scenes-props.js';
import { DEFS as C } from './scenes-c.js';

/* ───────── 珊瑚海岸（正午的藍綠海） ───────── */
const coast = {
  name: '珊瑚海岸', shade: '#24305c', vignette: .44, grade: { sat: .72, con: 1.16, mul: [.9, .93, .96] },
  look: { dir: [.55, -.72, .42], amb: .36, dif: .8, rim: '#c8fff4', rimDir: [-.8, -.3], tint: '#ffe8b8', shadow: '#24407c' },
  fx: [{ type: 'twinkle', n: 46, c: ['#ffffff', '#d8fff8'], box: [10, 122, 300, 40], seed: 3 }, { type: 'mote', n: 18, c: ['#fff8d8'], box: [0, 90, 480, 140], seed: 8 }],
  build({ back, add, front }) {
    const look = coast.look;
    sky(back, ['#2f7fd4', '#54a8e6', '#8fd0ee', '#c8eee8', '#f4f8dc']);
    const cl = ['#ffffff', '#fdf4e8', '#cfe2f4', '#9fc2e8'];
    cloud(back, 70, 84, 96, 34, cl, 1, 1); cloud(back, 120, 100, 60, 16, cl, 1, 4); cloud(back, 260, 36, 46, 13, cl, 1, 2); cloud(back, 180, 66, 26, 7, cl, .9, 3); cloud(back, 280, 108, 40, 9, cl, .9, 7); cloud(back, 458, 104, 46, 12, cl, .9, 8);
    if (OX) { cloud(back, -76, 70, 60, 24, cl, 1, 9); cloud(back, -20, 34, 30, 9, cl, .9, 10); cloud(back, 556, 62, 50, 18, cl, 1, 11); cloud(back, 590, 110, 40, 10, cl, .9, 12); }
    glow(add, 404, 16, 90, 80, '#fff2b8', .6); glow(add, 404, 16, 17, 17, '#ffffff', 1.3);
    /* 遠島與燈塔 */
    const far = layer(); ridge(far, x => 123 - 38 * Math.exp(-(((x - 338) / 40) ** 2)) - 20 * Math.exp(-(((x - 392) / 30) ** 2)), HZ + 1, ['#2f6c8a', '#3f8a94', '#62aa98', '#9cccA0'], { lightK: -1.4 });
    blit(far, spr(18, 46, look, s => { s.poly([[5, 45], [7, 12], [12, 12], [14, 45]], { m: 'white', bevel: 4 }); s.poly([[6, 26], [13, 26], [13, 33], [5.5, 33]], { m: 'red', bevel: 2 }); s.poly([[6, 12], [6, 7], [13, 7], [13, 12]], { m: 'gold', glow: .8, bevel: 1 }); s.poly([[4, 8], [9.5, 1], [15, 8]], { m: 'red', bevel: 2 }); }), 332, 93);
    haze(far, '#c4e8e8', .14);
    /* 遠方帆船 */
    blit(far, spr(30, 30, look, s => { s.poly([[3, 23], [27, 23], [22, 28], [8, 28]], { m: 'wood', bevel: 2 }); s.poly([[14, 2], [15, 22], [3, 21]], { m: 'white', bevel: 3 }); s.poly([[17, 6], [27, 21], [17, 21]], { m: 'orange', bevel: 3 }); }), 224, 126); over(back, blur(far, 1));
    /* 海：越遠越深藍，近岸透出沙色 */
    const shore = x => Math.max(HZ + 7, 154 + (x - 240) * -.07 + Math.sin(x * .028) * 6 + Math.sin(x * .09) * 2 - clamp((x - 300) / 180) * 14);
    const SEA = P(['#145a94', '#1a78ac', '#22a0bc', '#3cc4c0', '#7ce0c8', '#c4f4d8']);
    paint(back, (x, y) => {
      const s = shore(x); if (y >= s) return null;
      const d = (y - HZ) / (s - HZ), w = noise(x * .06 / (.3 + d), y * .9 / (.45 + d)), c = pick(SEA, d * .82 + (w - .5) * .5, x, y);
      if (w > .78 && d > .08) return mix(c, hex('#eafff6'), .6);
      if (Math.abs(x - 404) < 16 + (y - HZ) && noise(x * .35, y * 1.3) > .66) return hex('#f4fff0');
      return y < HZ + 2 ? mix(c, hex('#c8eee8'), .55) : c;
    }, HZ, 190);
    const cape = layer();
    ridge(cape, x => 123 - 21 * Math.exp(-(((x - 14) / 34) ** 2)) - 13 * Math.exp(-(((x - 62) / 20) ** 2)) - 4 * noise(x * .12, 5) + (x > 84 ? (x - 84) * .5 : 0), 127, ['#2c5c70', '#3c7c78', '#5a9c84', '#8cbc90'], { lightK: -1.2, rough: 1.6 });
    haze(cape, '#c4e8e8', .2); over(back, cape);
    paint(back, (x, y) => x < 96 && noise(x * .2, y) > .5 ? [234, 255, 248, .8] : null, 126, 129);
    /* 沙灘與浪花 */
    const SAND = P(['#8a6a74', '#b4886c', '#d6ac78', '#eccb8c', '#f8e2a8', '#fff4cc']);
    paint(back, (x, y) => {
      const s = shore(x); if (y < s) return null;
      const d = y - s, z = 14400 / (y - HZ), wx = (x - 240) * z / 240, n = noise(wx * .03, z * .02), rip = Math.sin(z * .16 + noise(wx * .02, z * .01) * 9), grain = noise(x * .8, y * .9);
      if (d < 2 + noise(x * .2, 4) * 3) return hex(d < 1 ? '#c4f4e8' : '#ffffff');
      if (d < 10 + noise(x * .07, 1) * 7) return pick(SAND, .2 + d * .012 + (grain - .5) * .2, x, y);
      return pick(SAND, .66 + (n - .5) * .45 + (rip > .7 ? .12 : rip < -.8 ? -.12 : 0) + (grain > .8 ? .2 : grain < .17 ? -.22 : 0) - clamp((Math.hypot((x - 235) / 260, (y - 205) / 90) - .55)) * .4, x, y);
    }, HZ, H);
    paint(back, (x, y) => { const d = y - shore(x); return d > 10 && d < 16 && noise(x * .09, y * .5) > .6 ? [255, 255, 255, .55] : null; }, 140, 200);
    /* 海中礁石 */
    const reef = ['#e8d8c4', '#b09c98', '#7e7088', '#564e74', '#3a365c', '#242244'];
    [[118, 141, 30, 20, 4], [142, 143, 14, 10, 6], [300, 133, 18, 11, 9]].forEach(([x, y, w, h, s]) => { blit(back, rock(look, reef, s, w, h), x, y); paint(back, (a, b) => Math.hypot((a - x) / (w * .62), (b - y) / 3) < 1 && noise(a * .5, b) > .45 ? [240, 255, 255] : null, y - 3, y + 3); });
    /* 椰子樹 */
    const palm = (seed, k, lean) => spr(Math.round(170 * k), Math.round(190 * k), look, s => {
      const R = rng(seed), bx = 85 - lean * 40, tx = 85 + lean * 14, ty = 58, K = v => v * k;
      s.tube([[K(bx), K(188), K(10)], [K(bx + lean * 10), K(150), K(7)], [K(bx + lean * 36), K(100), K(5.6)], [K(tx), K(ty), K(4.6)]], { m: 'wood', tex: (u, v) => Math.sin(u * 62) > .5 ? -1 : .2 });
      [[-3.3, 72], [-2.75, 66], [-2.15, 56], [-1.5, 44], [-.9, 58], [-.35, 72], [.15, 68], [2.9, 62]].forEach(([a, l], i) => {
        let px = tx, py = ty; const m = i % 3 ? 'leaf' : 'green';
        for (let j = 1; j <= 12; j++) { const t = j / 12, x = tx + Math.cos(a) * l * t, y = ty + Math.sin(a) * l * t * .8 + t * t * 38; for (const q of [-1, 1]) s.tube([[K(x), K(y), K(3.4 * (1 - t) + .8)], [K(x + Math.cos(a + q * .9) * 17 * (1 - t * .6)), K(y + Math.sin(a + q * .9) * 12 + 9 * (1 - t * .5)), .4]], { m, bias: q < 0 ? .1 : -.1, id: 'p' + i }); s.tube([[K(px), K(py), 1], [K(x), K(y), 1]], { m: 'gold', bias: -.25, id: 'p' + i }); px = x; py = y; }
      });
      for (let i = 0; i < 3; i++) s.ell(K(tx - 7 + i * 7), K(ty + 6 + R() * 3), K(5), K(5.6), { m: 'copper', spec: .6 });
    });
    shade(back, 470, 190, 34, 6, [50, 60, 130], .42); blit(back, palm(3, 1, -.7), 438, 191);
    shade(back, 392, 166, 24, 4, [50, 60, 130], .36); blit(back, palm(9, .56, -.3), 396, 167);
    /* 黑礁石與沖上岸的斷矛、舊劍 */
    const st = ['#e8e0d0', '#b8a898', '#8a7880', '#645468', '#443a50', '#2a2438'];
    shade(back, 62, 208, 44, 8, [40, 40, 80], .45);
    blit(back, rock(look, st, 5, 52, 38), 54, 209); blit(back, rock(look, reef, 4, 26, 18), 30, 214); blit(back, rock(look, st, 8, 22, 14), 84, 216);
    shade(back, 398, 215, 22, 4, [40, 40, 80], .45); blit(back, rock(look, st, 14, 30, 22), 396, 216); blit(back, sword(look, 30), 416, 219);
    blit(back, sword(look, 22), 150, 226);
    const R2 = rng(88); for (let i = 0; i < 46; i++) { const x = R2() * 480, y = shore(x) + 9 + R2() * 7; put(back, x, y, hex(i % 3 ? '#e8e0cc' : '#6c5860')); put(back, x + 1, y, hex('#8c7868')); }
    scatter(160, 33, (sx, sy, s, R) => { if (sy < shore(sx) + 18 || s < .5) return; const c = R() > .5 ? '#80605c' : '#e8d8bc'; put(back, sx, sy, hex(c)); if (s > 1) put(back, sx + 1, sy, hex('#5c4858')); });
    /* 漂流木 */
    shade(back, 138, 201, 30, 4, [60, 56, 120], .34);
    blit(back, spr(64, 18, look, s => { const m = ['#f6e8d0', '#d2b898', '#a8907c', '#7c686c', '#54485c', '#342e48']; s.tube([[4, 13, 4.5], [24, 10, 4], [46, 12, 3.2], [61, 11, 1.6]], { m, tex: TEX.wood(2.4) }); s.tube([[30, 10, 2.4], [38, 3, 1.4], [42, 1, .6]], { m }); s.ell(4, 13, 2.4, 4, { m: 'wood', flat: .8 }); }), 138, 203);
    const chest = spr(30, 24, look, s => { s.poly([[2, 23], [2, 11], [28, 11], [28, 23]], { m: 'wood', bevel: 3, tex: TEX.wood(1.5) }); s.poly([[2, 11], [3, 5], [8, 2], [22, 2], [27, 5], [28, 11]], { m: 'copper', bevel: 5 }); for (const x of [6, 22]) s.poly([[x, 23], [x, 3], [x + 3, 3], [x + 3, 23]], { m: 'gold', bevel: 1.5 }); s.poly([[13, 9], [18, 9], [18, 16], [13, 16]], { m: 'gold', bevel: 2, spec: 1 }); s.dots([[15, 12], [15, 13]], '#4a2410', 0); });
    shade(back, 344, 176, 20, 4, [60, 56, 120], .42); blit(back, chest, 340, 178);
    paint(back, (x, y) => { const d = y - shore(x); return d > 2 && d < 11 && noise(x * .06, y * .8) > .55 ? [170, 222, 240, .42 * (1 - d / 14)] : null; }, 140, 200);
    const RG = rng(61); [[24, 196, 9], [106, 210, 7], [440, 206, 9], [466, 224, 11], [374, 184, 6]].forEach(([x, y, s]) => tuft(back, x, y, s, ['#2c6a58', '#4a9a5c', '#b4d870'], RG, 9));
    if (OX) {
      const RS = rng(66), wood = { m: 'wood', tex: TEX.wood(1.6) };
      /* 西側：伸進海裡的木棧橋、繫著的小船、木桶 */
      shade(back, -70, 184, 56, 7, [30, 50, 120], .4);
      const pier = spr(130, 70, look, s => { for (let i = 0; i < 4; i++) { const x = 8 + i * 30, y = 46 - i * 5; s.tube([[x, y, 3], [x, y + 20, 3]], { ...wood, bias: -.2, straight: true }); s.tube([[x, y, 2.4], [x, y - 14, 2.4]], { ...wood, straight: true }); } s.poly([[0, 44], [112, 26], [126, 32], [0, 58]], { ...wood, bevel: 3 }); for (let i = 1; i < 12; i++) s.tube([[i * 10, 44 - i * 1.6, .7], [i * 10 + 8, 56 - i * 2.1, .7]], { m: 'leather', bias: -.3, straight: true }); s.tube([[8, 34, 1], [38, 34, 1], [68, 25, 1], [98, 21, 1]], { m: 'bone' }); });
      blit(back, pier, -54, 196);
      const boat = spr(56, 30, look, s => { s.poly([[2, 14], [54, 12], [46, 26], [12, 28]], { m: 'red', bevel: 5 }); s.poly([[6, 14], [50, 12], [44, 18], [12, 19]], { m: 'wood', bevel: 2, bias: -.25 }); s.tube([[4, 15, 1.4], [53, 13, 1.4]], { m: 'white', straight: true }); s.tube([[30, 16, 1.2], [44, 2, 1]], { ...wood }); });
      shade(back, -84, 156, 26, 4, [20, 70, 120], .5); blit(back, boat, -84, 158);
      const barrel = spr(20, 24, look, s => { s.poly([[4, 23], [1, 12], [4, 2], [16, 2], [19, 12], [16, 23]], { m: 'wood', bevel: 6, tex: TEX.wood(1.4) }); for (const y of [6, 17]) s.tube([[2, y, 1], [18, y, 1]], { m: 'stone', straight: true }); });
      shade(back, -36, 212, 14, 3, [60, 56, 120], .4); blit(back, barrel, -40, 213); blit(back, barrel, -22, 219);
      shade(back, -92, 222, 26, 5, [60, 56, 120], .4); blit(back, palm(17, .8, .6), -96, 224);
      blit(back, rock(look, reef, 31, 26, 20), -56, 240); blit(back, rock(look, st, 33, 40, 28), -82, 242);
      /* 東側：條紋陽傘、毯子、海中拱礁、椰子樹 */
      const arch = spr(76, 54, look, s => { s.poly([[2, 52], [6, 22], [18, 8], [34, 2], [54, 6], [70, 24], [74, 52], [58, 52], [54, 30], [40, 22], [28, 30], [24, 52]], { m: reef, bevel: 8, tex: TEX.rock(1.4) }); for (let i = 0; i < 14; i++) s.ell(14 + RS() * 46, 5 + RS() * 10, 3.4, 2, { m: 'leaf', tex: TEX.fur(1.2) }); });
      blit(back, arch, 540, 132); paint(back, (x, y) => Math.abs(x - 540) < 44 && noise(x * .4, y) > .5 ? [240, 255, 255] : null, 130, 134);
      /* 擱淺的船骨與斷桅破帆 */
      const wreck = spr(104, 88, look, s => { const wd = { m: 'wood', tex: TEX.wood(1.8) }; s.tube([[52, 80, 3], [60, 6, 2]], { ...wd, straight: true }); s.tube([[40, 18, 1.6], [84, 24, 1.4]], { ...wd, straight: true }); s.poly([[43, 20], [80, 25], [74, 34], [78, 46], [64, 40], [60, 52], [52, 42], [46, 48]], { m: 'bone', bevel: 3, bias: -.15, tex: (u, v, x) => (x % 9 < 2 ? -.6 : 0) }); s.poly([[4, 62], [30, 70], [70, 72], [100, 58], [88, 86], [26, 86]], { m: 'wood', bevel: 5, tex: (u, v, x, y) => (y % 5 === 0 ? -1.3 : 0), bias: -.12 }); for (let i = 0; i < 5; i++) s.tube([[14 + i * 8, 70 + i * .5, 2], [8 + i * 8, 52 - (i % 2) * 6, 1]], { ...wd, bias: -.2 }); s.ell(64, 79, 4, 4, { m: 'ink' }); s.ell(78, 76, 4, 4, { m: 'ink' }); });
      shade(back, 536, 202, 54, 8, [40, 40, 80], .5); blit(back, wreck, 534, 204);
      blit(back, rock(look, st, 37, 30, 20), 486, 230); blit(back, sword(look, 28), 556, 236); blit(back, rock(look, reef, 39, 34, 24), 576, 240);
    }
    lip(back, x => 250 + Math.sin(x * .03) * 3 + noise(x * .08, 3) * 4, ['#fff4cc', '#e8c88c'], ['#a87c68', '#c89c70', '#ecc88c'], ['#2c2244', '#4a3450', '#6e4c54', '#96685c', '#b88a64'], 5);
    rays(add, 414, -12, [[108, 5, .16], [124, 3, .14], [140, 6, .12]], '#fff4c8', 380);
    glow(add, 230, 198, 190, 66, '#fff0b0', .12);
    const leaf = spr(150, 80, look, s => { for (const [a, l] of [[3.14, 130], [2.6, 100], [1.95, 66]]) { let px = 148, py = 4; for (let j = 1; j <= 14; j++) { const t = j / 14, x = 148 + Math.cos(a) * l * t, y = 4 + Math.sin(a) * l * t * .6 + t * t * 24; for (const q of [-1, 1]) s.tube([[x, y, 3.6 * (1 - t) + 1], [x + Math.cos(a + q * .9) * 19 * (1 - t * .6), y + Math.sin(a + q * .9) * 12 + 11 * (1 - t * .5), .4]], { m: 'leaf', bias: q * .08 - .1, id: 'p' + a }); s.tube([[px, py, 1.4], [x, y, 1.2]], { m: 'gold', bias: -.3 }); px = x; py = y; } } });
    blit(front, leaf, 482 + OX, -6, { ax: 1, ay: 0 });
    blit(front, rock(look, reef, 12, 66, 46), 24 - OX, 284); blit(front, rock(look, reef, 21, 70, 34), 468 + OX, 284);
    blur(front, 2);
  }
};

/* ───────── 熔岩火山（暗紅天、地裂發光） ───────── */
const volcano = {
  name: '熔岩火山', shade: '#1c0620', vignette: .56, grade: { sat: .88, con: 1.1 },
  look: { dir: [-.5, -.6, .5], amb: .3, dif: .72, rim: '#ffb040', rimDir: [.8, -.2], tint: '#fff0e8', shadow: '#2a1040' },
  fx: [{ type: 'rise', n: 46, c: ['#ffd94a', '#ff9626', '#ff5a1e'], box: [0, 60, 480, 200], seed: 5 }, { type: 'flame', n: 1, c: ['#ff7a20'], box: [356, 40], r: 34 }],
  build({ back, add, front }) {
    const look = volcano.look;
    sky(back, ['#160a24', '#34102e', '#701c30', '#b8402c', '#f08438']);
    const smoke = ['#c86048', '#7c3444', '#4a2038', '#2a1430'];
    [[354, 26, 40, 18], [398, 8, 70, 20], [330, -2, 50, 16]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, smoke, .95, i));
    [[60, 22, 90, 14], [180, 46, 60, 7], [20, 68, 70, 8]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, smoke, .85, i + 5));
    if (OX) [[-80, 30, 60, 18], [-30, 10, 44, 12], [548, 40, 70, 18], [590, 80, 50, 10]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, smoke, .9, i + 9));
    const far = layer(); ridge(far, x => 98 + Math.sin(x * .045) * 9 + Math.sin(x * .13) * 5 + noise(x * .07, 1) * 10 - 5, HZ + 4, ['#3c1834', '#541e38', '#70283a', '#943840'], { lightK: -1.2, rough: 1.6 });
    haze(far, '#e07038', (x, y) => clamp((y - 92) / 30) * .7); over(back, blur(far, 1));
    /* 主火山與熔岩流 */
    const cone = layer(), top = x => { const d = Math.abs(x - 356); return d < 18 ? 45 - (d - 18) * .1 + Math.sin(x * .8) * 2 : 45 + (d - 18) ** .93 * .86; };
    ridge(cone, top, HZ + 5, ['#20102a', '#32162e', '#4a1e32', '#6c2a34', '#8c3a38'], { lightK: -.7, rough: .9, rim: '#e86830' });
    /* 山溝：斜斜的稜線讓山有體積 */
    paint(cone, (x, y) => { if (!cone[idx(x, y) + 3]) return null; const u = (x - 356) / (y - 20), g = noise(u * 7, y * .03); return g > .64 ? [150, 60, 52, .45] : g < .36 ? [18, 6, 24, .5] : null; }, 48, HZ + 5);
    for (const [x0, dx, w, len] of [[350, -.55, 3.4, 76], [362, .35, 2.4, 70], [356, -.05, 1.6, 46]]) for (let t = 0; t < len; t++) {
      const x = x0 + dx * t + Math.sin(t * .17 + x0) * 4 + noise(t * .2, x0) * 5, y = 45 + t; for (let i = -Math.ceil(w); i <= w; i++) { const k = 1 - Math.abs(i) / (w + 1); put(cone, x + i, y, pick(P(['#a3241f', '#ee4f1e', '#ff9626', '#ffd94a']), k * (1.2 - t / len * .6), x + i | 0, y)); }
      if (t % 5 === 0) glow(add, x, y, 11, 9, '#ff5a1e', .16);
    }
    haze(cone, '#d8603c', (x, y) => clamp((y - 86) / 36) * .55); over(back, cone);
    glow(add, 356, 46, 54, 40, '#ff7a26', .85); glow(add, 356, 46, 20, 7, '#fff0a0', 1);
    /* 龜裂的玄武岩地面，裂縫裡是熔岩 */
    const G = P(['#160c1e', '#271426', '#3c1e2c', '#552a32', '#723a36', '#96503a']), LV = P(['#7a1c22', '#c4321c', '#ff7a1e', '#ffc83c', '#fff6b0']);
    const cell = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) { const d = Math.hypot(u + noise(u * 7.3, v * 3.1) * .9 - x, v + noise(u * 2.7, v * 5.9) * .9 - y); if (d < a) { b = a; a = d; id = noise(u * 3.7, v * 9.1); } else if (d < b) b = d; } return [b - a, id]; };
    const river = (wx, wz) => Math.min(Math.abs(wx + 108 - Math.sin(wz * .02) * 38 - (wz - 100) * .1), Math.abs(wx - 138 - Math.sin(wz * .016 + 2) * 46) * 1.2);
    ground(back, (wx, wz, x, y) => {
      const rv = river(wx, wz) + (noise(wx * .08, wz * .05) - .5) * 16, [edge, id] = cell(wx / 30 + noise(wz * .05, wx * .05) * .5, wz / 26), n = noise(wx * .2, wz * .12);
      let c;
      const far = clamp((172 - y) / 40), calm = clamp(1.55 - Math.hypot((x - 240) / 120, (y - 194) / 50));
      if (rv < 16) c = pick(LV, .86 - rv / 20 + (noise(wx * .1, wz * .07) - .5) * .8, x, y);
      else if (edge < .07 * (1 - far) * (1 - calm) && noise(wx * .02 + 4, wz * .012) > .4) c = pick(LV, .46 - edge * 5 - calm * .2, x, y);
      else c = pick(G, .34 + (id - .5) * .45 + (n - .5) * .4 - calm * .2 + (edge < .16 ? -.22 : edge < .24 ? .2 : 0) * (1 - far) + clamp(1 - Math.hypot((x - 240) / 170, (y - 204) / 60)) * .2 + clamp(1 - (rv - 16) / 26) * .42, x, y);
      return mix(mix(c, hex('#200c22'), rv >= 16 ? calm * clamp((y - 150) / 40) * .52 : 0), hex('#c8542c'), clamp((150 - y) / 32) * .65);
    });
    mound(back, x => 117 - 13 * noise(x * .03, 2) - 7 * noise(x * .13, 8) - 10 * Math.exp(-(((x - 70) / 40) ** 2)) + 9 * Math.exp(-(((x - 240) / 50) ** 2)), x => 123 + noise(x * .05, 4) * 14, ['#22102a', '#3a1a30', '#582834', '#7c3a38'], { fog: '#c8542c', fogK: .28 });
    for (let y = 126; y < 252; y += 6) { const z = 14400 / (y - HZ); for (const wx of [Math.sin(z * .02) * 38 + (z - 100) * .1 - 108, 138 + Math.sin(z * .016 + 2) * 46]) { const [sx] = project(wx, z); glow(add, sx, y, 8 + (y - HZ) * .2, 3 + (y - HZ) * .07, '#ff5a1e', .1); } }
    /* 黑岩柱與火晶 */
    const bs = ['#f0a070', '#9c5450', '#643648', '#42243c', '#2a1630', '#180c20'], fire = ['#fffbd0', '#ffd94a', '#ff9626', '#ee4f1e', '#a3241f', '#54162a'];
    const spire = (seed, w, h) => spr(w, h, look, s => { const R = rng(seed); [[w * .28, h * .62, w * .2], [w * .72, h * .5, w * .18], [w * .5, h * .96, w * .24]].forEach(([x, hh, r]) => { s.poly([[x - r * 1.3, h - 1], [x - r * .7, h - hh * .7], [x - r * .1 + R() * 4, h - hh], [x + r * .7, h - hh * .55], [x + r * 1.3, h - 1]], { m: bs, bevel: r, tex: TEX.rock(1.4) }); }); s.shade(0, h - 14, w, h, (x, y) => (y - h + 14) * .022); });
    [[24, 196, 76, 112, 3], [462, 190, 68, 96, 8], [112, 150, 30, 36, 5], [318, 138, 22, 24, 12], [414, 160, 36, 44, 17]].forEach(([x, y, w, h, s]) => { shade(back, x, y - 1, w * .62, 6, [16, 4, 24], .6); blit(back, spire(s, w, h), x, y); if (w > 28) { let px = x - w * .06, py = y - h * .7; for (let k = 0; k < h * .66; k++) { px += (noise(k * .3, s) - .5) * 2.6; py++; put(back, px, py, pick(LV, .75 - Math.abs(k / h - .35), px | 0, py | 0)); if (k % 9 === 0) glow(add, px, py, 7, 7, '#ff5a1e', .2); } } });
    const gems = (seed, k) => spr(Math.round(46 * k), Math.round(44 * k), look, s => { const b = 43 * k; crystal(s, 13 * k, b, 24 * k, 5 * k, -5 * k, fire, 1); crystal(s, 34 * k, b, 20 * k, 4.6 * k, 7 * k, fire, 1); crystal(s, 23 * k, b, 40 * k, 6.4 * k, 2 * k, fire, 1); });
    [[78, 210, 1], [404, 200, .8], [352, 152, .42]].forEach(([x, y, k]) => { blit(back, gems(1, k), x, y); glow(add, x, y - 18 * k, 40 * k, 34 * k, '#ff7a20', .55); blit(back, rock(look, bs, 6 + x, Math.round(34 * k), Math.round(15 * k)), x - 12 * k, y + 3); });
    blit(back, rock(look, bs, 40, 30, 20), 398, 230); blit(back, rock(look, bs, 41, 18, 12), 112, 232);
    if (OX) {
      const RS = rng(44);
      /* 西側：高斷崖掛著熔岩瀑布，底下一池岩漿 */
      const cliff = L => { paint(L, (x, y) => { const top = 58 + noise(x * .08, 3) * 14 + Math.max(0, x + 62) * 1.5; if (x > -18 || y < top || y > 170 + noise(x * .1, 7) * 8) return null; const g = noise(x * .14, y * .025), l = noise(x * .06, y * .2); return y < top + 2 ? hex('#e86830') : pick(P(['#140a1c', '#22102a', '#3a1a30', '#582834', '#7c3a38']), g + (l - .5) * .5, x, y); }, 50, 182); };
      cliff(back);
      for (let y = 70; y < 184; y++) { const cx = -82 + Math.sin(y * .09) * 3 + noise(y * .15, 2) * 4, w = 7 + (y - 70) * .06; for (let i = -w | 0; i <= w; i++) put(back, cx + i, y, pick(LV, (1 - Math.abs(i) / (w + 1)) * .8 + noise((cx + i) * .3, y * .07) * .5 - .1, (cx + i) | 0, y)); if (y % 10 === 0) glow(add, cx, y, 30, 18, '#ff6a20', .24); }
      paint(back, (x, y) => { const d = Math.hypot((x + 74) / 50, (y - 188) / 15) + (noise(x * .1, y * .2) - .5) * .3; return d >= 1.1 ? null : d > .95 ? hex('#22102a') : pick(LV, 1.05 - d + (noise(x * .2, y * .3) - .5) * .5, x, y); }, 168, 208);
      glow(add, -74, 188, 72, 34, '#ff7a20', .65);
      shade(back, -30, 214, 24, 5, [16, 4, 24], .6); blit(back, spire(51, 44, 56), -32, 216); blit(back, rock(look, bs, 52, 40, 24), -100, 230);
      /* 東側：巨獸的肋骨和頭骨 */
      const bone = ['#fff4dc', '#e8d0a8', '#b89880', '#806468', '#54405a', '#322440'];
      const ribs = spr(120, 76, look, s => { s.tube([[8, 66, 5], [40, 30, 4.4], [78, 24, 4], [112, 44, 2.4]], { m: bone, tex: TEX.rock(.8) }); for (let i = 0; i < 5; i++) { const x = 28 + i * 17, y = 40 - Math.sin((i + 1) * .7) * 14; s.tube([[x, y, 3.2], [x - 13, y + 16, 2.8], [x - 9, 73, 1]], { m: bone, id: 'r' + i }); s.tube([[x, y, 2.6], [x + 6, y + 14, 2.2], [x + 2, 62, .8]], { m: bone, bias: -.22, id: 'b' + i }); } });
      shade(back, 540, 176, 58, 8, [16, 4, 24], .6); blit(back, ribs, 540, 178);
      const skull = spr(46, 36, look, s => { s.ell(24, 15, 17, 13, { m: bone, tex: TEX.rock(.7) }); s.poly([[3, 20], [24, 18], [30, 30], [8, 34]], { m: bone, bevel: 4 }); s.ell(17, 15, 4.6, 5, { m: 'ink' }); s.ell(17, 16, 1.8, 2, { m: ['#fffbd0', '#ffd94a', '#ff9626', '#ee4f1e', '#a3241f', '#54162a'], glow: 1 }); s.ell(31, 17, 3.6, 4, { m: 'ink' }); s.tube([[36, 8, 3.4], [44, 3, 1]], { m: bone }); for (let i = 0; i < 4; i++) s.poly([[8 + i * 5, 32 - i], [10 + i * 5, 26 - i], [12 + i * 5, 32 - i]], { m: 'ink', bevel: 1 }); });
      shade(back, 506, 216, 26, 5, [16, 4, 24], .6); blit(back, skull, 504, 218); glow(add, 498, 210, 16, 12, '#ff8a20', .5);
      blit(back, gems(1, .8), 576, 224); glow(add, 576, 208, 34, 28, '#ff7a20', .55); blit(back, spire(55, 40, 60), 586, 168); blit(back, rock(look, bs, 58, 34, 18), 546, 238);
    }
    const edge = x => 249 + Math.sin(x * .035 + 1) * 3 + noise(x * .09, 2) * 6;
    lip(back, edge, ['#c8603c', '#6c2e34'], ['#2a1630', '#42243c', '#643648'], ['#0c0614', '#160c1e', '#24102a', '#381830', '#54222c'], 4);
    paint(back, (x, y) => y > edge(x) + 3 && Math.abs(noise(x * .045, y * .09) - .5) < .025 ? pick(LV, .75 - (y - edge(x)) / 40, x, y) : null, 250);
    paint(back, (x, y) => [255, 128, 60, .3 * clamp(1 - Math.abs(y - 122) / 16) * (.4 + noise(x * .02, y * .1))], 104, 140);
    glow(add, 240, 124, 260, 24, '#ff6a20', .2); glow(add, 240, 262, 300, 30, '#ff4a10', .2);
    blit(front, spire(30, 90, 84), 2 - OX, 292); blit(front, spire(33, 76, 66), 482 + OX, 290);
    blur(front, 2);
  }
};

/* ───────── 冰封雪原（黃昏藍紫天與極光） ───────── */
const snow = {
  name: '冰封雪原', shade: '#202c68', vignette: .48, grade: { sat: .74, con: 1.16, mul: [.88, .92, .98] },
  look: { dir: [-.7, -.52, .46], amb: .4, dif: .72, rim: '#a8f0ff', rimDir: [.8, -.4], tint: '#ffe0d0', shadow: '#24387c' },
  fx: [{ type: 'fall', n: 110, c: ['#ffffff', '#dcecff'], box: [0, 0, 480, 270], seed: 12 }, { type: 'twinkle', n: 24, c: ['#ffffff'], box: [0, 130, 480, 110], seed: 7 }],
  build({ back, add, front }) {
    const look = snow.look, R = rng(19);
    sky(back, ['#141c4c', '#27337a', '#5a5aa8', '#b084bc', '#ffc4a8']);
    for (let i = 0; i < 90; i++) { const x = R() * 480, y = R() * 60; put(back, x, y, [230, 240, 255], .3 + R() * .6); }
    if (OX) { const RS = rng(20); for (let i = 0; i < 60; i++) { const x = i % 2 ? 480 + RS() * OX : -RS() * OX; put(back, x, RS() * 80 - 24, [230, 240, 255], .3 + RS() * .6); } }
    for (const [y0, amp, a, ph, col] of [[36, 13, .9, 0, '#5affc0'], [56, 9, .6, 2.4, '#8ab8ff']]) paint(add, (x, y) => { const base = y0 + Math.sin(x * .016 + ph) * amp + Math.sin(x * .047 + ph) * 4, d = base - y; if (d < -4 || d > 36) return null; const k = a * (d < 0 ? 1 + d / 4 : 1 - d / 36) * (.35 + noise(x * .13 + ph, 1) * .9) * clamp(noise(x * .01 + ph, 3) * 2 - .3); return [...hex(col).map(v => v * k), k]; }, 0, 80);
    const peaks = (base, list, cols, snowC, fog, k) => {
      const L = layer(), top = x => Math.min(base, ...list.map(([px, py, s]) => py + Math.abs(x - px) * s + (noise(x * .11, px) - .5) * 9 + (noise(x * .31, py) - .5) * 5));
      ridge(L, top, HZ + 6, cols, { lightK: .7, rough: 1.3 });
      paint(L, (x, y) => { if (!L[idx(x, y) + 3]) return null; const t = top(x), lim = t + 10 + noise(x * .13, y * .05) * 18 + Math.sin(x * .5) * 3; return y < lim && y < base - 6 ? hex(snowC[top(x - 4) > top(x + 4) ? 0 : 1]) : null; }, 0, HZ);
      /* 岩層：順著山勢斜下來的稜與一層層的岩帶，切開左亮右暗那條直線 */
      paint(L, (x, y) => {
        if (!L[idx(x, y) + 3]) return null; const t = top(x), [px] = list.reduce((a, p) => Math.abs(x - p[0]) * p[2] + p[1] < Math.abs(x - a[0]) * a[2] + a[1] ? p : a);
        const rib = noise((x - px) / (y - t + 14) * 4 + px, y * .04), band = noise(x * .035 + px, (y + Math.abs(x - px) * .35) * .22);
        if (y > t + 2 && rib > .66) return [40, 52, 108, .34]; if (y > t + 4 && rib < .3) return [236, 214, 236, .24];
        return band > .7 && y > t + 12 ? [52, 60, 120, .3] : null;
      }, 30, HZ + 4);
      haze(L, fog, (x, y) => clamp((y - 80) / 40) * k); over(back, L);
    };
    peaks(108, [[60, 54, .72], [150, 76, .62], [330, 46, .8], [430, 66, .7], ...(OX ? [[-72, 50, .7], [560, 58, .66]] : [])], ['#47508e', '#57609e', '#6a72ae', '#8288c0'], ['#ffd8d0', '#8c98d8'], '#d8a4c4', .7);
    peaks(118, [[0, 92, .5], [224, 100, .42], [398, 94, .55], [488, 84, .6], ...(OX ? [[-104, 78, .55], [590, 90, .5]] : [])], ['#38498a', '#465a9e', '#5c74b4', '#7c94cc'], ['#fff0e4', '#a4bcec'], '#c4b4dc', .6);
    const SN = P(['#6470b4', '#8494cc', '#a8bce4', '#ccdcf4', '#e8f0fc', '#fffcf4']);
    ground(back, (wx, wz, x, y) => {
      const n = noise(wx * .016, wz * .011), m = noise(wx * .07, wz * .05), drift = Math.sin(wz * .055 + noise(wx * .012, wz * .006) * 9);
      const sun = clamp(1.1 - Math.hypot((x - 190) / 250, (y - 196) / 84)), lake = Math.hypot((wx - 128) / 74, (wz - 225) / 72) + (m - .5) * .4;
      if (lake < 1) { const ref = noise(x * .06, y * .7); return lake > .86 ? hex('#e8f8ff') : mix(pick(P(['#2c5490', '#3c78b0', '#5ca4cc', '#94d0e4', '#ccf0f4']), .3 + (ref - .5) * .5 + clamp(1.1 - lake) * -.1 + (y - 160) / 180 + (noise(x * .09 + y * .16, 2) > .7 ? .3 : 0), x, y), hex('#c4b4dc'), clamp((146 - y) / 26) * .6); }
      let t = .5 + (n - .5) * .55 + (m - .5) * .25 + sun * .3 + (drift > .82 ? .16 : drift < -.82 ? -.14 : 0);
      if (lake < 1.12) t -= .2;
      return mix(pick(SN, t + (noise(x * .9, y * .9) > .86 ? .14 : 0), x, y), hex('#c8b0d4'), clamp((148 - y) / 32) * .75);
    });
    mound(back, x => 119 - 8 * noise(x * .028, 11) - 3 * noise(x * .1, 1) - 6 * Math.exp(-(((x - 130) / 44) ** 2)) - 5 * Math.exp(-(((x - 420) / 36) ** 2)), x => 124 + noise(x * .045, 6) * 15, ['#8c94c4', '#b0b8e0', '#d0d8f0', '#f4f0f8'], { fog: '#c8b0d4', fogK: .3, rim: '#fff4ee' });
    /* 腳印 */
    for (let i = 0; i < 11; i++) { const z = 100 + i * 17, [sx, sy] = project(-34 - Math.sin(i * .5) * 18 + (i % 2) * 11, z), r = 430 / z; paint(back, (x, y) => { const d = Math.hypot((x - sx) / (r * 1.6), (y - sy) / (r * .7)); return d < 1 ? (y > sy + r * .2 ? [240, 244, 255] : [96, 112, 176, .75]) : null; }, sy - 3, sy + 4); }
    const needle = ['#b4e0d0', '#6ab0a4', '#3a7c84', '#265a70', '#1a3c5a', '#112440'], white = ['#ffffff', '#eef6ff', '#cddcf6', '#a4b8e4', '#7a8cc4', '#525e98'];
    const pine = (h, seed) => spr(Math.round(h * .72) + 4, h + 4, look, s => {
      const w = h * .72, cx = w / 2 + 2, r = rng(seed); s.tube([[cx, h + 2, h * .045], [cx, h * .6, h * .03]], { m: 'wood' });
      for (let i = 4; i >= 0; i--) {
        const top = 2 + i * h * .15, bot = top + h * .3, half = w * (.17 + i * .083), pts = [[cx, top]], cap = [[cx, top - 1]];
        for (let k = 0; k <= 6; k++) { const u = 1 - k / 3; pts.push([cx + u * half, bot - (k % 2 ? h * .06 : 0) + r() * 2]); cap.push([cx + u * half * .84, top + (bot - top) * (.56 + (k % 2 ? -.2 : .12)) * (.6 + Math.abs(u) * .4)]); }
        s.poly(pts, { m: needle, bevel: half * .5, tex: TEX.fur(1.4) }); s.poly(cap, { m: white, bevel: 3, bias: .04 });
      }
    });
    const cabin = spr(58, 44, look, s => {
      const wood = { m: 'wood', tex: (u, v, x, y) => (y % 4 === 0 ? -1.2 : 0) };
      s.poly([[8, 43], [8, 22], [40, 22], [40, 43]], { ...wood, bevel: 2 }); s.poly([[40, 43], [40, 22], [52, 24], [52, 43]], { ...wood, bevel: 1, bias: -.22 });
      s.poly([[8, 23], [24, 7], [40, 23]], { ...wood, bevel: 2 }); s.poly([[2, 24], [24, 3], [36, 3], [56, 26], [44, 24], [28, 9], [24, 9], [8, 27]], { m: ['#ffffff', '#eef6ff', '#cddcf6', '#a4b8e4', '#7a8cc4', '#525e98'], bevel: 4 });
      s.poly([[41, 12], [41, 1], [47, 1], [47, 17]], { m: 'stone', bevel: 2 }); s.poly([[20, 43], [20, 29], [28, 29], [28, 43]], { m: 'leather', bevel: 2, bias: -.1 });
      for (const x of [11, 31]) { s.poly([[x, 37], [x, 29], [x + 6, 29], [x + 6, 37]], { m: ['#ffffff', '#fff3b0', '#ffcf58', '#f09030', '#a85020', '#5a2a18'], glow: .95, bevel: 1 }); s.dots([[x + 3, 30], [x + 3, 33], [x + 3, 36], [x + 1, 33], [x + 5, 33]], '#7a3c20', .5); }
    });
    shade(back, 340, 142, 40, 5, [50, 66, 150], .45); blit(back, cabin, 334, 143);
    for (const x of [317, 337]) glow(add, x, 133, 20, 14, '#ffb040', .6); glow(add, 326, 145, 34, 7, '#ffb860', .35);
    for (let k = 0; k < 26; k++) paint(add, (x, y) => { const d = Math.hypot(x - (348 + k * .8 + Math.sin(k * .5) * 3), y - (98 - k * 2)); return d < 2 + k * .16 ? [40, 36, 52, .2] : null; }, 30, 104);
    const RF = rng(27), woods = layer();
    for (let i = 0; i < 46; i++) { const x = RF() * 480; if ((x > 196 && x < 290) || (x > 300 && x < 372)) continue; blit(woods, pine(16 + RF() * 16 | 0, i), x, 122 + RF() * 7); }
    if (OX) { const RS = rng(28); for (let i = 0; i < 34; i++) { const x = i % 2 ? 480 + RS() * OX : -RS() * OX; blit(woods, pine(16 + RS() * 18 | 0, 60 + i), x, 122 + RS() * 7); } }
    haze(woods, '#c0aad0', .4); over(back, blur(woods, 1));
    [[92, 152, 56, 4], [118, 140, 36, 5], [50, 176, 108, 1], [424, 158, 70, 2], [458, 186, 118, 3], [388, 138, 34, 6]].forEach(([x, y, h, s]) => { shade(back, x + h * .2, y, h * .46, h * .07 + 1, [50, 66, 150], .55); blit(back, pine(h, s), x, y + 1); });
    /* 冰晶與積雪石頭 */
    const ice = ['#ffffff', '#d4fbff', '#8ce4f8', '#4cb0e4', '#3474bc', '#284c8c'];
    const cluster = k => spr(Math.round(48 * k), Math.round(46 * k), look, s => { const b = 45 * k; crystal(s, 12 * k, b, 24 * k, 5 * k, -7 * k, ice, .5); crystal(s, 36 * k, b, 22 * k, 4.6 * k, 8 * k, ice, .5); crystal(s, 24 * k, b, 42 * k, 6.6 * k, -1, ice, .6); s.ell(24 * k, b, 18 * k, 3 * k, { m: white }); });
    [[106, 206, 1], [390, 198, .76], [150, 156, .4]].forEach(([x, y, k]) => { shade(back, x + 6 * k, y, 24 * k, 5 * k, [50, 66, 150], .5); blit(back, cluster(k), x, y); glow(add, x, y - 20 * k, 34 * k, 32 * k, '#60d0ff', .34); });
    const snowRock = (seed, w, h) => spr(w, h, look, s => { s.poly([[1, h - 1], [w * .12, h * .45], [w * .4, h * .2], [w * .75, h * .28], [w - 1, h - 1]], { m: 'stone', bevel: h * .4, tex: TEX.rock(1) }); s.ell(w * .48, h * .36, w * .36, h * .24, { m: white }); s.ell(w * .28, h * .5, w * .16, h * .14, { m: white }); s.ell(w * .5, h - 1, w * .48, h * .12, { m: white, bias: -.1 }); });
    [[414, 218, 36, 24], [74, 228, 28, 18], [296, 141, 20, 13]].forEach(([x, y, w, h]) => { shade(back, x + 5, y, w * .7, 4, [50, 66, 150], .5); blit(back, snowRock(x, w, h), x, y); });
    const RT = rng(73); [[140, 232], [350, 236], [34, 214], [300, 130], [446, 226], [192, 244]].forEach(([x, y]) => tuft(back, x, y, 11, ['#6a5464', '#a8846c', '#f0d8a8'], RT, 14));
    if (OX) {
      /* 西側：雪人、木雪橇、一叢松樹 */
      [[-98, 168, 88, 61], [-64, 146, 46, 62], [-22, 150, 34, 63]].forEach(([x, y, h, s]) => { shade(back, x + h * .2, y, h * .46, h * .07 + 1, [50, 66, 150], .55); blit(back, pine(h, s), x, y + 1); });
      /* 西側：覆雪的戰場遺物 */
      shade(back, -46, 204, 14, 3, [50, 66, 150], .5); blit(back, banner(look, 'blue', 5, 60), -44, 205);
      for (const [x, y, k] of [[-70, 214, 34], [-24, 224, 26], [-96, 232, 24]]) { shade(back, x + 2, y, 9, 2, [50, 66, 150], .45); blit(back, sword(look, k), x, y); }
      blit(back, snowRock(71, 30, 20), -20, 238); blit(back, snowRock(74, 42, 28), -58, 228);
      /* 東側：冰磚屋、營火、魚竿洞 */
      /* 東側：積雪的廢棄哨塔與營火 */
      shade(back, 540, 180, 42, 7, [50, 66, 150], .5); blit(back, tower(look, ['#dce4f0', '#98a4bc', '#6c7694', '#4a5274', '#323854', '#202438'], 9, 60, 100), 540, 182);
      glow(add, 541, 168, 12, 12, '#ffb040', .6);
      const fire = spr(24, 24, look, s => { for (const d of [-1, 1]) s.tube([[12 - d * 9, 21, 2.2], [12 + d * 9, 17, 2.2]], { m: 'wood' }); s.poly([[6, 19], [9, 9], [11, 13], [13, 2], [17, 12], [18, 19]], { m: 'lava', bevel: 3, glow: .9 }); s.poly([[9, 19], [12, 10], [15, 19]], { m: ['#ffffff', '#fffbe0', '#ffe27a', '#ffcf58', '#f09030', '#a85020'], bevel: 2, glow: 1 }); });
      shade(back, 502, 208, 16, 3, [50, 66, 150], .4); blit(back, fire, 500, 209); glow(add, 500, 200, 44, 32, '#ff9030', .7);
      [[588, 150, 52, 64], [494, 140, 30, 65], [586, 214, 92, 66]].forEach(([x, y, h, s]) => { shade(back, x + h * .2, y, h * .46, h * .07 + 1, [50, 66, 150], .55); blit(back, pine(h, s), x, y + 1); });
      blit(back, cluster(.6), 484, 236); glow(add, 484, 224, 22, 20, '#60d0ff', .4); blit(back, snowRock(72, 34, 22), 538, 232);
    }
    lip(back, x => 249 + Math.sin(x * .025) * 3 + noise(x * .06, 6) * 5, ['#ffffff', '#dce8fc'], ['#8494cc', '#bcccf0', '#f4f8ff'], ['#101434', '#1c2454', '#2c3c74', '#465c98', '#6c84bc'], 10);
    paint(back, (x, y) => [224, 200, 230, .32 * clamp(1 - Math.abs(y - 125) / 16) * (.4 + noise(x * .02, y * .1))], 108, 142);
    rays(add, -30, 40, [[14, 4, .14], [26, 3, .12], [38, 5, .1]], '#ffd0c0', 420); glow(add, -10, 100, 130, 80, '#ffb0a0', .3);
    blit(front, pine(132, 8), -OX, 318); blit(front, pine(96, 9), 486 + OX, 292); blit(front, snowRock(3, 90, 40), 46 - OX, 288); blit(front, snowRock(4, 76, 32), 430 + OX, 286);
    blur(front, 2);
  }
};

export const DEFS = { coast, volcano, snow, ...C };
export const HS = Object.fromEntries(Object.entries(DEFS).map(([k, d]) => [k, () => render(d)]));
