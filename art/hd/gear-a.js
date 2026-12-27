// 打字勇者 HD-2D 裝備圖 48×48（HG，key 同 data/gear.js 的 GEAR_DEFS）。圖分在 gear-weapons／heads／bodies／limbs.js。
import { HG_W } from './gear-weapons.js';
import { HG_H } from './gear-heads.js';
import { HG_B } from './gear-bodies.js';
import { HG_L } from './gear-limbs.js';

export const HG = { ...HG_W, ...HG_H, ...HG_B, ...HG_L };
