// HD-2D 場景第三批：天空遺跡、深淵裂谷（由 scenes-b.js 併進 DEFS／HS）。
import { rng, TEX } from './core.js';
import { noise, H, HZ, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, ground, glow, rays, pick, OX, PW } from './scene.js';
import { sprite, lit, crag as rock, tuft, ridge, shade, lip, mound, P, sky, cloud, spr, crystal } from './scenes-props.js';

/* ───────── 天空遺跡（雲海上的白石平台） ───────── */
const ruins = {
  name: '天空遺跡', shade: '#26285c', vignette: .44, grade: { sat: .7, con: 1.18, mul: [.88, .9, .95] },
  look: { dir: [-.55, -.72, .42], amb: .38, dif: .78, rim: '#fff0b0', rimDir: [.8, -.4], tint: '#fff0d0', shadow: '#34408c' },
  fx: [{ type: 'twinkle', n: 34, c: ['#ffffff', '#ffe9a0'], box: [20, 40, 440, 190], seed: 14 }, { type: 'fall', n: 7, c: ['#ffffff', '#fff0c8'], box: [0, 0, 480, 250], seed: 2 }],
  build({ back, add, front }) {
    const look = ruins.look, mar = ['#fffef2', '#f4ead0', '#d8cab8', '#aa9ca8', '#77709a', '#48467a'], gold = 'gold';
    sky(back, ['#2c5cc0', '#4c8ce0', '#8cc0f0', '#d4e8f8', '#ffeed0'], 150);
    glow(add, 96, 20, 100, 80, '#fff0b8', .55); glow(add, 96, 20, 16, 16, '#ffffff', 1.2);
    /* 雲海：三層，越近越大朵 */
    const CL = ['#ffffff', '#f8eee8', '#ccd8f4', '#98aade'];
    [[116, 14, 36, 8, 1], [132, 20, 58, 15, 2], [160, 25, 82, 20, 3]].forEach(([y, n, rx, ry, k]) => { const L = layer(), R = rng(k * 9); for (let i = 0; i < PW / rx + 3; i++) cloud(L, i * rx - 10 - OX + R() * 14, y + R() * 8 - (k > 1 && i % 3 === 0 ? 7 : 0), rx * (.8 + R() * .5), ry * (.8 + R() * .5), CL, 1, i + k * 11); paint(L, (x, yy) => yy > y + 4 ? hex(k === 3 ? '#8c9cd8' : '#b4c4ec') : null, y + 4, H); over(back, blur(L, k === 3 ? 0 : 1)); });
    [[34, 132, 52, 17], [150, 139, 30, 9], [352, 128, 44, 19], [462, 141, 36, 10]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, CL, 1, i + 41));
    /* 浮島 */
    const isle = (w, h, seed, ruin) => spr(w, h, look, s => {
      const R = rng(seed), top = h * .42;
      s.poly([[2, top], [w - 2, top], [w * .78, h * .66], [w * .62, h * .7], [w * .52, h - 1], [w * .4, h * .74], [w * .2, h * .66]], { m: ['#e8c8a8', '#b8948c', '#86687c', '#5e4a6c', '#423458', '#2a2244'], bevel: w * .18, tex: TEX.rock(1.6) });
      s.ell(w / 2, top, w / 2 - 1, h * .08, { m: 'green', tex: TEX.fur(1.4) });
      for (let i = 0; i < w / 7; i++) s.ell(4 + R() * (w - 8), top + 2 + R() * 3, 3, 3 + R() * 2, { m: 'leaf', tex: TEX.fur(1.4) });
      if (ruin) { for (const [x, k] of [[.3, 1], [.46, .72], [.66, 1]]) s.poly([[w * x - 2, top], [w * x - 2, top - h * .28 * k], [w * x + 2, top - h * .3 * k], [w * x + 2, top]], { m: mar, bevel: 2 }); s.poly([[w * .26, top - h * .28], [w * .7, top - h * .3], [w * .7, top - h * .36], [w * .26, top - h * .34]], { m: mar, bevel: 2 }); }
    });
    [[58, 92, 66, 64, 3, 1, .22, 1], [400, 70, 92, 84, 8, 1, .1, 0], [176, 52, 34, 30, 5, 0, .4, 1], [306, 96, 24, 22, 6, 0, .45, 1]].forEach(([x, y, w, h, s, r, k, b]) => { const L = layer(); blit(L, isle(w, h, s, r), x, y + h / 2); haze(L, '#c4dcf8', k); over(back, blur(L, b)); });
    const temple = spr(96, 74, look, s => {
      s.poly([[4, 46], [92, 46], [70, 60], [58, 62], [48, 73], [40, 64], [22, 58]], { m: ['#e8c8a8', '#b8948c', '#86687c', '#5e4a6c', '#423458', '#2a2244'], bevel: 10, tex: TEX.rock(1.6) }); s.ell(48, 46, 45, 4, { m: 'green', tex: TEX.fur(1.4) });
      s.poly([[18, 45], [18, 40], [78, 40], [78, 45]], { m: mar, bevel: 2 }); for (let i = 0; i < 6; i++) s.poly([[22 + i * 10, 40], [22 + i * 10, 22], [26 + i * 10, 22], [26 + i * 10, 40]], { m: mar, bevel: 2 });
      s.poly([[18, 22], [18, 17], [78, 17], [78, 22]], { m: mar, bevel: 2 }); s.poly([[20, 17], [48, 4], [76, 17]], { m: mar, bevel: 4 }); s.ell(48, 13, 3, 3, { m: gold, glow: .7 });
    });
    const TL = layer(); blit(TL, temple, 236, 118); haze(TL, '#b4d4f8', .34); over(back, TL); glow(add, 236, 58, 22, 18, '#fff0a0', .5);
    for (let y = 92; y < 134; y++) for (let i = -3; i <= 3; i++) put(back, 420 + i * (1 + (y - 92) / 60) + Math.sin(y * .2), y, hex(noise(i * 2.3, y * .25) > .5 ? '#ffffff' : '#7cb0f0'), (1.3 - (y - 92) / 40) * (1 - Math.abs(i) / 5));
    if (OX) {
      for (const [w, h, x, y, s, k] of [[78, 70, -62, 62, 12, .18], [30, 28, -4, 100, 13, .45], [70, 62, 552, 84, 14, .2], [26, 24, 500, 34, 15, .4]]) { const L = layer(); blit(L, isle(w, h, s, s === 12 || s === 14 ? 1 : 0), x, y + h / 2); haze(L, '#c4dcf8', k); over(back, blur(L, k > .3 ? 1 : 0)); }
      for (let y = 100; y < 136; y++) for (let i = -3; i <= 3; i++) put(back, -54 + i * (1 + (y - 100) / 60) + Math.sin(y * .2), y, hex(noise(i * 2.3, y * .25) > .5 ? '#ffffff' : '#7cb0f0'), (1.3 - (y - 100) / 40) * (1 - Math.abs(i) / 5));
    }
    /* 白石平台：方磚、金色法陣、破裂缺口 */
    const M = P(['#565490', '#7c78a8', '#a49cb8', '#ccc0c0', '#e8dcc4', '#faf0d4', '#fffcec']), rimZ = x => 143 + (noise(x * .06, 2) > .58 ? 4 : 0) + noise(x * .2, 7) * 2 + 5 * clamp((Math.abs(x - 240) - 120) / 90);
    paint(back, (x, y) => {
      if (y < rimZ(x)) return null;
      const z = 14400 / (y - HZ), wx = (x - 240) * z / 240, row = Math.floor(z / 26), u = wx / 40 + (row % 2) * .5, col = Math.floor(u), fu = u - col, fv = z / 26 - row, id = noise(col * 7.7, row * 5.3), m = noise(wx * .09, z * .07);
      const gap = fu < 1.3 / 40 * (z / 150) + .012 || fv < .07, hi = fu < .08 || fv > .88;
      const ring = Math.hypot(wx + 2, (z - 160) * 1.05), sun = clamp(1.15 - Math.hypot((x - 215) / 250, (y - 195) / 82));
      let t = .36 + sun * .34 + (id - .5) * .3 + (m - .5) * .24 + (hi ? .14 : 0) - (gap ? .34 : 0) + (noise(x * .7, y * .7) > .84 ? .08 : 0);
      if (noise(wx * .04 + 8, z * .03) > .72 && gap) return pick(P(['#3c7a50', '#6aaa50', '#a8d468']), sun, x, y);
      if (Math.abs(ring - 62) < 2.6 || Math.abs(ring - 46) < 1.4 || (ring > 46 && ring < 62 && Math.abs(Math.sin(Math.atan2(z - 160, wx) * 8)) < .12)) return pick(P(['#a8743c', '#d8a444', '#f8d060', '#fff0a8']), sun + (m - .5), x, y);
      return mix(pick(M, t, x, y), hex('#dce4f8'), clamp((168 - y) / 30) * .55);
    }, 140, H);
    paint(back, (x, y) => { const e = rimZ(x), d = y - e; return d >= -2 && d < 1 ? hex(d < -1 ? '#fffdf0' : '#e8dcc4') : null; }, 140, 154);
    /* 石柱與拱門 */
    const column = (h, broken, seed) => spr(38, h + 4, look, s => {
      const flute = (u, v, x) => (x % 5 === 0 ? -1 : x % 5 === 1 ? .7 : 0), top = broken ? 12 : 10;
      s.poly([[9, h - 6], [10, top], [28, top], [29, h - 6]], { m: mar, bevel: 7, tex: flute });
      s.poly([[4, h + 3], [5, h - 3], [33, h - 3], [34, h + 3]], { m: mar, bevel: 3 }); s.poly([[7, h - 3], [8, h - 8], [30, h - 8], [31, h - 3]], { m: gold, bevel: 2 });
      if (broken) s.poly([[10, 13], [11, 4], [16, 9], [21, 1], [24, 8], [28, 5], [28, 13]], { m: mar, bevel: 3, tex: TEX.rock(1) });
      else { s.poly([[6, 11], [6, 7], [32, 7], [32, 11]], { m: gold, bevel: 2 }); s.poly([[3, 7], [3, 1], [35, 1], [35, 7]], { m: mar, bevel: 3 }); }
      const R = rng(seed); for (let i = 0; i < 70; i++) { const t = R() ** .6, y = h * (.45 + t * .55), side = seed % 4 < 2 ? 10 : 28; s.ell(side + (R() - .5) * (4 + t * 11), y, 1.6 + R() * 1.4, 1.4 + R(), { m: 'leaf', bias: R() * .2 - .1 }); }
    });
    [[46, 212, 140, 0, 3], [102, 172, 82, 0, 4], [446, 204, 62, 1, 9]].forEach(([x, y, h, b, s]) => { shade(back, x + 18, y, 34, 5, [52, 56, 130], .5); blit(back, column(h, b, s), x, y + 2); });
    /* 倒下的那根：右邊只留斷柱和滾落的柱身 */
    const drum = (w, h) => spr(w, h, look, s => { s.poly([[5, 3], [w - 3, 2], [w - 3, h - 3], [5, h - 2]], { m: mar, bevel: h * .45, tex: (u, v, x, y) => (y % 5 === 0 ? -1 : y % 5 === 1 ? .6 : 0) }); s.ell(6, h / 2, 5, h / 2 - 1, { m: mar, flat: .7, bias: -.14, tex: (u, v) => Math.sin(Math.hypot(u, v) * 11) * .7 }); s.poly([[w - 9, 2], [w - 4, 2], [w - 4, h - 3], [w - 9, h - 3]], { m: gold, bevel: 2 }); });
    [[392, 172, 44, 17], [368, 182, 24, 16]].forEach(([x, y, w, h]) => { shade(back, x + 6, y, w * .66, 4, [52, 56, 130], .5); blit(back, drum(w, h), x, y + 1); });
    const block = (seed, w, h) => spr(w, h, look, s => { s.poly([[1, h - 1], [2, h * .3], [w * .68, h * .12], [w * .72, h - 1]], { m: mar, bevel: 3, tex: TEX.rock(.8) }); s.poly([[w * .72, h - 1], [w * .68, h * .12], [w - 2, h * .42], [w - 1, h - 1]], { m: mar, bevel: 2, bias: -.2 }); s.tube([[5, h * .55, 1], [w * .55, h * .48, 1]], { m: gold }); });
    [[404, 224, 30, 18], [424, 232, 17, 11], [92, 222, 24, 14], [150, 156, 18, 11]].forEach(([x, y, w, h]) => { shade(back, x + 5, y, w * .7, 4, [52, 56, 130], .45); blit(back, block(x, w, h), x, y); });
    if (OX) {
      /* 西側：斷了一角的大拱門 */
      const arch = spr(96, 118, look, s => { const flute = (u, v, x) => (x % 6 === 0 ? -1 : x % 6 === 1 ? .7 : 0); for (const x of [8, 68]) { s.poly([[x + 2, 112], [x + 3, 44], [x + 19, 44], [x + 20, 112]], { m: mar, bevel: 7, tex: flute }); s.poly([[x - 2, 117], [x - 1, 110], [x + 23, 110], [x + 24, 117]], { m: mar, bevel: 3 }); s.poly([[x, 45], [x, 39], [x + 22, 39], [x + 22, 45]], { m: gold, bevel: 2 }); } s.poly([[8, 40], [14, 20], [30, 6], [50, 2], [62, 6], [58, 18], [64, 22], [50, 18], [36, 24], [28, 40]], { m: mar, bevel: 6, tex: TEX.rock(.8) }); s.poly([[68, 40], [72, 26], [80, 20], [90, 40]], { m: mar, bevel: 5, tex: TEX.rock(.8) }); s.ell(41, 13, 4.4, 4.4, { m: ['#ffffff', '#c4fcff', '#5ce4f4', '#2498c8', '#1c5494', '#14285c'], glow: .9 }); });
      shade(back, -50, 190, 58, 8, [52, 56, 130], .5); blit(back, arch, -56, 193); glow(add, -61, 89, 20, 18, '#80e8ff', .6);
      [[-108, 226, 96, 0, 11], [-8, 158, 48, 1, 12]].forEach(([x, y, h, b, s]) => { shade(back, x + 14, y, 28, 4, [52, 56, 130], .45); blit(back, column(h, b, s), x, y + 2); });
      blit(back, block(21, 28, 18), -40, 232);
      /* 東側：持劍的守護石像 */
      const statue = spr(68, 108, look, s => { const st = mar; s.poly([[8, 107], [10, 92], [58, 92], [60, 107]], { m: st, bevel: 3, tex: TEX.rock(.8) }); s.poly([[22, 92], [24, 64], [32, 64], [32, 92]], { m: st, bevel: 3 }); s.poly([[36, 92], [36, 64], [44, 64], [46, 92]], { m: st, bevel: 3, bias: -.1 }); s.poly([[16, 36], [26, 30], [42, 30], [52, 36], [46, 66], [22, 66]], { m: st, bevel: 6 }); s.poly([[10, 38], [20, 32], [22, 46], [12, 48]], { m: gold, bevel: 3 }); s.poly([[58, 38], [48, 32], [46, 46], [56, 48]], { m: st, bevel: 3 }); s.poly([[26, 30], [26, 16], [34, 10], [42, 16], [42, 30]], { m: st, bevel: 5 }); s.poly([[29, 21], [39, 21], [39, 24], [29, 24]], { m: 'ink', bevel: 1 }); s.poly([[32, 10], [34, 1], [37, 10]], { m: gold, bevel: 1 }); s.poly([[31, 46], [37, 46], [36, 92], [34, 97], [32, 92]], { m: 'steel', bevel: 2 }); s.poly([[24, 43], [44, 43], [44, 47], [24, 47]], { m: gold, bevel: 1 }); s.tube([[34, 43, 1.6], [34, 36, 1.6]], { m: 'leather', straight: true }); });
      shade(back, 540, 198, 42, 7, [52, 56, 130], .55); blit(back, statue, 538, 200);
      [[492, 172, 70, 1, 13], [592, 232, 112, 0, 14]].forEach(([x, y, h, b, s]) => { shade(back, x + 14, y, 28, 4, [52, 56, 130], .45); blit(back, column(h, b, s), x, y + 2); });
      blit(back, drum(36, 16), 494, 228); blit(back, block(22, 20, 13), 560, 236);
      const RS = rng(10); for (const [x, y] of [[-78, 214], [-24, 196], [500, 204], [574, 176], [-100, 160]]) tuft(back, x, y, 8, ['#2f6a54', '#5a9c50', '#c4dc70'], RS, 10);
    }
    const RG = rng(9); [[132, 210], [346, 230], [24, 222], [420, 168], [176, 147], [300, 148]].forEach(([x, y]) => tuft(back, x, y, 8, ['#2f6a54', '#5a9c50', '#c4dc70'], RG, 10));
    lip(back, x => 248 + (noise(x * .05, 9) > .6 ? 4 : 0) + noise(x * .2, 3) * 2, ['#fffcec', '#d8ccc0'], ['#aa9ca8', '#d8cab8', '#f4ead0'], ['#28245c', '#3c3870', '#565490', '#7c78a8', '#a49cb8'], 3);
    paint(back, (x, y) => y > 253 && (x % 34 < 1 || y === 260) ? [40, 36, 96, .7] : null, 253);
    rays(add, 70, -20, [[34, 4, .2], [48, 2.6, .24], [62, 6, .18], [84, 3, .12]], '#fff4c0', 400); glow(add, 220, 196, 180, 62, '#fff0b0', .1);
    const R = rng(5); for (let i = 0; i < 2; i++) cloud(front, i ? 488 + OX : -6 - OX, 272, 90, 30, ['#ffffff', '#f0ecfc', '#c4d0f4', '#8c9cd8'], .94, i + 30);
    const vine = spr(96, 110, look, s => { for (const [x, h] of [[70, 100], [84, 62], [52, 46], [92, 80]]) for (let y = 0; y < h; y += 3) { const px = x + Math.sin(y * .09 + x) * 5; s.tube([[px, y, .8], [x + Math.sin((y + 3) * .09 + x) * 5, y + 3, .8]], { m: 'leaf' }); if (R() > .25) s.ell(px + (y % 6 ? 4 : -4), y, 4, 2.8, { m: 'leaf', rot: y % 6 ? 30 : -30, bias: -.05 }); } });
    blit(front, vine, 484 + OX, -8, { ax: 1, ay: 0 });
    blur(front, 2);
  }
};

/* ───────── 深淵裂谷（紫黑虛空與發光水晶） ───────── */
const abyss = {
  name: '深淵裂谷', shade: '#0a0420', vignette: .6, grade: { sat: .86, con: 1.1 },
  look: { dir: [-.45, -.68, .5], amb: .3, dif: .76, rim: '#d888ff', rimDir: [.8, -.3], tint: '#c8c0ff', shadow: '#1c0c48' },
  fx: [{ type: 'rise', n: 34, c: ['#d8a0ff', '#8ce8ff'], box: [0, 60, 480, 200], seed: 15 }, { type: 'twinkle', n: 30, c: ['#ffffff', '#c8a0ff'], box: [0, 0, 480, 100], seed: 4 }],
  build({ back, add, front }) {
    const look = abyss.look, R = rng(77), rk = ['#c8a8e8', '#80689c', '#54426e', '#382a54', '#22183c', '#130c28'];
    const vio = ['#ffffff', '#ecc4ff', '#c078f8', '#8444d4', '#542494', '#32145c'], cy = ['#ffffff', '#c4fcff', '#5ce4f4', '#2498c8', '#1c5494', '#14285c'];
    sky(back, ['#07041a', '#120830', '#261050', '#4c1c74', '#8c3c9c'], 124);
    for (let i = 0; i < 110; i++) put(back, R() * 480, R() * 90, [220, 200, 255], .2 + R() * .6);
    paint(back, (x, y) => { const n = noise(x * .012, y * .03) * .7 + noise(x * .045, y * .08) * .3; return n > .52 ? [150, 70, 200, (n - .52) * 1.5] : null; }, 0, 100);
    if (OX) { const RS = rng(78); for (let i = 0; i < 60; i++) { const x = i % 2 ? 480 + RS() * OX : -RS() * OX; put(back, x, RS() * 110 - 24, [220, 200, 255], .2 + RS() * .6); } }
    /* 天上的裂縫 */
    const rift = y => 236 + (noise(y * .09, 1) - .5) * 26 + (noise(y * .3, 2) - .5) * 8;
    paint(back, (x, y) => { const w = Math.sin(clamp((y - 6) / 112) * Math.PI) * (7 + noise(y * .2, 8) * 7), d = Math.abs(x - rift(y)); return y > 6 && d < w ? d > w * .72 ? hex('#c078f8') : d > w * .45 ? hex('#3c1468') : pick(P(['#1c0838', '#5c28a0', '#ecc4ff', '#ffffff']), 1 - d / w * 2 + (noise(x * .3, y * .12) - .5), x, y) : null; }, 0, HZ);
    for (let y = 14; y < 110; y += 8) glow(add, rift(y), y, 34, 20, '#a04cf0', .2);
    /* 遠方石峰 */
    const spikes = (base, sp, amp, cols, fog, k, bl) => { const L = layer(); ridge(L, x => base - Math.abs(Math.sin(x * sp) * Math.sin(x * sp * .37 + 2)) * amp - noise(x * .08, sp * 90) * 12 + (Math.abs(x - 236) < 46 ? 14 : 0), HZ + 4, cols, { lightK: .9, rough: 1.4, rim: '#8c50c8' }); haze(L, fog, (x, y) => clamp((y - 80) / 40) * k); over(back, blur(L, bl)); };
    spikes(106, .034, 66, ['#241048', '#32185c', '#46246c'], '#9c48b0', .8, 2);
    spikes(120, .052, 46, ['#130a2c', '#1e103c', '#2e1a50'], '#70309c', .65, 1);
    /* 浮石 */
    const float = (w, h, s) => spr(w, h, look, g => { g.poly([[1, h * .32], [w * .28, h * .12], [w * .74, h * .16], [w - 1, h * .36], [w * .66, h * .66], [w * .5, h - 1], [w * .3, h * .62]], { m: rk, bevel: w * .26, tex: TEX.rock(1.4) }); crystal(g, w * .5, h * .24, h * .22, w * .08, 2, s % 2 ? cy : vio, 1); });
    [[132, 66, 34, 36, 1, .1], [352, 50, 46, 48, 2, 0], [180, 30, 18, 20, 3, .35], [424, 92, 22, 24, 4, .3], [300, 82, 12, 14, 5, .45]].forEach(([x, y, w, h, s, k]) => { const L = layer(); blit(L, float(w, h, s), x, y + h / 2); haze(L, '#58288c', k); over(back, blur(L, k > .2 ? 1 : 0)); glow(add, x, y - h * .25, w * .6, h * .4, s % 2 ? '#40c8f0' : '#c060ff', .35); });
    /* 裂開的地面 */
    const G = P(['#0c0720', '#170e32', '#261a48', '#3a2a62', '#54427e', '#74609c']), GL = P(['#4c1c8c', '#8c3cd8', '#c87cff', '#f0d0ff']);
    ground(back, (wx, wz, x, y) => {
      const far = clamp((168 - y) / 40), n = noise(wx * .025, wz * .018), m = noise(wx * .13, wz * .09), calm = clamp(1.3 - Math.hypot((x - 240) / 130, (y - 202) / 48));
      const crack = Math.abs(noise(wx * .017 + noise(wz * .04, 3) * .5, wz * .012) - .5), fine = Math.abs(noise(wx * .06 + 5, wz * .045) - .5);
      if (crack < .026 * (1 - calm * .85) * (1 - far) * clamp((244 - y) / 22)) return pick(GL, 1 - crack / .03 - far * .4, x, y);
      const t = .28 + (n - .5) * .6 + (m - .5) * .4 + calm * .24 + (crack < .06 ? .22 * (1 - far) : 0) - (fine < .022 ? .28 : fine < .045 ? -.1 : 0) * (1 - far);
      return mix(pick(G, t, x, y), hex('#8c3c9c'), far * .7);
    });
    /* 要在地面之後畫，下緣才蓋得住地平線的直邊 */
    mound(back, x => 119 - 10 * noise(x * .06, 13) - 7 * noise(x * .17, 5) - 8 * Math.exp(-(((x - 400) / 34) ** 2)), x => 124 + noise(x * .04, 2) * 18, ['#140a2c', '#24144a', '#3a2464', '#5a3c88'], { fog: '#8c3c9c', fogK: .36 });
    /* 符文石碑 */
    const stele = (h, seed) => spr(26, h + 4, look, s => { s.poly([[4, h + 3], [6, 7], [13, 1], [20, 6], [22, h + 3]], { m: rk, bevel: 6, tex: TEX.rock(1.2) }); const r = rng(seed); for (let y = 11; y < h - 4; y += 7) for (let k = 0; k < 5; k++) { const x = 9 + Math.floor(r() * 7), dy = Math.floor(r() * 5); s.dots([[x, y + dy], [x + 1, y + dy], [x, y + dy + 1]], '#bff4ff', 1); } });
    for (const [x, y, h, sd] of [[330, 166, 56, 8], [356, 154, 32, 3]]) { shade(back, x, y, 18, 4, [6, 2, 20], .6); blit(back, stele(h, sd), x, y + 1); glow(add, x, y - h * .5, 20, h * .6, '#50c8ff', .3); }
    glow(add, 232, 204, 92, 26, '#a890ff', .2);
    /* 水晶叢與黑石 */
    const cluster = (m, k, seed) => spr(Math.round(62 * k), Math.round(72 * k), look, s => { const r = rng(seed), b = 68 * k; crystal(s, 14 * k, b, 34 * k, 6 * k, -10 * k, m, .55); crystal(s, 48 * k, b, 30 * k, 5.6 * k, 10 * k, m, .55); crystal(s, 28 * k, b, 64 * k, 8 * k, -2 * k, m, .6); crystal(s, 40 * k, b, 44 * k, 5.6 * k, 6 * k, m, .5); s.ell(31 * k, b, 24 * k, 4.6 * k, { m: rk, tex: TEX.rock(1) }); for (let i = 0; i < 3; i++) crystal(s, (10 + r() * 42) * k, b + 2 * k, (9 + r() * 8) * k, 2.6 * k, (r() - .5) * 8 * k, m, .7); });
    [[58, 204, 1.66, vio], [116, 164, .7, cy], [96, 232, .62, vio], [452, 160, .72, cy], [404, 226, .5, cy], [184, 134, .28, vio]].forEach(([x, y, k, m], i) => { const col = m === cy ? '#38c8f0' : '#b450ff'; shade(back, x, y, 36 * k, 7 * k, [6, 2, 20], .6); glow(add, x, y - 2, 56 * k, 15 * k, col, .45); blit(back, cluster(m, k, i), x, y + 3); glow(add, x, y - 34 * k, 48 * k, 52 * k, col, .3); });
    [[24, 214, 44, 30], [146, 228, 20, 12]].forEach(([x, y, w, h]) => blit(back, rock(look, rk, x, w, h), x, y));
    if (OX) {
      /* 西側：被鐵鍊拴住、浮在半空的巨晶 */
      for (const [x0, y0, x1, y1] of [[-124, 30, -66, 96], [-6, 22, -54, 96], [-112, 176, -68, 120], [-14, 168, -50, 118]]) { const n = Math.hypot(x1 - x0, y1 - y0) / 5 | 0; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n + Math.sin(i / n * 3.14) * 5; paint(back, (a, b) => { const u = (a - x) / (i % 2 ? 3.6 : 2), v = (b - y) / (i % 2 ? 2 : 3.6), d = u * u + v * v; return d < 1.3 && d > .25 ? hex(b < y ? '#a890d0' : '#54426e') : null; }, y - 5, y + 5); } }
      blit(back, spr(64, 112, look, s => { crystal(s, 32, 108, 104, 17, 1, vio, .75); crystal(s, 14, 96, 48, 7, -8, vio, .6); crystal(s, 50, 98, 56, 7, 9, cy, .6); s.poly([[8, 92], [56, 92], [44, 108], [32, 112], [20, 108]], { m: rk, bevel: 8, tex: TEX.rock(1.4) }); }), -60, 164); glow(add, -60, 104, 66, 74, '#b450ff', .5);
      shade(back, -60, 194, 40, 7, [6, 2, 20], .55); glow(add, -60, 192, 48, 14, '#b450ff', .45); blit(back, cluster(cy, .72, 31), -96, 226); glow(add, -96, 200, 34, 34, '#38c8f0', .35); blit(back, rock(look, rk, 71, 38, 24), -28, 234);
      /* 東側：古代石門，裡面是旋轉的藍光 */
      const gate = spr(96, 112, look, s => { for (const x of [6, 70]) { s.poly([[x, 110], [x + 2, 40], [x + 18, 40], [x + 20, 110]], { m: rk, bevel: 7, tex: TEX.rock(1.4) }); } s.poly([[8, 42], [16, 18], [34, 4], [62, 4], [80, 18], [88, 42], [72, 42], [64, 26], [56, 20], [40, 20], [32, 26], [24, 42]], { m: rk, bevel: 7, tex: TEX.rock(1.4) }); crystal(s, 48, 16, 14, 4, 0, cy, 1); for (const x of [15, 80]) for (let y = 52; y < 100; y += 9) s.dots([[x, y], [x + 1, y], [x, y + 1], [x + 2, y + 3], [x + 1, y + 3]], '#bff4ff', 1); });
      paint(back, (x, y) => { const v = (y - 154) / 44, u = (x - 540 - (noise(y * .11, 3) - .5) * 14) / (20 * Math.max(.15, 1 - v * v)); if (Math.abs(v) > 1 || y > 186) return null; const d = Math.abs(u); return d > 1 ? (d < 1.5 ? [24, 8, 52, .9 - (d - 1)] : null) : [...pick(P(['#0c0420', '#3c1468', '#8444d4', '#c078f8', '#f4e4ff']), 1 - d * 1.1 + (noise(x * .2, y * .08) - .5) * .6, x, y), .97]; }, 108, 188);
      shade(back, 540, 188, 58, 8, [6, 2, 20], .6); blit(back, gate, 540, 190); glow(add, 540, 150, 40, 56, '#9040e0', .45);
      blit(back, cluster(vio, .66, 33), 494, 222); glow(add, 494, 198, 34, 34, '#b450ff', .35); blit(back, stele(40, 5), 588, 214); glow(add, 588, 196, 18, 26, '#50c8ff', .3); blit(back, cluster(cy, .5, 34), 572, 238);
    }
    lip(back, x => 248 + Math.sin(x * .03) * 4 + noise(x * .09, 4) * 7, ['#a878d8', '#54427e'], ['#22183c', '#382a54', '#54426e'], ['#030108', '#080414', '#0f0822', '#191034', '#2a1c4c'], 8);
    paint(back, (x, y) => [180, 90, 220, .34 * clamp(1 - Math.abs(y - 124) / 18) * (.4 + noise(x * .02, y * .1))], 104, 142);
    glow(add, 236, 122, 150, 34, '#c060f0', .3); rays(add, 236, -30, [[90, 4.5, .18], [78, 2, .12], [103, 2.4, .1]], '#b878ff', 300);
    /* 右邊是黑石柱群，跟左邊的大水晶做出對比 */
    const pillar = (w, h, s) => spr(w, h, look, g => { for (const [x, hh, r] of [[w * .28, h * .66, w * .16], [w * .74, h * .48, w * .15], [w * .52, h - 2, w * .2]]) g.poly([[x - r * 1.3, h - 1], [x - r, h - hh * .86], [x - r * .2, h - hh], [x + r * .9, h - hh * .8], [x + r * 1.2, h - 1]], { m: rk, bevel: r * .9, tex: TEX.rock(1.5) }); crystal(g, w * .52, h * .34, h * .2, w * .06, 3, cy, 1); });
    shade(back, 442, 208, 44, 8, [6, 2, 20], .6); blit(back, pillar(72, 108, 2), 444, 210); glow(add, 448, 116, 26, 34, '#40c8f0', .3);
    blit(front, cluster(vio, 1.3, 21), 4 - OX, 290); blit(front, rock(look, rk, 61, 84, 44), 466 + OX, 288);
    blur(front, 2);
  }
};

export const DEFS = { sky: ruins, abyss };
