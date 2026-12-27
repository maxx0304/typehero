// 提案（新芽草原）：蒲公英綿羊、草捲蝸牛。還沒進遊戲。
import { TEX, rig, solid, line, curve, flat, eye, blush, mouth } from './monsters-prop-kit.js';

export const HMP_GRASS = {};

/* 蒲公英綿綿：一大團飄起來的白絨球，下面垂著小臉和四隻短腳，絨毛團本身就是招牌剪影 */
HMP_GRASS.prop_fluff = pose => {
  const s = rig(pose), W = ['#ffffff', '#fdf8ea', '#e8e0d4', '#bdb4c4', '#8a80a0', '#564c74'];
  const puff = (x, y, r, b, z) => s.ell(x, y, r, r, { m: W, bias: b, z, id: 'wool' });
  /* 短腳懸空 */
  [[34, 62, -.3], [62, 61, -.3], [42, 65, 0], [56, 64, 0]].forEach(([x, y, b], i) => { curve(s, [[x, y - 8, 3], [x - 1, y, 2.6]], 'wood', { bias: b, z: 2 + i }); s.ell(x - 1.4, y + 1, 3, 2.2, { m: 'dark', bias: b, z: 8 + i }); });
  /* 絨球：外圈一顆顆圓弧，中間一整塊 */
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + .2; puff(52 + Math.cos(a) * 24, 36 + Math.sin(a) * 19, 8, Math.sin(a) > .3 ? -.1 : .02, 10); }
  s.ell(52, 36, 25, 20, { m: W, z: 11, id: 'wool' });
  [[46, 25], [62, 30], [55, 46], [68, 42]].forEach(([x, y]) => line(s, [[x - 4, y], [x, y - 2.5], [x + 4, y]], .6, W, { bias: -.24, z: 12, id: 'wool' }));
  /* 頭頂的蒲公英與嫩葉 */
  curve(s, [[50, 18, 1.2], [46, 9, 1], [40, 7, .8]], 'leaf', { z: 14 });
  curve(s, [[46, 10, .6], [50, 5, 2.6], [56, 6, .5]], 'leaf', { z: 15 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; line(s, [[37, 9], [37 + Math.cos(a) * 7, 9 + Math.sin(a) * 6.4]], .7, solid('#ffd94a'), { glow: .8, z: 16 }); }
  s.ell(37, 9, 3.2, 3, { m: 'orange', z: 17 });
  /* 臉 */
  s.ell(30, 44, 13, 12, { m: 'bone', z: 40, id: 'face' });
  curve(s, [[36, 33, 3.4], [44, 34, 2.8], [47, 41, .8]], 'wood', { z: 39 });
  curve(s, [[23, 34, 3], [15, 36, 2.6], [12, 42, .8]], 'wood', { z: 45 });
  [[25, 33, 5], [31, 32, 5.6], [37, 34, 4.4]].forEach(([x, y, r]) => puff(x, y, r, .06, 50));
  eye(s, 24, 43, 2.8, 3.6); eye(s, 35, 43, 2.8, 3.6);
  blush(s, 20, 49); blush(s, 39, 49); mouth(s, 29, 50, 2.6);
  /* 飄走的兩顆種子 */
  [[86, 14], [10, 20]].forEach(([x, y], i) => { line(s, [[x, y], [x + 2, y + 6]], .5, 'wood', { glow: .5 }); [[-3, -2], [0, -4], [3, -2], [-2, 1], [2, 1]].forEach(([dx, dy]) => line(s, [[x, y], [x + dx, y + dy]], .5, solid('#ffffff'), { glow: 1 })); });
  return s;
};

/* 草捲蝸牛：背一大捲乾草當殼（螺旋花紋），插一支小風車，眼睛在兩根長柄上 */
HMP_GRASS.prop_haysnail = pose => {
  const s = rig(pose), HAY = ['#fff6b8', '#f6da6c', '#dcae40', '#a87a30', '#74502c', '#46302a'], SK = ['#f4ffd0', '#cdee8a', '#9ccc5c', '#669a48', '#416c3e', '#284436'];
  /* 身體：一條貼地的肚子＋抬起的脖子 */
  curve(s, [[88, 74, 1.5], [74, 72, 5], [50, 70, 7.5], [30, 70, 8], [20, 64, 8.5], [18, 52, 9]], SK, { id: 'body', z: 30 });
  s.ell(19, 47, 12.5, 11.5, { m: SK, id: 'body', z: 30 });
  line(s, [[26, 75], [50, 76], [72, 75]], 1.4, SK, { bias: -.2, z: 31 });
  /* 眼柄 */
  [[14, 40, 9, 22, .04], [23, 38, 28, 17, -.1]].forEach(([x, y, X, Y, b], i) => { curve(s, [[x, y, 3], [(x + X) / 2 - 1, (y + Y) / 2, 2], [X, Y + 3, 2]], SK, { bias: b, z: 32, id: 'st' + i }); s.ell(X, Y, 6, 6, { m: SK, bias: b + .06, z: 33 + i, id: 'eb' + i }); eye(s, X - 1, Y + .5, 3, 3.6, '#2a1a3a', { z: 60 + i * 4 }); });
  blush(s, 25, 53, { z: 40 }); blush(s, 10, 52, { z: 40 }); mouth(s, 15, 54, 3.4, '#284436');
  /* 乾草捲殼 */
  s.ell(58, 46, 27, 26, { m: HAY, z: 10, id: 'hay', tex: TEX.wood(3) });
  const sp = []; for (let i = 0; i <= 44; i++) { const t = i / 44 * Math.PI * 4.6, r = 22 - i * .46; sp.push([58 + Math.cos(t + 1.9) * r, 46 + Math.sin(t + 1.9) * r, 1.2]); }
  curve(s, sp, HAY, { bias: -.36, z: 11, id: 'hay' });
  /* 綁草的紅繩、岔出來的草稈、小花 */
  curve(s, [[38, 27, 1.8], [46, 46, 2], [40, 66, 1.8]], 'red', { z: 20 });
  [[46, 22, 40, 13], [66, 22, 71, 13], [82, 40, 91, 37], [83, 52, 92, 56], [54, 20, 54, 12]].forEach(([x, y, X, Y]) => curve(s, [[x, y, 1.8], [X, Y, .4]], HAY, { bias: .1, z: 9 }));
  line(s, [[70, 26], [76, 9]], 1, 'wood', { z: 21 });
  [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + .5; flat(s, [[76, 9], [76 + Math.cos(a) * 9, 9 + Math.sin(a) * 9], [76 + Math.cos(a + .75) * 7, 9 + Math.sin(a + .75) * 7]], ['#e8503f', '#fff3c0'][i % 2], { z: 22 + i }); });
  s.ell(76, 9, 1.8, 1.8, { m: 'gold', z: 30 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; s.ell(75 + Math.cos(a) * 3.6, 58 + Math.sin(a) * 3.6, 2.4, 2.4, { m: 'white', z: 40 }); }
  s.ell(75, 58, 2, 2, { m: 'gold', z: 41 });
  return s;
};
