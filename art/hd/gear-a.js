// 打字勇者 HD-2D 裝備圖 48×48（HG，key 同 data/gear.js 的 GEAR_DEFS）。圖分在 gear-weapons／daggers／heads／bodies／limbs／boots.js。
import { HG_W } from './gear-weapons.js';
import { HG_D } from './gear-daggers.js';
import { HG_H } from './gear-heads.js';
import { HG_B } from './gear-bodies.js';
import { HG_L } from './gear-limbs.js';
import { HG_F } from './gear-boots.js';

export const HG = { ...HG_W, ...HG_D, ...HG_H, ...HG_B, ...HG_L, ...HG_F };
