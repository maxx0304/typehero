// 主角的大尺寸走路圖（48×66）。配色與裝備參數跟立繪同一套（colors()），方向與 4 格節奏跟小尺寸相同。
import { rampOf } from './core.js';
import { colors } from './hero-kit.js';
import { figure, tunic, eye, brow, INK } from './hero-walk-rig.js';

/* ── 髮：cx＝臉中心 x、cy＝臉中心 y。每束底色＋一面暗、頭頂一道亮弧 */
export function hair(p, C, dir, cx, cy) {
  const st = C.L.style, f = C.L.body === 'f', m = C.hair;
  const P = (pts, b = 0, id = 'hair') => p.poly(pts.map(([x, y]) => [cx + x, cy + y]), m, id, b);
  const end = st === 'long' ? 20 : st === 'short' && f ? 12 : 4;
  if (dir === 'down') {
    P([[-13, 4], [-13, -5], [-9, -11], [-2, -13], [4, -13], [10, -10], [13, -5], [13, 4], [11, 2], [9, -3], [6, 1], [3, -5], [-1, 0], [-4, -5], [-7, 2], [-9, -3], [-11, 3]]);
    [-1, 1].forEach(k => { P([[k * 10.5, -5], [k * 13.5, 0], [k * (end > 6 ? 14 : 12.5), end], [k * 11.5, end + 3], [k * 10.5, end - 3], [k * 10, 0]]); P([[k * 12, -1], [k * (end > 6 ? 14 : 12.5), end], [k * 11.5, end + 3], [k * 11.5, end - 4]], -.2); });
    P([[-4, -8], [-6, -2], [-7, 2], [-8, -3]], -.2); P([[3, -9], [4, -3], [3, -5], [1, -2]], -.2); P([[8, -8], [10, -2], [9, -3], [7, -1]], -.2);
  } else if (dir === 'up') {
    if (st === 'long') {
      P([[-13, 2], [-12.5, -6], [-9, -11], [-2, -13], [4, -13], [10, -10], [13, -5], [13.5, 4], [15, 14], [16, 25], [11, 20], [8, 12], [6, 21], [3, 28], [0, 25], [-3, 18], [-5, 10], [-8, 19], [-14, 25], [-13.5, 12]]);
      P([[4, -7], [10, -1], [13.5, 13], [15, 22], [11, 18], [9, 4]], -.2); P([[0, 2], [3, 8], [3, 26], [0, 22], [-1, 11]], -.2); P([[-9, 0], [-7, 6], [-8, 17], [-12, 22], [-11, 10]], -.2);
      P([[-10, -2], [-7, -5], [-9.5, 9], [-12, 15], [-12, 6]], .2); P([[-4, -3], [-1, -4], [-2, 8], [-4, 12]], .2);
    } else {
      const e = f && st === 'short' ? 13 : 9;
      P([[-13, 1], [-12.5, -6], [-9, -11], [-2, -13], [4, -13], [10, -10], [13, -5], [13.5, 2], [14, e], [10, e - 4], [7, e + 2], [3, e - 4], [0, e + 2], [-4, e - 4], [-7, e + 2], [-10, e - 4], [-14, e]]);
      P([[3, -6], [8, -1], [7, e + 1], [4, e - 4]], -.2); P([[-5, -3], [-2, 2], [-7, e + 1], [-8, 2]], -.2); P([[9, -6], [13, -1], [14, e], [10, e - 5]], -.2);
    }
  } else {
    P([[-11, -2], [-10, -8], [-5, -12], [2, -13], [9, -11], [13, -6], [14, 2], [14 + (end > 6 ? 1 : 0), end + 4], [10, end + 1], [8, end + 7], [5, end + 1], [3, 3], [1, -4], [-3, 1], [-5, -4], [-8, 0]]);
    P([[5, -7], [11, -1], [13, end + 2], [9, end], [7, 0]], -.2); P([[1, -5], [4, 0], [4, end + 1], [2, 1]], -.2);
    p.ell(cx + 3.5, cy + 2.5, 2.4, 3, C.skin, 'ear', { flat: .5 }); p.limb([[cx + 3, cy + 2, .5], [cx + 4, cy + 4, .5]], C.skin, 'ear', -.4);
  }
  P([[-10, -5], [-7, -9], [-2, -11], [4, -11], [8, -9], [10, -6], [6, -8], [3, -7], [0, -9], [-4, -7], [-7, -6]], .2);
  if (C.L.helm !== 'none') return;
  if (st === 'spiky') [[[-11, -6], [-15, -15], [-5, -11]], [[-6, -11], [-4, -18], [1, -12]], [[0, -12], [8, -18], [7, -10]], [[7, -10], [16, -10], [12, -3]], [[11, -4], [17, 3], [12, 3]]].forEach(t => { P(t); P([t[1], t[2], [(t[0][0] + t[2][0]) / 2, (t[0][1] + t[2][1]) / 2]], -.2); });
  if (st === 'bun') (f && dir === 'down' ? [-10, 10] : [dir === 'left' ? 7 : 0]).forEach(x => { p.ell(cx + x, cy - 13, 5.2, 4.6, m, 'bun' + x, { flat: .5 }); p.limb([[cx + x - 3.5, cy - 9.5, 1], [cx + x + 3.5, cy - 9.5, 1]], C.trim, 'tie' + x); });
  if (st === 'pony') {
    const tail = dir === 'down' ? [[9, -8], [16, -5], [18, 6], [15, 15], [14, 8], [11, -1]] : dir === 'up' ? [[-4, -6], [4, -6], [7, 4], [4, 14], [0, 21], [-3, 13], [-6, 4]] : [[8, -10], [15, -6], [18, 4], [17, 14], [14, 9], [11, 13], [12, 2], [8, -4]];
    P(tail, 0, 'pony'); P([tail[1], tail[2], tail[3]], -.2, 'pony');
    p.ell(cx + (dir === 'down' ? 11 : dir === 'up' ? 0 : 9), cy + (dir === 'up' ? -6 : -7), 2.4, 2.4, C.trim, 'tie');
  }
}

function hat(p, C, dir, cx, cy) {
  const L = C.L, h = L.helm; if (h === 'none') return;
  const m = rampOf(L.helmC || { cloth: '#a08a6a', coo: '#6aa84f', shroom: '#c0392b', hood: L.armor, helm: '#aeb8c4', horn: '#aeb8c4', cat: '#5a4a6a' }[h] || '#a08a6a'), trim = rampOf(L.helmTrim || L.trim);
  const at = pts => pts.map(([x, y]) => [cx + x, cy + y]), P = (pts, mm = m, id = 'hat', b = 0) => p.poly(at(pts), mm, id, b);
  p.soft(at([[-13, -5], [-11.5, -11], [-5, -15], [3, -15.5], [10, -12], [13, -5]]), m, 'hat', 0, 4);
  P([[-9, -9], [-4, -13], [2, -13.5], [-4, -11]], m, 'hat', .22);
  const w = h === 'shroom' ? 17 : 13.5;
  if (h !== 'hood' && h !== 'cat') p.limb([[cx - w, cy - 5, 1.4], [cx, cy - 6.5, 1.8], [cx + w, cy - 5, 1.4]], h === 'helm' || h === 'horn' ? trim : m, 'brim', -.2);
  if (h === 'coo') { P([[-2, -14], [1, -19], [7, -18], [2, -15]], rampOf('#f0eee8'), 'fe'); P([[5, -9], [9, -13], [8, -8]], trim, 'gem'); }
  if (h === 'shroom') [[-8, -10, 2.2], [3, -12, 1.8], [8, -8, 1.5]].forEach(([x, y, r]) => p.ell(cx + x, cy + y, r, r * .8, 'white', 'sp' + x, { flat: .6 }));
  if (h === 'horn') [-1, 1].forEach(k => p.curve([[cx + k * 11, cy - 8, 2.2], [cx + k * 16, cy - 12, 1.4], [cx + k * 16, cy - 17, .4]], 'bone', 'horn' + k));
  if (h === 'cat') [-1, 1].forEach(k => { P([[k * 12, -8], [k * 13, -19], [k * 4, -13]], m, 'ear' + k); P([[k * 10.5, -11], [k * 11.5, -16], [k * 7, -13]], rampOf('#8a5a5a'), 'ei' + k); });
  if (h === 'hood' || h === 'cat') {
    if (dir === 'down') { [-1, 1].forEach(k => p.curve([[cx + k * 11.5, cy - 5, 2.6], [cx + k * 12, cy + 5, 2.4], [cx + k * 5, cy + 11, 1.8]], m, 'hat')); p.curve([[cx - 10, cy - 4, 1], [cx, cy - 6.5, 1.3], [cx + 10, cy - 4, 1]], m, 'rim', .25); }
    else if (dir === 'up') { p.soft(at([[-13, -6], [13, -6], [13, 5], [8, 10], [1, 17], [-6, 10], [-12, 5]]), m, 'hat', 0, 4); P([[0, -14], [1.5, -14], [1.5, 13], [0, 13]], m, 'hat', -.2); p.limb([[cx - 9, cy + 8, .6], [cx + 1, cy + 16, .6], [cx + 9, cy + 8, .6]], trim, 'seam'); }
    else p.soft(at([[0, -9], [11, -9], [15, 7], [6, 10], [2, 3]]), m, 'hat', 0, 3);
  }
}

export function heroCfg(look) {
  const C = colors(look), { L, skin, armor, pants, trim, boots, hands } = C, f = L.body === 'f', kind = L.armorKind;
  const cape = C.cape || (!kind && C.mantle);
  const cfg = {
    skin, pants, boots, sleeve: armor, cuff: 'leather', hand: hands,
    headY: 22, sw: f ? 8.5 : 9.5, waist: f ? 6.5 : 8, hemY: 50, hemW: f ? 11 : 9.5, legY: 47,
    behind(p, { dir, y, side, k }) {
      if (!cape) return;
      if (dir === 'down') p.poly([[15, 34 + y], [33, 34 + y], [36, 52 + y], [31, 50 + y], [24, 53 + y], [17, 50 + y], [12, 52 + y]], cape, 'capeB', -.2);
      if (side) p.soft([[24, 33 + y], [30, 35 + y], [35 + (k ? 3 : 0), 51 + y], [28, 49 + y], [25, 52 + y]], cape, 'capeB', -.08);
    },
    torso(p, v) {
      const { y, dir, side, sy } = v, { w, hw, wy } = tunic(p, v, cfg, armor, trim);
      const by = Math.round(wy + 1 + y);
      p.limb([[24 - w, by, 1.3], [24 + w, by, 1.3]], 'leather', 'belt');
      if (dir === 'down') {
        /* 武器帶：斜背皮帶加扣環，腰邊掛皮套 */
        p.limb([[17, sy + y, 1.2], [29, by - 1, 1.2]], 'leather', 'strap'); p.ell(22, sy + 5 + y, 1.4, 1.4, 'gold', 'ring');
        p.ell(24, by, 2, 1.8, 'gold', 'bk', { spec: 1 });
        p.soft([[28, by], [33, by], [32, by + 6], [29, by + 6]], 'leather', 'pouch', 0, 1.5); p.limb([[28.5, by + 2, .5], [32.5, by + 2, .5]], 'leather', 'pouch', .3);
        p.poly([[20, sy - 2 + y], [28, sy - 2 + y], [24, sy + 2 + y]], trim, 'collar');
      }
      if (side) { p.soft([[25, by - 1], [30, by - 1], [29, by + 6], [26, by + 6]], 'leather', 'pouch', 0, 1.5); p.limb([[21, sy + y, 1], [27, by - 1, 1]], 'leather', 'strap'); }
      /* 沒穿整套盔甲也有一塊皮護肩：肩膀重一點才像出過任務的人 */
      if (!kind || kind === 'cloth') (side ? [[23, 1]] : [[24 - cfg.sw + 1, -1], [24 + cfg.sw - 1, 1]]).forEach(([x, a], i) => {
        if (side || a < 0) { p.ell(x, sy + .5 + y, 4.2, 3.4, 'leather', 'pad' + i, { bias: .1 }); p.limb([[x - 3.6, sy + 2.5 + y, .7], [x + 3.6, sy + 2.5 + y, .7]], 'steel', 'pad' + i); v.s.dot(Math.round(x), Math.round(sy + y), '#ffe9b8', 0); }
      });
      if (kind === 'frog') [-1, 1].forEach(a => { const x = 24 + a * (side ? 4 : 9); p.ell(x, sy + y, 3.6, 3.2, armor, 'fp' + a, { bias: .2 }); v.s.dots([[x, sy - 2 + y], [x + 1, sy - 2 + y]].map(q => q.map(Math.round)), INK, 0); });
      if (kind === 'wolf') p.poly([[24 - cfg.sw - 1, sy - 3 + y], [24 + cfg.sw + 1, sy - 3 + y], [24 + cfg.sw, sy + 2 + y], [28, sy + y], [26, sy + 5 + y], [24, sy + 2 + y], [22, sy + 6 + y], [20, sy + y], [24 - cfg.sw, sy + 2 + y]], rampOf('#e8dcc0'), 'fur');
      if (kind === 'octo') [-7, -2.5, 2.5, 7].forEach(a => p.curve([[24 + a, cfg.hemY - 2 + y, 2.2], [24 + a * 1.3, cfg.hemY + 2 + y, 1.6], [24 + a * 1.6, cfg.hemY + 3 + y, .5]], armor, 'ten' + a, .2));
      if (kind === 'lava') { p.soft([[18, sy + y], [30, sy + y], [28, sy + 7 + y], [20, sy + 7 + y]], rampOf('#6d6c7a'), 'plate', -.15, 2); p.ell(24, sy + 3 + y, 2, 2, 'lava', 'core', { glow: 1 }); }
      if (cape && dir === 'down') [-1, 1].forEach(a => p.poly([[24 + a * cfg.sw, sy - 2 + y], [24 + a * 3, sy - 3 + y], [24 + a * 5, sy + 2 + y], [24 + a * (cfg.sw + 1), sy + 3 + y]], cape, 'lapel' + a));
      if (cape && dir === 'up') {
        /* 短披風加菱形徽章，跟戰鬥背面同一個重點 */
        p.soft([[15, sy - 2 + y], [33, sy - 2 + y], [36, sy + 15 + y], [30, sy + 13 + y], [27, sy + 18 + y], [22, sy + 14 + y], [17, sy + 16 + y], [12, sy + 15 + y]], cape, 'cape', 0, 3);
        p.poly([[19, sy + y], [16, sy + 14 + y], [15, sy + 2 + y]], cape, 'cape', -.22); p.poly([[29, sy + y], [33, sy + 13 + y], [28, sy + 8 + y]], cape, 'cape', -.22);
        p.poly([[24, sy + 3 + y], [27.5, sy + 7 + y], [24, sy + 11 + y], [20.5, sy + 7 + y]], trim, 'crest'); v.s.dot(23, sy + 6 + y, '#ffffff', 0);
      }
    },
    head(p, v) { headOf(p, v, C, cfg.headY); }
  };
  return cfg;
}

/* 臉＋髮＋帽；村民的鐵匠、老師也用同一張臉的畫法 */
export function headOf(p, { s, dir, y, hx }, C, headY, { eyes = 'open', mouth = true, slant = 1, thick = C.L.body !== 'f' } = {}) {
  const cy = headY + y, skin = C.skin, f = C.L.body === 'f';
  if (dir === 'down') {
    [-1, 1].forEach(k => p.ell(hx + k * 11, cy + 2, 2.2, 2.8, skin, 'ear' + k, { flat: .4 }));
    p.ell(hx, cy - 1, 11, 9.5, skin, 'face', { flat: .65, glow: .22 });
    /* 下巴收出角度，圓臉會像小孩 */
    p.poly([[hx - 10.5, cy + 1], [hx + 10.5, cy + 1], [hx + 8, cy + 7], [hx + 3, cy + 10], [hx - 3, cy + 10], [hx - 8, cy + 7]], skin, 'face');
  } else if (dir === 'left') {
    p.ell(hx, cy - 1, 10, 9.5, skin, 'face', { flat: .65, glow: .22 });
    p.poly([[hx - 9.5, cy], [hx + 5, cy], [hx + 2, cy + 9], [hx - 6, cy + 10], [hx - 9, cy + 6]], skin, 'face');
    s.dots([[hx - 11, cy + 3]].map(q => q.map(Math.round)), skin[2], 0);
  } else p.ell(hx, cy, 10.5, 10, skin, 'face', { flat: .6 });
  hair(p, C, dir, hx, cy);
  if (dir === 'down') {
    [-1, 1].forEach(k => { const x = k < 0 ? hx - 7 : hx + 4; eye(s, x, cy, k, f, eyes); brow(s, x, cy, k, C.hair[4], { slant, thick }); });
    if (mouth) s.dots([[hx - 1, cy + 7], [hx, cy + 7], [hx + 1, cy + 7]], skin[5], 0);
  } else if (dir === 'left') {
    eye(s, hx - 8, cy, -1, false, eyes); brow(s, hx - 8, cy, -1, C.hair[4], { slant, thick });
    if (mouth) s.dots([[hx - 7, cy + 7], [hx - 6, cy + 7]], skin[5], 0);
  }
  hat(p, C, dir, hx, cy);
}

export const heroLarge = (look, dir, step, stand) => figure(heroCfg(look), dir, step, stand);
