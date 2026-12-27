// 提案（深淵裂谷）：提燈小幽靈、水晶獨角仙。還沒進遊戲。
import { TEX, rig, solid, line, curve, flat, eye, blush, mouth, rampOf } from './monsters-prop-kit.js';

export const HMP_ABYSS = {};

/* 提燈幽幽：軟軟的紫色小幽靈，戴大斗篷帽，提一盞比臉還大的燈 */
HMP_ABYSS.prop_lantern = pose => {
  const s = rig(pose), GH = ['#ffffff', '#ece4ff', '#bcb0ee', '#8a7cc8', '#5e5098', '#3a2e66'], CL = rampOf('#7a52b8');
  /* 身體：下襬捲成一條小尾巴 */
  s.poly([[36, 30], [62, 30], [68, 48], [70, 60], [80, 66], [90, 62], [86, 72], [74, 76], [64, 70], [56, 74], [50, 66], [42, 70], [36, 62], [32, 48]], { m: GH, bevel: 10, z: 10, id: 'body' });
  /* 斗篷帽：先墊深色內襯，帽和頭之間才不會透出背景 */
  s.ell(50, 31, 17, 15, { m: rampOf('#3a2660'), z: 8, id: 'lining' });
  s.ell(50, 36, 16, 12, { m: GH, z: 11, id: 'body' });
  s.poly([[26, 42], [28, 24], [38, 12], [52, 8], [66, 13], [74, 24], [82, 20], [90, 26], [76, 34], [74, 46], [66, 38], [62, 26], [50, 21], [38, 26], [34, 40]], { m: CL, bevel: 7, z: 20, id: 'hood' });
  line(s, [[34, 40], [38, 26], [50, 21], [62, 26], [66, 38]], 1, 'gold', { z: 21 });
  s.ell(90, 27, 3, 3, { m: 'gold', z: 22, spec: 1 });
  eye(s, 42, 37, 4, 5.2); eye(s, 57, 37, 3.6, 4.8); blush(s, 36, 46); blush(s, 62, 46);
  mouth(s, 49, 46, 3, '#3a1a50');
  /* 提燈 */
  curve(s, [[40, 54, 4], [28, 50, 3.4], [20, 45, 3]], GH, { z: 30, id: 'arm' });
  curve(s, [[62, 52, 3.4], [68, 58, 2.6], [66, 63, 1.6]], GH, { z: 30, bias: -.08 });
  line(s, [[18, 44], [18, 49]], .8, 'gold', { z: 40 });
  s.poly([[8, 51], [28, 51], [25, 47], [11, 47]], { m: 'dark', bevel: 2, z: 41 });
  s.ell(18, 60, 10, 10.5, { m: ['#ffffff', '#fff6c0', '#ffd860', '#ff9a40', '#c05a50', '#70306a'], glow: .65, z: 39 });
  [9, 18, 27].forEach((x, i) => curve(s, [[x + (1 - i) * 2, 50, .9], [x, 60, .9], [x + (1 - i) * 2, 71, .9]], 'dark', { z: 42, id: 'bar' + i }));
  s.poly([[9, 70], [27, 70], [24, 75], [12, 75]], { m: 'dark', bevel: 2, z: 43 });
  [[5, 36], [32, 66], [82, 46], [8, 26]].forEach(([x, y]) => { s.ell(x, y, 2.2, 2.2, { m: solid('#d9a8ff'), glow: 1 }); s.dot(x, y, '#ffffff'); });
  return s;
};

/* 晶角甲蟲：低而寬的大甲蟲，一支巨大的分叉水晶角往上翹，背上三叢大水晶 */
HMP_ABYSS.prop_beetle = pose => {
  const s = rig(pose), SH = ['#dce4ff', '#98a4ec', '#646cc4', '#444090', '#2a2660', '#141236'], CR = ['#ffffff', '#f2d8ff', '#d090f8', '#9a58d0', '#64389c', '#3c2064'];
  const crystal = (x, y, tx, ty, w, z) => { const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w, m = [x + dx * .75, y + dy * .75]; s.poly([[x + nx, y + ny], [m[0] + nx, m[1] + ny], [tx, ty], [x, y]], { m: CR, flat: 1, bias: .14, z, id: 'cr' + x, glow: .25 }); s.poly([[x, y], [tx, ty], [m[0] - nx, m[1] - ny], [x - nx, y - ny]], { m: CR, flat: 1, bias: -.18, z, id: 'cr' + x, glow: .15 }); line(s, [[x, y], [tx, ty]], .5, solid('#ffffff'), { glow: 1, z: z + 1, id: 'cr' + x }); };
  /* 腳 */
  const leg = (a, b, c, bias, z, i) => { curve(s, [[...a, 4], [...b, 3.4]], SH, { bias, z, id: 'lg' + i }); curve(s, [[...b, 3.2], [...c, 1.6]], SH, { bias, z, id: 'lg' + i }); };
  leg([44, 58], [32, 60], [30, 72], -.24, 3, 0); leg([66, 58], [66, 68], [58, 75], -.24, 3, 1); leg([78, 54], [89, 60], [91, 72], -.24, 3, 2);
  crystal(58, 34, 50, 10, 5.5, 5); crystal(72, 36, 80, 8, 7, 6); crystal(80, 44, 91.5, 30, 5, 7);
  s.ell(62, 50, 27, 19, { m: SH, z: 10, id: 'shell', spec: .8, clip: (x, y) => y < 64 });
  line(s, [[48, 34], [62, 31], [80, 38], [87, 50]], .7, SH, { bias: -.5, z: 11, id: 'shell' });
  curve(s, [[46, 38, .5], [60, 33.5, 1.8], [74, 37, .5]], SH, { bias: .4, z: 12, id: 'shell' });
  curve(s, [[40, 41, .6], [58, 31.6, 1.2], [78, 36, 1.2], [88, 49, .5]], solid('#b8c4ff'), { glow: .85, z: 13 });
  curve(s, [[36, 60, 2.6], [60, 65, 3], [86, 58, 2.4]], 'gold', { z: 13, spec: 1 });
  leg([42, 62], [30, 68], [20, 76], 0, 20, 3); leg([60, 64], [52, 70], [46, 76], 0, 20, 4); leg([76, 62], [84, 68], [82, 76], 0, 20, 5);
  /* 頭 */
  s.ell(32, 53, 15, 13, { m: SH, z: 30, id: 'head', spec: .6 });
  eye(s, 24, 53, 3.6, 4.4, '#2a1a3a'); eye(s, 38, 54, 3.2, 4);
  s.ell(24, 53, 5.6, 6.4, { m: solid('#d9a8ff'), glow: 1, z: 75, id: 'rim1' }); s.ell(38, 54, 5, 5.8, { m: solid('#d9a8ff'), glow: 1, z: 75, id: 'rim2' });
  eye(s, 24, 53, 3.6, 4.4); eye(s, 38, 54, 3.2, 4);
  blush(s, 45, 60); mouth(s, 29, 62, 3, '#d9a8ff');
  /* 大角 */
  curve(s, [[28, 43, 6], [17, 36, 5], [11, 24, 4]], SH, { z: 40, id: 'horn', spec: .6 });
  crystal(12, 27, 4, 7, 4.2, 45); crystal(14, 30, 24, 14, 4, 46);
  s.ell(18, 74, 2, 1.6, { m: CR, glow: .5 });
  return s;
};
