// 七區新裝備造型提案（HGP，48×48），說明在 docs/research/art/GEAR-PROPOSALS.md。提案，還沒進遊戲。
import { HGP_L } from './gear-prop-land.js';
import { HGP_S } from './gear-prop-sea.js';
import { HGP_H } from './gear-prop-sky.js';
import { HGP2 } from './gear-prop2-a.js';

export const HGP = { ...HGP_L, ...HGP_S, ...HGP_H, ...HGP2 };
