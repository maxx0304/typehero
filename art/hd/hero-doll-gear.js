// 紙娃娃的裝備件（樣品）。每件定義一次，照骨架錨點畫：換姿勢、視角、尺寸都不用重畫。
// 規則：換任一件剪影都要變（盔凸出頭、肩甲寬過身體、靴口翻邊、手套對比色）；獵人把魔物的骨、皮、甲做成裝備，不戴動物臉。
import { rampOf } from './core.js';

const R = rampOf;
const flat = c => [c, c, c, c, c, c];
const hd = (g, S, pts) => pts.map(([a, b]) => [S.head[0] + a, S.head[1] + b]);
/* 面向：正面左右對稱；背側／側面面向左，所以「前」在 -u */
const front = S => S.view === 'front';

/* ── 共用版型 ── */
/* 拳頭：方拳帶指節和拇指，跟著前臂方向。圓球手套看不出是手 */
export function fist(g, L, m, id, bias, r = 3) {
  const a = g.at(L.el, L.ha, 1), dx = L.ha[0] - L.el[0], dy = L.ha[1] - L.el[1], d = Math.hypot(dx, dy) || 1, f = [dx / d, dy / d], p = [-f[1], f[0]];
  const at = (t, o) => [a[0] + f[0] * t * r + p[0] * o * r, a[1] + f[1] * t * r + p[1] * o * r];
  g.poly([at(-.5, .9), at(-.5, -.9), at(.8, -1.1), at(1.35, -.7), at(1.35, .7), at(.8, 1.1)], m, id, { bias, flat: .5, bevel: 1.6 * g.k });
  [-.36, .36].forEach(o => g.tube([[...at(.5, o), .4], [...at(1.3, o), .4]], m, id, { bias: bias - .5 }));
  const t = p[0] * (L.toe || 1) > 0 ? -1 : 1;
  g.tube([[...at(-.1, t * 1.05), 1.1], [...at(.7, t * .75), .8]], m, id + 't', { bias: bias + .12 });
}
/* 胸甲本體：比短衫寬一點點，下緣到胯。亮面、暗面各一整片，不靠零碎亮點 */
function chest(g, S, m, id, { wide = 1, low = -18.6, tex } = {}) {
  const { sw, ww, hipW } = S, n = S.neck[0], w = wide;
  if (S.view === 'side') {
    g.poly([[-7 - w, -34], [-2, -39.4], [4.6, -38], [7.4 + w, -31], [6.4 + w * .4, -24], [7 + w * .4, low], [-5.6 - w * .4, low], [-5, -25], [-7.6 - w, -29.6]], m, id, { flat: .55, tex });
    g.poly([[2.4, -37], [7.4 + w, -31], [6.4 + w * .4, -24], [7 + w * .4, low], [3, low], [2.4, -28]], m, id, { flat: 1, bias: -.24 });
    return;
  }
  g.poly([[n - sw - w, -35], [n - 3, -38.2], [n + 3, -38.2], [n + sw + w, -35], [sw - .6 + w, -29], [ww + w * .5, -24], [hipW + w * .5, low], [-hipW - w * .5, low], [-ww - w * .5, -24], [-sw + .6 - w, -29]], m, id, { flat: .55, tex });
  g.poly([[n + 2.6, -37], [n + sw + w, -35], [sw - .6 + w, -29], [ww + w * .5, -24], [hipW + w * .5, low], [2.6, low]], m, id, { flat: 1, bias: -.24 });
  g.poly([[n - sw - w + 1, -34.6], [n - 3, -37.4], [n - 1.4, -34], [n - sw + 1, -30]], m, id, { flat: 1, bias: .2 });
}
function belt(g, S, m, id, v = -23.4) {
  const [a, b] = S.view === 'side' ? [-5, 6] : [-S.ww + .4, S.ww - .4];
  g.tube([[a, v, 1.8], [b, v + .4, 1.8]], m, id, { bias: -.14 });
}
/* 下襬：分片才看得出腿在裡面；len＝往下到哪 */
function tassets(g, S, m, id, len, spread = 2) {
  if (S.view === 'side') { g.poly([[-5.6, -23], [6.6, -23], [7 + spread, len], [1.4, len - 2], [-5 - spread * .4, len - 1]], m, id, { flat: .6 }); return; }
  [-1, 1].forEach(k => g.poly([[k * .8, -23], [k * (S.hipW + .8), -23], [k * (S.hipW + spread), len - 1.5], [k * (S.hipW * .6), len + 1], [k * 1.6, len - 2]], m, id + k, { flat: .7, bias: k > 0 ? -.2 : .06 }));
}
/* 中央的亮色垂布：正面、背面都有，遠看一眼認得出是哪一套 */
function drape(g, S, m, id, len, w = 2.8) {
  if (S.view === 'side') { g.poly([[-7, -23], [-3.6, -23], [-4.4, len - 1], [-7, len + 1], [-8.2, len - 2]], m, id, { flat: .8, bias: .12 }); return; }
  g.poly([[-w, -23.6], [w, -23.6], [w + .6, len], [0, len + 3], [-w - .6, len]], m, id, { flat: .8, bias: .12 });
  g.poly([[.4, -23.6], [w, -23.6], [w + .6, len], [0, len + 3]], m, id, { flat: 1, bias: -.1 });
}
const sleeve = (g, L, m, id, bias, r0 = 3.9, r1 = 3.1, t = 1) => g.tube([[...L.sh, r0], [...g.at(L.sh, L.el, t), r1]], m, id, { bias });
/* 護手：袖口外張（漏斗形）＋方拳，整支跟著前臂方向 */
function gauntlet(g, L, m, cuff, id, bias, { flare = 4.4, from = .3, hand = 3.6 } = {}) {
  const a = (t, o) => g.at(L.el, L.ha, t, o);
  g.poly([a(from, flare), a(from, -flare), a(.95, -2.6), a(.95, 2.6)], m, id, { bias, flat: .5, bevel: 2 * g.k });
  g.tube([[...a(from, flare - 1.2), .9], [...a(from, -flare + 1.2), .9]], cuff, id + 'r', { bias: bias + .1 });
  fist(g, L, m, id + 'f', bias, hand);
}
/* 靴：靴筒＋鞋頭＋翻邊。top＝靴口在小腿的位置（0＝膝蓋），lip＝翻邊外擴 */
function boot(g, S, L, m, cuff, id, bias, { top = .25, r = 3.6, lip = 5, toe = 4.6, cuffH = 1.5 } = {}) {
  const [u, v] = L.ft, d = S.view === 'back' ? -1 : L.toe, a = (t, o) => g.at(L.kn, L.ft, t, o);
  g.tube([[...a(top), r + .5], [...a(.72), r], [u, v + .6, r]], m, id, { bias });
  g.ell(u + d * 1.7, v + 1.3, toe, 2.6, m, id + 't', { bias });
  g.tube([[u + d * 1.7 - toe + .7, v + 3.2, .7], [u + d * 1.7 + toe - .7, v + 3.2, .7]], m, id + 's', { bias: bias - .42 });
  g.poly([a(top - .1, lip), a(top - .1, -lip), a(top + .2, -r - .2), a(top + .2, r + .2)], cuff, id + 'c', { bias, flat: .5, bevel: cuffH * g.k });
}
/* 盔體：比頭大一圈；下緣前高後低 */
function skull(g, S, m, id, { up = 11.5, w = 8.8, brow = -3.6, nape = 4 } = {}) {
  if (front(S)) g.poly(hd(g, S, [[-w, brow + 2], [-w + .4, brow - 3], [-w * .6, -up + 1], [0, -up], [w * .6, -up + 1], [w - .4, brow - 3], [w, brow + 2], [w - 2, brow + .6], [0, brow], [-w + 2, brow + .6]]), m, id, { bevel: 5 * g.k });
  else g.poly(hd(g, S, [[-w + 1, brow], [-w + 1.6, brow - 4], [-4, -up + 1], [1, -up], [6, -up + 1], [w + .6, brow - 3], [w + 1.2, nape], [4.6, nape + 1.6], [3.2, brow + 1.4], [-3, brow]]), m, id, { bevel: 5 * g.k });
}
/* ── 材質紋理（-1～1 的明暗起伏，用畫布座標才不會隨姿勢糊掉） ── */
/* 布：直向布摺的硬邊色條 */
const weave = (u, v, x, y) => { const k = (x + (y >> 3)) % 5; return k === 0 ? -.55 : 0; };
/* 毛皮：短斜毛 */
const hairy = (u, v, x, y) => { const k = (x * 2 + y) % 5; return k === 0 ? -.7 : 0; };

/* ── 布衣一套：皮獵帽、赭黃縫棉背心 ── */
const scarf = ['#ffb0a0', '#f83830', '#c01020', '#780818', '#440410', '#200208'];
const quilt = ['#fff0a8', '#f0b42c', '#c47c10', '#7a4208', '#431e08', '#1c0c06'];
const strap = ['#c87838', '#8a4618', '#5c2a0c', '#3a1808', '#220e06', '#100604'], wrap = ['#ffffff', '#f4ecd8', '#cfc0a0', '#8a7860', '#4c4034', '#221c18'];
const hunt = ['#d89860', '#9c5c2c', '#6c3818', '#48220e', '#2c1408', '#140804'], plume = ['#80c0b0', '#2c6c68', '#174448', '#0c2830', '#06161e', '#020a0e'];
const cloth = {
  helm: {
    head(g, S) {
      const [u, v] = S.head, f = front(S);
      /* 一支往後掠的暗色長羽（先畫，插在帽後） */
      g.curve(f ? [[u + 6, v - 8, .8], [u + 12, v - 13, 2.4], [u + 17, v - 13, 1.6], [u + 20, v - 9, .3]] : [[u + 4, v - 9, .8], [u + 11, v - 13.6, 2.6], [u + 17, v - 12, 1.8], [u + 21, v - 7, .3]], plume, 'plume');
      skull(g, S, hunt, 'hat', { up: 13, w: 8.6, brow: -4 });
      if (f) g.poly(hd(g, S, [[-13.6, -3.4], [-9, -6.4], [9, -6.4], [13.6, -3.4], [9, -3.2], [0, -4.4], [-9, -3.2]]), hunt, 'brim', { flat: .8, bias: -.2 });
      else g.poly(hd(g, S, [[-13.4, -2.6], [-7, -6.6], [9, -6.6], [13, -2], [6, -3.6], [-6, -4]]), hunt, 'brim', { flat: .8, bias: -.2 });
      g.tube([[u - 8, v - 7, 1.1], [u + 8.4, v - 7, 1.1]], strap, 'band', { bias: -.2 });
      const b = f ? u : u - 4;
      g.poly([[b - 1.8, v - 8.6], [b + 1.8, v - 8.6], [b + 1.8, v - 5.4], [b - 1.8, v - 5.4]], iron, 'buckle', { flat: .8, bias: -.24 });
      g.dot(b, v - 7, iron[5]);
    }
  },
  armor: {
    torso(g, S) {
      chest(g, S, quilt, 'vest', { tex: weave });
      const n = S.neck[0];
      if (front(S)) { g.poly([[n - 2.8, -38.4], [n + 2.8, -38.4], [n, -29]], R('#b3a68e'), 'shirtV'); g.tube([[n - S.sw + 2, -34, 1.3], [n + S.ww, -24, 1.3]], strap, 'strap'); }
      else if (S.view === 'back') g.tube([[n + S.sw - 2, -34, 1.3], [-S.ww, -24, 1.3]], strap, 'strap');
      belt(g, S, strap, 'belt');
      const w = S.view === 'side' ? 5 : 5.8;
      g.poly([[n - w, -37.6], [n + w, -37.6], [n + w - 1, -34.6], [n + 1, -30.6], [n - w + 1, -34.6]], scarf, 'scarf', { flat: .6 });
      /* 側面背一捲鋪蓋：剪影往背後突出 */
      if (S.view === 'side') { g.ell(9, -26.6, 3.4, 4, strap, 'sack'); g.ell(9.6, -32.4, 4.2, 4.2, wrap, 'roll', { tex: weave }); g.tube([[7, -36, .7], [12, -29, .7]], strap, 'rolls'); }
    },
    skirt(g, S) { tassets(g, S, quilt, 'skirt', -12, 3.4); drape(g, S, scarf, 'drape', -13, 2.6); },
    arm(g, S, L, id, bias) { sleeve(g, L, R('#b3a68e'), 'slv' + id, bias, 4.1, 3.2); },
    pad(g, S, L, id, bias) { if (S.view !== 'side' || id === 'r') { const k = S.view === 'side' ? 1 : id === 'l' ? -1 : 1; g.poly([[L.sh[0] - k * 3.4, L.sh[1] - 3], [L.sh[0] + k * 3, L.sh[1] - 3.4], [L.sh[0] + k * 6.8, L.sh[1] + 1], [L.sh[0] + k * 3, L.sh[1] + 2.8], [L.sh[0] - k * 3, L.sh[1] + 1.4]], strap, 'pad' + id, { bias: bias + .08, flat: .5 }); } }
  },
  gloves: { glove(g, S, L, id, bias) { gauntlet(g, L, strap, wrap, 'gl' + id, bias, { flare: 4.6, from: .2, hand: 3.6 }); [.45, .68].forEach(t => g.tube([[...g.at(L.el, L.ha, t, 2.9), .6], [...g.at(L.el, L.ha, t + .12, -2.7), .6]], wrap, 'glw' + id, { bias })); } },
  boots: { boot(g, S, L, id, bias) { boot(g, S, L, R('#6a4c36'), wrap, 'bt' + id, bias, { top: .26, r: 3.4, lip: 4.8 }); } }
};

/* ── 炎牙狼：鐵盔配獠牙、鏽紅皮甲、毛皮滾邊、骨爪 ── */
/* 鐵：亮點小而白、暗部很深；皮：暖亮面；骨：象牙到紫褐 */
const iron = ['#ffffff', '#a8bcdc', '#4c5a80', '#2a3250', '#161a30', '#080a16'], rust = ['#ffc060', '#f0641c', '#bc3408', '#781808', '#440a08', '#200406'];
const ivory = ['#ffffff', '#fff0c0', '#e0c078', '#98703c', '#583818', '#2a1808'], fur = ['#e87840', '#a8380c', '#701c08', '#480e08', '#2c0806', '#140404'], ember = R('#ff8a2a');
const wolf = {
  helm: {
    head(g, S) {
      const [u, v] = S.head;
      /* 頭頂一整片火紅硬鬃：根部連成一塊，只有頂端分叉 */
      g.poly(hd(g, S, front(S) ? [[-5.4, -9], [-6.6, -15.6], [-3.4, -13.6], [-2.4, -18.6], [0, -15], [2.6, -19], [3.6, -13.8], [6.8, -15.6], [5.4, -9]]
        : [[-5, -10], [-3.4, -17], [0, -14], [3.4, -18.8], [5, -14], [10.4, -17], [9.4, -11.6], [14.4, -10], [10.6, -7], [13, -3], [7, -6]]), rust, 'mane', { flat: .8 });
      g.poly(hd(g, S, front(S) ? [[.4, -10], [2.6, -18], [3.6, -13.8], [6.8, -15.6], [5.4, -9]] : [[4, -11], [5, -14], [10.4, -17], [9.4, -11.6], [14.4, -10], [10.6, -7], [13, -3], [7, -6]]), rust, 'mane', { flat: 1, bias: -.24 });
      skull(g, S, iron, 'helm', { up: 11.6, w: 9, brow: -3.4, nape: 4.6 });
      /* 狼吻：鈍方的鼻端（尖鉤會變鷹嘴），牙排在吻部下緣靠後 */
      if (front(S)) {
        g.poly(hd(g, S, [[-6.6, -6.6], [-3, -8.8], [3, -8.8], [6.6, -6.6], [3.2, -2.6], [-3.2, -2.6]]), iron, 'snout', { flat: .6, bias: .14 });
        g.poly(hd(g, S, [[-1.8, -4], [1.8, -4], [1, -2.2], [-1, -2.2]]), iron, 'nose', { flat: 1, bias: -.4 });
        [-1, 1].forEach(k => { g.poly(hd(g, S, [[k * 6, -3.6], [k * 4, -3.2], [k * 4.8, -.4]]), ivory, 'tooth' + k, { flat: .8 }); g.tube([[u + k * 5.6, v - 6.4, .8], [u + k * 2.4, v - 6.8, .6]], rust, 'eye' + k, { glow: .7 }); });
      } else {
        g.poly(hd(g, S, [[-11.6, -7.4], [-7, -9], [-1, -8], [-3, -3.6], [-11.6, -3.6]]), iron, 'snout', { flat: .6, bias: .14 });
        g.poly(hd(g, S, [[-12, -7], [-9.8, -7.4], [-9.8, -4], [-12, -4]]), iron, 'nose', { flat: 1, bias: -.4 });
        [[-7.4, -3.8], [-4.8, -3.8]].forEach(([a, b], i) => g.poly(hd(g, S, [[a - 1, b], [a + 1.2, b], [a, b + 2.6]]), ivory, 'tooth' + i, { flat: .8 }));
        g.tube([[u - 6.4, v - 6.6, .8], [u - 2.8, v - 7, .6]], rust, 'eye', { glow: .7 });
      }
      /* 獠牙：根粗尖細，下端留開口，尖端朝前（內），離開下顎線 */
      if (front(S)) [-1, 1].forEach(k => { g.poly(hd(g, S, [[k * 9.6, -4.6], [k * 6.6, -4], [k * 6.4, 1.4], [k * 9.8, 2]]), iron, 'cheek' + k, { flat: .8, bias: -.2 }); g.curve([[u + k * 9.6, v - 3.6, 2.4], [u + k * 11.8, v + 1, 1.5], [u + k * 9.4, v + 4.6, .2]], ivory, 'fang' + k); });
      else { g.poly(hd(g, S, [[1.6, -4], [7.4, -3], [7, 3], [3.4, 5], [2.4, 2]]), iron, 'cheek', { flat: .8, bias: -.2 }); g.curve([[u + 5.6, v - 2.4, 2.6], [u + 3.6, v + 2.6, 1.6], [u - .8, v + 3.4, .2]], ivory, 'fang'); g.ell(u + 5, v - 3, 2.4, 2.4, iron, 'hinge', { flat: .3 }); }
    }
  },
  armor: {
    cape(g, S) { if (S.view === 'side') g.poly([[2, -36], [8, -35], [13, -27], [11.4, -25], [15, -15], [11, -17], [12.4, -8], [7, -15], [4, -18]], fur, 'pelt', { bias: -.1, tex: hairy }); if (front(S)) g.poly([[-S.sw - 1, -34], [S.sw + 1, -34], [S.sw + 5, -14], [S.sw, -17], [-S.sw, -17], [-S.sw - 5, -12]], fur, 'pelt', { bias: -.2, flat: .6 }); },
    torso(g, S) {
      chest(g, S, rust, 'cuirass', { wide: 1.4 });
      const n = S.neck[0];
      if (S.view === 'side') { g.poly([[-8, -32], [-2, -34], [-1, -25], [-6, -24.6]], iron, 'plate', { flat: .55 }); }
      else if (front(S)) { g.poly([[n - 5.6, -33], [n + 5.6, -33], [n + 4.4, -26.6], [n, -24.8], [n - 4.4, -26.6]], iron, 'plate', { flat: .55 }); g.ell(n, -29.6, 1.6, 1.8, ember, 'core', { glow: .7 }); }
      else { g.tube([[0, -36, 1.4], [0, -26, 1.4]], iron, 'spine'); [-35, -30.6].forEach(v => g.poly([[-2, v], [2, v], [0, v + 4]], ivory, 'vert' + v, { flat: .8 })); }
      belt(g, S, fur, 'belt');
      /* 毛領：鋸齒一圈，寬過肩 */
      const w = S.view === 'side' ? 7 : S.sw + 1.8, top = S.view === 'side' ? -38.4 : -39.8;
      g.poly([[n - w, -36], [n - 3, top], [n + 3, top], [n + w, -36], [n + w - 1, -32], [n + w * .55, -33.8], [n + w * .3, -30.6], [n, -33.4], [n - w * .3, -30.6], [n - w * .55, -33.8], [n - w + 1, -32]], fur, 'collar', { bias: .1, flat: .5 });
    },
    skirt(g, S) { tassets(g, S, fur, 'skirt', -12.6, 2.8); drape(g, S, rust, 'drape', -13); if (front(S)) [-1, 1].forEach(k => g.poly([[k * 3.6, -23], [k * 7.6, -23], [k * 6.2, -15.6]], iron, 'guard' + k, { flat: .7 })); },
    arm(g, S, L, id, bias) { sleeve(g, L, iron, 'slv' + id, bias, 4, 3); },
    pad(g, S, L, id, bias) {
      const [u, v] = L.sh, k = S.view === 'side' ? 1 : id === 'l' ? -1 : 1, big = id === 'l' || S.view === 'side';
      /* 一邊大獠牙肩甲、一邊小鐵片：不對稱 */
      g.ell(u + k * 1.4, v + .4, big ? 6 : 4.2, big ? 4.6 : 3.4, big ? rust : iron, 'pad' + id, { bias, flat: .3 });
      if (!big) return;
      g.curve([[u + k * 2, v - 2, 2], [u + k * 6.6, v - 4.6, 1.4], [u + k * 7.8, v - 9.6, .3]], ivory, 'pf' + id, { bias });
      g.tube([[u - 3.8, v + 3.2, 1.1], [u + k * 1.4, v + 4.8, 1.1], [u + 3.8, v + 3.2, 1.1]], iron, 'prim' + id, { bias });
    }
  },
  gloves: { glove(g, S, L, id, bias) { gauntlet(g, L, iron, rust, 'gl' + id, bias, { flare: 5.2, from: .1, hand: 4.1 }); [-2.4, 1.8].forEach((o, i) => g.tube([[...g.at(L.el, L.ha, 1.4, o), 1.2], [...g.at(L.el, L.ha, 1.85, o * 1.3), .25]], ivory, 'claw' + id + i, { bias })); } },
  boots: { boot(g, S, L, id, bias) { boot(g, S, L, iron, fur, 'bt' + id, bias, { top: .06, r: 3.8, lip: 5.8, toe: 4.8 }); const d = S.view === 'back' ? -1 : L.toe; g.ell(L.ft[0] + d * 4.4, L.ft[1] + 1.4, 1.8, 1.7, ivory, 'tc' + id, { bias }); const k = g.at(L.kn, L.ft, .04); g.poly([[k[0] - 2.8, k[1]], [k[0] + 2.8, k[1]], [k[0], k[1] - 4.6]], ivory, 'knee' + id, { bias }); } }
};

/* ── 泡泡蛙：濕亮的青皮、米白肚皮、琥珀氣泡扣、蹼膜邊 ── */
/* 深青綠皮甲、米白內襯、琥珀金只用在胸口扣與下襬 */
const hide = ['#b0f0dc', '#2c9c84', '#106460', '#0a4248', '#052a32', '#02141c'], belly = ['#ffffff', '#fdf2d0', '#e4cf9c', '#a48a60', '#5c4a38', '#2a2020'];
const amber = R('#eaa828'), deep = ['#58a89c', '#17585c', '#0d3c46', '#072834', '#041a24', '#020c14'];
const tan = ['#fff0d0', '#e0b478', '#b08048', '#7a5028', '#482c16', '#241408'];
const gem = (g, u, v, id) => { g.ell(u, v, 2.2, 2.2, amber, id, { glow: .35 }); g.dot(u, v, '#ffffff', -1, -1); };
const frog = {
  helm: {
    head(g, S) {
      const [u, v] = S.head;
      /* 寬後簷的皮盔，頂上一片高鰭 */
      if (front(S)) [-1, 1].forEach(k => g.poly(hd(g, S, [[k * 7, -6], [k * 14, -1.6], [k * 12, 6], [k * 9.4, 2.4], [k * 8, 6], [k * 7.4, 0]]), deep, 'flap' + k, { flat: .7 }));
      else g.poly(hd(g, S, [[5, -6], [12.4, -1], [15, 8], [10.8, 5.8], [9, 10], [6, 4]]), deep, 'flap', { flat: .7 });
      skull(g, S, hide, 'helm', { up: 11.4, w: 9, brow: -3.8, nape: 3.6 });
      if (front(S)) g.poly(hd(g, S, [[-3, -10], [0, -18], [3, -10]]), hide, 'fin', { flat: .8, bias: .14 });
      else g.poly(hd(g, S, [[-3, -10.4], [1, -17.4], [4, -13], [11, -15], [9, -7]]), hide, 'fin', { flat: .8, bias: .14 });
      g.tube([[u - 8.6, v - 4.2, .9], [u, v - 5, 1], [u + 8.6, v - 4.2, .9]], belly, 'trim');
    }
  },
  armor: {
    torso(g, S) {
      chest(g, S, hide, 'coat', { wide: 1 });
      const n = S.neck[0];
      if (S.view === 'side') { g.poly([[-7.8, -33], [-3, -34.6], [-2.6, -23], [-5.6, -23]], belly, 'bib', { flat: .7 }); gem(g, -6.4, -30, 'cgem'); }
      else if (front(S)) { g.poly([[n - 4.6, -36], [n + 4.6, -36], [n + 3.6, -27], [n, -23.6], [n - 3.6, -27]], belly, 'bib', { flat: .7 }); g.tube([[n - 4.8, -36, .8], [n, -32.6, .8], [n + 4.8, -36, .8]], amber, 'gtrim'); gem(g, n, -31.4, 'cgem'); }
      else [[-4, -33, 2.8], [3.4, -29.6, 3.2]].forEach(([u, v, r], i) => g.ell(u, v, r, r * .8, deep, 'spot' + i, { flat: .8 }));
      belt(g, S, deep, 'belt');
      [-1, 1].forEach(k => g.poly([[n + k * 2, -39.6], [n + k * 6.8, -41], [n + k * 6, -35], [n + k * 2, -34]], hide, 'collar' + k, { bias: .12, flat: .6 }));
    },
    skirt(g, S) {
      if (S.view === 'side') g.poly([[3, -23], [7, -22], [11.4, -14], [16, -10], [13.6, -6.6], [7.6, -9], [3, -15]], deep, 'tail', { flat: .7 });
      /* 內襯：米白一圈露在下襬外，跟深色的甲和褲子分開 */
      tassets(g, S, belly, 'lining', -8, 4.8);
      tassets(g, S, hide, 'skirt', -12, 4);
      if (S.view !== 'side') [-1, 1].forEach(k => g.tube([[k * (S.hipW + 4), -13.4, .7], [k * S.hipW * .6, -11.2, .7], [k * 1.6, -14, .7]], amber, 'hem' + k));
      drape(g, S, belly, 'drape', -12.4, 2.6);
    },
    arm(g, S, L, id, bias) { sleeve(g, L, deep, 'slv' + id, bias, 4.1, 3.2); },
    pad(g, S, L, id, bias) {
      const u = L.sh[0], v = L.sh[1] + (S.view === 'side' ? 2 : 0), k = S.view === 'side' ? 1 : id === 'l' ? -1 : 1;
      /* 三層疊起來的圓殼肩 */
      g.ell(u + k * 2.4, v + 2.8, 4.8, 3, deep, 'pad3' + id, { bias, flat: .3 }); g.ell(u + k * 1.6, v + .4, 5, 3.2, hide, 'pad2' + id, { bias, flat: .3 }); g.ell(u + k * .8, v - 2.2, 4.4, 3, hide, 'pad' + id, { bias: bias + .16, flat: .3 });
    }
  },
  gloves: {
    glove(g, S, L, id, bias) {
      /* 蹼：護腕張成扇形、邊緣三個尖；手是露指節的皮手套 */
      const a = (t, o) => g.at(L.el, L.ha, t, o);
      g.poly([a(.6, 2.8), a(.08, 5.8), a(.28, 3), a(-.04, 1.6), a(.24, 0), a(-.04, -1.6), a(.28, -3), a(.08, -5.8), a(.6, -2.8)], belly, 'web' + id, { bias, flat: .7 });
      gauntlet(g, L, tan, deep, 'gl' + id, bias, { flare: 3.8, from: .44, hand: 3.8 });
      /* 指節：暗色點，小尺寸才看得出是手 */
      [-1.3, 1.3].forEach(o => [1.34, 1.5].forEach(t => g.dot(...g.at(L.el, L.ha, t, o), tan[4])));
    }
  },
  boots: { boot(g, S, L, id, bias) { boot(g, S, L, deep, belly, 'bt' + id, bias, { top: -.04, r: 3.7, lip: 5.8, toe: 5, cuffH: 2 }); } }
};

/* ── 熔岩龜甲：玄武岩厚殼、裂縫透橘光（龜殼背在背上）── */
const basalt = ['#c0b0c0', '#645466', '#382c3c', '#221a28', '#120e18', '#06040a'], crust = ['#ffb070', '#c04818', '#802408', '#4c1008', '#2a0806', '#120404'], lavaG = flat('#ff9a2a');
const crack = (g, pts, id) => g.tube(pts.map(p => [...p, .55]), lavaG, id, { glow: 1 });
const lava = {
  armor: {
    cape(g, S) {
      if (S.view === 'back') return;
      const u = S.view === 'side' ? 6 : 0, w = S.view === 'side' ? 7 : S.sw + 4.4;
      g.ell(u, -28, w, 11, crust, 'shell', { bias: -.14 });
    },
    torso(g, S) {
      chest(g, S, basalt, 'plate', { wide: 2 });
      const n = S.neck[0];
      if (S.view === 'back') {
        /* 背面是整片龜殼：六角甲片與裂縫 */
        g.ell(0, -29, S.sw + 2.8, 10.6, crust, 'shellb');
        g.poly([[-4.4, -35], [3.4, -35], [6.6, -29], [3.4, -23], [-4.4, -23], [-7.6, -29]], basalt, 'hex', { bevel: 3 * g.k });
        crack(g, [[-4.4, -35], [-8, -38]], 'c1'); crack(g, [[3.4, -35], [7.6, -37.6]], 'c2'); crack(g, [[-7.6, -29], [-12, -28]], 'c3'); crack(g, [[6.6, -29], [11.4, -27.6]], 'c4'); crack(g, [[-4.4, -23], [-6.6, -19.6]], 'c5'); crack(g, [[3.4, -23], [6, -20]], 'c6'); crack(g, [[-2, -32], [1, -29], [-1, -26]], 'c0');
      } else { const u = S.view === 'side' ? -4 : n; crack(g, [[u - 3, -35], [u, -31], [u - 1, -25]], 'c1'); crack(g, [[u + 4, -33], [u, -30]], 'c2'); g.ell(u, -30, 2, 2, R('#ff8a2a'), 'core', { glow: .9 }); }
      belt(g, S, crust, 'belt');
    },
    skirt(g, S) { tassets(g, S, basalt, 'skirt', -13, 3.6); drape(g, S, rust, 'drape', -13); if (S.view !== 'side') crack(g, [[-6.4, -21], [-7.4, -16]], 'sk'); },
    arm(g, S, L, id, bias) { sleeve(g, L, basalt, 'slv' + id, bias, 4.3, 3.2); },
    pad(g, S, L, id, bias) {
      const [u, v] = L.sh, k = S.view === 'side' ? 1 : id === 'l' ? -1 : 1;
      g.poly([[u - k * 3, v - 2.6], [u + k * 2, v - 6.4], [u + k * 7.4, v - 3.4], [u + k * 8, v + 2.4], [u + k * 3, v + 5], [u - k * 3, v + 2.6]], crust, 'pad' + id, { bias, bevel: 4 * g.k });
      crack(g, [[u, v - 2], [u + k * 3.4, v], [u + k * 6, v - 1]], 'pc' + id);
      g.poly([[u + k * 2, v - 5.6], [u + k * 4.6, v - 9.6], [u + k * 5.6, v - 4.6]], basalt, 'spike' + id, { bias });
    }
  }
};

/* ── 麒麟步靴：金鱗脛甲、米白鬃毛靴口、後翹的角刺 ── */
const gold = ['#fffff0', '#ffe048', '#f0a808', '#a86004', '#603004', '#2c1402'], cream = ['#ffffff', '#f6ecd0', '#cfbe9e', '#93807a', '#5c4c58', '#2e2234'];
const qilin = {
  boots: {
    boot(g, S, L, id, bias) {
      boot(g, S, L, gold, cream, 'bt' + id, bias, { top: .04, r: 3.6, lip: 5.4, toe: 4.8 });
      [.4, .62].forEach(t => g.tube([[...g.at(L.kn, L.ft, t, 2.8), .5], [...g.at(L.kn, L.ft, t + .12, 0), .5], [...g.at(L.kn, L.ft, t, -2.8), .5]], gold, 'bt' + id, { bias: bias - .36 }));
      const d = S.view === 'back' ? -1 : L.toe, a = g.at(L.kn, L.ft, .12);
      g.curve([[a[0] - d * 2.6, a[1], 1.6], [a[0] - d * 6, a[1] - 2, 1], [a[0] - d * 7, a[1] - 6, .3]], cream, 'tuft' + id, { bias });
    }
  }
};

export const PIECES = {
  helm: { cloth_hat: cloth.helm, wolf_f_hat: wolf.helm, frog_g_hat: frog.helm },
  armor: { cloth_vest: cloth.armor, wolf_mail: wolf.armor, frog_vest: frog.armor, lava_mail: lava.armor },
  gloves: { cloth_gloves: cloth.gloves, wolf_f_gloves: wolf.gloves, frog_g_gloves: frog.gloves },
  boots: { cloth_shoes: cloth.boots, wolf_f_boots: wolf.boots, frog_boots: frog.boots, qilin_boots: qilin.boots }
};
