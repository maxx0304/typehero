// 七區新魔物造型提案（HMP，96×80，朝左），說明在 docs/research/art/MONSTER-PROPOSALS.md。提案，還沒進遊戲。
import { HMP_LIVE } from './monsters-prop-live.js';
import { HMP_GRASS } from './monsters-prop-grass.js';
import { HMP_FOREST } from './monsters-prop-forest.js';
import { HMP_COAST } from './monsters-prop-coast.js';
import { HMP_VOLCANO } from './monsters-prop-volcano.js';
import { HMP_SNOW } from './monsters-prop-snow.js';
import { HMP_SKY } from './monsters-prop-sky.js';
import { HMP_ABYSS } from './monsters-prop-abyss.js';

export const HMP = { ...HMP_GRASS, ...HMP_FOREST, ...HMP_COAST, ...HMP_VOLCANO, ...HMP_SNOW, ...HMP_SKY, ...HMP_ABYSS };
/* 現有三隻的改造樣品另外放，不算新魔物 */
export { HMP_LIVE };
