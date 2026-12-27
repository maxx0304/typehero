// 打字勇者 HD-2D 素材圖 32×32（HT，key 同 data/mats.js 的 MAT_INFO，不含 bp_ 圖紙）。圖分在 mats-b.js／mats-c.js。
import { HT_B } from './mats-b.js';
import { HT_C } from './mats-c.js';

export const HT = { ...HT_B, ...HT_C };
