// 套裝圖（HG 補圖）共用小工具。同一套用同一組色階與零件函式，學生一眼看得出是一套。
export { R, cv, solid, facet, line, curve, flame, gem, axis, uv, pairLR, cord, P } from './gear-prop-kit.js';
import { R as R0 } from './gear-kit.js';
import { rampOf } from './core.js';

export const C = {
  coo: R0.coo, gale: rampOf('#3e7a4a'), shroom: rampOf('#c0392b'), woods: rampOf('#8a3a4a'), frog: R0.frog, wolf: R0.wolf,
  cream: R0.cream, sun: rampOf('#d8a840')
};
/* clip 用：只留 y0 以上的部分（帽頂、菇傘的上半圓） */
export const above = y0 => (x, y) => y <= y0;
