// HD-2D 魔物 B 組共用小工具：沿管子取樣（吸盤、背鰭貼著走）、乾淨的眼睛。魔物圖共用。

/* 動作用：沒有骨架（靜止圖）時全部等於什麼都沒做 */
export const G = (s, name, fn, k) => s.g ? s.g(name, fn, k) : fn();
export const M = (s, pts, o) => s.map ? s.map(pts, o) : pts;
export const R = (s, fn) => s.raw ? s.raw(fn) : fn();

/** 把「嘴閉著時下顎上的點」照這一格下顎實際轉的角度轉過去：口腔下緣用它，紅色才不會露在下顎外 */
export function turn(s, name, [x, y]) {
  const t = s.pose?.g?.[name]; if (!t?.r) return [x, y];
  const a = t.r * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), [ax, ay] = t.at;
  return [ax + (x - ax) * c - (y - ay) * n, ay + (x - ax) * n + (y - ay) * c];
}

/** 生氣的斜眉：往臉中間壓下去，圓眼大嘴才不會看起來像在笑 */
export const frown = (s, list, c, r = 1.2) => s.pose?.mad && list.forEach(([a, b, x, y]) => s.tube([[a, b, r], [x, y, r]], { m: [c, c, c, c, c, c], flat: 1, glow: 1, id: 'frown' }));

/** 閉眼：一道往下彎的弧線，像睡著（倒下、受傷用） */
export function shutEye(s, cx, cy, half, c) {
  for (let i = -half; i <= half; i++) s.dot(cx + i, cy + (Math.abs(i) >= half - 1 ? 0 : 1), c);
}

/** Catmull-Rom 取樣，跟 core 的 tube 同一條曲線，貼在上面的零件才不會飄 */
export function path(pts, step = 1) {
  const P = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], k = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, q = [0, 1, 2].map(a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t));
      const tx = p2[0] - p0[0] + (p3[0] - p1[0] - p2[0] + p0[0]) * t, ty = p2[1] - p0[1] + (p3[1] - p1[1] - p2[1] + p0[1]) * t, n = Math.hypot(tx, ty) || 1;
      P.push({ x: q[0], y: q[1], r: q[2], tx: tx / n, ty: ty / n });
    }
  }
  return P;
}

/** 固定色的平塗板：嘴內、眼眶這種要乾淨、不吃光的地方 */
export const flat = (s, pts, c, o = {}) => s.poly(pts, { m: [c, c, c, c, c, c], flat: 1, glow: 1, ...o });

/** 眼睛：上眼瞼壓一道粗線、一塊虹膜、直瞳、一點高光；格子越少越有神。(x,y) 是虹膜左上角，看向左 */
export function eye(s, x, y, [hi, mid, low], lid = '#1a0c1e') {
  // 倒下時閉眼：一道往下彎的弧線，像睡著
  if (s.pose?.shut) return s.dots([[x - 1, y + 1], [x, y + 2], [x + 1, y + 2], [x + 2, y + 2], [x + 3, y + 2], [x + 4, y + 2], [x + 5, y + 1]], lid);
  [[1, 0, 4], [0, 1, 5], [0, 2, 5], [1, 3, 3]].forEach(([dx, dy, n], row) => { for (let i = 0; i < n; i++) s.dot(x + dx + i, y + dy, row === 0 ? hi : row === 3 ? low : mid); });
  s.dots([[x + 2, y], [x + 2, y + 1], [x + 2, y + 2]], lid);
  s.dot(x + 1, y + 1, '#ffffff');
  s.dots([[x - 1, y - 1], [x, y - 1], [x + 1, y - 1], [x + 2, y - 1], [x + 3, y - 1], [x + 4, y - 1], [x + 5, y], [x + 6, y], [x - 1, y], [x + 1, y + 4], [x + 2, y + 4], [x + 3, y + 4]], lid);
}
