// 可走路村莊要先算好的圖（village-walk），一件一件 yield：Worker 直接跑完，沒有 Worker 時主畫面一件一件慢慢做。
import { paintGround, T, MX, MY } from './village-walk-ground.js';
import { SIZE, building, tree, prop, PROP_KEYS, fountain, gate } from './village-walk-build.js';
import { WALK_DIRS } from './hero-walk.js';
import { npcWalk, heroCell } from './village-walk-npc.js';
import { VILLAGE as V } from '../../data/village.js';

export const STATES = ['open', 'locked', 'wip'];

/* 靜態陰影：建築、樹、道具腳下，烤進地面底圖 */
export function shadowList(trees) {
  const at = (tx, ty) => [MX + tx * T, MY + ty * T];
  return [
    ...V.buildings.map(b => { const [x, y] = at(b.x + 1.9, b.y + 3); return [x, y - 6, 92, 22]; }),
    ...trees.map(([tx, ty]) => { const [x, y] = at(tx + .66, ty + 1); return [x, y - 6, 34, 11]; }),
    ...V.decor.filter(d => d.k !== 'flowers').map(d => { const [x, y] = at(d.x + .6, d.y + 1); return [x, y - 4, d.k === 'lamp' ? 16 : 22, 7]; }),
    [...at(V.plaza.x + .2, V.plaza.y + 1), 70, 20], [...at(16, 22), 80, 16]
  ];
}

/**
 * @param {{trees: number[][], heroLook?: object}} o trees 是 villageCanvas() 算出來的樹格（要 DOM，由主畫面給）
 * 每件是 [key, {w,h,data}]
 */
export function* jobs({ trees, heroLook = {} }) {
  yield ['ground', paintGround(shadowList(trees))];
  for (let i = 0; i < 6; i++) yield [`tree${i}`, tree(i)];
  for (let i = 0; i < 3; i++) yield [`low${i}`, tree(i, true)];
  for (const k of PROP_KEYS) yield [`prop:${k}`, prop(k)];
  yield ['fountain', fountain()];
  yield ['gate', gate()];
  for (const id of Object.keys(SIZE)) for (const s of STATES) yield [`b:${id}:${s}`, building(id, s)];
  /* 主角與村民：32×44 走路小人（hero-walk.js） */
  for (const d of WALK_DIRS) { for (let i = 0; i < 4; i++) yield [`hero:${d}:${i}`, heroCell(heroLook, d, i)]; yield [`hero:${d}:stand`, heroCell(heroLook, d, null)]; }
  for (const n of V.npcs) for (const mode of ['idle', 'talk']) for (const f of [0, 1]) yield [`npc:${n.id}:${mode}${f}`, npcWalk(n.id, n.look, mode, f)];
}
