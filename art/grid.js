// 依「種類＋名字」取點陣並快取；放獨立一檔是因為 world.js 的菁英／剪影也要取魔物點陣，避免 world ↔ px 循環匯入
import { W } from './weapons.js';
import { hunter } from './hero.js';
import { portal, RG, battle } from './regions.js';
import { M } from './monsters.js';
import { IT, GR } from './icons.js'; import { MT } from './mats.js';
import { chestGrid } from './chest.js';
import './gear-sets.js';   // 新套裝與主題武器登記進 GR／W（載入順序：先有 GR／W 才能加）
import './coast-art.js';   // 珊瑚海岸的魔物、借用的武器與素材圖

/* 箱子：key＝'箱內種類-顏色'（any-blue），畫法在 art/chest.js */
const CHEST = new Proxy({}, { get: (_, key) => typeof key === 'string' ? () => chestGrid(...key.split('-')) : undefined });
const GRIDS = { weapon: W, region: RG, monster: M, item: IT, gear: GR, mat: MT, chest: CHEST };
const cache = {};
function grid(kind, key) {
  const id = kind + ':' + key;
  return cache[id] || (cache[id] = kind === 'portal' ? portal() : kind === 'hunter' ? hunter() : kind === 'battle' ? battle() : (GRIDS[kind][key] || (kind === 'gear' ? GR.unknown : null))());
}

export { GRIDS, cache, grid };
