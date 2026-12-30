/* 掉幾件、同一批裡挑哪一件（loot.js 拆出來的：它是行數只准降不准升的舊檔）。純函式，亂數由呼叫端傳進來；機率在 data/loot-drop.js。 */
import { DROP_COUNT } from '../../data/loot-drop.js';

export const PREFER_NEW = 0.7;

/**
 * 這場掉幾件。幸運只放大「2 件以上」那一段，1 件那段相對變小。
 * @param {'normal'|'hard'|'elite'} kind
 * @param {number} luck  0.06＝+6%
 * @param {() => number} rnd
 */
export function rollCount(kind, luck, rnd) {
  const [, two, three] = DROP_COUNT[kind], more = two + three, boosted = Math.min(1, more * (1 + luck)), x = rnd();
  if (x >= boosted) return 1;
  return x < boosted * three / more ? 3 : 2;
}

/** 還沒有的優先（PREFER_NEW 的機率只從還沒有的裡面挑） */
export function preferNew(fit, have, rnd) {
  const fresh = fit.filter(k => !have.has(k));
  const from = fresh.length && (fresh.length === fit.length || rnd() < PREFER_NEW) ? fresh : fit;
  return from[Math.floor(rnd() * from.length) % from.length];
}
