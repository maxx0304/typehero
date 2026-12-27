// 打字勇者 HD-2D 裝備圖 48×48（HG，key＝遊戲裝備 id：GEAR_DEFS、LOOT_DEFS、GIFT_WEAPONS）。圖分在 gear-weapons／daggers／heads／bodies／limbs／boots.js 與各套 gear-set-*.js。
import { HG_W } from './gear-weapons.js';
import { HG_D } from './gear-daggers.js';
import { HG_H } from './gear-heads.js';
import { HG_B } from './gear-bodies.js';
import { HG_L } from './gear-limbs.js';
import { HG_F } from './gear-boots.js';
import { HG_COO } from './gear-set-coo.js';
import { HG_SH } from './gear-set-shroom.js';
import { HG_FR } from './gear-set-frog.js';
import { HG_W2 } from './gear-set-wolf.js';

export const HG = { ...HG_W, ...HG_D, ...HG_H, ...HG_B, ...HG_L, ...HG_F, ...HG_COO, ...HG_SH, ...HG_FR, ...HG_W2 };
