// 提案第二批入口（HGP2）：海岸到深淵五區把八部位補滿的 17 件。
import { HGP2_C } from './gear-prop2-coast.js';
import { HGP2_V } from './gear-prop2-volcano.js';
import { HGP2_N } from './gear-prop2-snow.js';
import { HGP2_K } from './gear-prop2-sky.js';
import { HGP2_Y } from './gear-prop2-abyss.js';

export const HGP2 = { ...HGP2_C, ...HGP2_V, ...HGP2_N, ...HGP2_K, ...HGP2_Y };
