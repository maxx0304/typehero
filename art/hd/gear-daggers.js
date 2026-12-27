// HD-2D 雙刀（遊戲裡刀類是雙持）48×48：兩把交叉，右上那把在前、左上那把在後壓暗。三件的刀形各不相同。
import { R, cv, facet, line, curve, flame, gem, solid } from './gear-kit.js';

export const HG_D = {};
const K = Math.SQRT1_2;
/* side：1＝刀尖朝右上，-1＝朝左上（鏡像）。回傳這一把專用的座標與畫法 */
function kit(s, side) {
  const P = (u, v = 0) => [24 - side * 17 + side * (u + v) * K, 41 + (v - u) * K];
  const back = side < 0, b = back ? -.14 : 0, z = back ? 1 : 10;
  return {
    P, b, back, z, ang: a => side > 0 ? a : Math.PI - a,
    f: (pts, m, bias, id, o = {}) => facet(s, pts.map(([u, v]) => P(u, v)), m, bias + b, id + side, { z: z + (o.dz || 0), glow: o.glow || 0 }),
    l: (pts, r, m, o = {}) => line(s, pts.map(([u, v]) => P(u, v)), r, m, { ...o, bias: (o.bias || 0) + b, id: o.id + side, z: z + (o.dz || 0) }),
    c: (pts, m, o = {}) => curve(s, pts.map(([u, v, r]) => [...P(u, v), r]), m, { ...o, bias: (o.bias || 0) + b, id: o.id + side, z: z + (o.dz || 0) }),
    e: (u, v, rx, m, o = {}) => s.ell(...P(u, v), rx, rx, { m, ...o, bias: (o.bias || 0) + b, id: o.id + side, z: z + (o.dz || 0) })
  };
}
const both = draw => () => { const s = cv(); draw(s, kit(s, -1)); draw(s, kit(s, 1)); return s; };
const grip = (k, m, u0 = 3, u1 = 11) => { k.l([[u0, 0], [u1, 0]], 2.1, m, { id: 'grip', dz: 1 }); for (let u = u0 + 1.5; u < u1; u += 2.8) k.l([[u, -2.1], [u + 1.4, 2.1]], .5, m, { id: 'grip', bias: -.36, dz: 1 }); };

/* 鐵製小刀：直的雙刃、一字護手、圓柄頭 */
HG_D.w_dagger = both((s, k) => {
  k.f([[13, -3.8], [37, -3.2], [45, 0], [13, 0]], R.steel, .16, 'bl');
  k.f([[13, 0], [45, 0], [37, 3.2], [13, 3.8]], R.steel, -.2, 'bl');
  k.l([[15, 0], [36, 0]], .55, R.steel, { bias: -.45, id: 'bl' });
  grip(k, 'leather');
  k.l([[12.5, -7], [12.5, 7]], 1.8, 'dark', { id: 'gd', spec: 1, dz: 2 });
  k.e(2.5, 0, 2.6, 'dark', { id: 'pm', spec: 1, dz: 2 });
});

/* 炎牙刀：像獠牙往外彎的寬刃刀、刃口燒紅、金護手紅寶石 */
HG_D.flame_dagger = both((s, k) => {
  [[24, -3.5, 6, -1.9], [33, -4.5, 6, -1.65]].forEach(([u, v, l, a]) => flame(s, ...k.P(u, v), k.back ? l - 2 : l, k.ang(a), 2.3));
  k.f([[13, -2.2], [21, -3], [22, -4.8], [28, -4.4], [29, -6.6], [36, -6.6], [43, -8.6], [38, -1.2], [28, .4], [13, .4]], R.steel, -.06, 'bl', { dz: 1 });
  k.f([[13, .4], [28, .4], [38, -1.2], [43, -8.6], [42.6, -1.6], [37, 3.4], [27, 4.8], [13, 2.4]], R.orange, 0, 'bl', { dz: 1, glow: .5 });
  k.l([[15, 2.3], [27, 4], [36, 3], [41.4, -1.4], [42.6, -6.6]], .55, solid('#ffe27a'), { glow: 1, id: 'bl', dz: 1 });
  grip(k, 'leather');
  k.c([[15, -7, .6], [12, -5, 1.8], [12, 0, 2.6], [12, 5, 1.8], [15, 7, .6]], 'gold', { id: 'gd', spec: 1, dz: 2 });
  gem(s, ...k.P(12.2), 1.5, 'red', { id: 'gm' + k.z, z: k.z + 3 });
  k.e(2.5, 0, 2.5, 'red', { id: 'pm', spec: 1, glow: .3, dz: 2 });
});

/* 影爪短刀：像貓爪的鐮鉤刀、紫色刃口、柄尾一個環 */
HG_D.cat_dagger = both((s, k) => {
  k.c([[13, 0, 3.4], [22, -1, 4.2], [31, -3, 3.8], [38, -1, 2.8], [41, 5, 1.6], [38, 11, .35]], R.dark, { id: 'bl', spec: 1, dz: 1 });
  k.c([[15, -3.4, .5], [23, -4.8, .9], [32, -6.4, .9], [40, -4, .9], [44, 3, .7], [40, 9, .4]], R.purple, { id: 'bl', glow: .85, dz: 1 });
  k.c([[20, 0, .4], [30, -1.6, .8], [37, .5, .5]], R.cat, { id: 'bl', bias: .3, dz: 1 });
  grip(k, R.cat, 6, 12);
  k.c([[12, -4, .5], [13, -1.5, 2], [13, 1.5, 2], [11, 4.5, .5]], R.cat, { id: 'gd', spec: 1, dz: 2 });
  /* 指環 */
  const ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; ring.push([3 + Math.cos(a) * 3, Math.sin(a) * 3, 1.15]); }
  k.c(ring, 'gold', { id: 'rg', spec: 1, straight: true, dz: 2 });
});
