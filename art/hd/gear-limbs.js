// HD-2D 護手與護腳 48×48：手套一雙（拇指朝內）、靴子一雙（鞋尖朝左，遠側那隻壓暗）。
import { R, cv, facet, line, curve, gem, solid } from './gear-kit.js';
import { TEX } from './core.js';

export const HG_L = {};
/* 一隻手套：中心 x、指尖方向往上；k＝拇指在哪邊（1 右、-1 左） */
function glove(s, cx, y, k, m, o = {}) {
  const b = o.bias || 0, lens = k < 0 ? [7, 9.5, 10, 8] : [8, 10, 9.5, 7];
  const tips = lens.map((l, i) => { const x = cx - 5.4 + i * 3.6, t = y + 17 - l; curve(s, [[x, y + 21, 1.9], [x + (i - 1.5) * .35, t, 1.8]], m, { bias: b }); return [x + (i - 1.5) * .35, t]; });
  /* 拇指往外張開，兩隻手套的輪廓才分得清楚 */
  curve(s, [[cx + k * 4, y + 29, 3.4], [cx + k * 9, y + 25, 2.8], [cx + k * 10.6, y + 18.5, 2.1]], m, { bias: b - .03 });
  s.ell(cx, y + 24, 7.6, 7.6, { m, bias: b, tex: o.tex, id: 'p' + cx });
  s.poly([[cx - 6.5, y + 29], [cx + 6.5, y + 29], [cx + 8.4, y + 39], [cx - 8.4, y + 39]], { m: o.cuff || m, bias: b - .06, bevel: 4 });
  return tips;
}
const pair = (s, m, o, deco) => { deco(glove(s, 33.5, 5, 1, m, o), 33.5, 5, 1); deco(glove(s, 15, 3, -1, m, o), 15, 3, -1); };

HG_L.cloth_gloves = () => {
  const s = cv();
  pair(s, R.linen, { cuff: R.cloth }, (tips, cx, y, k) => {
    line(s, [[cx - 7, y + 30.5], [cx + 7, y + 29.5]], 1.2, 'leather');
    line(s, [[cx - 8, y + 34], [cx + 8, y + 33]], 1.2, 'leather');
    line(s, [[cx - 5, y + 21], [cx, y + 23], [cx + 5, y + 21]], .5, R.linen, { bias: -.4 });
    for (let i = -4; i <= 4; i += 4) line(s, [[cx + i, y + 36.5], [cx + i + 1, y + 37.5]], .5, 'leather');
  });
  return s;
};
/* 羽毛護手：袖口往外散開三根大羽毛（白、綠、赭紅尾羽） */
HG_L.coo_gloves = () => {
  const s = cv();
  pair(s, R.coo, { tex: TEX.feather(5), cuff: R.coo }, (tips, cx, y, k) => {
    [[[k * 5, 30], [k * 9.4, 29], [k * 11, 22], 'red'], [[k * 5, 34], [k * 9, 37], [k * 11, 31], 'white']].forEach(([a, b, c, m]) => { const p = [a, b, c].map(([x, yy]) => [cx + x, y + yy]); curve(s, [[...p[0], 1.8], [...p[1], 2.3], [...p[2], .4]], m); line(s, p, .4, m, { bias: -.34 }); });
    for (let i = 0; i < 5; i++) curve(s, [[cx - 7 + i * 3.5, y + 29, 2.4], [cx - 7.8 + i * 3.9, y + 35, .5]], 'white', { id: 'fr' + (i % 2) });
    s.ell(cx, y + 22, 2.6, 2.6, { m: 'orange', spec: 1 });
  });
  return s;
};
/* 影爪手套：指尖伸出彎爪、手背一個肉球印、袖口毛邊 */
HG_L.cat_gloves = () => {
  const s = cv(), C = R.cat;
  pair(s, C, { cuff: R.dark }, (tips, cx, y, k) => {
    tips.forEach(([x, t]) => curve(s, [[x, t - .5, 1.5], [x - .4, t - 3.5, 1], [x - 2, t - 5, .35]], 'bone', { bias: .1 }));
    s.ell(cx - k * .5, y + 25, 3.6, 3, { m: 'pink' });
    [[-4, 21], [-1, 19.4], [2.4, 19.8]].forEach(([x, yy]) => s.ell(cx + x, y + yy, 1.4, 1.4, { m: 'pink' }));
    for (let i = 0; i < 6; i++) curve(s, [[cx - 7 + i * 2.8, y + 30, 2], [cx - 8 + i * 3.2, y + 33.5, .4]], C, { bias: .1, id: 'fr' + (i % 2) });
    line(s, [[cx - 8, y + 37], [cx + 8, y + 37]], .9, R.purple, { glow: .6 });
  });
  return s;
};
/* 機械蟹鉗手套：一隻大的。左下是套手的鐵袖口（看得到洞），齒輪關節，右上是紅色鉗子 */
HG_L.crab_gloves = () => {
  const s = cv();
  facet(s, [[3, 33], [13, 23], [27, 35], [17, 45]], R.iron, -.06, 'cuff', { flat: .55 });
  line(s, [[4, 34], [16, 44]], 2.4, R.iron, { spec: 1 });
  s.ell(8.5, 39.5, 6.6, 3.4, { m: R.dark, rot: 42, bias: -.55, flat: .9 });
  line(s, [[10, 30], [21, 40]], 1.2, R.crab);
  /* 下鉗、上鉗分開，中間留一道開口 */
  curve(s, [[24, 29, 5.5], [34, 33, 5], [42, 28, 3], [44, 22, .6]], R.crab, { bias: -.14, id: 'low' });
  curve(s, [[20, 27, 7], [20, 17, 7.4], [28, 10, 6], [37, 8, 3.4], [43, 12, .7]], R.crab, { id: 'up', spec: .8 });
  [[30, 15], [34, 13.5], [38, 13]].forEach(([x, y]) => curve(s, [[x, y - 1, 1.8], [x + .8, y + 3, .4]], 'bone'));
  [[33, 29], [38, 27]].forEach(([x, y]) => curve(s, [[x, y + 1, 1.6], [x - .4, y - 3, .4]], 'bone'));
  /* 齒輪關節 */
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.ell(19 + Math.cos(a) * 7, 30 + Math.sin(a) * 7, 1.9, 1.9, { m: 'steel', id: 'gear' }); }
  s.ell(19, 30, 6.4, 6.4, { m: 'steel', spec: 1, id: 'gear' }); s.ell(19, 30, 2.8, 2.8, { m: R.dark, bias: -.2 }); s.ell(19, 30, 1.2, 1.2, { m: 'gold', spec: 1 });
  s.dots([[17, 13], [15, 19], [26, 11]], '#dfe6ec', 0);
  return s;
};

/* 靴子版型：x,y＝靴筒左上角；回傳後由各套加裝飾 */
function boot(s, x, y, m, o = {}) {
  const b = o.bias || 0, h = o.h || 20;
  s.poly([[x, y], [x + 14, y], [x + 13, y + h], [x + 15, y + h + 9], [x - 8, y + h + 9], [x - 9, y + h + 4], [x - 5, y + h + 1], [x + 1, y + h - 2]], { m, bias: b, bevel: 6, tex: o.tex, id: 'b' + x });
  s.poly([[x - 9, y + h + 7], [x + 15, y + h + 7], [x + 15, y + h + 11], [x - 8, y + h + 11]], { m: o.sole || 'leather', bias: b - .24, bevel: 2 });
  s.ell(x + 7, y + .5, 7, 2.6, { m: 'leather', bias: -.5, flat: .8 });
}
const boots = (s, m, o, deco, h = 20) => { [[29, 11 - (h - 20), -.24], [12.8, 32 - h, 0]].forEach(([x, y, b], i) => { boot(s, x, y, m, { ...o, h: h - (i ? 0 : 0), bias: b }); deco(x, y, b, h); }); };

HG_L.cloth_shoes = () => {
  const s = cv();
  [[28, 19, -.24], [13, 27, 0]].forEach(([x, y, b]) => {
    s.poly([[x, y], [x + 13, y], [x + 16, y + 9], [x + 15, y + 14], [x - 9, y + 14], [x - 10, y + 9], [x - 5, y + 6], [x, y + 5]], { m: R.linen, bias: b, bevel: 6, id: 'b' + x, tex: TEX.cloth(8) });
    s.ell(x + 6.5, y + 1, 6.6, 2.8, { m: 'leather', bias: -.5, flat: .8 });
    line(s, [[x, y], [x + 6, y + 3.5], [x + 13, y]], 1.2, R.cloth, { bias: b });
    s.poly([[x - 10, y + 12], [x + 16, y + 12], [x + 15, y + 16], [x - 9, y + 16]], { m: 'leather', bias: b - .14, bevel: 2 });
    [0, 3].forEach(i => { line(s, [[x - 3 + i, y + 6 - i * .4], [x + 2 + i, y + 9 - i * .4]], .55, 'leather', { bias: b }); });
    for (let i = -6; i < 14; i += 4) line(s, [[x + i, y + 10.5], [x + i + 1.6, y + 10.5]], .45, 'bone', { bias: b - .1 });
  });
  return s;
};
/* 泡泡靴：青色雨靴、鞋尖是蛙蹼、米黃翻口、側面掛泡泡 */
HG_L.frog_boots = () => {
  const s = cv();
  boots(s, R.frog, { sole: R.frog }, (x, y, b) => {
    [[-7.6, 27], [-6, 30], [-1.5, 31]].forEach(([dx, dy]) => s.ell(x + dx, y + dy, 2.8, 2.4, { m: R.cream, bias: b }));
    line(s, [[x - 1, y + 2], [x + 15, y + 2]], 2.4, R.cream, { bias: b });
    [[x + 7, y + 12, 3.2], [x + 3, y + 18, 1.8]].forEach(([a, c, r]) => { s.ell(a, c, r, r, { m: 'blue', bias: .2 + b, spec: 1 }); s.dot(a - r * .4, c - r * .4, '#ffffff'); });
    [[x - 2, y + 24], [x + 10, y + 25]].forEach(([a, c]) => s.ell(a, c, 1.8, 1.4, { m: R.frog, bias: b - .34, flat: .5 }));
  });
  return s;
};
/* 麒麟步靴：灰玉鱗片靴身、金鬃翻口、金蹄鞋底 */
HG_L.qilin_boots = () => {
  const s = cv();
  boots(s, R.jade, { tex: TEX.scale(6), sole: 'gold' }, (x, y, b) => {
    [[1, 2, -4], [6, 3, -5], [11, 4, -2]].forEach(([dx, w, up], i) => curve(s, [[x + dx, y + 4, w * .8], [x + dx + 1, y - 1, w * .65], [x + dx + 4.5, y + up, .35]], 'gold', { bias: b, id: 'm' + i + x }));
    line(s, [[x, y + 5], [x + 7, y + 7], [x + 14, y + 5]], 1.4, 'gold', { bias: b, spec: 1 });
    facet(s, [[x - 9, y + 24], [x - 3, y + 21], [x, y + 27], [x - 8, y + 27]], 'gold', .1 + b, 'toe' + x);
    gem(s, x + 5, y + 14, 2, 'teal', { bias: b });
  });
  s.dots([[4, 17], [3, 18], [4, 18], [5, 18], [4, 19]], '#fff6b8');
  return s;
};
