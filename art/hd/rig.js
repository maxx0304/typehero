// HD-2D 動作骨架：不搬動畫好的像素，而是把零件座標換掉後重新打點，關節轉動才不會破洞、光影也照樣算。
import { sprite } from './core.js';

export const PAD_X = 32, PAD_T = 12, PAD_B = 8; // 上 12 下 8：light() 的 h*.6 暗部分界才會落在原本那一列
const rad = d => d * Math.PI / 180;

/** 沒給 pose 就是一般畫布，靜止圖完全照舊。
    pose.g[名字] = {x, y, r, at:[px,py]}：先繞 at 轉 r 度再平移；外層的 s.g 會一起帶動裡面的 */
export function rig(pose) {
  if (!pose) return sprite(96, 80);
  const S = sprite(96 + PAD_X * 2, 80 + PAD_T + PAD_B), stack = [], get = (n, k = 1) => { const t = pose.g?.[n]; return t && { x: (t.x || 0) * k, y: (t.y || 0) * k, r: (t.r || 0) * k, at: t.at }; };
  const rot = (x, y, d, at) => { const c = Math.cos(rad(d)), n = Math.sin(rad(d)); return [at[0] + (x - at[0]) * c - (y - at[1]) * n, at[1] + (x - at[0]) * n + (y - at[1]) * c]; };
  const go = ([x, y], st) => { for (let i = st.length - 1; i >= 0; i--) { const t = st[i]; if (t.r && t.at) [x, y] = rot(x, y, t.r, t.at); x += t.x; y += t.y; } return [x, y]; };
  const back = (x, y) => { for (const t of stack) { x -= t.x; y -= t.y; if (t.r && t.at) [x, y] = rot(x, y, -t.r, t.at); } return [x, y]; };
  const W = { w: S.w, h: S.h, px: S.px, pose };
  const off = p => [p[0] + PAD_X, p[1] + PAD_T];
  W.g = (name, fn, k) => { const t = get(name, k); if (t) stack.push(t); fn(); if (t) stack.pop(); return W; };
  /* from／to：管子兩端各自跟著不同的部位（脖子接頭、腿接身體），中間照長度內插，關節才不會裂開 */
  W.map = (pts, { from, to } = {}) => {
    const A = from && get(from) ? [...stack, get(from)] : stack, B = to && get(to) ? [...stack, get(to)] : stack;
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return pts.map((p, i) => {
      const k = len[i] / (len[len.length - 1] || 1), a = go(p, A), b = go(p, B); let y = a[1] + (b[1] - a[1]) * k;
      // 往下蹲、倒下時，手腳與尾巴貼地就好，不要插進地面（本來就在那麼低的點不動）
      if (y > p[1]) y = Math.max(p[1], Math.min(y, 77 - (p[2] || 0)));
      return [a[0] + (b[0] - a[0]) * k, y, ...p.slice(2)];
    });
  };
  W.raw = fn => { const keep = stack.splice(0); fn(); stack.push(...keep); return W; };
  const clip = o => o.clip ? { ...o, clip: (x, y) => o.clip(...back(x - PAD_X, y - PAD_T)) } : o;
  const tex = o => o.tex ? { ...o, tex: (u, v, x, y) => o.tex(u, v, ...back(x - PAD_X, y - PAD_T).map(Math.round)) } : o;
  W.tube = (pts, o = {}) => { S.tube(W.map(pts, o).map(p => [...off(p), p[2]]), tex(clip(o))); return W; };
  W.poly = (pts, o = {}) => { S.poly(pts.map(p => { const [x, y] = go(p, stack); return off([x, y > p[1] ? Math.max(p[1], Math.min(y, 77)) : y]); }), tex(clip(o))); return W; };
  W.ell = (cx, cy, rx, ry, o = {}) => { const [x, y] = off(go([cx, cy], stack)); S.ell(x, y, rx, ry, { ...tex(clip(o)), rot: (o.rot || 0) + stack.reduce((a, t) => a + t.r, 0) }); return W; };
  /* 任意形狀與紋理函式都用螢幕座標算，反查回零件原本的座標，花紋才會黏在部位上、靜止圖也不位移 */
  W.part = (x0, y0, x1, y1, f, o = {}) => {
    const c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(p => off(go(p, stack))), xs = c.map(p => p[0]), ys = c.map(p => p[1]);
    S.part(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => f(...back(x - PAD_X, y - PAD_T)), tex(clip(o)));
    return W;
  };
  W.dot = (x, y, c, glow) => { const [a, b] = off(go([x, y], stack)); S.dot(a, b, c, glow); return W; };
  W.dots = (l, c, glow) => { l.forEach(([x, y]) => W.dot(x, y, c, glow)); return W; };
  return W;
}
