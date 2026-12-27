// 武器：正面立繪、背面戰鬥、每個動作格都用這一支，前後才會是同一把。(x,y)＝握把位置，a＝武器朝向（度，-90 朝上）。
import { RAMP } from './core.js';

const fireRamp = ['#ff9626', '#ff9626', '#ff9626', '#ff9626', '#ff9626', '#7a1c22'];
const solid = c => [c, c, c, c, c, c];
const orbOf = w => w === 'fire' ? 'orange' : w === 'water' ? 'blue' : w === 'wood' ? 'green' : 'purple';
const DARK = ['#d8b8ff', '#9a5ae8', '#5a3a8a', '#3a2756', '#2a1b3a', '#140c1e'];
const local = (x, y, a) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return (f, side = 0) => [x + c * f - n * side, y + n * f + c * side]; };
const T = (s, P, pts, o) => s.tube(pts.map(([f, side, r]) => [...P(f, side), r]), o);

function staff(s, C, P) {
  T(s, P, [[-24, 0, 1.3], [0, 0, 1.6], [22, 0, 1.8]], { m: 'wood', id: 'st', straight: true });
  [-1, 1].forEach(k => T(s, P, [[22, 0, 1.6], [26, k * 6.5, 1.6], [33, k * 6, 1], [36, k * 2.5, .5]], { m: 'wood', id: 'st' }));
  const [ox, oy] = P(30, 0);
  s.ell(ox, oy, 5, 5.2, { m: orbOf(C.L.wfx), spec: 1, glow: .45, id: 'orb' }); s.dots([[ox - 2, oy - 2], [ox - 1, oy - 3], [ox - 2, oy - 3]].map(p => p.map(Math.round)), '#ffffff');
  T(s, P, [[22.5, -2.2, 1.5], [22.5, 2.2, 1.5]], { m: 'gold', spec: .8, id: 'col' });
}

/* 短刀、長劍、測試者之刃：差在刃長、刃寬與配色 */
function blade(s, C, P, kind, id, z) {
  const fire = C.L.wfx === 'fire', dk = kind === 'testblade';
  const len = kind === 'sword' ? 24 : dk ? 23 : 16, w = kind === 'sword' ? 2.9 : dk ? 3.2 : 2.5;
  const poly = (pts, o) => s.poly(pts.map(([f, side]) => P(f, side)), o);
  if (fire) [[8, -3.2], [len - 5, 3]].forEach(([f, k]) => T(s, P, [[f, k, 1.8], [f + 5, k * 1.9, .4]], { m: fireRamp, glow: 1, id: 'bf' + id }));
  poly([[3, -w], [len - 4, -w * (dk ? 1.25 : .9)], [len + 1, 0], [3, 0]], { m: dk ? DARK : 'steel', flat: 1, bias: .14, id, z });
  poly([[3, 0], [len + 1, 0], [len - 4, w * .9], ...(dk ? [[len - 8, w * .5], [len - 10, w * 1.3]] : []), [3, w]], { m: fire ? 'orange' : dk ? DARK : 'steel', flat: 1, bias: -.18, id, z, glow: fire ? .5 : 0 });
  if (dk) { T(s, P, [[4, 0, .5], [len - 4, 0, .5]], { m: solid('#c9a6ff'), glow: 1, id }); [[len - 3, -6], [9, 6]].forEach(([f, k]) => s.ell(...P(f, k), 1, 1, { m: solid('#c9a6ff'), glow: 1, id: 'sp' + f })); }
  const g = kind === 'sword' ? 5.5 : 4;
  T(s, P, [[2.5, -g, 1.3], [2.5, g, 1.3]], { m: dk ? solid('#c9a6ff') : 'gold', glow: dk ? .7 : 0, id: id + 'g', z });
  T(s, P, [[-4.5, 0, 1.5], [1, 0, 1.5]], { m: 'leather', id: id + 'k', z });
  s.ell(...P(-5.5, 0), 1.7, 1.7, { m: dk ? DARK : 'gold', id: id + 'p', z });
}

/* 弓：握把在原點，a＝射出方向；pull 是弦被拉到的點（沒給就是沒拉） */
function bow(s, C, P, { pull, arrow } = {}) {
  const tipA = P(-7, -21), tipB = P(-7, 21), str = { m: solid('#f6ecc0'), glow: 1, id: 'str', straight: true };
  const mid = pull || P(-7, 0);
  s.tube([[...tipA, .5], [...mid, .5]], str); s.tube([[...mid, .5], [...tipB, .5]], str);
  T(s, P, [[-7, -22, .7], [-3, -20, 1.3], [1, -14, 1.8], [0, 0, 2.4], [1, 14, 1.8], [-3, 20, 1.3], [-7, 22, .7]], { m: 'wood', id: 'bow' });
  [-10, 10].forEach(k => T(s, P, [[-1.5, k, 1], [3, k, 1]], { m: C.L.wfx === 'fire' ? 'orange' : 'gold', spec: .8, id: 'bw' + k }));
  if (arrow) {
    const fire = C.L.wfx === 'fire', tip = P(9, 0);
    s.tube([[...mid, .6], [...tip, .6]], { m: 'bone', id: 'arrow', straight: true });
    s.poly([P(13, 0), P(7, -3), P(8, 0), P(7, 3)], { m: fire ? 'orange' : 'steel', flat: 1, bias: .14, id: 'ahead', glow: fire ? .8 : 0 });
  }
}

/* 連弩：a＝射出方向 */
function crossbow(s, C, P, { arrow = true } = {}) {
  T(s, P, [[-8, .5, 2.6], [0, 0, 2.2], [12, 0, 1.9]], { m: 'wood', id: 'xs', straight: true });
  s.tube([[...P(5, -12), .5], [...P(1, 0), .5], [...P(5, 12), .5]], { m: solid('#f6ecc0'), glow: 1, id: 'str', straight: true });
  T(s, P, [[5, -12, .8], [9, -8, 1.6], [11, 0, 2], [9, 8, 1.6], [5, 12, .8]], { m: C.L.wfx === 'fire' ? 'copper' : 'leather', id: 'xl' });
  if (arrow) { T(s, P, [[2, 0, .6], [15, 0, .6]], { m: 'bone', id: 'arrow', straight: true }); s.poly([P(19, 0), P(13, -2.5), P(13, 2.5)], { m: C.L.wfx === 'fire' ? 'orange' : 'steel', flat: 1, bias: .14, id: 'ahead' }); }
  T(s, P, [[10, -1.6, 1.3], [10, 1.6, 1.3]], { m: 'gold', id: 'xg' });
  s.ell(...P(-2, 0), 2.6, 2.6, { m: RAMP.steel, id: 'xm' });
}

export function shield(s, C, x, y) {
  const o = (m, id, bias = 0) => ({ m, id, bias, flat: .5 });
  s.poly([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 2], [x + 4, y + 8], [x, y + 11], [x - 4, y + 8], [x - 8, y + 2]], { ...o('steel', 'sh'), bevel: 3 });
  s.poly([[x - 6, y - 6], [x + 6, y - 6], [x + 6, y + 1], [x, y + 8], [x - 6, y + 1]], { ...o('blue', 'shf'), bevel: 3 });
  s.tube([[x, y - 5, 1.1], [x, y + 5, 1.1]], o('white', 'shc')); s.tube([[x - 4, y - 1, 1.1], [x + 4, y - 1, 1.1]], o('white', 'shc'));
}

export function weapon(s, C, kind, x, y, a, opt = {}) {
  const P = local(x, y, a);
  if (kind === 'staff') staff(s, C, P);
  else if (kind === 'bow') bow(s, C, P, opt);
  else if (kind === 'crossbow') crossbow(s, C, P, opt);
  else blade(s, C, P, kind, opt.id || 'bl', opt.z);
}
