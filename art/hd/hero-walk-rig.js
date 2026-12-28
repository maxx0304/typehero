// 村莊走路圖的大尺寸（48×66）骨架：主角與村民共用。地圖一格 48 像素，原生畫才不會有放大的色塊感。
// 水平中心 x=24，腳底 y=63。只畫「下、上、左」，右邊由呼叫端翻面。
import { sprite } from './core.js';
import { shift } from './hero-kit.js';
export { eye, brow } from './hero-kit.js';

export const L_W = 48, L_H = 66, L_OX = 24, L_OY = 63;
export const INK = '#2a1626';

export const pen = s => ({
  poly: (pts, m, id, bias = 0) => s.poly(pts, { m, id, bias, flat: 1 }),
  soft: (pts, m, id, bias = 0, bevel = 3) => s.poly(pts, { m, id, bias, bevel }),
  limb: (pts, m, id, bias = 0) => s.tube(pts, { m, id, bias, straight: true }),
  curve: (pts, m, id, bias = 0) => s.tube(pts, { m, id, bias }),
  ell: (x, y, rx, ry, m, id, o = {}) => s.ell(x, y, rx, ry, { m, id, ...o })
});

/**
 * 一格。cfg：
 *   skin, pants, boots, sleeve, cuff, hand：色階
 *   headY 臉中心、sw 肩半寬、waist 腰半寬、hemY 衣襬高、hemW 衣襬半寬、legY 大腿起點、hunch（側面頭往前伸幾格）
 *   behind(p, v) 身後的東西；torso(p, v) 衣服；head(p, v) 臉、髮、帽；front(p, v) 手上拿的東西
 * v＝{ dir, y（起伏）, k（跨步 -1/0/1）, side, hx, hands:{l,r,near,far} }
 */
export function figure(cfg, dir, step, stand, { h = L_H, dy = 0, dip = 0, talk = false } = {}) {
  /* dip/talk/h/dy 給村民站姿用：呼吸、說話手勢、裁成 48×64 */
  const R = sprite(L_W, h), s = dy ? shift(R, 0, dy) : R, p = pen(s), side = dir === 'left';
  const contact = step % 2 === 0, k = stand || !contact ? 0 : step === 0 ? 1 : -1, y = stand ? dip : contact ? 0 : -1;
  const { sw, waist, hemY, hemW, legY } = cfg, sy = cfg.headY + 12.5, hx = side ? L_OX - 2 - (cfg.hunch || 0) : L_OX;
  const swing = k * 2;
  const hands = side ? { near: [23 - k * 7, sy + 12], far: [25 + k * 7, sy + 12] } : { l: [24 - sw - 2, sy + 12 - swing], r: [24 + sw + 2, sy + 12 + swing] };
  if (talk && !side) hands[cfg.free || 'r'] = [24 + (cfg.free === 'l' ? -1 : 1) * (sw + 4), sy + 4];
  cfg.pose?.(hands, { dir, side, sy, k });
  const v = { s, dir, y, k, side, hx, sy, step, stand, hands, talk };

  cfg.behind?.(p, v);
  const leg = (x, foot, lift, id, bias) => {
    p.limb([[x, legY + y, 3], [(x + foot) / 2, (legY + 57 - lift) / 2, 2.6], [foot, 57 - lift, 2.3]], cfg.pants, id, bias);
    const bx = side ? foot - 1.8 : foot + (id === 'll' ? -.6 : .6);
    p.limb([[foot, 54 - lift, 3.4], [foot, 59.5 - lift, 3.1]], cfg.boots, id + 'b', bias);
    p.ell(bx, 60.4 - lift, side ? 5 : 4.3, 2.7, cfg.boots, id + 'b', { bias });
    p.limb([[foot - 3.2, 54 - lift, 1], [foot + 3.2, 54 - lift, 1]], cfg.boots, id + 'c', bias + .26);
    p.limb([[foot - 2.8, 57.5 - lift, .6], [foot + 2.8, 57.5 - lift, .6]], 'dark', id + 'c', bias);
    p.ell(bx - (side ? 2.6 : 0), 60 - lift, 1.6, 1, 'steel', id + 't', { bias: bias - .1 });
    p.limb([[bx - (side ? 4.5 : 4), 62.4 - lift, .5], [bx + (side ? 3.5 : 4), 62.4 - lift, .5]], cfg.boots, id + 's', bias - .45);
  };
  const up = i => !stand && step === i ? 3 : 0;
  if (side) {
    leg(k ? 26 : 27, k ? 25 + k * 8 : 28, up(3), 'lb', -.24);
    leg(k ? 23 : 22, k ? 23 - k * 8 : 20.5, up(1), 'lf', .05);
  } else {
    leg(19.5, 18.5, k > 0 ? 3 : 0, 'll', k > 0 ? -.12 : 0);
    leg(28.5, 29.5, k < 0 ? 3 : 0, 'rl', k < 0 ? -.12 : 0);
  }

  const arm = (a, h, id, bias = 0) => {
    const e = [(a[0] + h[0]) / 2 + (side ? 0 : a[0] < 24 ? -1.2 : 1.2), (a[1] + h[1]) / 2 + y];
    p.limb([[a[0], a[1] + y, 3], [...e, 2.6]], cfg.sleeve, id, bias);
    p.limb([[...e, 2.6], [h[0], h[1] + y, 2]], cfg.sleeve, id, bias);
    p.limb([[e[0] + (h[0] - e[0]) * .45, e[1] + (h[1] + y - e[1]) * .45, 2.7], [h[0], h[1] + y, 3]], cfg.cuff, id + 'c', bias);
    p.ell(h[0], h[1] + y + 2, 2.9, 2.8, cfg.hand, id + 'h', { bias });
    p.limb([[h[0] - 2, h[1] + y - .2, .5], [h[0] + 2, h[1] + y - .2, .5]], 'dark', id + 'c', bias);
  };
  if (side) arm([26, sy + 1], hands.far, 'ab', -.22);
  cfg.torso(p, v);
  if (side) arm([23.5, sy + 1], hands.near, 'af');
  else { arm([24 - sw + 1.5, sy + .5], hands.l, 'al'); arm([24 + sw - 1.5, sy + .5], hands.r, 'ar', -.08); }
  cfg.head(p, v);
  cfg.front?.(p, v);
  return s;
}

/* 一般身形的衣服：上身＋衣襬，右側暗一階，回傳寬度供呼叫端疊裝飾 */
export function tunic(p, v, cfg, m, trim) {
  const { y, side, sy } = v, { hemY, hemW } = cfg, sw = side ? cfg.sw * .7 : cfg.sw, w = side ? cfg.waist * .75 : cfg.waist, hw = side ? hemW * .75 : hemW;
  const wy = (sy + hemY) / 2 + 2;
  p.soft([[24 - sw + 1, sy - 2 + y], [24 + sw - 1, sy - 2 + y], [24 + sw, sy + 2 + y], [24 + w, wy + y], [24 + hw, hemY + y], [24 - hw, hemY + y], [24 - w, wy + y], [24 - sw, sy + 2 + y]], m, 'torso', 0, 4);
  p.poly([[24 + sw - 2.5, sy + y], [24 + sw, sy + 2 + y], [24 + w, wy + y], [24 + hw, hemY + y], [24 + hw - 4, hemY + y], [24 + w - 2.5, wy + y]], m, 'torso', -.2);
  p.limb([[24 - hw + 1, hemY - 1 + y, .9], [24 + hw - 1, hemY - 1 + y, .9]], trim, 'hem');
  return { sw, w, hw, wy };
}
