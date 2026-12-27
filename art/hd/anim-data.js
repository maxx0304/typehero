// HD-2D 魔物動作設定：ACTIONS 每個動作的節奏（共用），ANIM 每隻魔物的關節怎麼動。位移一律整格。
// 面向左，所以 dx 負＝往前撲；轉角正＝順時針。
export const ACTIONS = ['idle', 'attack', 'hurt', 'angry', 'down'];
export const ACTION_NAMES = { idle: '待機', attack: '攻擊', hurt: '受傷', angry: '生氣', down: '倒下' };

/* 整體節奏。k＝這一格的關節用哪一組姿勢 */
const BASE = {
  // 第 1 格刻意什麼都沒有：要跟定稿靜止圖一模一樣
  idle: [{ ms: 260 }, { ms: 220, k: 'in', flick: 1 }, { ms: 260, k: 'top', flick: 2 }, { ms: 220, k: 'out', flick: 3 }],
  attack: [{ ms: 130, k: 'ready', dx: 2 }, { ms: 260, k: 'wind', dx: 5, flick: 1 }, { ms: 70, k: 'strike', dx: -9, open: true, flick: 2 }, { ms: 230, k: 'hold', dx: -10, open: true, flick: 3 }, { ms: 110, k: 'back', dx: -4, flick: 4 }, { ms: 140, k: 'rest', dx: -1 }],
  hurt: [{ ms: 90, k: 'hit', dx: 5, shut: true, flash: .7 }, { ms: 150, k: 'hit', dx: 7, shut: true }, { ms: 150, k: 'sway', dx: 4, shut: true }, { ms: 180, k: 'rest', dx: 1 }],
  angry: [{ ms: 130, k: 'rise', open: true, mark: true, flick: 1 }, { ms: 130, k: 'roar', open: true, mark: true, red: .05, flick: 2 }, { ms: 110, k: 'roar2', dx: -1, open: true, mark: true, red: .09, flick: 3 }, { ms: 110, k: 'roar', dx: 1, open: true, mark: true, red: .05, flick: 4 }, { ms: 110, k: 'roar2', dx: -1, open: true, mark: true, red: .09, flick: 5 }, { ms: 180, k: 'rise', open: true, mark: true, flick: 6 }],
  down: [{ ms: 150, k: 'd1', dx: 4, shut: true }, { ms: 150, k: 'd2', dx: 3, shut: true, dim: .8 }, { ms: 150, k: 'd3', dx: 2, shut: true, dim: .65 }, { ms: 260, k: 'd4', dx: 2, shut: true, dim: .5 }, { ms: 420, k: 'd5', dx: 2, shut: true, dim: .5, z: 1 }, { ms: 420, k: 'd4', dx: 2, shut: true, dim: .5, z: 2 }]
};

/* g(名字) 給的是 [x, y, 轉角, 支點]；沒寫到的部位不動 */
const rigged = (mark, zzz, poses, extra = {}) => ({
  mark, zzz,
  frames: a => BASE[a].map(f => {
    const g = {};
    for (const [n, [x = 0, y = 0, r = 0, at]] of Object.entries(poses[f.k] || {})) g[n] = { x, y, r, at };
    return { ...f, pose: { g, open: f.open, shut: f.shut, mad: f.mark, ...extra[f.k] } };
  })
});

/* 倒下的五格＝最後姿勢的 25%、55%、85%、100%、再沉一格 */
const settle = end => Object.fromEntries([['d1', .2], ['d2', .5], ['d3', .8], ['d4', 1], ['d5', 1.06]].map(([k, t]) =>
  [k, Object.fromEntries(Object.entries(end).map(([n, [x, y, r = 0, at]]) => [n, [Math.round(x * Math.min(t, 1)), Math.round(y * t), r * Math.min(t, 1), at]]))]));

const crab = (() => {
  const claw = [34, 50], pinch = [24, 39], rc = [74, 42];
  const P = (body, arm, open, back, eyes, more = {}) => ({ body: [0, body], claw: [arm[0], arm[1], arm[2], claw], pinch: [0, 0, open, pinch], rclaw: [0, 0, back, rc], eyes: [0, eyes], ...more });
  return rigged([87, 6], [70, 22], {
    in: P(1, [0, 0, 0], 0, 0, 0, { steam: [1, -2] }), top: P(1, [0, -1, 2], 5, -4, 1, { steam: [3, -4] }), out: P(0, [0, -1, 2], 3, -3, 0, { steam: [5, -6] }),
    ready: P(2, [3, -1, 8], 10, 0, 0), wind: P(3, [8, -5, 20], 30, -10, -1), strike: P(1, [-7, 2, -14], 34, 14, 0), hold: P(2, [-9, 4, -18], 0, 16, 1), back: P(1, [-3, 1, -6], 6, 6, 0), rest: P(0, [0, 0, 0], 0, 0, 0),
    hit: P(3, [5, 3, -10], 12, 24, 3), sway: P(1, [2, 1, -4], 4, 8, 1),
    rise: P(-3, [-5, -5, 18], 28, -20, -3, { steam: [0, -3] }), roar: P(-6, [-8, -6, 28], 40, -34, -5, { steam: [2, -3] }), roar2: P(-6, [-9, -6, 32], 10, -40, -6, { steam: [4, -4] }),
    ...settle({ body: [0, 10], claw: [2, 5, -22, claw], pinch: [0, 0, 8, pinch], rclaw: [0, 0, 40, rc], eyes: [0, 7], steam: [0, 0] })
  }, { d3: { noSteam: 1 } });
})();

const octo = (() => {
  const sw = [23, 47], P = (body, sword, a, more = {}) => ({ body: [body[0], body[1]], sword: [sword[0], sword[1], sword[2], sw], a1: [a, -a], a2: [-a, 0], a3: [-a, -a], tails: [0, a], f1: [0, a], f2: [a, -a], ...more });
  return rigged([89, -4], [76, 4], {
    in: P([0, 1], [0, 0, 2], 1), top: P([0, 2], [0, 1, 4], 2), out: P([0, 1], [0, 0, 2], 0, { tails: [0, -2] }),
    ready: P([2, 1], [4, -2, 14], 1), wind: P([5, 0], [10, -3, 34], 2, { tails: [3, -3] }), strike: P([-4, 2], [-3, 8, -28], -2, { tails: [6, 2] }), hold: P([-4, 3], [-3, 11, -40], -3, { tails: [4, 4] }), back: P([-2, 1], [-3, 5, -20], -1), rest: P([0, 0], [0, 0, 0], 0),
    hit: P([5, 2], [6, 2, 30], 4, { a1: [3, -6], a2: [4, -3], a3: [2, -5], tails: [-4, -4] }), sway: P([2, 1], [2, 1, 12], 2),
    rise: P([0, -2], [1, -3, 10], -3, { a1: [3, -5], a3: [-3, -5], f1: [-5, -5], f2: [3, -6] }),
    roar: P([0, -5], [2, -6, 18], -5, { a1: [5, -12], a3: [-5, -12], a2: [2, -2], f1: [-7, -10], f2: [3, -12], tails: [2, -5] }),
    roar2: P([-1, -5], [-1, -7, 6], -6, { a1: [3, -15], a3: [-3, -9], a2: [-1, -2], f1: [-6, -14], f2: [1, -8], tails: [5, -2] }),
    ...settle({ body: [2, 13], sword: [2, 21, -46, sw], a1: [2, 0], a2: [2, 1], a3: [-3, 1], tails: [-3, 16], f1: [0, 6], f2: [-2, 16] })
  });
})();

const lava = (() => {
  const jw = [27, 47], P = (body, head, jaw, more = {}) => ({ body: [0, body], head: [head[0], head[1]], jaw: [0, 0, jaw, jw], tail: [0, -body], spark: [0, 0], ...more });
  return rigged([4, 16], [8, 26], {
    in: P(1, [0, 0], 0, { spark: [1, -2] }), top: P(1, [0, 1], 0, { spark: [-1, -4] }), out: P(0, [0, 1], 0, { spark: [1, -5] }),
    ready: P(1, [4, 1], 0), wind: P(3, [9, 3], 0, { spark: [0, -3] }), strike: P(-1, [-8, -1], -24), hold: P(0, [-9, 1], -18), back: P(1, [-3, 1], 0), rest: P(0, [0, 0], 0),
    hit: P(3, [10, 2], 0, { tail: [3, -4] }), sway: P(1, [5, 1], 0),
    rise: P(-1, [1, -4], -16, { spark: [0, -1] }), roar: P(-3, [2, -9], -28, { spark: [0, -2] }), roar2: P(-2, [1, -10], -22, { spark: [2, -4] }),
    ...settle({ body: [0, 8], head: [1, 9], jaw: [0, 0, 0, jw], tail: [0, -1] })
  }, { rise: { erupt: 1 }, roar: { erupt: 1 }, roar2: { erupt: 1 } });
})();

const crane = (() => {
  const w = [52, 46], P = (body, head, wing, more = {}) => ({ body: [0, body], head: [head[0], head[1]], wing: [0, 0, wing, w], fwing: [0, 0, wing * .8, w], tail: [0, 0], ice: [0, 0], ...more });
  return rigged([44, 2], [34, 40], {
    in: P(1, [0, 0], 3, { ice: [0, 1] }), top: P(1, [-1, 1], 7, { ice: [0, 2] }), out: P(0, [0, 1], 2, { ice: [0, 1] }),
    ready: P(1, [4, 1], -6), wind: P(3, [10, 0], -16), strike: P(2, [-6, 15], 24, { tail: [2, -4] }), hold: P(2, [-5, 18], 30, { tail: [2, -4] }), back: P(1, [-2, 6], 10), rest: P(0, [0, 0], 0),
    hit: P(3, [10, -3], 28, { tail: [2, 3] }), sway: P(1, [5, -1], 12),
    rise: P(-1, [2, -4], -14), roar: P(-3, [1, -8], -30, { wing: [1, 0, -24, w], fwing: [-2, 0, -34, w], ice: [-2, -3] }), roar2: P(-3, [0, -7], 4, { fwing: [-1, 0, -12, w], ice: [-4, -5] }),
    ...settle({ body: [0, 11], head: [1, 27], wing: [0, -3, 40, w], fwing: [0, -2, 52, w], tail: [0, -9], ice: [0, 8] })
  });
})();

const dragon = (() => {
  const wr = [56, 46], wl = [60, 42], jw = [32, 28];
  const P = (body, head, jaw, wing, more = {}) => ({ body: [0, body], head: [head[0], head[1]], jaw: [0, 0, jaw, jw], wr: [0, 0, wing, wr], wl: [0, 0, wing * .7, wl], tail: [0, 0], hand: [0, 0], ...more });
  return rigged([50, -4], [30, 34], {
    in: P(1, [0, 0], 0, 3, { tail: [0, -1] }), top: P(1, [0, 1], 0, 7, { tail: [-1, -3], hand: [0, -1] }), out: P(0, [0, 1], 0, 2, { tail: [0, -2], hand: [0, -1] }),
    ready: P(1, [4, -1], 0, -6, { hand: [2, -3] }), wind: P(3, [9, -5], 0, -16, { hand: [3, -7], tail: [1, -5] }), strike: P(1, [-7, 6], -22, 20, { hand: [-6, 6], tail: [-2, 2] }), hold: P(2, [-8, 8], -24, 24, { hand: [-7, 9] }), back: P(1, [-3, 3], 0, 8, { hand: [-2, 3] }), rest: P(0, [0, 0], 0, 0),
    hit: P(3, [8, -3], 0, 22, { tail: [-2, -6], hand: [5, -4] }), sway: P(1, [4, -1], 0, 10),
    rise: P(3, [-1, 9], -14, -16, { hand: [-2, -6], tail: [0, -5] }), roar: P(5, [-3, 14], -26, -30, { hand: [-3, -16], tail: [1, -13], wl: [-7, -3, -30, wl] }), roar2: P(5, [-4, 13], -22, -20, { hand: [-4, -13], tail: [-1, -16], wl: [-5, -1, -16, wl] }),
    ...settle({ body: [0, 11], head: [-1, 27], jaw: [0, 0, 0, jw], wr: [0, -3, 30, wr], wl: [0, 2, 30, wl], tail: [-1, -8], hand: [1, 17] })
  });
})();

const ink = (() => {
  const jw = [25, 30], tl = [72, 68];
  const P = (head, jaw, mane, tail, paw, more = {}) => ({ head: [head[0], head[1]], jaw: [0, 0, jaw, jw], mane: [mane[0], mane[1]], tail: [0, 0, tail, tl], paw: [paw[0], paw[1]], chest: [Math.round(head[0] / 3), Math.round(head[1] / 4)], ...more });
  return rigged([58, -2], [38, 30], {
    in: P([0, 1], 0, [1, 0], -2, [0, 0]), top: P([0, 2], 0, [2, 1], -4, [0, 1]), out: P([0, 1], 0, [0, 1], -2, [0, 0]),
    ready: P([4, -1], 0, [0, 0], -5, [2, -1]), wind: P([10, -4], 0, [-2, 0], -12, [5, -3]), strike: P([-7, 7], -24, [5, -1], 6, [-7, 0]), hold: P([-8, 8], -26, [3, 1], 8, [-8, 1]), back: P([-3, 3], 0, [1, 0], 2, [-3, 0]), rest: P([0, 0], 0, [0, 0], 0, [0, 0]),
    hit: P([10, 0], 0, [-4, -2], 10, [4, -2]), sway: P([5, 0], 0, [-2, -1], 5, [2, -1]),
    rise: P([1, -4], -16, [1, -2], -8, [0, -5]), roar: P([0, -7], -28, [4, -3], -16, [-2, -10]), roar2: P([-2, -6], -22, [2, -5], -10, [-3, -9]),
    ...settle({ head: [-1, 25], jaw: [0, 0, 0, jw], mane: [2, 1], tail: [0, 0, 26, tl], paw: [-1, 9], chest: [0, 8] })
  });
})();

const wolf = (() => {
  const hd = [32, 32], jw = [22, 33], tl = [70, 38];
  const P = (body, head, jaw, tail, paw, more = {}) => ({ body: [0, body], head: [head[0], head[1], head[2], hd], jaw: [0, 0, jaw, jw], tail: [0, 0, tail, tl], mane: [0, 0], paw, spark: [0, 0], ...more });
  return rigged([8, 2], [30, 14], {
    in: P(1, [0, 0, 0], 0, -4, [0, 0], { spark: [1, -2] }), top: P(1, [0, 1, 0], 0, -8, [0, 0], { spark: [-1, -4] }), out: P(0, [0, 1, 0], 0, -4, [0, 0], { spark: [1, -5] }),
    ready: P(2, [2, 1, -6], 0, -6, [1, 0]), wind: P(4, [6, -1, 14], 0, -16, [3, 0]), strike: P(0, [-6, 3, -4], -26, 16, [-9, -6]), hold: P(2, [-6, 4, -8], -22, 20, [-10, 0]), back: P(1, [-2, 1, 0], 0, 8, [-4, -2]), rest: P(0, [0, 0, 0], 0, 0, [0, 0]),
    hit: P(2, [8, -2, 16], 0, 18, [3, -5], { mane: [2, 1] }), sway: P(1, [4, 0, 6], 0, 8, [1, -1]),
    rise: P(2, [-1, 5, -14], -16, -14, [0, 0], { mane: [0, -2] }), roar: P(-2, [2, -5, 24], -30, -24, [0, 0], { mane: [1, -4] }), roar2: P(-1, [1, -4, 20], -24, -30, [-1, 0], { mane: [-1, -5] }),
    ...settle({ body: [0, 13], head: [-1, 16, -8, hd], jaw: [0, 0, 0, jw], tail: [0, 0, 22, tl], mane: [0, 2], paw: [-5, 1], spark: [0, 6] })
  });
})();

const coo = (() => {
  const jw = [31, 42], wg = [52, 48], fw = [30, 46], tl = [66, 54], cr = [43, 19];
  const P = (body, face, wing, crest, tail, more = {}) => ({ body: [0, body], face: [face[0], face[1]], jaw: [0, 0, 0, jw], wing: [0, 0, wing, wg], fwing: [0, 0, -wing * .7, fw], crest: [0, 0, crest, cr], tail: [0, 0, tail, tl], ...more });
  const open = (p, a) => ({ ...p, jaw: [0, 0, a, jw] });
  return rigged([74, 8], [62, 14], {
    in: P(1, [0, 0], -3, 3, 0), top: P(2, [0, 0], -7, 6, -4), out: P(1, [0, 0], -3, 2, -2),
    ready: P(3, [1, 0], 6, -6, 4), wind: P(4, [4, -1], -22, -14, -10), strike: open(P(-4, [-5, 2], -40, 16, 12), -24), hold: open(P(-1, [-5, 3], 14, 12, 8), -20), back: P(1, [-2, 1], -12, 4, 4), rest: P(0, [0, 0], 0, 0, 0),
    hit: P(2, [4, -2], -38, -22, 16), sway: P(1, [2, -1], -18, -10, 8),
    rise: open(P(1, [0, 1], -20, -10, -8), -14), roar: open(P(-4, [0, -3], -52, -4, -20), -28), roar2: open(P(-3, [-1, -2], -30, 6, -16), -22),
    ...settle({ body: [0, 9], face: [-1, 6], jaw: [0, 0, 0, jw], wing: [0, 0, 16, wg], fwing: [0, 0, -12, fw], crest: [0, 0, 62, cr], tail: [0, 0, 18, tl] })
  });
})();

const frog = (() => {
  const P = (body, sac, eyes, b1 = [0, 0], b2 = [0, 0]) => ({ body: [0, body], sac: [sac[0], sac[1]], eyes: [0, eyes], bub1: b1, bub2: b2 });
  return rigged([74, 8], [62, 14], {
    in: P(1, [0, 0], 0, [0, -1], [0, -1]), top: P(1, [-1, 0], 0, [1, -2], [-1, -3]), out: P(0, [0, 0], 0, [0, -3], [0, -2]),
    ready: P(2, [0, 0], 0), wind: P(4, [2, -1], 1, [2, -2], [2, -2]), strike: P(-4, [-3, 0], -2), hold: P(-2, [-3, 0], -1), back: P(1, [-1, 0], 0), rest: P(0, [0, 0], 0),
    hit: P(3, [3, 1], 2, [3, -4], [-3, -4]), sway: P(1, [1, 0], 1, [1, -2], [-1, -2]),
    rise: P(3, [0, -2], 0), roar: P(-3, [-1, 0], -4, [-2, -4], [2, -5]), roar2: P(-4, [-1, 0], -5, [-1, -6], [1, -3]),
    ...settle({ body: [0, 7], sac: [2, 2], eyes: [0, 5], bub1: [0, 12], bub2: [0, 16] })
  }, { in: { puff: 0 }, top: { puff: 1 }, wind: { puff: 2 }, strike: { tongue: true }, hold: { tongue: true }, rise: { puff: 2 }, roar: { puff: 4 }, roar2: { puff: 5 } });
})();

const shroom = (() => {
  const cp = [49, 40], l = [37, 58], r = [60, 58];
  const P = (body, cap, hl, hr, face = [0, 0], motes = [0, 0]) => ({ body: [0, body], cap: [cap[0], cap[1], cap[2], cp], hl: [0, 0, hl, l], hr: [0, 0, hr, r], face, motes });
  return rigged([78, 8], [66, 14], {
    in: P(1, [0, 0, -1], 4, -4, [0, 0], [0, -1]), top: P(2, [0, 0, -2], 9, -9, [0, 0], [1, -2]), out: P(1, [0, 0, -1], 4, -4, [0, 0], [0, -3]),
    ready: P(3, [1, 0, 4], -10, 10), wind: P(4, [5, 0, 16], 30, -30, [2, 0]), strike: P(1, [-7, 2, -24], -30, 36, [-4, 2]), hold: P(2, [-7, 3, -28], -34, 40, [-4, 3]), back: P(1, [-3, 1, -10], -6, 8, [-1, 1]), rest: P(0, [0, 0, 0], 0, 0),
    hit: P(3, [6, -4, 22], 44, -46, [3, 0]), sway: P(1, [3, -2, 10], 20, -22, [1, 0]),
    rise: P(3, [0, 1, -4], 22, -22), roar: P(-4, [0, -3, 3], 58, -62, [0, 0], [0, -3]), roar2: P(-3, [0, -4, -6], 40, -46, [-1, 0], [1, -4]),
    ...settle({ body: [0, 5], cap: [2, 2, -4, cp], hl: [0, 2, -20, l], hr: [0, 2, 16, r], face: [-1, 4], motes: [0, 8] })
  });
})();

const cat = (() => {
  const hd = [40, 50], tl = [72, 44];
  const P = (body, head, tail, paw) => ({ body: [0, body], head: [head[0], head[1], head[2], hd], tail: [0, 0, tail, tl], paw });
  return rigged([74, 6], [56, 16], {
    in: P(1, [0, 0, 0], -3, [0, 0]), top: P(1, [0, 1, 0], -7, [0, 0]), out: P(0, [0, 1, 0], -3, [0, 0]),
    ready: P(3, [2, 1, 0], 6, [1, 0]), wind: P(5, [5, 0, 8], 14, [2, -14]), strike: P(0, [-5, 1, -4], -14, [-11, -10]), hold: P(2, [-6, 3, -6], -18, [-12, -1]), back: P(1, [-2, 2, 0], -6, [-5, -3]), rest: P(0, [0, 0, 0], 0, [0, 0]),
    hit: P(3, [8, -2, 16], 22, [4, -6]), sway: P(1, [4, 0, 6], 10, [1, -2]),
    rise: P(5, [-1, 6, -10], 10, [-2, 0]), roar: P(-2, [1, -5, 6], 26, [-2, 0]), roar2: P(-1, [0, -3, -4], 18, [-3, 0]),
    ...settle({ body: [0, 12], head: [-1, 3, -12, hd], tail: [0, 0, 36, tl], paw: [-4, 1] })
  });
})();

const qilin = (() => {
  const nk = [46, 44], jw = [30, 30], tl = [72, 42], pw = [49, 46];
  const P = (body, head, jaw, tail, paw, motes = [0, 0]) => ({ body: [0, body], head: [head[0], head[1], head[2], nk], jaw: [0, 0, jaw, jw], tail: [0, 0, tail, tl], paw: [0, 0, paw, pw], motes });
  return rigged([62, 4], [46, 14], {
    in: P(1, [0, 0, -2], 0, -3, 3, [0, -1]), top: P(1, [0, 0, -4], 0, -6, 7, [1, -2]), out: P(0, [0, 0, -2], 0, -3, 3, [0, -3]),
    ready: P(1, [1, 0, 4], 0, 4, 12), wind: P(2, [4, -1, 12], 0, -14, 34), strike: P(1, [-5, 3, -26], -20, 14, -30), hold: P(2, [-6, 4, -30], -18, 18, -36), back: P(1, [-2, 2, -10], 0, 6, -8), rest: P(0, [0, 0, 0], 0, 0, 0),
    hit: P(2, [6, -2, 16], 0, 16, 26), sway: P(1, [3, -1, 6], 0, 8, 10),
    rise: P(1, [0, 1, -16], -14, -10, 30), roar: P(-3, [2, -3, 12], -26, -22, 58, [0, -3]), roar2: P(-2, [1, -2, 6], -22, -28, 40, [1, -4]),
    ...settle({ body: [0, 10], head: [-2, 10, -36, nk], jaw: [0, 0, 0, jw], tail: [0, -4, 24, tl], paw: [0, -2, -22, pw], motes: [0, 2] })
  });
})();

export const ANIM = { coo, frog, shroom, wolf, cat, qilin, crab, octo, lava, crane, dragon, ink };
