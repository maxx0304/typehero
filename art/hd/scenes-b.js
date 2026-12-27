// HD-2D 場景第二批：珊瑚海岸、熔岩火山、冰封雪原、天空遺跡、深淵裂谷。格式同 scenes-a.js。
import { sprite, noise, rng, TEX } from './core.js';
import { W, H, HZ, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, ground, project, scatter, glow, rays, pick, grad, render } from './scene.js';
import { lit, rock, tuft, ridge, shade, lip } from './scenes-props.js';

const P = list => list.map(hex);
const sky = (L, cols, h = 108) => { const C = P(cols); paint(L, (x, y) => grad(C, y / h), 0, HZ + 6); };
/* 雲：上緣受光、下緣轉暗 */
function cloud(L, cx, cy, rx, ry, cols, a = 1, k = 1) {
  const C = P(cols);
  paint(L, (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry, n = noise(x * .08 + k * 7, y * .13) * .8 + noise(x * .23, y * .28) * .35, d = 1.25 - u * u - (v > 0 ? v * v * 2.6 : v * v) - n * 1.1;
    return d <= 0 ? null : [...pick(C, clamp(v * .7 + .45 + u * .18 - n * .35), x, y), clamp(d * 4) * a];
  }, cy - ry * 2 | 0, cy + ry * 2);
}
const spr = (w, h, look, f) => { const s = sprite(w, h); f(s); return lit(s, look); };
/* 一根水晶（可發光） */
function crystal(s, x, base, h, w, lean, m, glowing) {
  const tx = x + lean, top = base - h;
  s.poly([[x - w, base], [x - w * .8 + lean * .6, top + w * 1.6], [tx, top], [x, base]], { m, bevel: 2, glow: glowing * .7, bias: .1, spec: .8 });
  s.poly([[x, base], [tx, top], [x + w * .8 + lean * .6, top + w * 1.4], [x + w, base]], { m, bevel: 2, glow: glowing * .35, bias: -.2 });
  s.tube([[tx, top + 1, .6], [x - w * .1 + lean * .2, base - h * .45, .8], [x, base - 1, .5]], { m: [m[0], m[0], m[0], m[1], m[2], m[3]], glow: .8, straight: true });
}

/* ───────── 珊瑚海岸（正午的藍綠海） ───────── */
const coast = {
  name: '珊瑚海岸', shade: '#3c4c96', vignette: .34,
  look: { dir: [.55, -.72, .42], amb: .36, dif: .8, rim: '#c8fff4', rimDir: [-.8, -.3], tint: '#ffe8b8', shadow: '#24407c' },
  fx: [{ type: 'twinkle', n: 46, c: ['#ffffff', '#d8fff8'], box: [10, 122, 300, 40], seed: 3 }, { type: 'mote', n: 18, c: ['#fff8d8'], box: [0, 90, 480, 140], seed: 8 }],
  build({ back, add, front }) {
    const look = coast.look;
    sky(back, ['#2f7fd4', '#54a8e6', '#8fd0ee', '#c8eee8', '#f4f8dc']);
    const cl = ['#ffffff', '#fdf4e8', '#cfe2f4', '#9fc2e8'];
    cloud(back, 70, 84, 96, 34, cl, 1, 1); cloud(back, 120, 100, 60, 16, cl, 1, 4); cloud(back, 260, 36, 46, 13, cl, 1, 2); cloud(back, 180, 66, 26, 7, cl, .9, 3); cloud(back, 280, 108, 40, 9, cl, .9, 7); cloud(back, 458, 104, 46, 12, cl, .9, 8);
    glow(add, 404, 16, 90, 80, '#fff2b8', .6); glow(add, 404, 16, 17, 17, '#ffffff', 1.3);
    /* 遠島與燈塔 */
    const far = layer(); ridge(far, x => 123 - 38 * Math.exp(-(((x - 338) / 40) ** 2)) - 20 * Math.exp(-(((x - 392) / 30) ** 2)), HZ + 1, ['#2f6c8a', '#3f8a94', '#62aa98', '#9cccA0'], { lightK: -1.4 });
    blit(far, spr(18, 46, look, s => { s.poly([[5, 45], [7, 12], [12, 12], [14, 45]], { m: 'white', bevel: 4 }); s.poly([[6, 26], [13, 26], [13, 33], [5.5, 33]], { m: 'red', bevel: 2 }); s.poly([[6, 12], [6, 7], [13, 7], [13, 12]], { m: 'gold', glow: .8, bevel: 1 }); s.poly([[4, 8], [9.5, 1], [15, 8]], { m: 'red', bevel: 2 }); }), 332, 93);
    haze(far, '#c4e8e8', .14);
    /* 遠方帆船 */
    blit(far, spr(30, 30, look, s => { s.poly([[3, 23], [27, 23], [22, 28], [8, 28]], { m: 'wood', bevel: 2 }); s.poly([[14, 2], [15, 22], [3, 21]], { m: 'white', bevel: 3 }); s.poly([[17, 6], [27, 21], [17, 21]], { m: 'orange', bevel: 3 }); }), 224, 126); over(back, blur(far, 1));
    /* 海：越遠越深藍，近岸透出沙色 */
    const shore = x => 154 + (x - 240) * -.07 + Math.sin(x * .028) * 6 + Math.sin(x * .09) * 2 - clamp((x - 300) / 180) * 14;
    const SEA = P(['#145a94', '#1a78ac', '#22a0bc', '#3cc4c0', '#7ce0c8', '#c4f4d8']);
    paint(back, (x, y) => {
      const s = shore(x); if (y >= s) return null;
      const d = (y - HZ) / (s - HZ), w = noise(x * .06 / (.3 + d), y * .9 / (.45 + d)), c = pick(SEA, d * .82 + (w - .5) * .5, x, y);
      if (w > .78 && d > .08) return mix(c, hex('#eafff6'), .6);
      if (Math.abs(x - 404) < 16 + (y - HZ) && noise(x * .35, y * 1.3) > .66) return hex('#f4fff0');
      return y < HZ + 2 ? mix(c, hex('#c8eee8'), .55) : c;
    }, HZ, 190);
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
    /* 珊瑚、貝殼、海星 */
    const coral = (m, seed, h) => spr(34, h + 4, look, s => { const R = rng(seed); const br = (x, y, a, l, r, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; s.tube([[x, y, r], [(x + ex) / 2 + R() * 3 - 1.5, (y + ey) / 2, r * .9], [ex, ey, r * .75]], { m, id: 'c' }); if (d) { br(ex, ey, a - .5 - R() * .3, l * .75, r * .75, d - 1); br(ex, ey, a + .5 + R() * .3, l * .72, r * .75, d - 1); } else s.ell(ex, ey, r, r, { m, bias: .14, id: 'c' }); }; br(17, h + 3, -1.57, h * .34, 3.2, 2); });
    const st = ['#fff4e0', '#e0c8b4', '#b49a9c', '#86708c', '#5c4e70', '#3a3254'];
    shade(back, 62, 208, 44, 8, [60, 56, 120], .4);
    blit(back, rock(look, st, 5, 48, 30), 54, 209); blit(back, coral('red', 4, 30), 32, 211); blit(back, coral('pink', 8, 22), 82, 214); blit(back, coral('orange', 2, 17), 68, 218);
    shade(back, 398, 215, 22, 4, [60, 56, 120], .4); blit(back, rock(look, st, 14, 26, 15), 396, 216); blit(back, coral('purple', 6, 20), 414, 218);
    const star = m => spr(18, 12, look, s => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; s.tube([[9, 6, 2.6], [9 + Math.cos(a) * 8, 6 + Math.sin(a) * 5, .7]], { m, id: 's' }); } s.dots([[9, 6], [9, 3], [12, 6], [6, 6]], '#fff0c0', 0); });
    const shell = spr(12, 10, look, s => s.part(0, 0, 11, 9, (x, y) => { const u = (x - 6) / 6, v = (y - 8) / 7, d = u * u + v * v; return d > 1 || v > .1 ? null : { n: [u + Math.sin(Math.atan2(v, u) * 14) * .35, v, Math.sqrt(1 - d)], u, v }; }, { m: 'pink', spec: .6 }));
    [[150, 222, 'orange'], [352, 196, 'pink'], [322, 238, 'red']].forEach(([x, y, m]) => blit(back, star(m), x, y));
    [[178, 236], [366, 228]].forEach(([x, y]) => blit(back, shell, x, y));
    const R2 = rng(88); for (let i = 0; i < 46; i++) { const x = R2() * 480, y = shore(x) + 9 + R2() * 7; put(back, x, y, hex(i % 3 ? '#fff6e0' : '#8c6470')); put(back, x + 1, y, hex('#c89a80')); }
    scatter(160, 33, (sx, sy, s, R) => { if (sy < shore(sx) + 18 || s < .5) return; const c = R() > .5 ? '#a8785c' : '#fff2d4'; put(back, sx, sy, hex(c)); if (s > 1) put(back, sx + 1, sy, hex('#8a6068')); });
    /* 漂流木 */
    shade(back, 138, 201, 30, 4, [60, 56, 120], .34);
    blit(back, spr(64, 18, look, s => { const m = ['#f6e8d0', '#d2b898', '#a8907c', '#7c686c', '#54485c', '#342e48']; s.tube([[4, 13, 4.5], [24, 10, 4], [46, 12, 3.2], [61, 11, 1.6]], { m, tex: TEX.wood(2.4) }); s.tube([[30, 10, 2.4], [38, 3, 1.4], [42, 1, .6]], { m }); s.ell(4, 13, 2.4, 4, { m: 'wood', flat: .8 }); }), 138, 203);
    const chest = spr(30, 24, look, s => { s.poly([[2, 23], [2, 11], [28, 11], [28, 23]], { m: 'wood', bevel: 3, tex: TEX.wood(1.5) }); s.poly([[2, 11], [3, 5], [8, 2], [22, 2], [27, 5], [28, 11]], { m: 'copper', bevel: 5 }); for (const x of [6, 22]) s.poly([[x, 23], [x, 3], [x + 3, 3], [x + 3, 23]], { m: 'gold', bevel: 1.5 }); s.poly([[13, 9], [18, 9], [18, 16], [13, 16]], { m: 'gold', bevel: 2, spec: 1 }); s.dots([[15, 12], [15, 13]], '#4a2410', 0); });
    shade(back, 344, 176, 20, 4, [60, 56, 120], .42); blit(back, chest, 340, 178);
    const crab = spr(26, 16, look, s => { for (const q of [-1, 1]) { for (let i = 0; i < 3; i++) s.tube([[13 + q * 5, 10 + i], [13 + q * (9 + i), 11 + i * 2]].map(p => [...p, 1]), { m: 'red', bias: -.2 }); s.tube([[13 + q * 5, 9, 1.4], [13 + q * 9, 5, 1.6]], { m: 'red' }); s.ell(13 + q * 10, 4, 2.8, 2.6, { m: 'orange' }); } s.ell(13, 10, 7, 4.6, { m: 'orange', spec: .6 }); s.dots([[11, 6], [15, 6]], '#2a1020', 0); });
    shade(back, 126, 236, 14, 3, [60, 56, 120], .4); blit(back, crab, 124, 237);
    paint(back, (x, y) => { const d = y - shore(x); return d > 2 && d < 11 && noise(x * .06, y * .8) > .55 ? [170, 222, 240, .42 * (1 - d / 14)] : null; }, 140, 200);
    const RG = rng(61); [[24, 196, 9], [106, 210, 7], [440, 206, 9], [466, 224, 11], [374, 184, 6]].forEach(([x, y, s]) => tuft(back, x, y, s, ['#2c6a58', '#4a9a5c', '#b4d870'], RG, 9));
    lip(back, x => 250 + Math.sin(x * .03) * 3 + noise(x * .08, 3) * 4, ['#fff4cc', '#e8c88c'], ['#a87c68', '#c89c70', '#ecc88c'], ['#2c2244', '#4a3450', '#6e4c54', '#96685c', '#b88a64'], 5);
    rays(add, 414, -12, [[108, 5, .16], [124, 3, .14], [140, 6, .12]], '#fff4c8', 380);
    glow(add, 230, 198, 190, 66, '#fff0b0', .12);
    const leaf = spr(150, 80, look, s => { for (const [a, l] of [[3.14, 130], [2.6, 100], [1.95, 66]]) { let px = 148, py = 4; for (let j = 1; j <= 14; j++) { const t = j / 14, x = 148 + Math.cos(a) * l * t, y = 4 + Math.sin(a) * l * t * .6 + t * t * 24; for (const q of [-1, 1]) s.tube([[x, y, 3.6 * (1 - t) + 1], [x + Math.cos(a + q * .9) * 19 * (1 - t * .6), y + Math.sin(a + q * .9) * 12 + 11 * (1 - t * .5), .4]], { m: 'leaf', bias: q * .08 - .1, id: 'p' + a }); s.tube([[px, py, 1.4], [x, y, 1.2]], { m: 'gold', bias: -.3 }); px = x; py = y; } } });
    blit(front, leaf, 482, -6, { ax: 1, ay: 0 });
    blit(front, coral('red', 12, 44), 18, 284, { s: 2 }); blit(front, rock(look, reef, 21, 70, 34), 468, 284);
    blur(front, 2);
  }
};

/* ───────── 熔岩火山（暗紅天、地裂發光） ───────── */
const volcano = {
  name: '熔岩火山', shade: '#2a0c30', vignette: .52,
  look: { dir: [-.5, -.6, .5], amb: .3, dif: .72, rim: '#ffb040', rimDir: [.8, -.2], tint: '#fff0e8', shadow: '#2a1040' },
  fx: [{ type: 'rise', n: 46, c: ['#ffd94a', '#ff9626', '#ff5a1e'], box: [0, 60, 480, 200], seed: 5 }, { type: 'flame', n: 1, c: ['#ff7a20'], box: [356, 40], r: 34 }],
  build({ back, add, front }) {
    const look = volcano.look;
    sky(back, ['#160a24', '#34102e', '#701c30', '#b8402c', '#f08438']);
    const smoke = ['#c86048', '#7c3444', '#4a2038', '#2a1430'];
    [[354, 26, 40, 18], [398, 8, 70, 20], [330, -2, 50, 16]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, smoke, .95, i));
    [[60, 22, 90, 14], [180, 46, 60, 7], [20, 68, 70, 8]].forEach(([x, y, rx, ry], i) => cloud(back, x, y, rx, ry, smoke, .85, i + 5));
    const far = layer(); ridge(far, x => 98 + Math.sin(x * .045) * 9 + Math.sin(x * .13) * 5 + noise(x * .07, 1) * 10 - 5, HZ + 4, ['#3c1834', '#541e38', '#70283a', '#943840'], { lightK: -1.2, rough: 1.6 });
    haze(far, '#e07038', (x, y) => clamp((y - 92) / 30) * .7); over(back, blur(far, 1));
    /* 主火山與熔岩流 */
    const cone = layer(), top = x => { const d = Math.abs(x - 356); return d < 18 ? 45 - (d - 18) * .1 + Math.sin(x * .8) * 2 : 45 + (d - 18) ** .93 * .86; };
    ridge(cone, top, HZ + 5, ['#20102a', '#32162e', '#4a1e32', '#6c2a34', '#8c3a38'], { lightK: -.7, rough: .9, rim: '#e86830' });
    /* 山溝：斜斜的稜線讓山有體積 */
    paint(cone, (x, y) => { if (!cone[(y * W + x) * 4 + 3]) return null; const u = (x - 356) / (y - 20), g = noise(u * 7, y * .03); return g > .64 ? [150, 60, 52, .45] : g < .36 ? [18, 6, 24, .5] : null; }, 48, HZ + 5);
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
      const far = clamp((172 - y) / 40), calm = clamp(1.3 - Math.hypot((x - 240) / 105, (y - 194) / 40));
      if (rv < 16) c = pick(LV, 1 - rv / 19 + (noise(wx * .1, wz * .07) - .5) * .9, x, y);
      else if (edge < .07 * (1 - far) * (1 - calm) && noise(wx * .02 + 4, wz * .012) > .4) c = pick(LV, .7 - edge * 6 - (Math.abs(x - 240) < 90 && y > 170 ? .25 : 0), x, y);
      else c = pick(G, .34 + (id - .5) * .45 + (n - .5) * .4 - calm * .2 + (edge < .16 ? -.22 : edge < .24 ? .2 : 0) * (1 - far) + clamp(1 - Math.hypot((x - 240) / 170, (y - 204) / 60)) * .2 + clamp(1 - (rv - 16) / 26) * .42, x, y);
      return mix(mix(c, hex('#200c22'), rv >= 16 ? calm * clamp((y - 165) / 30) * .28 : 0), hex('#c8542c'), clamp((150 - y) / 32) * .65);
    });
    for (let y = 126; y < 252; y += 6) { const z = 14400 / (y - HZ); for (const wx of [Math.sin(z * .02) * 38 + (z - 100) * .1 - 108, 138 + Math.sin(z * .016 + 2) * 46]) { const [sx] = project(wx, z); glow(add, sx, y, 8 + (y - HZ) * .24, 3 + (y - HZ) * .09, '#ff5a1e', .15); } }
    /* 黑岩柱與火晶 */
    const bs = ['#f0a070', '#9c5450', '#643648', '#42243c', '#2a1630', '#180c20'], fire = ['#fffbd0', '#ffd94a', '#ff9626', '#ee4f1e', '#a3241f', '#54162a'];
    const spire = (seed, w, h) => spr(w, h, look, s => { const R = rng(seed); [[w * .28, h * .62, w * .2], [w * .72, h * .5, w * .18], [w * .5, h * .96, w * .24]].forEach(([x, hh, r]) => { s.poly([[x - r * 1.3, h - 1], [x - r * .7, h - hh * .7], [x - r * .1 + R() * 4, h - hh], [x + r * .7, h - hh * .55], [x + r * 1.3, h - 1]], { m: bs, bevel: r, tex: TEX.rock(1.4) }); }); s.shade(0, h - 14, w, h, (x, y) => (y - h + 14) * .022); });
    [[24, 196, 76, 112, 3], [462, 190, 68, 96, 8], [112, 150, 30, 36, 5], [318, 138, 22, 24, 12], [414, 160, 36, 44, 17]].forEach(([x, y, w, h, s]) => { shade(back, x, y - 1, w * .62, 6, [16, 4, 24], .6); blit(back, spire(s, w, h), x, y); if (w > 28) { let px = x - w * .06, py = y - h * .7; for (let k = 0; k < h * .66; k++) { px += (noise(k * .3, s) - .5) * 2.6; py++; put(back, px, py, pick(LV, .75 - Math.abs(k / h - .35), px | 0, py | 0)); if (k % 9 === 0) glow(add, px, py, 7, 7, '#ff5a1e', .2); } } });
    const gems = (seed, k) => spr(Math.round(46 * k), Math.round(44 * k), look, s => { const b = 43 * k; crystal(s, 13 * k, b, 24 * k, 5 * k, -5 * k, fire, 1); crystal(s, 34 * k, b, 20 * k, 4.6 * k, 7 * k, fire, 1); crystal(s, 23 * k, b, 40 * k, 6.4 * k, 2 * k, fire, 1); });
    [[78, 210, 1], [404, 200, .8], [352, 152, .42]].forEach(([x, y, k]) => { blit(back, gems(1, k), x, y); glow(add, x, y - 18 * k, 40 * k, 34 * k, '#ff7a20', .55); blit(back, rock(look, bs, 6 + x, Math.round(34 * k), Math.round(15 * k)), x - 12 * k, y + 3); });
    blit(back, rock(look, bs, 40, 30, 20), 398, 230); blit(back, rock(look, bs, 41, 18, 12), 112, 232);
    const edge = x => 249 + Math.sin(x * .035 + 1) * 3 + noise(x * .09, 2) * 6;
    lip(back, edge, ['#c8603c', '#6c2e34'], ['#2a1630', '#42243c', '#643648'], ['#0c0614', '#160c1e', '#24102a', '#381830', '#54222c'], 4);
    paint(back, (x, y) => y > edge(x) + 3 && Math.abs(noise(x * .045, y * .09) - .5) < .025 ? pick(LV, .75 - (y - edge(x)) / 40, x, y) : null, 250);
    paint(back, (x, y) => [255, 128, 60, .3 * clamp(1 - Math.abs(y - 122) / 16) * (.4 + noise(x * .02, y * .1))], 104, 140);
    glow(add, 240, 124, 260, 24, '#ff6a20', .2); glow(add, 240, 262, 300, 30, '#ff4a10', .2);
    blit(front, spire(30, 90, 84), 2, 292); blit(front, spire(33, 76, 66), 482, 290);
    blur(front, 2);
  }
};

/* ───────── 冰封雪原（黃昏藍紫天與極光） ───────── */
const snow = {
  name: '冰封雪原', shade: '#3a4ca8', vignette: .4,
  look: { dir: [-.7, -.52, .46], amb: .4, dif: .72, rim: '#a8f0ff', rimDir: [.8, -.4], tint: '#ffe0d0', shadow: '#24387c' },
  fx: [{ type: 'fall', n: 110, c: ['#ffffff', '#dcecff'], box: [0, 0, 480, 270], seed: 12 }, { type: 'twinkle', n: 24, c: ['#ffffff'], box: [0, 130, 480, 110], seed: 7 }],
  build({ back, add, front }) {
    const look = snow.look, R = rng(19);
    sky(back, ['#141c4c', '#27337a', '#5a5aa8', '#b084bc', '#ffc4a8']);
    for (let i = 0; i < 90; i++) { const x = R() * 480, y = R() * 60; put(back, x, y, [230, 240, 255], .3 + R() * .6); }
    for (const [y0, amp, a, ph, col] of [[36, 13, .9, 0, '#5affc0'], [56, 9, .6, 2.4, '#8ab8ff']]) paint(add, (x, y) => { const base = y0 + Math.sin(x * .016 + ph) * amp + Math.sin(x * .047 + ph) * 4, d = base - y; if (d < -4 || d > 36) return null; const k = a * (d < 0 ? 1 + d / 4 : 1 - d / 36) * (.35 + noise(x * .13 + ph, 1) * .9) * clamp(noise(x * .01 + ph, 3) * 2 - .3); return [...hex(col).map(v => v * k), k]; }, 0, 80);
    const peaks = (base, list, cols, snowC, fog, k) => {
      const L = layer(), top = x => Math.min(base, ...list.map(([px, py, s]) => py + Math.abs(x - px) * s + (noise(x * .11, px) - .5) * 7));
      ridge(L, top, HZ + 6, cols, { lightK: .7, rough: 1.3 });
      paint(L, (x, y) => { if (!L[(y * W + x) * 4 + 3]) return null; const t = top(x), lim = t + 10 + noise(x * .13, y * .05) * 18 + Math.sin(x * .5) * 3; return y < lim && y < base - 6 ? hex(snowC[top(x - 4) > top(x + 4) ? 0 : 1]) : null; }, 0, HZ);
      haze(L, fog, (x, y) => clamp((y - 80) / 40) * k); over(back, L);
    };
    peaks(108, [[60, 54, .72], [150, 76, .62], [330, 46, .8], [430, 66, .7]], ['#47508e', '#57609e', '#6a72ae', '#8288c0'], ['#ffd8d0', '#8c98d8'], '#d8a4c4', .7);
    peaks(118, [[0, 92, .5], [224, 100, .42], [398, 94, .55], [488, 84, .6]], ['#38498a', '#465a9e', '#5c74b4', '#7c94cc'], ['#fff0e4', '#a4bcec'], '#c4b4dc', .6);
    const SN = P(['#6470b4', '#8494cc', '#a8bce4', '#ccdcf4', '#e8f0fc', '#fffcf4']);
    ground(back, (wx, wz, x, y) => {
      const n = noise(wx * .016, wz * .011), m = noise(wx * .07, wz * .05), drift = Math.sin(wz * .055 + noise(wx * .012, wz * .006) * 9);
      const sun = clamp(1.1 - Math.hypot((x - 190) / 250, (y - 196) / 84)), lake = Math.hypot((wx - 128) / 74, (wz - 225) / 72) + (m - .5) * .4;
      if (lake < 1) { const ref = noise(x * .06, y * .7); return lake > .86 ? hex('#e8f8ff') : mix(pick(P(['#2c5490', '#3c78b0', '#5ca4cc', '#94d0e4', '#ccf0f4']), .3 + (ref - .5) * .5 + clamp(1.1 - lake) * -.1 + (y - 160) / 180 + (noise(x * .09 + y * .16, 2) > .7 ? .3 : 0), x, y), hex('#c4b4dc'), clamp((146 - y) / 26) * .6); }
      let t = .5 + (n - .5) * .55 + (m - .5) * .25 + sun * .3 + (drift > .82 ? .16 : drift < -.82 ? -.14 : 0);
      if (lake < 1.12) t -= .2;
      return mix(pick(SN, t + (noise(x * .9, y * .9) > .86 ? .14 : 0), x, y), hex('#c8b0d4'), clamp((148 - y) / 32) * .75);
    });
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
    haze(woods, '#c0aad0', .4); over(back, blur(woods, 1));
    [[92, 152, 56, 4], [118, 140, 36, 5], [50, 176, 108, 1], [424, 158, 70, 2], [458, 186, 118, 3], [388, 138, 34, 6]].forEach(([x, y, h, s]) => { shade(back, x + h * .2, y, h * .46, h * .07 + 1, [50, 66, 150], .55); blit(back, pine(h, s), x, y + 1); });
    /* 冰晶與積雪石頭 */
    const ice = ['#ffffff', '#d4fbff', '#8ce4f8', '#4cb0e4', '#3474bc', '#284c8c'];
    const cluster = k => spr(Math.round(48 * k), Math.round(46 * k), look, s => { const b = 45 * k; crystal(s, 12 * k, b, 24 * k, 5 * k, -7 * k, ice, .5); crystal(s, 36 * k, b, 22 * k, 4.6 * k, 8 * k, ice, .5); crystal(s, 24 * k, b, 42 * k, 6.6 * k, -1, ice, .6); s.ell(24 * k, b, 18 * k, 3 * k, { m: white }); });
    [[106, 206, 1], [390, 198, .76], [150, 156, .4]].forEach(([x, y, k]) => { shade(back, x + 6 * k, y, 24 * k, 5 * k, [50, 66, 150], .5); blit(back, cluster(k), x, y); glow(add, x, y - 20 * k, 34 * k, 32 * k, '#60d0ff', .34); });
    const snowRock = (seed, w, h) => spr(w, h, look, s => { s.poly([[1, h - 1], [w * .12, h * .45], [w * .4, h * .2], [w * .75, h * .28], [w - 1, h - 1]], { m: 'stone', bevel: h * .4, tex: TEX.rock(1) }); s.ell(w * .48, h * .36, w * .36, h * .24, { m: white }); s.ell(w * .28, h * .5, w * .16, h * .14, { m: white }); s.ell(w * .5, h - 1, w * .48, h * .12, { m: white, bias: -.1 }); });
    [[414, 218, 36, 24], [74, 228, 28, 18], [296, 141, 20, 13]].forEach(([x, y, w, h]) => { shade(back, x + 5, y, w * .7, 4, [50, 66, 150], .5); blit(back, snowRock(x, w, h), x, y); });
    const RT = rng(73); [[140, 232], [350, 236], [34, 214], [300, 130], [446, 226], [192, 244]].forEach(([x, y]) => tuft(back, x, y, 11, ['#6a5464', '#a8846c', '#f0d8a8'], RT, 14));
    lip(back, x => 249 + Math.sin(x * .025) * 3 + noise(x * .06, 6) * 5, ['#ffffff', '#dce8fc'], ['#8494cc', '#bcccf0', '#f4f8ff'], ['#101434', '#1c2454', '#2c3c74', '#465c98', '#6c84bc'], 10);
    paint(back, (x, y) => [224, 200, 230, .32 * clamp(1 - Math.abs(y - 125) / 16) * (.4 + noise(x * .02, y * .1))], 108, 142);
    rays(add, -30, 40, [[14, 4, .14], [26, 3, .12], [38, 5, .1]], '#ffd0c0', 420); glow(add, -10, 100, 130, 80, '#ffb0a0', .3);
    blit(front, pine(132, 8), 0, 318); blit(front, pine(96, 9), 486, 292); blit(front, snowRock(3, 90, 40), 46, 288); blit(front, snowRock(4, 76, 32), 430, 286);
    blur(front, 2);
  }
};

/* ───────── 天空遺跡（雲海上的白石平台） ───────── */
const ruins = {
  name: '天空遺跡', shade: '#4a4a9c', vignette: .34,
  look: { dir: [-.55, -.72, .42], amb: .38, dif: .78, rim: '#fff0b0', rimDir: [.8, -.4], tint: '#fff0d0', shadow: '#34408c' },
  fx: [{ type: 'twinkle', n: 34, c: ['#ffffff', '#ffe9a0'], box: [20, 40, 440, 190], seed: 14 }, { type: 'fall', n: 7, c: ['#ffffff', '#fff0c8'], box: [0, 0, 480, 250], seed: 2 }],
  build({ back, add, front }) {
    const look = ruins.look, mar = ['#fffef2', '#f4ead0', '#d8cab8', '#aa9ca8', '#77709a', '#48467a'], gold = 'gold';
    sky(back, ['#2c5cc0', '#4c8ce0', '#8cc0f0', '#d4e8f8', '#ffeed0'], 150);
    glow(add, 96, 20, 100, 80, '#fff0b8', .55); glow(add, 96, 20, 16, 16, '#ffffff', 1.2);
    /* 雲海：三層，越近越大朵 */
    const CL = ['#ffffff', '#f8eee8', '#ccd8f4', '#98aade'];
    [[116, 14, 36, 8, 1], [132, 20, 58, 15, 2], [160, 25, 82, 20, 3]].forEach(([y, n, rx, ry, k]) => { const L = layer(), R = rng(k * 9); for (let i = 0; i < 480 / rx + 3; i++) cloud(L, i * rx - 10 + R() * 14, y + R() * 8 - (k > 1 && i % 3 === 0 ? 7 : 0), rx * (.8 + R() * .5), ry * (.8 + R() * .5), CL, 1, i + k * 11); paint(L, (x, yy) => yy > y + 4 ? hex(k === 3 ? '#8c9cd8' : '#b4c4ec') : null, y + 4, H); over(back, blur(L, k === 3 ? 0 : 1)); });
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
    [[54, 208, 132, 0, 3], [116, 172, 66, 1, 5], [382, 168, 74, 0, 7], [446, 214, 100, 1, 9]].forEach(([x, y, h, b, s]) => { shade(back, x + 18, y, 34, 5, [52, 56, 130], .5); blit(back, column(h, b, s), x, y + 2); });
    const block = (seed, w, h) => spr(w, h, look, s => { s.poly([[1, h - 1], [2, h * .3], [w * .68, h * .12], [w * .72, h - 1]], { m: mar, bevel: 3, tex: TEX.rock(.8) }); s.poly([[w * .72, h - 1], [w * .68, h * .12], [w - 2, h * .42], [w - 1, h - 1]], { m: mar, bevel: 2, bias: -.2 }); s.tube([[5, h * .55, 1], [w * .55, h * .48, 1]], { m: gold }); });
    [[404, 224, 30, 18], [424, 232, 17, 11], [92, 222, 24, 14], [150, 156, 18, 11]].forEach(([x, y, w, h]) => { shade(back, x + 5, y, w * .7, 4, [52, 56, 130], .45); blit(back, block(x, w, h), x, y); });
    const RG = rng(9); [[132, 210], [346, 230], [24, 222], [420, 168], [176, 147], [300, 148]].forEach(([x, y]) => tuft(back, x, y, 8, ['#2f6a54', '#5a9c50', '#c4dc70'], RG, 10));
    lip(back, x => 248 + (noise(x * .05, 9) > .6 ? 4 : 0) + noise(x * .2, 3) * 2, ['#fffcec', '#d8ccc0'], ['#aa9ca8', '#d8cab8', '#f4ead0'], ['#28245c', '#3c3870', '#565490', '#7c78a8', '#a49cb8'], 3);
    paint(back, (x, y) => y > 253 && (x % 34 < 1 || y === 260) ? [40, 36, 96, .7] : null, 253);
    rays(add, 70, -20, [[34, 4, .2], [48, 2.6, .24], [62, 6, .18], [84, 3, .12]], '#fff4c0', 400); glow(add, 220, 196, 180, 62, '#fff0b0', .1);
    const R = rng(5); for (let i = 0; i < 2; i++) cloud(front, i ? 488 : -6, 272, 90, 30, ['#ffffff', '#f0ecfc', '#c4d0f4', '#8c9cd8'], .94, i + 30);
    const vine = spr(96, 110, look, s => { for (const [x, h] of [[70, 100], [84, 62], [52, 46], [92, 80]]) for (let y = 0; y < h; y += 3) { const px = x + Math.sin(y * .09 + x) * 5; s.tube([[px, y, .8], [x + Math.sin((y + 3) * .09 + x) * 5, y + 3, .8]], { m: 'leaf' }); if (R() > .25) s.ell(px + (y % 6 ? 4 : -4), y, 4, 2.8, { m: 'leaf', rot: y % 6 ? 30 : -30, bias: -.05 }); } });
    blit(front, vine, 484, -8, { ax: 1, ay: 0 });
    blur(front, 2);
  }
};

/* ───────── 深淵裂谷（紫黑虛空與發光水晶） ───────── */
const abyss = {
  name: '深淵裂谷', shade: '#10062c', vignette: .55,
  look: { dir: [-.45, -.68, .5], amb: .3, dif: .76, rim: '#d888ff', rimDir: [.8, -.3], tint: '#c8c0ff', shadow: '#1c0c48' },
  fx: [{ type: 'rise', n: 34, c: ['#d8a0ff', '#8ce8ff'], box: [0, 60, 480, 200], seed: 15 }, { type: 'twinkle', n: 30, c: ['#ffffff', '#c8a0ff'], box: [0, 0, 480, 100], seed: 4 }],
  build({ back, add, front }) {
    const look = abyss.look, R = rng(77), rk = ['#c8a8e8', '#80689c', '#54426e', '#382a54', '#22183c', '#130c28'];
    const vio = ['#ffffff', '#ecc4ff', '#c078f8', '#8444d4', '#542494', '#32145c'], cy = ['#ffffff', '#c4fcff', '#5ce4f4', '#2498c8', '#1c5494', '#14285c'];
    sky(back, ['#07041a', '#120830', '#261050', '#4c1c74', '#8c3c9c'], 124);
    for (let i = 0; i < 110; i++) put(back, R() * 480, R() * 90, [220, 200, 255], .2 + R() * .6);
    paint(back, (x, y) => { const n = noise(x * .012, y * .03) * .7 + noise(x * .045, y * .08) * .3; return n > .52 ? [150, 70, 200, (n - .52) * 1.5] : null; }, 0, 100);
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
    const arch = spr(150, 52, look, s => { s.tube([[4, 51, 7], [20, 22, 5], [62, 8, 4], [110, 14, 5], [138, 34, 5.5], [146, 51, 7]], { m: rk, tex: TEX.rock(1.6) }); for (const [x, y, h] of [[42, 14, 12], [84, 12, 17], [104, 15, 9]]) crystal(s, x, y + h, -1 * -h, 2.6, 1, vio, 1); });
    const AL = layer(); blit(AL, arch, 130, 121); haze(AL, '#6c2c9c', .3); over(back, blur(AL, 1));
    /* 裂開的地面 */
    const G = P(['#0c0720', '#170e32', '#261a48', '#3a2a62', '#54427e', '#74609c']), GL = P(['#4c1c8c', '#8c3cd8', '#c87cff', '#f0d0ff']);
    ground(back, (wx, wz, x, y) => {
      const far = clamp((168 - y) / 40), n = noise(wx * .025, wz * .018), m = noise(wx * .13, wz * .09), calm = clamp(1.3 - Math.hypot((x - 240) / 130, (y - 202) / 48));
      const crack = Math.abs(noise(wx * .017 + noise(wz * .04, 3) * .5, wz * .012) - .5), fine = Math.abs(noise(wx * .06 + 5, wz * .045) - .5);
      if (crack < .026 * (1 - calm * .85) * (1 - far) * clamp((244 - y) / 22)) return pick(GL, 1 - crack / .03 - far * .4, x, y);
      const t = .28 + (n - .5) * .6 + (m - .5) * .4 + calm * .24 + (crack < .06 ? .22 * (1 - far) : 0) - (fine < .022 ? .28 : fine < .045 ? -.1 : 0) * (1 - far);
      return mix(pick(G, t, x, y), hex('#8c3c9c'), far * .7);
    });
    /* 符文石碑 */
    const stele = (h, seed) => spr(26, h + 4, look, s => { s.poly([[4, h + 3], [6, 7], [13, 1], [20, 6], [22, h + 3]], { m: rk, bevel: 6, tex: TEX.rock(1.2) }); const r = rng(seed); for (let y = 11; y < h - 4; y += 7) for (let k = 0; k < 5; k++) { const x = 9 + Math.floor(r() * 7), dy = Math.floor(r() * 5); s.dots([[x, y + dy], [x + 1, y + dy], [x, y + dy + 1]], '#bff4ff', 1); } });
    for (const [x, y, h, sd] of [[168, 162, 46, 3], [318, 170, 54, 8]]) { shade(back, x, y, 18, 4, [6, 2, 20], .6); blit(back, stele(h, sd), x, y + 1); glow(add, x, y - h * .5, 20, h * .6, '#50c8ff', .3); }
    glow(add, 232, 204, 92, 26, '#a890ff', .2);
    /* 水晶叢與黑石 */
    const cluster = (m, k, seed) => spr(Math.round(62 * k), Math.round(72 * k), look, s => { const r = rng(seed), b = 68 * k; crystal(s, 14 * k, b, 34 * k, 6 * k, -10 * k, m, .55); crystal(s, 48 * k, b, 30 * k, 5.6 * k, 10 * k, m, .55); crystal(s, 28 * k, b, 64 * k, 8 * k, -2 * k, m, .6); crystal(s, 40 * k, b, 44 * k, 5.6 * k, 6 * k, m, .5); s.ell(31 * k, b, 24 * k, 4.6 * k, { m: rk, tex: TEX.rock(1) }); for (let i = 0; i < 3; i++) crystal(s, (10 + r() * 42) * k, b + 2 * k, (9 + r() * 8) * k, 2.6 * k, (r() - .5) * 8 * k, m, .7); });
    [[58, 200, 1.5, vio], [436, 188, 1.24, cy], [120, 160, .62, cy], [366, 150, .5, vio], [92, 232, .66, vio], [404, 228, .55, cy], [184, 134, .28, vio]].forEach(([x, y, k, m], i) => { const col = m === cy ? '#38c8f0' : '#b450ff'; shade(back, x, y, 36 * k, 7 * k, [6, 2, 20], .6); glow(add, x, y - 2, 56 * k, 15 * k, col, .45); blit(back, cluster(m, k, i), x, y + 3); glow(add, x, y - 34 * k, 48 * k, 52 * k, col, .3); });
    [[24, 214, 44, 30], [462, 208, 40, 34], [356, 214, 22, 15], [146, 228, 20, 12]].forEach(([x, y, w, h]) => blit(back, rock(look, rk, x, w, h), x, y));
    lip(back, x => 248 + Math.sin(x * .03) * 4 + noise(x * .09, 4) * 7, ['#a878d8', '#54427e'], ['#22183c', '#382a54', '#54426e'], ['#030108', '#080414', '#0f0822', '#191034', '#2a1c4c'], 8);
    paint(back, (x, y) => [180, 90, 220, .34 * clamp(1 - Math.abs(y - 124) / 18) * (.4 + noise(x * .02, y * .1))], 104, 142);
    glow(add, 236, 122, 150, 34, '#c060f0', .3); rays(add, 236, -30, [[90, 4.5, .18], [78, 2, .12], [103, 2.4, .1]], '#b878ff', 300);
    blit(front, cluster(vio, 1.3, 21), 4, 290); blit(front, cluster(cy, 1.05, 22), 478, 288);
    blur(front, 2);
  }
};

export const DEFS = { coast, volcano, snow, sky: ruins, abyss };
export const HS = Object.fromEntries(Object.entries(DEFS).map(([k, d]) => [k, () => render(d)]));
