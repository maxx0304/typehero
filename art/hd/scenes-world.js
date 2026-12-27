// HD-2D 世界地圖：七區浮在海上的立體手繪地圖，點位照 data/bigmap.js、順序照 data/regions.js，匯出 HOTS（各區點擊範圍）。
import { rng, TEX } from './core.js';
import { noise, W, H, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, glow, rays, pick, grad, render } from './scene.js';
import { sprite, lit, foliage, rock, tuft, flower, shade, P, cloud, spr, crystal } from './scenes-props.js';
import { BIGMAP as M } from '../../data/bigmap.js';
import { REGIONS } from '../../data/regions.js';

export const toScreen = ([x, y]) => [Math.round(30 + (x - 20) * 2.1), Math.round(36 + (y - 20) * 1.52)];
const SITE = Object.fromEntries(Object.entries(M.sites).map(([k, v]) => [k, toScreen(v)]));
const HOME = toScreen(M.village);
/* [寬, 高, 站牌以上高度]：要包住該區最高的地標 */
const BOX = { grass: [66, 56, 40], forest: [70, 62, 46], coast: [80, 56, 40], volcano: [76, 82, 68], snow: [88, 66, 54], sky: [78, 70, 52], abyss: [68, 62, 40], village: [56, 36, 26] };
const hot = (id, name, [x, y]) => { const [w, h, up] = BOX[id]; return { id, name, x: Math.round(clamp(x - w / 2, 0, W - w)), y: Math.round(clamp(y - up, 0, H - h)), w, h }; };
export const HOTS = [...Object.keys(REGIONS).map(k => hot(k, REGIONS[k].name, SITE[k])), hot('village', '獵人村', HOME)];

/* 陸地：跟舊大地圖一樣扭一扭的橢圓，多兩塊放雪原與村子（天空遺跡浮在空中，不算陸地） */
const warp = (x, y) => [x + 8 * Math.sin(y * .07 + 1) + 5 * Math.sin(y * .13) + (noise(x * .2, y * .2) - .5) * 6, y + 8 * Math.sin(x * .06) + 5 * Math.sin(x * .11 + 2) + (noise(x * .2 + 9, y * .2) - .5) * 6];
const BLOB = [[118, 104, 108, 58], [104, 50, 42, 26], [50, 144, 32, 20], [196, 92, 32, 30]];
const landAt = (sx, sy) => { const [x, y] = warp((sx - 30) / 2.1 + 20, (sy - 36) / 1.52 + 20); return BLOB.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1); };
const biomeAt = (x, y) => { const wx = x + (noise(x * .05, y * .05) - .5) * 36, wy = y + (noise(x * .05 + 5, y * .05) - .5) * 30; let best, bd = 1e9; for (const [k, [sx, sy]] of Object.entries(SITE)) { if (k === 'sky') continue; const d = Math.hypot(wx - sx, (wy - sy) * 1.3); if (d < bd) { bd = d; best = k; } } return best; };
/* 離別的生態區多遠以內算交界：回傳鄰區，用來做犬牙交錯與碎屑過渡 */
const edgeOf = (x, y, k) => { for (const [dx, dy] of [[9, 0], [-9, 0], [0, 7], [0, -7], [5, 5], [-5, -5]]) { const o = biomeAt(x + dx, y + dy); if (o !== k) return o; } return null; };
const COL = {
  grass: ['#3c7448', '#54944a', '#72b050', '#98c85a', '#c4dc74'], forest: ['#1c4444', '#245848', '#306c48', '#44844c', '#68a058'], coast: ['#b08068', '#d0a070', '#e8c480', '#f8dc98', '#fff0bc'],
  snow: ['#7c90c4', '#a4bcdc', '#c8dcf0', '#e8f4fc', '#ffffff'], volcano: ['#241428', '#3c2030', '#582c34', '#783c38', '#9c5440'], abyss: ['#140a2c', '#24144a', '#382264', '#50347c', '#6c4c98']
};
const ROCK = ['#f0d8b0', '#c8a080', '#98705c', '#6c4c54', '#48344c', '#2c2444'], WHITE = ['#ffffff', '#eef6ff', '#cddcf6', '#a4b8e4', '#7a8cc4', '#525e98'];
const DIGIT = ['010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001'];

const tri = (s, pts, m, o) => s.poly(pts, { m, bevel: 5, ...o });
const peak = (look, w, h, m, cap, extra) => spr(w, h, look, s => {
  tri(s, [[1, h - 1], [w * .46, 2], [w - 1, h - 1]], m, { tex: TEX.rock(1.4), bevel: w * .2 });
  tri(s, [[w * .46, 2], [w - 1, h - 1], [w * .56, h - 1]], m, { bias: -.22, bevel: 3, tex: TEX.rock(1.2) });
  if (cap) s.poly([[w * .46, 1], [w * .7, h * .42], [w * .58, h * .34], [w * .5, h * .48], [w * .4, h * .34], [w * .24, h * .46]], { m: cap, bevel: 3 });
  extra?.(s);
});

function scenery(back, add, look) {
  const R = rng(17), list = [], put1 = (x, y, img, sw = 0) => list.push({ y, f: () => { if (sw) shade(back, x + sw * .4, y, sw, sw * .3, [20, 24, 70], .4); blit(back, img, x, y + 1); } });
  const around = (k, n, dx, dy, img, sw, avoid = 16) => { const [cx, cy] = SITE[k]; let t = 0; while (n > 0 && t++ < 300) { const x = cx + (R() * 2 - 1) * dx, y = cy + (R() * 2 - 1) * dy; if (Math.hypot(x - cx, (y - cy) * 1.4) < avoid || !landAt(x, y) || !landAt(x, y + 4) || biomeAt(x | 0, y | 0) !== k) continue; put1(Math.round(x), Math.round(y), typeof img === 'function' ? img(n) : img, sw); n--; } };
  const leaf = ['#e4f79a', '#98cf55', '#589c42', '#33713f', '#1f4c3b', '#143030'], deep = ['#8fc79a', '#4f9274', '#2f6a60', '#1e4a4e', '#14333e', '#0c222e'];
  const tree = m => spr(18, 22, look, s => { s.tube([[9, 21, 1.6], [9, 14, 1.2]], { m: 'wood' }); foliage(s, 9, 9, 7, 7, m, 5, { r: 2.8 }); });
  const pine = spr(14, 20, look, s => { s.tube([[7, 19, 1.2], [7, 14, 1]], { m: 'wood' }); for (const [t, b, w] of [[7, 17, 6.5], [3, 12, 5.2], [0, 7, 3.6]]) { tri(s, [[7, t], [7 + w, b], [7 - w, b]], deep, { bevel: 4 }); tri(s, [[7, t], [7 + w * .5, t + (b - t) * .5], [7 - w * .5, t + (b - t) * .5]], WHITE, { bevel: 2 }); } });
  const palm = spr(24, 26, look, s => { s.tube([[9, 25, 2], [12, 16, 1.4], [13, 8, 1.2]], { m: 'wood', tex: (u, v) => Math.sin(u * 30) }); for (const [x, y] of [[2, 11], [4, 3], [13, 1], [22, 4], [23, 12]]) s.tube([[13, 8, 2], [(13 + x) / 2, Math.min(8, y) - 1, 1.6], [x, y, .5]], { m: 'leaf' }); });
  /* 新芽草原：風車、樹、花 */
  const [gx, gy] = SITE.grass;
  put1(gx + 2, gy + 2, spr(30, 36, look, s => { tri(s, [[9, 35], [12, 14], [20, 14], [23, 35]], WHITE); tri(s, [[9, 16], [16, 7], [23, 16]], 'red'); s.poly([[14, 35], [14, 28], [18, 28], [18, 35]], { m: 'wood' }); for (const [x, y] of [[4, 4], [28, 8], [25, 30], [2, 24]]) { s.tube([[16, 17, .8], [x, y, .8]], { m: 'wood', straight: true }); tri(s, [[16 + (x - 16) * .3, 17 + (y - 17) * .3], [x, y], [x + (y - 17) * .28, y - (x - 16) * .28]], 'cloth', { bevel: 1.5 }); } }), 14);
  around('grass', 8, 62, 28, () => tree(leaf), 7, 26);
  /* 田地與小池塘 */
  for (const [dx, dy] of [[34, 10], [46, 22], [-34, 14]]) paint(back, (x, y) => { const u = x - gx - dx + (y - gy - dy) * .5, v = y - gy - dy; return Math.abs(u) < 11 && Math.abs(v) < 6 && landAt(x, y) ? hex(Math.abs(u) > 9 || Math.abs(v) > 4 ? '#8a5c40' : (y % 3 ? '#e8c860' : '#b48c40')) : null; }, gy + dy - 7, gy + dy + 7);
  paint(back, (x, y) => { const d = Math.hypot((x - gx - 2) / 16, (y - gy - 28) / 7); return d < 1 && landAt(x, y) ? hex(d > .8 ? '#f0dea0' : noise(x * .2, y * .8) > .62 ? '#c4ecf4' : '#4c98c8') : null; }, gy + 20, gy + 36);
  for (let i = 0; i < 90; i++) { const x = gx + (R() * 2 - 1) * 60, y = gy + (R() * 2 - 1) * 26; if (landAt(x, y) && biomeAt(x | 0, y | 0) === 'grass') flower(back, x, y, .7, ['#ffffff', '#ff9ec4', '#ffe27a'][i % 3]); }
  const fir = spr(14, 22, look, s => { s.tube([[7, 21, 1.2], [7, 16, 1]], { m: 'wood' }); for (const [t, b, w] of [[9, 19, 6.5], [4, 14, 5.4], [0, 9, 3.8]]) tri(s, [[7, t], [7 + w, b], [7 - w, b]], ['#6c9c68', '#3c7450', '#285844', '#1a4038', '#102c2c', '#0a1c20'], { bevel: 4 }); });
  const forms = [tree(leaf), tree(deep), fir];
  around('forest', 40, 62, 36, i => forms[i % 3], 6, 10);
  put1(SITE.forest[0], SITE.forest[1] + 4, spr(34, 38, look, s => { s.tube([[17, 37, 6], [17, 22, 4]], { m: 'wood', tex: TEX.wood(1.6) }); foliage(s, 17, 15, 15, 13, leaf, 9, { r: 4 }); }), 18);
  /* 珊瑚海岸：椰子樹、燈塔、珊瑚 */
  const [cx, cy] = SITE.coast;
  put1(cx - 30, cy + 6, spr(16, 34, look, s => { tri(s, [[3, 33], [5, 10], [11, 10], [13, 33]], WHITE); s.poly([[4, 20], [12, 20], [12, 25], [3.6, 25]], { m: 'red' }); s.poly([[5, 10], [5, 5], [11, 5], [11, 10]], { m: 'gold', glow: .9, bevel: 1 }); tri(s, [[3, 6], [8, 1], [13, 6]], 'red'); }), 9);
  glow(add, cx - 30, cy - 21, 16, 13, '#ffe890', .5);
  around('coast', 6, 40, 30, palm, 6, 24);
  around('coast', 8, 40, 30, i => spr(10, 10, look, s => { const m = ['red', 'pink', 'orange'][i % 3]; for (const q of [-1, 0, 1]) s.tube([[5, 9, 1.4], [5 + q * 3.4, 3 + Math.abs(q) * 2, 1]], { m }); }), 3, 8);
  /* 熔岩火山 */
  const [vx, vy] = SITE.volcano;
  put1(vx, vy + 10, peak(look, 76, 60, ['#e88c60', '#a85048', '#74343c', '#4c2238', '#30162e', '#1c0c22'], null, s => {
    s.ell(35, 4, 9, 3, { m: 'lava', glow: 1 }); for (const pts of [[[32, 5, 2], [33, 14, 1.2], [27, 22, 1.4], [28, 31, .9], [20, 42, 1.2], [21, 56, .8]], [[38, 5, 1.6], [40, 16, 1], [47, 24, 1.1], [44, 33, .8], [52, 46, 1]]]) { s.tube(pts.map(([x, y, r]) => [x, y, r + .8]), { m: ['#ee4f1e', '#ee4f1e', '#c4321c', '#a3241f', '#7a1c22', '#54162a'], glow: .8 }); s.tube(pts.map(([x, y, r]) => [x, y, r * .5]), { m: 'lava', glow: 1 }); }
  }), 40);
  glow(add, vx - 3, vy - 46, 32, 26, '#ff7a26', 1); for (let i = 0; i < 4; i++) cloud(back, vx + 2 + i * 7, vy - 58 - i * 7, 8 + i * 3, 4 + i, ['#c87860', '#8c4c58', '#5c3450', '#3c2444'], .9, i);
  around('volcano', 9, 52, 26, i => peak(look, 12 + (i % 3) * 3, 12 + (i % 4) * 2, ROCK.map((c, j) => ['#e0906c', '#a05850', '#703844', '#4c2640', '#2e1832', '#1c1026'][j]), null), 6, 26);
  /* 冰封雪原：雪山與針葉林 */
  const [sx, sy] = SITE.snow, ice = ['#f4f8ff', '#b8c8ec', '#8494c8', '#5c68a4', '#404880', '#2a305c'];
  put1(sx - 16, sy - 2, peak(look, 40, 34, ice, WHITE), 20); put1(sx + 14, sy - 4, peak(look, 50, 42, ice, WHITE), 24); put1(sx + 36, sy + 2, peak(look, 28, 24, ice, WHITE), 14);
  around('snow', 18, 56, 26, pine, 5, 12);
  /* 深淵裂谷：裂口與水晶 */
  const [ax, ay] = SITE.abyss;
  paint(back, (x, y) => { const u = (y - ay) / 30, d = Math.abs(x - ax - Math.sin(y * .22) * 6 - (noise(y * .3, 2) - .5) * 8), w = 7 * (1 - u * u); return Math.abs(u) < 1 && d < w && landAt(x, y) ? pick(P(['#05020c', '#2c1060', '#8c3cd8', '#e8c0ff']), d / w, x, y) : null; }, ay - 30, ay + 31);
  glow(add, ax, ay, 30, 36, '#a04cf0', .55);
  const gem = (m, k) => spr(Math.round(22 * k), Math.round(26 * k), look, s => { const b = 25 * k; crystal(s, 6 * k, b, 13 * k, 3 * k, -3 * k, m, .6); crystal(s, 16 * k, b, 11 * k, 2.6 * k, 4 * k, m, .6); crystal(s, 11 * k, b, 23 * k, 3.6 * k, 0, m, .7); });
  const vio = ['#ffffff', '#ecc4ff', '#c078f8', '#8444d4', '#542494', '#32145c'], cyan = ['#ffffff', '#c4fcff', '#5ce4f4', '#2498c8', '#1c5494', '#14285c'];
  for (const [dx, dy, k, m] of [[-18, 2, 1, vio], [16, -6, .9, cyan], [-10, 24, .7, cyan], [20, 20, 1.1, vio], [-22, -18, .7, vio]]) { put1(ax + dx, ay + dy, gem(m, k), 8 * k); glow(add, ax + dx, ay + dy - 12 * k, 14 * k, 14 * k, m === vio ? '#b450ff' : '#38c8f0', .4); }
  /* 獵人村 */
  const [hx, hy] = HOME;
  [[-14, -2, 'red'], [2, -8, 'blue'], [15, 1, 'orange'], [-2, 7, 'teal']].forEach(([dx, dy, m]) => put1(hx + dx, hy + dy, spr(16, 17, look, s => { s.poly([[2, 16], [2, 8], [14, 8], [14, 16]], { m: WHITE, bevel: 2 }); tri(s, [[0, 9], [8, 1], [16, 9]], m); s.poly([[6, 16], [6, 11], [10, 11], [10, 16]], { m: 'wood' }); s.dots([[4, 11], [12, 11], [4, 12], [12, 12]], '#ffe27a', .9); }), 8));
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
}

/* 照區域順序連起來的虛線路 */
/* 畫在地上物之上、帶深色外框，整條都看得清楚；彎度讓路從地標旁邊繞 */
function routes(back) {
  const stops = [HOME, ...Object.keys(REGIONS).map(k => [SITE[k][0], SITE[k][1] + 7])], bend = [[0, 8], [10, 36], [6, -34], [-40, 116], [-116, 8], [-6, -30], [26, 16]];
  const dots = [];
  stops.slice(1).forEach((b, i) => {
    const a = stops[i], c = [(a[0] + b[0]) / 2 + bend[i][0], (a[1] + b[1]) / 2 + bend[i][1]], n = 260;
    let len = 0, px = a[0], py = a[1];
    for (let k = 1; k <= n; k++) {
      const t = k / n, x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1];
      len += Math.hypot(x - px, y - py); px = x; py = y;
      if (len % 8 < 5) dots.push([Math.round(x), Math.round(y)]);
    }
  });
  for (const [x, y] of dots) for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) put(back, x + dx, y + dy, [34, 20, 46]);
  for (const [x, y] of dots) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(back, x + dx, y + dy, hex(dy ? '#ffc858' : '#fff6c4'));
}
/* 站牌：第幾區 */
function marker(back, [x, y], n) {
  const ox = x - 5, oy = y + 3;
  for (let j = -1; j <= 9; j++) for (let i = -1; i <= 9; i++) { const d = Math.hypot(i - 4, j - 4); if (d <= 5.4) put(back, ox + i, oy + j, hex(d > 4.2 ? '#2a1838' : j < 3 ? '#fff4c8' : '#f4d888')); }
  [...DIGIT[n]].forEach((b, i) => { if (b === '1') put(back, ox + 3 + (i % 3), oy + 2 + (i / 3 | 0), hex('#5a2438')); });
}

const world = {
  name: '世界地圖', shade: '#2c2c6c', vignette: .4,
  look: { dir: [-.62, -.62, .48], amb: .4, dif: .74, rim: '#fff0c0', rimDir: [-.7, -.6], tint: '#ffe4b0', shadow: '#2c3470' },
  fx: [{ type: 'twinkle', n: 40, c: ['#ffffff'], box: [0, 0, 480, 270], seed: 23 }, { type: 'rise', n: 14, c: ['#ffc85a', '#ff7a26'], box: [332, 120, 24, 50], seed: 4 }, { type: 'rise', n: 10, c: ['#d8a0ff'], box: [415, 110, 44, 50], seed: 8 }],
  build({ back, add, front }) {
    const look = world.look, W1 = W, land = new Uint8Array(W1 * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W1; x++) land[y * W1 + x] = landAt(x, y) ? 1 : 0;
    const at = (x, y) => x >= 0 && y >= 0 && x < W1 && y < H && land[y * W1 + x];
    const SEA = P(['#1c2c68', '#244488', '#2c64a4', '#3c88b8', '#64b4c4', '#a8dcd0']);
    paint(back, (x, y) => {
      let near = 0; for (const r of [6, 13, 21]) if (at(x - r, y - 6) || at(x + r, y - 6) || at(x, y - r - 8) || at(x, y + r - 6)) { near = r === 6 ? 3 : r === 13 ? 2 : 1; break; }
      const n = noise(x * .025, y * .04) - .5;
      let c = pick(SEA, .3 + near * .19 + n * .34 - y / 1400, x, y);
      const row = Math.floor(y / 11), u = ((x + row * 17) % 34) - 8, v = (y % 11) - 5;
      if (noise(row * 3.1, Math.floor((x + row * 17) / 34) * 7.7) > .55 && Math.abs(u) < 6 && v === Math.round(u * u / 12) - 1) c = mix(c, hex('#e0f8ff'), .5);
      return c;
    });
    /* 陸地：上面是各區地面，南邊露出一層岩壁，像浮在海上的模型 */
    paint(back, (x, y) => {
      if (land[y * W1 + x]) {
        let k = biomeAt(x, y); const other = edgeOf(x, y, k), patch = noise(x * .23 + 3, y * .27);
        if (other && patch > .58) k = other;
        const C = P(COL[k]), n = noise(x * .06, y * .09) - .5, fine = noise(x * .45, y * .5) - .5;
        const edge = !at(x, y - 2) || !at(x - 2, y), low = !at(x, y + 2) || !at(x + 2, y);
        /* 地勢：用雜訊當高度，左上亮右下暗，像手繪地圖的起伏 */
        const relief = (noise((x - 3) * .045, (y - 3) * .06) - noise(x * .045, y * .06)) * -2.4;
        if (k === 'volcano' && Math.abs(noise(x * .08, y * .11) - .5) < .016) return hex('#c8501c');
        if (k === 'abyss' && Math.abs(noise(x * .09 + 4, y * .1) - .5) < .014) return hex('#7840b8');
        /* 交界撒碎屑：雪原邊是殘雪、火山深淵邊是碎石、草地森林邊是草叢 */
        if (other) { const d = noise(x * .62, y * .7), side = [k, other]; if (side.includes('snow') && d > .7) return hex(d > .78 ? '#f4faff' : '#b8cce8'); if ((side.includes('volcano') || side.includes('abyss')) && d > .72) return hex(d > .8 ? '#b09890' : '#4c3848'); if (d > .72) return hex(d > .8 ? '#b4d468' : '#2c5c40'); }
        return pick(C, .5 + relief + n * .4 + fine * .28 + (edge ? .3 : 0) - (low ? .3 : 0), x, y);
      }
      let d = 0; for (let k = 1; k <= 11; k++) if (at(x, y - k)) { d = k; break; }
      if (d) { const stripe = noise(x * .3, (y - d) * .03) - .5; return pick(P(['#2c2040', '#4c3450', '#745058', '#a07464', '#d0a478']), .84 - d / 14 + stripe * .6 + (noise(x * .2, y * .5) - .5) * .3, x, y); }
      for (let k = 12; k <= 14; k++) if (at(x, y - k)) return noise(x * .3, y * .8) > .35 ? hex('#e4fcff') : null;
      return at(x - 2, y) || at(x + 2, y) || at(x, y + 2) ? (noise(x * .3, y * .8) > .4 ? hex('#d0f4f8') : null) : null;
    });
    /* 從雪山流到南邊海裡的河 */
    for (let t = 0; t <= 1; t += .002) {
      const y = 74 + t * 196, x = 262 + Math.sin(t * 7) * 16 + t * 34 + (noise(t * 30, 1) - .5) * 8, w = 1.2 + t * 2.6;
      for (let i = -w - 1; i <= w + 1; i++) if (at(Math.round(x + i), Math.round(y))) put(back, x + i, y, hex(Math.abs(i) > w ? '#20405c' : noise((x + i) * .5, y * .3) > .66 ? '#bfeaf4' : '#4c98c8'));
    }
    scenery(back, add, look);
    routes(back);
    /* 天空遺跡：浮在海上的小島，海面有它的影子 */
    const [kx, ky] = SITE.sky;
    shade(back, kx + 4, ky + 30, 34, 8, [10, 20, 70], .5);
    blit(back, spr(78, 66, look, s => {
      s.poly([[3, 36], [75, 36], [58, 50], [48, 52], [40, 65], [32, 54], [18, 49]], { m: ROCK, bevel: 12, tex: TEX.rock(1.5) }); s.ell(39, 36, 37, 7, { m: 'green', tex: TEX.fur(1.4) });
      s.poly([[22, 36], [22, 32], [56, 32], [56, 36]], { m: WHITE }); for (let i = 0; i < 5; i++) s.poly([[24 + i * 7, 32], [24 + i * 7, 19], [27 + i * 7, 19], [27 + i * 7, 32]], { m: WHITE, bevel: 1.5 });
      tri(s, [[20, 20], [39, 9], [58, 20]], WHITE); s.ell(39, 16, 2.4, 2.4, { m: 'gold', glow: .8 });
    }), kx, ky + 16);
    for (const [dx, dy, rx] of [[-34, 8, 20], [32, 2, 18], [10, 20, 16]]) cloud(back, kx + dx, ky + dy, rx, rx * .36, ['#ffffff', '#f0ecfc', '#c4d0f4', '#8c9cd8'], .95, dx);
    glow(add, kx, ky - 4, 44, 30, '#fff0a0', .35);
    Object.keys(REGIONS).forEach((k, i) => marker(back, SITE[k], i));
    /* 指南針與帆船 */
    blit(back, spr(36, 36, look, s => { s.ell(18, 18, 15, 15, { m: 'gold' }); s.ell(18, 18, 12, 12, { m: ['#fffcf0', '#f8ecc8', '#e8d4a0', '#c4a878', '#907860', '#5c4c50'], flat: .9 }); for (const [a, b, m] of [[18, 3, 'red'], [18, 33, 'steel'], [3, 18, 'steel'], [33, 18, 'steel']]) tri(s, [[a, b], [18 + (b - 18) * .22, 18 - (a - 18) * .22], [18 - (b - 18) * .22, 18 + (a - 18) * .22]], m, { bevel: 2 }); s.ell(18, 18, 2.4, 2.4, { m: 'dark' }); }), 452, 260);
    for (const [x, y] of [[236, 262], [22, 62]]) blit(back, spr(22, 24, look, s => { tri(s, [[2, 18], [20, 18], [16, 23], [6, 23]], 'wood'); tri(s, [[11, 1], [12, 17], [2, 16]], WHITE); tri(s, [[13, 5], [20, 16], [13, 16]], 'orange'); }), x, y);
    for (const [x, y, rx] of [[20, 14, 46], [300, 6, 34], [478, 60, 30]]) cloud(front, x, y, rx, rx * .34, ['#ffffff', '#f4f0fc', '#c8d4f4', '#94a4dc'], .9, x);
    rays(add, -10, -30, [[28, 5, .14], [40, 3, .1], [54, 6, .09]], '#fff0c0', 420);
    blur(front, 1);
  }
};

export const DEFS = { world };
export const HS = { world: () => render(world) };
